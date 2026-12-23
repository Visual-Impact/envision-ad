"use client";

import { useEffect, useRef, type RefObject } from "react";
import classes from "./LeviathanTrail.module.css";

interface LeviathanTrailProps {
    /** The section the creature swims through (positioned, it hosts the canvas). */
    sectionRef: RefObject<HTMLElement | null>;
    /** The card grid it swims behind; the route is laid out around it. */
    bentoRef: RefObject<HTMLElement | null>;
}

type Pt = [number, number];

/*
 * The creature is rendered in Blender (Cycles) as sprite sheets: the head and
 * three body pieces (plain plate, crystal-spined plate, crystal tail fin),
 * each from ANGLES headings with the studio lights fixed, so the light stays
 * put whichever way it swims. Each frame we pick the nearest heading and
 * rotate by the few degrees left over.
 */
const ANGLES = 24;
const HEAD = { src: "/images/home/leviathan/head.webp", cell: 256, cols: 6, units: 4.6 };
const BODY = { src: "/images/home/leviathan/body.webp", cell: 128, cols: 12, units: 3.4 };
const PIECE = { plain: 0, spike: 1, tail: 2 } as const;

/** Px per model unit at scale 1 (the body is about one unit thick). */
const UNIT = 40;
/** Head centre sits this far behind the snout tip, in units. */
const HEAD_BACK = 1.55;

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

/**
 * A crystal-crowned leviathan that swims behind the "included" cards while
 * the section is in view: in from the left above the first card, down behind
 * the grid, out past the right edge, back across, then down and away into the
 * next section. The route is rebuilt from the real card positions. Purely
 * decorative; its sprites load only when the section comes near.
 */
export function LeviathanTrail({ sectionRef, bentoRef }: LeviathanTrailProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const routeRef = useRef<SVGPathElement>(null);

    useEffect(() => {
        const section = sectionRef.current;
        const bento = bentoRef.current;
        const canvas = canvasRef.current;
        const route = routeRef.current;
        if (!section || !bento || !canvas || !route) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        let head: HTMLImageElement | null = null;
        let body: HTMLImageElement | null = null;

        // The route sampled every STEP px, so a frame needs no SVG queries.
        const STEP = 2;
        let xs = new Float32Array(0);
        let ys = new Float32Array(0);
        let total = 1;
        let bodyLen = 1;
        let scale = 1;
        let width = 0;
        let height = 0;
        let current = 0;
        let frame = 0;

        const pointAt = (d: number): Pt => {
            const f = Math.max(0, Math.min(xs.length - 1, d / STEP));
            const i = Math.floor(f);
            const j = Math.min(xs.length - 1, i + 1);
            const t = f - i;
            return [xs[i] + (xs[j] - xs[i]) * t, ys[i] + (ys[j] - ys[i]) * t];
        };
        // Heading at a distance, in radians with y pointing up (as rendered).
        const headingAt = (d: number) => {
            const a = pointAt(d - 6);
            const b = pointAt(d + 6);
            return Math.atan2(a[1] - b[1], b[0] - a[0]);
        };

        const layout = () => {
            const s = section.getBoundingClientRect();
            const b = bento.getBoundingClientRect();
            const x = b.left - s.left;
            const y = b.top - s.top;
            const w = b.width;
            const h = b.height;
            const W = s.width;
            const H = s.height;
            scale = Math.min(1, Math.max(0.6, w / 1300));
            const marginR = Math.max(24, W - (x + w));

            // Stay clear of the next section's heading and lead: cross the
            // seam above them, then dive into that section only past their
            // right edge, where it is empty.
            const nextTitle = section.nextElementSibling?.querySelector("h2");
            const tr = nextTitle?.getBoundingClientRect();
            const leadR = (nextTitle?.nextElementSibling as HTMLElement | null)?.getBoundingClientRect();
            // The head is about 1.4 units tall with its jaw open.
            const limit = tr ? tr.top - s.top - UNIT * 1.4 * scale - 16 : H + 80;
            const clearX = Math.max(tr ? tr.right - s.left : 0, leadR ? leadR.right - s.left : 0) + 70;
            const lowBot = Math.min(H + 10, limit);
            const lowTop = Math.min(y + h + 14, lowBot - 12);
            const band = lowBot - lowTop;
            const deep = tr ? Math.max(lowBot + 40, tr.bottom - s.top + 10) : lowBot + 60;

            const fx = (f: number) => x + f * w;
            const fy = (f: number) => y + f * h;
            const pts: Pt[] = [
                [-140, fy(0.08)],
                [fx(0.01), fy(-0.05)],
                [fx(0.2), fy(0.3)],
                [fx(0.34), fy(0.68)],
                [fx(0.6), fy(0.84)],
                [fx(0.86), fy(0.68)],
                [x + w + marginR * 0.55, fy(0.2)],
                [fx(0.62), fy(0.62)],
                [fx(0.22), fy(0.95)],
                [fx(0.07), lowTop + band * 0.5],
                [fx(0.18), lowBot],
                [Math.max(fx(0.4), clearX - 40), lowBot],
                [Math.max(fx(0.62), clearX + 120), deep],
                [W + 220, deep + 20],
            ];
            route.setAttribute("d", smoothPath(pts));
            total = route.getTotalLength();
            const n = Math.ceil(total / STEP) + 1;
            xs = new Float32Array(n);
            ys = new Float32Array(n);
            for (let i = 0; i < n; i++) {
                const p = route.getPointAtLength(Math.min(total, i * STEP));
                xs[i] = p.x;
                ys[i] = p.y;
            }
            bodyLen = Math.min(total * 0.3, 760 * scale);

            width = W;
            height = deep + 120;
            const dpr = Math.min(2, window.devicePixelRatio || 1);
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.imageSmoothingQuality = "high";
            draw();
        };

        /** Draws one rendered frame centred at (cx, cy), facing `theta`. */
        const sprite = (
            img: HTMLImageElement,
            sheet: typeof HEAD,
            row: number,
            cx: number,
            cy: number,
            theta: number,
            size: number,
        ) => {
            const f = ((theta + Math.PI) / (2 * Math.PI)) * ANGLES;
            const i = ((Math.round(f) % ANGLES) + ANGLES) % ANGLES;
            const rest = theta - (-Math.PI + (2 * Math.PI * i) / ANGLES);
            const k = row * ANGLES + i;
            const sx = (k % sheet.cols) * sheet.cell;
            const sy = Math.floor(k / sheet.cols) * sheet.cell;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(-Math.atan2(Math.sin(rest), Math.cos(rest)));
            ctx.drawImage(img, sx, sy, sheet.cell, sheet.cell, -size / 2, -size / 2, size, size);
            ctx.restore();
        };

        const draw = () => {
            ctx.clearRect(0, 0, width, height);
            const on = current > 0.001 && current < 0.999 && !!head && !!body;
            canvas.toggleAttribute("data-on", on);
            if (!on || !head || !body) return;

            const U = UNIT * scale;
            // Snout distance along the route; it runs one body length past the
            // end so the tail clears the screen too.
            const tip = current * (total + bodyLen + 3 * U);
            const headAt = tip - HEAD_BACK * U;

            // Plates from the neck back, overlapping, tapering to the fin.
            // Collected head-first, painted tail-first so nearer plates cover.
            const plates: [number, number, number][] = [];
            let d = headAt - 1.5 * U;
            let n = 0;
            while (d > headAt - bodyLen) {
                const f = (headAt - d) / bodyLen;
                const k = 1.08 - 0.78 * f ** 1.2;
                const piece = f < 0.75 && n % 3 === 0 ? PIECE.spike : PIECE.plain;
                plates.push([d, k, piece]);
                d -= 0.95 * U * k;
                n++;
            }
            plates.push([d + 0.2 * U, 0.32, PIECE.tail]);

            for (let i = plates.length - 1; i >= 0; i--) {
                const [pd, k, piece] = plates[i];
                if (pd < -2 * U || pd > total + 2 * U) continue;
                const [px, py] = pointAt(pd);
                sprite(body, BODY, piece, px, py, headingAt(pd), BODY.units * U * k);
            }
            if (headAt > -3 * U && headAt < total + 3 * U) {
                const [hx, hy] = pointAt(headAt);
                sprite(head, HEAD, 0, hx, hy, headingAt(headAt), HEAD.units * U);
            }
        };

        // One swim takes SWIM ms, eased in and out like a creature gliding;
        // while the section stays in view it comes round again after REST ms.
        const SWIM = 10000;
        const REST = 3500;
        let start = 0;
        let visible = false;

        const tick = (now: number) => {
            frame = 0;
            if (!start) start = now;
            let t = (now - start) / SWIM;
            if (t >= 1 + REST / SWIM) {
                start = now;
                t = 0;
            }
            const k = Math.min(1, t);
            current = 0.5 - Math.cos(Math.PI * k) / 2;
            draw();
            if (visible) frame = requestAnimationFrame(tick);
        };

        const run = () => {
            if (visible && !frame && head && body) {
                start = 0;
                frame = requestAnimationFrame(tick);
            }
        };

        const io = new IntersectionObserver(
            ([entry]) => {
                visible = entry.isIntersecting;
                if (visible) run();
                else {
                    if (frame) cancelAnimationFrame(frame);
                    frame = 0;
                    current = 0;
                    draw();
                }
            },
            { threshold: 0.45 },
        );

        // Fetch the sprite sheets only once the section is getting close.
        let cancelled = false;
        const near = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) return;
                near.disconnect();
                Promise.all([loadImage(HEAD.src), loadImage(BODY.src)])
                    .then(([h, b]) => {
                        if (cancelled) return;
                        head = h;
                        body = b;
                        run();
                    })
                    .catch(() => {
                        /* decorative: without its sprites it simply stays away */
                    });
            },
            { rootMargin: "600px 0px" },
        );

        layout();
        const ro = new ResizeObserver(layout);
        ro.observe(section);
        io.observe(section);
        near.observe(section);
        return () => {
            cancelled = true;
            ro.disconnect();
            io.disconnect();
            near.disconnect();
            if (frame) cancelAnimationFrame(frame);
        };
    }, [sectionRef, bentoRef]);

    return (
        <>
            {/* Route used only for measuring; never painted. */}
            <svg className={classes.route} aria-hidden="true" focusable="false">
                <path ref={routeRef} />
            </svg>
            <canvas ref={canvasRef} className={classes.trail} aria-hidden="true" />
        </>
    );
}
