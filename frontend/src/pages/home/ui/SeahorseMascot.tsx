"use client";

import { useEffect, useRef, type RefObject } from "react";
import classes from "./SeahorseMascot.module.css";

interface SeahorseMascotProps {
    /** Wraps the sections it visits, from the gallery to "how it works". */
    stageRef: RefObject<HTMLElement | null>;
}

/** A place to stop: the centre of the sprite, its height and which way it faces. */
interface Perch {
    x: number;
    y: number;
    h: number;
    face: 1 | -1;
}

/** A point on its way down the page, reached when the screen's middle is at `line`. */
interface Waypoint extends Perch {
    line: number;
}

/*
 * The Envision Ad seahorse, rendered in Blender from the mascot's own model.
 * One sheet holds every frame, facing right; facing left is the same frame
 * mirrored. The angle is how far the body is turned from the visitor.
 *
 * Versioned file names: a new render gets a new name, so no cache can hand
 * the new layout an old sheet.
 */
const COLS = 13;
const ROWS = 7;
const SHEET = { src: "/images/home/seahorse/seahorse-v1.webp", w: 300, h: 525 };
const SHEET_SMALL = { src: "/images/home/seahorse/seahorse-small-v1.webp", w: 220, h: 385 };
const FPS = 16;
const IDLE = { from: 0, count: 28 };
/** Replaces idle frames 17 to 20 when it blinks. */
const BLINK = { from: 28, count: 4, at: 17 };
const HELLO = { from: 32, count: 30 };
const SWIM = { from: 68, count: 16 };
/** Turning frames by angle, from facing the visitor to swimming. */
const smooth = (t: number) => t * t * (3 - 2 * t);
const TURN: [angle: number, frame: number][] = [
    [0, 87],
    [7, 86],
    [15, 85],
    [22, 84],
    [30, IDLE.from],
    ...[1, 2, 3, 4, 5, 6].map((k): [number, number] => [30 + 30 * smooth(k / 7), 61 + k]),
    [60, SWIM.from],
];
const REST_ANGLE = 30;
const SWIM_ANGLE = 60;
/** Degrees per second. */
const TURN_SPEED = 150;
/** The canvas's CSS height; transforms scale it to each perch. */
const BASE_H = 280;
const RATIO = SHEET.w / SHEET.h;
const BLEND_MS = 110;
const HELLO_EVERY_MS = 9000;
/** This long after the last scroll, it heads for the nearest perch. */
const SETTLE_MS = 450;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function turnFrame(angle: number) {
    let best = TURN[0];
    for (const t of TURN) if (Math.abs(t[0] - angle) < Math.abs(best[0] - angle)) best = t;
    return best[1];
}

function loadImage(src: string) {
    return new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });
}

/**
 * The seahorse mascot keeps the visitor company down the page: while the page
 * scrolls it swims from one side to the other between the sections, and when
 * the scroll rests it goes to a free spot in the section, turns to the
 * visitor, waves hello, then floats there. It waves again when pointed at.
 * Purely decorative; it sits under the sections' content, and its images
 * load only when the gallery comes near.
 */
export function SeahorseMascot({ stageRef }: SeahorseMascotProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const bandRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const stage = stageRef.current;
        const canvas = canvasRef.current;
        const band = bandRef.current;
        const ctx = canvas?.getContext("2d");
        if (!stage || !canvas || !band || !ctx) return;

        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const sheet = window.innerWidth < 720 ? SHEET_SMALL : SHEET;
        canvas.width = sheet.w;
        canvas.height = sheet.h;

        let image: HTMLImageElement | null = null;
        let perches: Perch[] = [];
        let route: Waypoint[] = [];
        let at = -1; // the perch it is on, or swimming to
        let greeted = -1; // the last perch it waved from
        let line = 0; // how far down the route it is, following the screen's middle
        let lastTop = 0;
        let lastScroll = 0;

        // Where it is, with its speed, in stage pixels.
        let x = 0;
        let y = 0;
        let h = 0;
        let vx = 0;
        let vy = 0;
        let vh = 0;
        let angle = 0; // signed: negative faces left
        let lean = 0;

        let clip: "turn" | "swim" | "idle" | "hello" = "turn";
        let clipStart = 0;
        let greet = false; // asked to wave
        let lastHello = 0;
        let shown = -1;
        let previous = -1;
        let blendStart = 0;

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
            const next: Perch[] = [];
            // Its feet at `bottom`: the drawing leaves 4% of the cell empty under the tail.
            const stand = (cx: number, bottom: number, height: number, face: 1 | -1) =>
                next.push({ x: cx, y: bottom - height * 0.46, h: height, face });

            // Behind the photos' top edge, beside the gallery's heading.
            const galleryH = phone ? 175 : 235;
            stand(photos.r - galleryH * RATIO * 0.5, photos.y + galleryH * 0.07, galleryH, -1);

            // Between the reach picker and the map, or beside the picker on phones.
            const beside = map.y < tabs.b;
            const room = (beside ? map.x : W) - tabs.r;
            if (room > 70) {
                const reachH = Math.min(beside ? 310 : 185, (room / RATIO) * 1.1);
                const bottom = beside ? map.y + map.h * 0.5 + reachH / 2 : reachName.b;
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
                    // Beside the heading when it fits, else above its end, under the cards.
                    const free = titleBox.r - textRight(title);
                    const fits = free > 80;
                    const howH = Math.min(fits ? 155 : 130, fits ? free / RATIO : Infinity);
                    stand(titleBox.r - howH * RATIO * 0.5, fits ? leadBox.y + 4 : titleBox.y, howH, -1);
                } else {
                    // Above the fourth step, whose words sit below the line.
                    const howH = Math.min(290, (steps.y - howBox.y) * 1.3);
                    const free = Math.max(textRight(title), textRight(lead)) + howH * RATIO * 0.5;
                    stand(Math.max(free, steps.x + steps.w * 0.7), steps.y + 40, howH, -1);
                }
            }

            const moved = perches.length !== next.length;
            perches = next;
            if (moved) at = -1;

            // Its way down: from each perch it crosses the page and back in the
            // space between two sections, then swims on to the next perch.
            const seams = [photos.b, map.b, cards.b, howBox.b - 120].map((b) => b + 60);
            const sweep = Math.min(260, window.innerHeight * 0.28);
            const middle = W / 2;
            route = [];
            const add = (p: Perch, at: number) => {
                const before = route[route.length - 1]?.line ?? -Infinity;
                route.push({ ...p, line: Math.max(before + 1, at) });
            };
            next.forEach((p, i) => {
                const until = next[i + 1]?.y ?? Infinity;
                // It rests on the perch for a little of the scroll.
                add(p, p.y - 50);
                add(p, p.y + 50);
                for (const y of seams.filter((v) => v > p.y && v < until)) {
                    const edge = p.h * RATIO * 0.5;
                    const near = p.x > middle ? W - edge : edge;
                    const h = p.h * 0.9;
                    add({ x: near, y, h, face: 1 }, Math.max(p.y + 60, y - sweep));
                    // after the last section it swims right off the page
                    const last = i === next.length - 1;
                    const far = W - near + (last ? (p.x > middle ? -3 : 3) * edge : 0);
                    add({ x: far, y, h, face: 1 }, Math.min(until - 60, y + sweep));
                }
            });
        };

        const paint = (now: number, frame: number) => {
            if (!image) return;
            if (frame !== shown) {
                // Neighbouring frames of one clip follow on; a jump between clips is blended.
                previous = -1;
                if (shown >= 0 && clipStart === now) {
                    previous = shown;
                    blendStart = now;
                }
                shown = frame;
            } else if (previous < 0) return;
            const cell = (k: number) =>
                ctx.drawImage(image!, (k % COLS) * sheet.w, Math.floor(k / COLS) * sheet.h, sheet.w, sheet.h, 0, 0, sheet.w, sheet.h);
            ctx.clearRect(0, 0, sheet.w, sheet.h);
            const mix = previous < 0 ? 1 : (now - blendStart) / BLEND_MS;
            if (mix < 1) {
                cell(previous);
                ctx.globalAlpha = mix;
            } else previous = -1;
            cell(shown);
            ctx.globalAlpha = 1;
        };

        const place = (bob: number) => {
            const k = h / BASE_H;
            canvas.style.transform = `translate3d(${x.toFixed(2)}px, ${(y + bob).toFixed(2)}px, 0) rotate(${lean.toFixed(2)}deg) scale(${(angle < 0 ? -k : k).toFixed(4)}, ${k.toFixed(4)})`;
            canvas.style.visibility = "visible";
        };

        /** The point of its way for the current `line`. */
        const alongRoute = (): Perch => {
            const i = route.findIndex((w) => w.line >= line);
            if (i === 0) return route[0];
            if (i < 0) return route[route.length - 1];
            const a = route[i - 1];
            const b = route[i];
            const t = (line - a.line) / (b.line - a.line);
            const mix = (u: number, v: number) => u + (v - u) * t;
            return { x: mix(a.x, b.x), y: mix(a.y, b.y), h: mix(a.h, b.h), face: b.face };
        };

        /** Where it wants to be: on its way while the page scrolls, on a perch at rest. */
        const choose = (now: number, dt: number): Perch | null => {
            if (!route.length) return null;
            const top = -stage.getBoundingClientRect().top;
            const view = window.innerHeight;
            if (Math.abs(top - lastTop) > 0.5) lastScroll = now;
            lastTop = top;
            const middle = top + view / 2;

            if (at < 0) {
                // First sight: it swims in from the side, once a perch is in view.
                const first = perches.findIndex((p) => Math.abs(p.y - middle) < view * 0.44);
                if (first < 0) return null;
                const p = perches[first];
                x = stage.clientWidth + p.h * RATIO;
                y = p.y - p.h * 0.4;
                h = p.h;
                angle = -SWIM_ANGLE;
                at = first;
                line = middle;
            }
            // It follows at its own pace, but never more than a screen behind.
            line += clamp((middle - line) * (1 - Math.exp(-dt * 5)), -1100 * dt, 1100 * dt);
            line = clamp(line, middle - view * 0.6, middle + view * 0.6);
            y = clamp(y, top - h, top + view + h);

            if (now - lastScroll < SETTLE_MS) {
                at = route.length; // on its way, on no perch
                return alongRoute();
            }
            const off = (p: Perch) => Math.abs(p.y - middle);
            let best = -1;
            perches.forEach((p, i) => {
                if (off(p) < view * 0.46 && (best < 0 || off(p) < off(perches[best]))) best = i;
            });
            at = best < 0 ? route.length : best;
            if (best >= 0) return perches[best];
            // No free spot in view: it waits off the page, never on top of the words.
            const p = alongRoute();
            const out = p.h * RATIO;
            return { ...p, x: x < stage.clientWidth / 2 ? -out : stage.clientWidth + out };
        };

        const setClip = (name: typeof clip, now: number) => {
            clip = name;
            clipStart = now;
        };

        let frame = 0;
        let visible = false;
        let last = 0;
        const tick = (now: number) => {
            frame = 0;
            const dt = last ? clamp((now - last) / 1000, 0, 0.05) : 0.016;
            last = now;
            const p = choose(now, dt);
            if (p) {
                // A critically damped spring, so a change of mind mid-swim stays
                // smooth. Sideways is slower than down, which curves the path.
                const spring = (pos: number, v: number, to: number, w: number) => {
                    const v2 = v + (w * w * (to - pos) - 2 * w * v) * dt;
                    return [pos + v2 * dt, v2];
                };
                [x, vx] = spring(x, vx, p.x, 3);
                [y, vy] = spring(y, vy, p.y, 3.6);
                [h, vh] = spring(h, vh, p.h, 3);

                const speed = Math.hypot(vx, vy);
                const swimming = speed > (clip === "swim" ? 60 : 130);
                const facing = swimming && Math.abs(vx) > 50 ? Math.sign(vx) : swimming ? Math.sign(angle) || 1 : p.face;
                const want = facing * (swimming ? SWIM_ANGLE : REST_ANGLE);
                const leanTo = clamp(vx / 40, -16, 16);
                lean += (leanTo - lean) * (1 - Math.exp(-dt * 6));

                let show: number;
                if (Math.abs(want - angle) > 0.5) {
                    if (clip !== "turn") setClip("turn", now);
                    angle += clamp(want - angle, -TURN_SPEED * dt, TURN_SPEED * dt);
                    show = turnFrame(Math.abs(angle));
                } else {
                    angle = want;
                    if (swimming) {
                        if (clip !== "swim") setClip("swim", now);
                    } else if (clip !== "hello" && perches[at] && (greet || greeted !== at || now - lastHello > HELLO_EVERY_MS)) {
                        setClip("hello", now);
                        greet = false;
                        greeted = at;
                        lastHello = now;
                    } else if (clip === "turn" || clip === "swim") setClip("idle", now);
                    let n = Math.floor(((now - clipStart) / 1000) * FPS);
                    if (clip === "hello" && n >= HELLO.count) {
                        setClip("idle", now);
                        n = 0;
                    }
                    if (clip === "swim") show = SWIM.from + (n % SWIM.count);
                    else if (clip === "hello") show = HELLO.from + n;
                    else {
                        const k = n % IDLE.count;
                        const blinks = Math.floor(n / IDLE.count) % 2 === 0 && k >= BLINK.at && k < BLINK.at + BLINK.count;
                        show = blinks ? BLINK.from + k - BLINK.at : IDLE.from + k;
                    }
                }
                paint(now, show);
                place(Math.sin(now / 620) * h * 0.016);
            }
            if (visible) frame = requestAnimationFrame(tick);
        };

        const run = () => {
            if (!image) return;
            if (still) {
                // Reduced motion: it simply sits at its last spot.
                const p = perches[perches.length - 1];
                if (!p) return;
                ({ x, y, h } = p);
                angle = p.face * REST_ANGLE;
                paint(0, IDLE.from);
                place(0);
            } else if (visible && !frame) {
                last = 0;
                frame = requestAnimationFrame(tick);
            }
        };

        // Point at it (or tap it) and it waves. It takes no clicks itself, so
        // nothing on the page is ever blocked by it.
        const point = (e: PointerEvent) => {
            if (!perches[at] || clip !== "idle") return;
            const s = stage.getBoundingClientRect();
            const dx = (e.clientX - s.left - x) / (h * RATIO * 0.4);
            const dy = (e.clientY - s.top - y) / (h * 0.48);
            if (dx * dx + dy * dy < 1 && performance.now() - lastHello > 2600) greet = true;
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

        // Fetch the renders only once the gallery is getting close.
        let cancelled = false;
        const near = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) return;
                near.disconnect();
                loadImage(sheet.src)
                    .then((img) => {
                        // Only slice a sheet laid out the way we expect.
                        if (cancelled || img.naturalWidth !== COLS * sheet.w || img.naturalHeight !== ROWS * sheet.h) return;
                        image = img;
                        run();
                    })
                    .catch(() => {
                        /* decorative: without its renders it simply stays away */
                    });
            },
            { rootMargin: "800px 0px" },
        );

        layout();
        const ro = new ResizeObserver(() => {
            layout();
            if (still) run();
        });
        ro.observe(stage);
        io.observe(stage);
        near.observe(stage);
        if (!still) {
            stage.addEventListener("pointermove", point, { passive: true });
            stage.addEventListener("pointerdown", point, { passive: true });
        }
        return () => {
            cancelled = true;
            ro.disconnect();
            io.disconnect();
            near.disconnect();
            stage.removeEventListener("pointermove", point);
            stage.removeEventListener("pointerdown", point);
            if (frame) cancelAnimationFrame(frame);
        };
    }, [stageRef]);

    return (
        <>
            <div ref={bandRef} className={classes.band} aria-hidden="true" />
            <div className={classes.water} aria-hidden="true">
                <canvas ref={canvasRef} className={classes.seahorse} />
            </div>
        </>
    );
}
