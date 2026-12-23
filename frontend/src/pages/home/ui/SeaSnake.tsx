"use client";

import { useEffect, useRef, type RefObject } from "react";
import classes from "./SeaSnake.module.css";

interface SeaSnakeProps {
    /** Wraps the sections it swims through, from the gallery to "how it works". */
    stageRef: RefObject<HTMLElement | null>;
}

type Pt = [number, number];

/*
 * An ocean sea snake rendered in Blender (Cycles). The head sheet holds the
 * head from ANGLES headings with the studio lights fixed, then TURN frames of
 * it turning from heading right to look at the visitor, then the same last
 * frame with its tongue out. The body is a seamless tube stamped from
 * rendered spheres of the same skin: a blue-to-purple gradient, plain and
 * with a deep navy band.
 */
const ANGLES = 24;
const TURN = 8;
const HEAD = { src: "/images/home/sea-snake/head.webp", cell: 288, cols: 8, units: 3.4 };
const BALL = { src: "/images/home/sea-snake/body.webp", cell: 96, cols: 12, fill: 0.909 };
const STEPS = 12;

/** Smooth path through points (Catmull-Rom turned into cubic Béziers). */
function smoothPath(p: Pt[]): string {
    let d = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
    for (let i = 0; i < p.length - 1; i++) {
        const p0 = p[i - 1] ?? p[i];
        const p1 = p[i];
        const p2 = p[i + 1];
        const p3 = p[i + 2] ?? p2;
        const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
        const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
        d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    return d;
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

const smooth = (t: number) => {
    const x = Math.max(0, Math.min(1, t));
    return x * x * (3 - 2 * x);
};

/**
 * A sea snake that swims down the page with the scroll: it appears under
 * the display gallery, winds behind the map and the subscription cards, and
 * comes to rest in the empty corner of "how it works", where it turns to look
 * at the visitor. Purely decorative; it sits under the sections' content, and
 * its sprites load only when the gallery comes near.
 */
export function SeaSnake({ stageRef }: SeaSnakeProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const routeRef = useRef<SVGPathElement>(null);

    useEffect(() => {
        const stage = stageRef.current;
        const canvas = canvasRef.current;
        const route = routeRef.current;
        if (!stage || !canvas || !route) return;
        // With reduced motion the canvas only paints the stage's tinted bands.
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        let head: HTMLImageElement | null = null;
        let ball: HTMLImageElement | null = null;

        // The shadow under the body, drawn once.
        const shadow = document.createElement("canvas");
        shadow.width = shadow.height = 64;
        const sctx = shadow.getContext("2d")!;
        const g = sctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, "rgba(30, 27, 75, 0.11)");
        g.addColorStop(0.55, "rgba(30, 27, 75, 0.05)");
        g.addColorStop(1, "rgba(30, 27, 75, 0)");
        sctx.fillStyle = g;
        sctx.fillRect(0, 0, 64, 64);

        // The route sampled every STEP px, with the lowest point reached so
        // far, so the scroll can be turned into a distance along it.
        const STEP = 2;
        let xs = new Float32Array(0);
        let ys = new Float32Array(0);
        let reach = new Float32Array(0);
        let total = 1;
        let D = 56; // body thickness, px
        let bodyLen = 1;
        let width = 0;
        let height = 0;
        let stageTop = 0;
        // Tinted section backgrounds the canvas paints: [top, height, colour].
        let bands: [number, number, string][] = [];

        const pointAt = (d: number): Pt => {
            const f = Math.max(0, Math.min(xs.length - 1, d / STEP));
            const i = Math.floor(f);
            const j = Math.min(xs.length - 1, i + 1);
            const t = f - i;
            return [xs[i] + (xs[j] - xs[i]) * t, ys[i] + (ys[j] - ys[i]) * t];
        };
        /** Unit tangent at a distance (y down). */
        const tangentAt = (d: number): Pt => {
            const a = pointAt(d - 4);
            const b = pointAt(d + 4);
            const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
            return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
        };

        const layout = () => {
            const s = stage.getBoundingClientRect();
            stageTop = s.top + window.scrollY;
            const W = s.width;
            const rel = (el: Element | null | undefined) => {
                const r = el?.getBoundingClientRect();
                return r ? { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height, b: r.bottom - s.top, r: r.right - s.left } : null;
            };
            const [gEl, rEl, iEl, tEl] = Array.from(stage.querySelectorAll(":scope > section"));
            const G = rel(gEl);
            const R = rel(rEl);
            const I = rel(iEl);
            const T = rel(tEl);
            const cards = rel(iEl?.querySelector("[data-snake='cards']"));
            const tTitle = rel(tEl?.querySelector("h2"));
                        if (!G || !R || !I || !T || !cards || !tTitle) return;
            const tint = getComputedStyle(stage).getPropertyValue("--mantine-color-gray-0").trim() || "#f8f9fa";
            bands = [[I.y, I.h, tint]];
            const photos = Array.from(gEl.querySelectorAll("img")).map((img) => img.getBoundingClientRect().bottom - s.top);
            const gTrack = photos.length ? Math.max(...photos) : G.y + G.h * 0.8;

            const phone = W < 720;
            D = phone ? 34 : Math.min(60, Math.max(40, W / 26));

            // Where it comes to rest: the empty space right of the heading,
            // above the steps.
            // Headings and leads are full-width blocks: measure their text.
            const inkRight = (el: Element | null | undefined) => {
                if (!el) return 0;
                const range = document.createRange();
                range.selectNodeContents(el);
                return range.getBoundingClientRect().right - s.left;
            };
            const tH2 = tEl.querySelector("h2");
            const textRight = Math.max(inkRight(tH2), inkRight(tH2?.nextElementSibling));
            const restY = phone ? tTitle.y - D * 1.35 : tTitle.y + tTitle.h * 0.55;
            const restX = phone ? W * 0.66 : Math.min(W - D * 2.5, Math.max(textRight + D * 5, W * 0.76));

            const fx = (f: number) => cards.x + f * cards.w;
            const fy = (f: number) => cards.y + f * cards.h;
            const rTitle = rel(rEl.querySelector("h2"));
            const map = rel(rEl.querySelector("[data-snake='map']"));
            const iTitle = rel(iEl.querySelector("h2"));
            // The page margins either side of the content are its corridors
            // between sections, so it crosses no text.
            const left = Math.max(D * 0.7, cards.x / 2);
            const right = W - Math.max(D * 0.7, (W - cards.r) / 2);
            const gap = (gTrack + (rTitle?.y ?? R.y + 80)) / 2;
            const tMid = tTitle.y + tTitle.h * 0.5;
            const mapY = map?.y ?? R.y + R.h * 0.3;
            const mapH = map?.h ?? R.h * 0.6;
            const pts: Pt[] = phone
                ? [
                      [-D * 4, gap],
                      [W * 0.5, gap + D * 0.2],
                      [right, gap + D * 1.4],
                      [right, (map?.y ?? R.y + R.h * 0.4) + D],
                      [W * 0.5, (map ? map.y + map.h * 0.5 : R.y + R.h * 0.6)],
                      [left, R.b - D],
                      [left, (iTitle?.b ?? I.y + 100) + D * 0.6],
                      [fx(0.6), fy(0.35)],
                      [right, fy(0.8)],
                      [W * 0.18, I.b - D * 0.1],
                      [restX - D * 2, restY + D * 0.15],
                      [restX, restY],
                  ]
                : [
                      [-D * 5, gap],
                      [W * 0.45, gap + D * 0.1],
                      [W + D * 2, gap + D * 1.6],
                      [W + D * 2, mapY + mapH * 0.3],
                      [W * 0.62, mapY + mapH * 0.55],
                      [W * 0.24, mapY + mapH - D * 0.9],
                      [-D * 2, R.b + D * 0.2],
                      [-D * 2, (iTitle?.b ?? I.y + 120) + D * 0.6],
                      [fx(0.3), fy(0.42)],
                      [fx(0.75), fy(0.56)],
                      [fx(0.45), I.b - D * 0.1],
                      [Math.max(textRight + D * 1.5, W * 0.55), tMid + D * 0.8],
                      [restX - D * 2, restY + D * 0.1],
                      [restX, restY],
                  ];
            route.setAttribute("d", smoothPath(pts));
            total = route.getTotalLength();
            const n = Math.ceil(total / STEP) + 1;
            xs = new Float32Array(n);
            ys = new Float32Array(n);
            reach = new Float32Array(n);
            let low = -Infinity;
            for (let i = 0; i < n; i++) {
                const p = route.getPointAtLength(Math.min(total, i * STEP));
                xs[i] = p.x;
                ys[i] = p.y;
                low = Math.max(low, p.y);
                reach[i] = low;
            }
            bodyLen = D * (phone ? 20 : 24);

            width = W;
            height = s.height;
            const dpr = Math.min(2, window.devicePixelRatio || 1);
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.imageSmoothingQuality = "high";
            draw(performance.now());
        };

        /** Head distance the current scroll asks for. */
        const target = () => {
            const line = window.scrollY + window.innerHeight * 0.62 - stageTop;
            // Binary search the first sample whose lowest point is past the line.
            let lo = 0;
            let hi = reach.length - 1;
            if (reach[hi] <= line) return total;
            while (lo < hi) {
                const mid = (lo + hi) >> 1;
                if (reach[mid] > line) hi = mid;
                else lo = mid + 1;
            }
            return lo * STEP;
        };

        const headFrame = (k: number, cx: number, cy: number, rot: number, grow = 1) => {
            if (!head) return;
            const size = HEAD.units * D * 1.12 * grow;
            const sx = (k % HEAD.cols) * HEAD.cell;
            const sy = Math.floor(k / HEAD.cols) * HEAD.cell;
            ctx.save();
            ctx.translate(cx, cy);
            if (rot) ctx.rotate(rot);
            ctx.drawImage(head, sx, sy, HEAD.cell, HEAD.cell, -size / 2, -size / 2, size, size);
            ctx.restore();
        };

        let current = 0;
        let turn = 0; // 0 crawling .. 1 looking at the visitor
        let tongueAt = 0;

        const draw = (now: number) => {
            ctx.clearRect(0, 0, width, height);
            for (const [y, h, colour] of bands) {
                ctx.fillStyle = colour;
                ctx.fillRect(0, y, width, h);
            }
            if (!head || !ball) return;
            const headAt = current;
            if (headAt <= 0) return;

            // Body stamps from the neck back to the tail tip, with a slow
            // swimming wave that grows toward the tail.
            const stamps: [number, number, number, number, number][] = [];
            let d = headAt - D * 0.9;
            while (d > headAt - bodyLen && d > -D) {
                const f = (headAt - d) / bodyLen;
                const k = 1.02 - 0.9 * smooth((f - 0.42) / 0.58) + 0.04 * Math.sin(f * Math.PI);
                const [px, py] = pointAt(d);
                const [tx, ty] = tangentAt(d);
                const wave = Math.sin((headAt - d) / (D * 3.2) - now / 700) * D * 0.22 * smooth(f / 0.35);
                const band = (headAt - d) / (D * 2.4) % 1 < 0.3 && f > 0.06 ? 1 : 0;
                const step = Math.min(STEPS - 1, Math.round(f * (STEPS - 1)));
                stamps.push([px - ty * wave, py + tx * wave, k, band, step]);
                d -= Math.max(1.2, D * 0.03);
            }
            // Shadows first, then the body tail-first so nearer stamps cover.
            for (let i = stamps.length - 1; i >= 0; i -= 2) {
                const [x, y, k] = stamps[i];
                const s = D * k * 1.5;
                ctx.drawImage(shadow, x - s / 2 + D * 0.12, y - s / 2 + D * 0.3, s, s);
            }
            for (let i = stamps.length - 1; i >= 0; i--) {
                const [x, y, k, band, step] = stamps[i];
                const s = (D * k) / BALL.fill;
                const idx = band * STEPS + step;
                ctx.drawImage(ball, (idx % BALL.cols) * BALL.cell, Math.floor(idx / BALL.cols) * BALL.cell, BALL.cell, BALL.cell, x - s / 2, y - s / 2, s, s);
            }

            // Head: the nearest rendered heading, rotated by what is left over;
            // at rest it plays the turn toward the visitor, and now and then
            // flicks its tongue.
            const [hx, hy] = pointAt(headAt);
            if (turn > 0.01) {
                const k = Math.min(TURN - 1, Math.round(turn * (TURN - 1)));
                const flick = k === TURN - 1 && now > tongueAt && now < tongueAt + 380;
                // It rears up toward the visitor, so it looks a little bigger.
                headFrame(flick ? ANGLES + TURN : ANGLES + k, hx, hy - turn * D * 0.3, 0, 1 + 0.45 * turn);
                return;
            }
            const [tx, ty] = tangentAt(headAt);
            const theta = Math.atan2(-ty, tx);
            const f = ((theta + Math.PI) / (2 * Math.PI)) * ANGLES;
            const i = ((Math.round(f) % ANGLES) + ANGLES) % ANGLES;
            const rest = theta - (-Math.PI + (2 * Math.PI * i) / ANGLES);
            headFrame(i, hx, hy, -Math.atan2(Math.sin(rest), Math.cos(rest)));
        };

        let frame = 0;
        let visible = false;
        let last = 0;
        const tick = (now: number) => {
            frame = 0;
            const dt = last ? Math.min(64, now - last) : 16;
            last = now;
            const goal = target();
            current += (goal - current) * (1 - Math.exp(-dt / 220));
            const atRest = total - current < D * 0.6;
            turn = Math.max(0, Math.min(1, turn + (atRest ? dt : -dt * 2) / 650));
            if (turn < 1) tongueAt = now + 900;
            else if (now > tongueAt + 4200) tongueAt = now;
            draw(now);
            if (visible) frame = requestAnimationFrame(tick);
        };
        const run = () => {
            if (visible && !frame && head && ball) {
                last = 0;
                frame = requestAnimationFrame(tick);
            }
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

        // Fetch the sprite sheets only once the gallery is getting close.
        let cancelled = false;
        const near = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) return;
                near.disconnect();
                Promise.all([loadImage(HEAD.src), loadImage(BALL.src)])
                    .then(([h, b]) => {
                        if (cancelled) return;
                        head = h;
                        ball = b;
                        current = target();
                        run();
                    })
                    .catch(() => {
                        /* decorative: without its sprites it simply stays away */
                    });
            },
            { rootMargin: "800px 0px" },
        );

        layout();
        const ro = new ResizeObserver(layout);
        ro.observe(stage);
        io.observe(stage);
        if (!still) near.observe(stage);
        return () => {
            cancelled = true;
            ro.disconnect();
            io.disconnect();
            near.disconnect();
            if (frame) cancelAnimationFrame(frame);
        };
    }, [stageRef]);

    return (
        <>
            {/* Route used only for measuring; never painted. */}
            <svg className={classes.route} aria-hidden="true" focusable="false">
                <path ref={routeRef} />
            </svg>
            <canvas ref={canvasRef} className={classes.canvas} aria-hidden="true" />
        </>
    );
}
