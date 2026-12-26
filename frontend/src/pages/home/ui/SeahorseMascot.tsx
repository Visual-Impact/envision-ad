"use client";

import { useEffect, useRef, type RefObject } from "react";
import { useTranslations } from "next-intl";
import { createSeahorse, VIEW_UNITS, type SeahorseRenderer } from "../lib/seahorseRenderer";
import { readSeahorse } from "../lib/seahorseMesh";
import { carryOver, layRoute, type Route, type Spot } from "../lib/seahorseRoute";
import classes from "./SeahorseMascot.module.css";

interface SeahorseMascotProps {
    /** Wraps the sections it visits, from the hero to the bundles. */
    stageRef: RefObject<HTMLElement | null>;
}

// Versioned file names: a new export gets a new name, so no cache can hand
// this code an old file.
const MESH_SRC = "/images/home/seahorse/seahorse-v4.bin";
const LIGHT_SRC = "/images/home/seahorse/light-v2.webp";
const LOGO_SRC = "/images/home/seahorse/mark-v1.webp";
/** Drawn by this same code, for when it cannot move. Shows the whole square canvas. */
const STILL_SRC = "/images/home/seahorse/still-v1.webp";
/** Its width for its height, fins included. */
const RATIO = 4 / 7;
/** Spot heights cover 2.46 model units; the square canvas shows a little more, for leaning. */
const CANVAS_PER_H = VIEW_UNITS / 2.46;
/** This long after the last scroll, it heads for the nearest stop. */
const SETTLE_MS = 350;
/** Scrolled back this far, it turns around. */
const TURN_PX = 24;
const WAVE_S = 2.1;
const NOD_S = 1.1;
const TILT_S = 1.8;
/** How long it takes to swim to its first place. */
const ENTER_S = 1.9;
/** Slower than this on average (ms a frame), it is drawn with fewer pixels. Phones that save power run at 33. */
const SLOW_FRAME = 38;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => {
    const c = clamp(t, 0, 1);
    return c * c * (3 - 2 * c);
};
const between = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

/** A value that is pulled to its target like a weight on a spring in water. */
class Spring {
    v = 0;
    constructor(
        public x: number,
        /** Quickness. */
        private readonly w: number,
        /** 1 settles without a swing, less swings past and back. */
        private readonly z: number,
    ) {}
    /** `hurry` multiplies its quickness, for fast swimming. */
    to(target: number, dt: number, hurry = 1) {
        const w = this.w * hurry;
        // Short steps keep the quick springs steady when frames are slow.
        const steps = Math.ceil(dt / 0.012);
        const d = dt / steps;
        for (let i = 0; i < steps; i++) {
            this.v += (w * w * (target - this.x) - 2 * this.z * w * this.v) * d;
            this.x += this.v * d;
        }
        return this.x;
    }
}

/**
 * Hippo, the seahorse mascot, keeps the visitor company down the page. It
 * swims one long S-curve from side to side, as far as the page is scrolled,
 * and rests at the free spots along it. It starts between the hero's screens
 * and ends on the sea floor above the footer; scrolled back up, it turns
 * around and swims the same way back. Wherever it swims, its eyes stay on the
 * visitor. It strokes hard while it swims and calms down once it is there.
 * Purely decorative: it sits under the sections' content, and loads once the
 * page itself has.
 */
export function SeahorseMascot({ stageRef }: SeahorseMascotProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const bandRef = useRef<HTMLDivElement>(null);
    const stillRef = useRef<HTMLImageElement>(null);
    const speechRef = useRef<HTMLDivElement>(null);
    const t = useTranslations("homepage.mascot");

    useEffect(() => {
        const stage = stageRef.current;
        const canvas = canvasRef.current;
        const band = bandRef.current;
        const speech = speechRef.current;
        const picture = stillRef.current;
        if (!stage || !canvas || !band || !speech || !picture) return;

        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let seahorse: SeahorseRenderer | null = null;
        let route: Route | null = null;
        let greets = false; // whether the route starts in the hero, where it says its name
        let baseH = 0; // the height the canvas is sized for
        let detail = Math.min(2, window.devicePixelRatio || 1); // pixels of the canvas for each of the page
        let frozen = still; // only its picture is shown

        /** Finds the free spots beside the content, and the band's place. */
        const layout = () => {
            const s = stage.getBoundingClientRect();
            const W = s.width;
            const box = (el: Element | null | undefined) => {
                if (!el) return null;
                const r = el.getBoundingClientRect();
                return { x: r.left - s.left, y: r.top - s.top, r: r.right - s.left, b: r.bottom - s.top, w: r.width, h: r.height };
            };
            const part = (name: string) => stage.querySelector(`[data-mascot='${name}']`);
            /** Right edge of the words themselves, not of their block. */
            const textRight = (el: Element | null | undefined) => {
                if (!el) return 0;
                const range = document.createRange();
                range.selectNodeContents(el);
                return Math.max(0, ...Array.from(range.getClientRects(), (r) => r.right - s.left));
            };

            const photosEl = part("photos");
            const mapEl = part("map");
            const cardsEl = part("cards");
            const stepsEl = part("steps");
            const photos = box(photosEl);
            const map = box(mapEl);
            const tabs = box(part("tabs"));
            const linkEl = part("reach-link");
            const link = box(linkEl);
            const reachName = box(part("reach-name"));
            const cards = box(cardsEl);
            const steps = box(stepsEl);
            const included = box(cardsEl?.closest("section"));
            const how = stepsEl?.closest("section");
            const howBox = box(how);
            if (included) {
                band.style.top = `${included.y}px`;
                band.style.height = `${included.h}px`;
            }
            if (!photos || !map || !tabs || !reachName || !cards || !steps || !howBox) return;

            const phone = W < 720;
            const next: Spot[] = [];
            // Its feet at `bottom`: the drawing leaves 4% of the cell empty under the tail.
            const stand = (cx: number, bottom: number, height: number, face: 1 | -1) =>
                next.push({ x: cx, y: bottom - height * 0.44, h: height, face, stop: true });

            // Behind the photos' top edge, beside the gallery's heading.
            const galleryH = phone ? 190 : 235;
            stand(photos.r - galleryH * RATIO * 0.5, photos.y + galleryH * 0.07, galleryH, -1);

            // Between the reach picker and the map, or beside the picker on phones.
            const beside = map.y < tabs.b;
            const room = (beside ? map.x : W) - tabs.r;
            if (room > 70) {
                // On phones its head stays below the heading, which ends just above the picker.
                const reachH = Math.min(beside ? 310 : 215, (room / RATIO) * 1.1, beside ? Infinity : (map.y + 28 - tabs.y) / 0.93);
                const bottom = beside ? map.y + map.h * 0.5 + reachH / 2 : map.y + 6;
                stand(tabs.r + room / 2, bottom, reachH, beside ? 1 : -1);
            } else if (beside && link) {
                // No gap there (longer French labels): beside the link under the picker.
                const above = box(linkEl?.previousElementSibling)?.b ?? link.y;
                const reachH = Math.min(230, map.b + 60 - above);
                if (map.x - link.r > reachH * RATIO) stand((link.r + map.x) / 2, above + reachH, reachH, 1);
            }

            // In the page margin by the cards, when there is one to float in.
            const margin = W - cards.r;
            if (!phone && margin > 68) {
                const cardsH = Math.min(260, margin / 0.8 / RATIO);
                const cx = Math.min(cards.r + cardsH * RATIO * 0.55, W - cardsH * RATIO * 0.42);
                stand(cx, cards.y + cards.h * 0.5 + cardsH / 2, cardsH, -1);
            }

            // Beside the "how it works" heading.
            const title = how?.querySelector("h2");
            const lead = title?.nextElementSibling;
            const titleBox = box(title);
            const leadBox = box(lead);
            if (titleBox && leadBox) {
                if (phone) {
                    // Beside the heading, which leaves it the space.
                    const free = cards.r - Math.max(textRight(title), textRight(lead));
                    const howH = Math.min(185, free / RATIO, (steps.y - howBox.y) / 0.94);
                    stand(cards.r - howH * RATIO * 0.5, steps.y + 2, howH, -1);
                } else {
                    // Above the fourth step, whose words sit below the line.
                    const howH = Math.min(290, (steps.y - howBox.y) * 1.3);
                    const free = Math.max(textRight(title), textRight(lead)) + howH * RATIO * 0.5;
                    stand(Math.max(free, steps.x + steps.w * 0.7), steps.y + 40, howH, -1);
                }
            }

            // Between the stops it swings out to the other side of the page, so
            // that all of it is one S-curve. The sides are the page margins, or
            // just off the page where those are too narrow to float in.
            const side = (which: -1 | 1, y: number, h: number): Spot => {
                const w = h * RATIO;
                const free = which < 0 ? cards.x : W - cards.r;
                const inset = free >= w * 0.8 ? Math.max(w * 0.45, free / 2) : -w * 0.75;
                return { x: which < 0 ? inset : W - inset, y, h, face: which < 0 ? 1 : -1, stop: inset > 0 };
            };
            const [gallery, ...others] = next;
            const reach = others.find((p) => p.y < map.b + 60);
            const how1 = others.length ? others[others.length - 1] : undefined;
            const last = how1 && how1.y > cards.b ? how1 : undefined;
            const beforeCards = map.b + 40;
            const spots: Spot[] = [];

            // It starts between the hero's first two screens, by the foot of the stand.
            const stand1 = box(part("stand"));
            const hanging = box(part("hanging"));
            greets = Boolean(stand1 && hanging);
            if (stand1 && hanging) {
                const gap = hanging.x - stand1.r;
                // The bubble keeps to the gap as far as its words allow.
                speech.style.setProperty("--bubble-max", `${Math.round(Math.max(112, gap + 24))}px`);
                const heroH = Math.min(260, (gap / RATIO) * (phone ? 1.6 : 1.05));
                spots.push({ x: stand1.r + gap / 2, y: stand1.b - heroH * 0.5, h: heroH, face: -1, stop: true });
            }
            // Then out to the right, and back beside the kiosk that plays the loop.
            const kiosk = box(part("kiosk"));
            const loopEl = part("loop-copy");
            const loopCopy = box(loopEl);
            if (kiosk && loopCopy) {
                const from = kiosk.y < loopCopy.b ? textRight(loopEl) : 0;
                const free = kiosk.x - from;
                const loopH = Math.min(phone ? kiosk.h : 300, (free * 0.85) / RATIO);
                const loopY = kiosk.y + kiosk.h * 0.55;
                if (spots.length) spots.push({ x: W * 0.8, y: mix(spots[0].y, loopY, 0.5), h: spots[0].h, face: -1, stop: false });
                spots.push({ x: from + free / 2, y: loopY, h: loopH, face: 1, stop: true });
            }
            spots.push(gallery);
            spots.push(side(-1, reach ? mix(photos.b, reach.y, 0.45) : map.y, gallery.h));
            if (reach) spots.push(reach);
            if (phone) spots.push(side(-1, beforeCards + 60, gallery.h));
            else spots.push(others.find((p) => p !== reach && p !== last) ?? side(1, cards.y + cards.h * 0.4, 260));
            if (!phone) spots.push(side(-1, cards.b + 20, 240));
            if (last) spots.push(last);
            // Beside the bundles' heading, after one more swing to the left.
            const bundles = part("bundles");
            const bundlesTitle = bundles?.querySelector("h2");
            const bundlesHead = box(bundlesTitle);
            const bundlesLead = box(bundlesTitle?.nextElementSibling);
            const bundlesSwitch = box(part("bundle-switch"));
            if (bundlesHead && bundlesLead && bundlesSwitch) {
                const words = Math.max(textRight(bundlesTitle), textRight(bundlesTitle?.nextElementSibling));
                // Its feet on the switch on phones, just above the first card on wider screens.
                const floor = phone ? bundlesSwitch.y + 2 : bundlesSwitch.b + 18;
                const edge = phone ? cards.r : bundlesHead.r;
                const free = edge - words;
                // All of it on the section's own screen.
                const above = phone ? (floor - (box(bundles)?.y ?? 0)) / 0.94 : floor - steps.b;
                const endH = Math.min(phone ? 185 : 290, above, free / RATIO);
                const endX = phone ? edge - endH * RATIO * 0.5 : words + free * 0.55;
                const offers: Spot = { x: endX, y: floor - endH * 0.44, h: endH, face: -1, stop: true };
                spots.push(side(-1, mix(last?.y ?? howBox.y, offers.y, 0.55), last?.h ?? endH), offers);
            }
            // Down the page's margins, left then right, past the owners and the questions.
            for (const [name, which] of [
                ["owners", -1],
                ["faq", 1],
            ] as const) {
                const passed = box(part(name));
                if (passed) spots.push(side(which, passed.y + passed.h * 0.5, 240));
            }
            // It ends on the sea floor, large, at the left of the sunken compass.
            const floorBox = box(part("floor"));
            if (floorBox) {
                const floorH = floorBox.h * 0.93;
                const floorX = Math.max(W * 0.17, floorH * RATIO * 0.54);
                spots.push({ x: floorX, y: floorBox.b - floorBox.h * 0.09 - floorH * 0.44, h: floorH, face: 1, stop: true });
            }
            const before = route;
            route = layRoute(spots);
            // The page changed under it: it keeps its place between the same two spots.
            if (before && along >= 0) {
                along = carryOver(before, route, along);
                reached = lastGoal = carryOver(before, route, reached);
            }

            const tallest = Math.max(...spots.map((p) => p.h));
            if (tallest !== baseH) {
                baseH = tallest;
                const size = Math.round(baseH * CANVAS_PER_H);
                for (const { style } of [canvas, picture]) {
                    style.width = style.height = `${size}px`;
                    style.margin = `${-size / 2}px 0 0 ${-size / 2}px`;
                }
            }
        };

        const place = (el: HTMLElement, x: number, y: number, h: number) => {
            el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${(h / baseH).toFixed(4)})`;
            el.style.opacity = "1";
        };

        /** Gives the canvas the pixels it needs at this height, in steps of an eighth of the largest. */
        const sharpen = (h: number) => {
            const step = Math.ceil((h / baseH) * 8) / 8;
            const size = Math.round(baseH * CANVAS_PER_H * detail * step);
            // A little too large is kept, so that it does not go back and forth.
            if (size > canvas.width || size < canvas.width * 0.8) canvas.width = canvas.height = size;
        };

        /** Its picture instead of the live drawing, at the stop nearest to where it is. */
        const freeze = () => {
            frozen = true;
            canvas.style.display = "none";
            const stops = route?.spots.map((s, i) => ({ s, i })).filter(({ s }) => s.stop);
            if (!route || !stops?.length) return;
            const at = Math.max(0, along);
            const far = (i: number) => Math.abs((route?.spotAt[i] ?? 0) - at);
            const { s, i } = stops.reduce((a, b) => (far(b.i) < far(a.i) ? b : a));
            if (!picture.src) picture.src = STILL_SRC;
            picture.hidden = false;
            say(greets && i === 0, s.x, s.y, s.h, 0);
            place(picture, s.x, s.y, s.h);
        };

        /** Its greeting, above the crest while it is where the route starts. */
        const say = (open: boolean, x: number, y: number, h: number, lean: number) => {
            speech.style.transform = `translate3d(${(x + Math.sin(lean) * h * 0.4).toFixed(2)}px, ${(y - h * 0.47).toFixed(2)}px, 0)`;
            speech.toggleAttribute("data-open", open);
        };

        // Where it is along the route, in pixels swum, and how fast it goes.
        let along = -1;
        let pace = 0;
        let lastTop = 0;
        let reached = 0; // how far it has been asked to go
        let heading = 1; // 1 down the page, -1 back up
        let furthest = 0; // the furthest the page has been scrolled that way
        let heads = 0; // the turn of the body it is aiming for
        let lastGoal = 0;
        let goalPace = 0;
        let lastScroll = -Infinity;
        let x = 0;
        let y = 0;
        let h = 0;

        // Every part of the body follows at its own speed: the eyes are quick,
        // the head slower, the body slower still, and the tail trails behind.
        const eyeX = new Spring(0, 24, 1);
        const eyeY = new Spring(0, 24, 1);
        const headYaw = new Spring(0, 6.5, 0.9);
        const headPitch = new Spring(0, 6.5, 0.9);
        const headRoll = new Spring(0, 5, 0.6);
        const yaw = new Spring(-0.9, 3.6, 0.85);
        const pitch = new Spring(0, 3, 0.8);
        const roll = new Spring(0, 3.4, 0.6);
        const curl = new Spring(0, 4.6, 0.38);
        const open = new Spring(0.35, 3.2, 0.5);
        const sway = new Spring(0, 4.2, 0.38);
        const mouth = new Spring(1, 11, 1);
        let wavePhase = 0;
        let finPhase = 0;
        let effort = 1; // how hard it strokes: up quickly, down slowly
        let enter = -1; // seconds since it came in, while it swims to its first place

        let glance = { x: 0, y: 0, until: 0 };
        let blinkAt = 1.5;
        let blinkStart = -1;

        let gesture: "wave" | "nod" | "tilt" | null = null;
        let gestureStart = 0;
        let nextGesture = 0;
        let smiling = true;
        let nextMouth = 0; // when it next opens or closes
        let waved = -1; // the last stop it waved from

        const blinkNow = (t: number) => {
            if (blinkStart < 0 && t > blinkAt) blinkStart = t;
            if (blinkStart < 0) return 0;
            const b = t - blinkStart;
            // shuts quickly, opens more slowly
            if (b < 0.08) return ease(b / 0.08);
            if (b < 0.11) return 1;
            if (b < 0.3) return 1 - ease((b - 0.11) / 0.19);
            blinkStart = -1;
            blinkAt = t + (Math.random() < 0.18 ? 0.12 : between(2.2, 6));
            return 0;
        };

        /**
         * How far along the route it should be by now. It goes down and back up
         * with the page. A nudge the other way does not turn it around.
         */
        const wanted = (r: Route, now: number, top: number, view: number) => {
            // It keeps pace with the middle of the screen, which at the very top of
            // the page is wherever it starts. Phones settle on a section's top,
            // where its heading is, so there it looks a little higher.
            const focus = view * (stage.clientWidth < 720 ? 0.4 : 0.5);
            const middle = top + mix(Math.min(r.spots[0].y, focus), focus, clamp(top / (view * 0.6), 0, 1));
            if (Math.abs(top - lastTop) > 0.5) lastScroll = now;
            lastTop = top;
            furthest = heading > 0 ? Math.max(furthest, top) : Math.min(furthest, top);
            if ((furthest - top) * heading > TURN_PX) {
                heading = -heading;
                furthest = top;
            }
            const line = r.atLine(middle);
            if (now - lastScroll < SETTLE_MS) {
                reached = heading > 0 ? Math.max(reached, line) : Math.min(reached, line);
                return { at: reached, stop: -1 };
            }
            // At rest: the stop in view nearest the middle of the screen, rather
            // one on its way than one it has passed. Without any, the next spot.
            const offset = (i: number) => Math.abs(r.spots[i].y - middle);
            const onWay = (i: number) => (r.spotAt[i] - line) * heading >= -r.spots[i].h * 0.6;
            const all = r.spots.map((_, i) => i);
            const inView = ({ y, h }: Spot) => y - h * 0.2 > top && y + h * 0.2 < top + view;
            const near = all.filter((i) => r.spots[i].stop && (offset(i) < view * 0.46 || inView(r.spots[i])));
            const choice = near.some(onWay) ? near.filter(onWay) : near.length ? near : all.filter(onWay);
            const spot = choice.length
                ? choice.reduce((a, b) => (offset(b) < offset(a) ? b : a))
                : heading > 0
                  ? r.spots.length - 1
                  : 0;
            reached = r.spotAt[spot];
            return { at: reached, stop: r.spots[spot].stop ? spot : -1 };
        };

        const step = (now: number, dt: number, r: Route) => {
            const t = now / 1000;
            const box = stage.getBoundingClientRect();
            const top = -box.top;
            const view = window.innerHeight;
            const goal = wanted(r, now, top, view);

            // First sight: it comes in from the side.
            if (along < 0) {
                along = Math.max(0, r.atLine(top + view / 2) - view * 0.8);
                lastGoal = goal.at;
                // At the start of its way there is nowhere to come from, so it swims in from off the picture.
                enter = along < 1 ? 0 : -1;
            }
            // However fast the page goes, it is never left behind off the screen.
            while (along < goal.at && r.at(along).y < top - h * 0.1) along += 4;
            while (along > goal.at && r.at(along).y > top + view + h * 0.1) along -= 4;

            // It matches the speed the scroll asks for, and closes what is left
            // of the gap like something with weight in water. Going the other
            // way, it first turns around and only then gathers speed.
            const size = r.at(along).h;
            const gap = goal.at - along;
            const asked = clamp((goal.at - lastGoal) / dt, -size * 16, size * 16);
            lastGoal = goal.at;
            goalPace += (asked - goalPace) * (1 - Math.exp(-dt * 12));
            const push = 11 * gap - 6.6 * (pace - goalPace);
            const turned = Math.abs(gap) > size * 2.5 ? 1 : 1 - 0.7 * clamp(Math.abs(yaw.x - heads) / 1.6, 0, 1);
            const effortMax = size * (8 + (12 * Math.abs(gap)) / size) * turned;
            const brakeMax = size * 45;
            pace += (gap > 0 ? clamp(push, -brakeMax, effortMax) : clamp(push, -effortMax, brakeMax)) * dt;
            pace = clamp(pace, -size * 16, size * 16);
            along = clamp(along + pace * dt, 0, r.length);

            const here = r.at(along);
            const ahead = r.at(along + 4);
            const behind = r.at(along - 4);
            const span = Math.hypot(ahead.x - behind.x, ahead.y - behind.y) || 1;
            h = here.h;
            // Speeds in body heights per second.
            let vx = (pace * (ahead.x - behind.x)) / span / h;
            let vy = (pace * (ahead.y - behind.y)) / span / h;
            let risingX = 0;
            let risingY = 0;
            if (enter >= 0) {
                enter += dt;
                const left = Math.max(0, 1 - enter / ENTER_S);
                if (stage.clientWidth < 720) {
                    // On phones the words are below it, so it comes from the side, behind the first stand.
                    risingX = -1.1 * left ** 3;
                    risingY = 0.08 * Math.sin(left * Math.PI * 2);
                    vx += (3.3 * left * left) / ENTER_S;
                } else {
                    risingX = 0.16 * Math.sin(left * left * Math.PI * 0.8);
                    risingY = 1.5 * left ** 3;
                    vx -= (0.26 * Math.PI * left * Math.cos(left * left * Math.PI * 0.8)) / ENTER_S;
                    vy -= (4.5 * left * left) / ENTER_S;
                }
                if (!left) enter = -1;
            }
            const speed = Math.hypot(vx, vy);
            const moving = ease((speed - 0.12) / 0.7);
            // Water never holds it quite still.
            x = here.x + h * (risingX + 0.01 * Math.sin(t * 0.83) + 0.006 * Math.sin(t * 1.9 + 1));
            y = here.y + h * (risingY + 0.017 * Math.sin(t * 1.57) + 0.01 * Math.sin(t * 0.67 + 2));

            // It looks the visitor in the eye, with the tiny glances of someone
            // who keeps eye contact.
            if (t > glance.until) glance = { x: between(-0.045, 0.045), y: between(-0.03, 0.03), until: t + between(0.8, 2.4) };
            eyeX.to(glance.x, dt);
            eyeY.to(glance.y, dt);

            // Now and then, at a stop, a small gesture; a wave when it arrives.
            const resting = enter < 0 && goal.stop >= 0 && speed < 0.12 && Math.abs(goal.at - along) < h * 0.15;
            if (!gesture && resting && (waved !== goal.stop || t > nextGesture)) {
                gesture = waved !== goal.stop ? "wave" : (["wave", "nod", "tilt"] as const)[Math.floor(Math.random() * 3)];
                gestureStart = t;
                waved = goal.stop;
            }
            const g = t - gestureStart;

            // Its mouth is open in a laugh when it waves, and closes in a quiet
            // smile from time to time.
            if (gesture === "wave") {
                smiling = false;
                nextMouth = Math.max(nextMouth, gestureStart + WAVE_S + 0.8);
            } else if (t > nextMouth) {
                smiling = !smiling;
                nextMouth = t + (smiling ? between(3.5, 5.5) : between(3, 5.5));
            }
            mouth.to(smiling ? 1 : 0, dt);
            let lift = 0;
            let trail = 0;
            let nod = 0;
            let tilt = 0;
            const facing = resting || moving < 0.5 ? r.spots[Math.max(0, goal.stop)].face : Math.sign(vx) || 1;
            if (gesture === "wave") {
                const e = ease(g / 0.4) * ease((WAVE_S - g) / 0.45);
                lift = e * (0.95 + 0.42 * Math.sin(g * 10.5));
                trail = e * 0.5 * Math.sin(g * 10.5 - 1.1);
                tilt = e * 0.13 * facing;
            } else if (gesture === "nod") {
                nod = 0.16 * Math.sin((g / NOD_S) * Math.PI * 4) * ease(g / 0.2) * ease((NOD_S - g) / 0.3);
            } else if (gesture === "tilt") {
                tilt = 0.24 * facing * ease(g / 0.5) * ease((TILT_S - g) / 0.6);
            }
            if (gesture && g > { wave: WAVE_S, nod: NOD_S, tilt: TILT_S }[gesture]) {
                gesture = null;
                nextGesture = t + between(6, 13);
            }

            // The body turns to where it swims, and to the visitor when it rests.
            const atRest = facing * 0.36 + 0.07 * Math.sin(t * 0.43) + eyeX.x * 0.22;
            const hurry = 1 + 1.6 * ease((speed - 2) / 6);
            // It turns to where it means to go a little before it gets going.
            const wish = clamp((gap / h) * 1.6 + (goalPace / h) * 0.5, -3, 3);
            const aim = mix(vx, (wish * (ahead.x - behind.x)) / span, 0.6) + (enter >= 0 ? vx : 0);
            heads = mix(atRest, 1.15 * Math.tanh(aim * 1.5), Math.max(moving, ease((Math.abs(wish) - 0.3) / 0.8)));
            yaw.to(heads, dt, hurry * 1.25);
            roll.to(clamp(vx * 0.15, -0.38, 0.38) + 0.025 * Math.sin(t * 0.9), dt, hurry);
            pitch.to(clamp(vy * 0.07, -0.16, 0.16), dt);
            headYaw.to(yaw.x + clamp(mix(eyeX.x * 0.6, yaw.x * 0.25 + eyeX.x * 0.4, moving) - yaw.x, -0.85, 0.85), dt);
            headPitch.to(-eyeY.x * 0.45 + 0.02 * Math.sin(t * 1.1) - pitch.x * 0.6, dt);
            headRoll.to(tilt - roll.x * 0.45 + 0.02 * Math.sin(t * 0.7 + 1), dt);
            // The coil never closes further than it is at rest: it would touch the belly.
            curl.to(clamp(vx * Math.sin(yaw.x) * 0.2, -0.05, 0.42) + 0.05 * Math.sin(t * 1.3), dt);
            sway.to(clamp(-vx * Math.cos(yaw.x) * 0.2, -0.3, 0.3) + 0.11 * Math.sin(t * 1.05), dt);
            const asks = Math.tanh(speed);
            effort += (asks - effort) * (1 - Math.exp(-dt * (asks > effort ? 6 : 1.1)));
            open.to(0.42 + 0.24 * Math.sin(t * 0.8) + 0.3 * effort, dt);
            wavePhase += dt * (2 + 5.5 * effort);
            finPhase += dt * (6.5 + 12.5 * effort);

            say(greets && enter < 0 && goal.at < h * 0.15 && along < h * 0.3, x, y, h, roll.x);
            place(canvas, x, y, h);
            // Out of sight there is nothing to draw.
            if (y + h < top || y - h > top + view) return;
            sharpen(h);
            seahorse?.draw({
                yaw: yaw.x,
                pitch: pitch.x,
                roll: roll.x,
                headYaw: headYaw.x,
                headPitch: headPitch.x + nod,
                headRoll: headRoll.x,
                gazeX: eyeX.x,
                gazeY: eyeY.x,
                blink: blinkNow(t),
                smile: clamp(mouth.x, 0, 1),
                curl: curl.x,
                sway: sway.x,
                open: open.x,
                wavePhase,
                waveSize: 0.15 + 0.17 * effort,
                finPhaseL: finPhase,
                // never quite together, and never by the same amount
                finPhaseR: finPhase + 0.7 + 0.5 * Math.sin(t * 0.37),
                flap: 0.3 + 0.42 * effort,
                // the fin nearest the visitor does the waving
                liftL: yaw.x < 0 ? lift : 0,
                liftR: yaw.x < 0 ? 0 : lift,
                trail,
            });
        };

        let frame = 0;
        let visible = false;
        let last = 0;
        let slow = 0;
        /** A device that cannot keep up gets fewer pixels to draw. */
        const lighten = (ms: number) => {
            if (ms > 200) return;
            slow += (ms - slow) * 0.03;
            if (slow < SLOW_FRAME || detail <= 1) return;
            detail = Math.max(1, detail * 0.75);
            slow = 0;
        };
        const tick = (now: number) => {
            if (last) lighten(now - last);
            const dt = last ? clamp((now - last) / 1000, 0, 0.05) : 0.016;
            last = now;
            if (route) step(now, dt, route);
            frame = visible ? requestAnimationFrame(tick) : 0;
        };

        const run = () => {
            if (frozen) freeze();
            else if (seahorse && route && visible && !frame) {
                last = 0;
                frame = requestAnimationFrame(tick);
            }
        };

        // It takes no clicks itself, so nothing on the page is ever blocked by it.
        const point = (e: PointerEvent) => {
            if (!h || gesture || waved < 0) return;
            const box = stage.getBoundingClientRect();
            const dx = (e.clientX - box.left - x) / (h * RATIO * 0.4);
            const dy = (e.clientY - box.top - y) / (h * 0.45);
            // Pointed at, it waves.
            if (dx * dx + dy * dy < 1 && performance.now() / 1000 - gestureStart > 4) nextGesture = waved = -1;
        };

        const io = new IntersectionObserver(
            ([entry]) => {
                visible = entry.isIntersecting;
                if (visible) run();
                else if (frame) {
                    cancelAnimationFrame(frame);
                    frame = 0;
                }
            },
            { rootMargin: "100px 0px" },
        );

        // It waits for the page itself, so it never slows the first screen down.
        let cancelled = false;
        const load = async () => {
            const file = async (src: string) => {
                const res = await fetch(src);
                if (!res.ok) throw new Error(src);
                return res;
            };
            try {
                const image = async (src: string) => createImageBitmap(await (await file(src)).blob());
                const [mesh, light, logo] = await Promise.all([
                    file(MESH_SRC).then((r) => r.blob()).then(readSeahorse),
                    image(LIGHT_SRC),
                    image(LOGO_SRC),
                ]);
                if (cancelled) return;
                seahorse = createSeahorse(canvas, mesh, light, logo);
                if (!seahorse) throw new Error("No WebGL 2");
                run();
            } catch {
                if (!cancelled) freeze();
            }
        };

        layout();
        const ro = new ResizeObserver(() => {
            layout();
            if (frozen) freeze();
        });
        ro.observe(stage);
        io.observe(stage);
        const lost = () => {
            cancelAnimationFrame(frame);
            frame = 0;
            freeze();
        };
        canvas.addEventListener("webglcontextlost", lost);
        // Under reduced motion its picture is all it needs.
        const start = still ? freeze : load;
        if (document.readyState === "complete") start();
        else window.addEventListener("load", start, { once: true });
        if (!still) {
            window.addEventListener("pointermove", point, { passive: true });
            window.addEventListener("pointerdown", point, { passive: true });
        }
        return () => {
            cancelled = true;
            ro.disconnect();
            io.disconnect();
            window.removeEventListener("load", start);
            canvas.removeEventListener("webglcontextlost", lost);
            window.removeEventListener("pointermove", point);
            window.removeEventListener("pointerdown", point);
            if (frame) cancelAnimationFrame(frame);
        };
    }, [stageRef]);

    return (
        <>
            <div ref={bandRef} className={classes.band} aria-hidden="true" />
            <div className={classes.water} aria-hidden="true">
                <canvas ref={canvasRef} className={classes.seahorse} />
                {/* eslint-disable-next-line @next/next/no-img-element -- set by the script, only when it is needed */}
                <img ref={stillRef} className={classes.seahorse} alt="" hidden />
            </div>
            <div className={classes.air} aria-hidden="true">
                <div ref={speechRef} className={classes.speech}>
                    <div className={classes.bubble}>{t("greeting")}</div>
                </div>
            </div>
        </>
    );
}
