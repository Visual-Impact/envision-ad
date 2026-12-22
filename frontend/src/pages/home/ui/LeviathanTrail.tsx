"use client";

import { useEffect, useId, useRef, type RefObject } from "react";
import classes from "./LeviathanTrail.module.css";

interface LeviathanTrailProps {
    /** The section the creature swims through (positioned, it hosts the SVG). */
    sectionRef: RefObject<HTMLElement | null>;
    /** The card grid it swims behind; the route is laid out around it. */
    bentoRef: RefObject<HTMLElement | null>;
}

type Pt = [number, number];

/* Body layers, widest first: each is a dash of the same path whose leading
   edge sits at the head, so shorter wide layers over longer thin ones give a
   tapered body. [width, share of the body length] */
const BODY: [number, number][] = [
    [30, 0.22],
    [28, 0.32],
    [26, 0.42],
    [23, 0.52],
    [20, 0.61],
    [17, 0.7],
    [13.5, 0.78],
    [10, 0.86],
    [6.5, 0.93],
    [3.5, 1],
];

/* Crown of crystal prisms behind the skull: [x, y, tilt°, length, width],
   in head units (head faces +x, tilt 0 points up, negative leans back). */
const CROWN: [number, number, number, number, number][] = [
    [14, -15, -12, 15, 6.5],
    [7, -16, -30, 22, 7.5],
    [0, -14, -47, 27, 8.5],
    [-6, -10, -63, 30, 9],
    [-10, -5, -80, 25, 8.5],
    [-11, 1, -98, 17, 7],
];

/** How many crystal spikes ride along the back. */
const SPINES = 12;

/** A crystal prism, base at the origin, pointing up (-y). */
function crystal(len: number, w: number) {
    const cap = w * 0.45;
    return {
        body: `M${-w / 2},0 L${-w / 2},${-len} L${-w / 4},${-len - cap} L${w / 4},${-len - cap} L${w / 2},${-len} L${w / 2},0 Z`,
        lit: `M${-w / 2},0 L${-w / 2},${-len} L${-w / 4},${-len - cap} L${-w / 10},${-len} L${-w / 10},0 Z`,
        crack: `M${w / 8},${-len * 0.25} L${w / 4},${-len * 0.45} L${w / 10},${-len * 0.62}`,
    };
}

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

/**
 * A leviathan that swims behind the "included" cards as the section scrolls
 * by: in from the left above the first card, down behind the grid, out past
 * the right edge, back across, then down and away into the next section.
 * The route is rebuilt from the real card positions, its progress follows
 * the scroll with a little inertia, and it is purely decorative.
 */
export function LeviathanTrail({ sectionRef, bentoRef }: LeviathanTrailProps) {
    const uid = useId().replace(/:/g, "");
    const svgRef = useRef<SVGSVGElement>(null);

    useEffect(() => {
        const section = sectionRef.current;
        const bento = bentoRef.current;
        const svg = svgRef.current;
        if (!section || !bento || !svg) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        const route = svg.querySelector<SVGPathElement>("[data-route]")!;
        const dashed = Array.from(svg.querySelectorAll<SVGPathElement>("[data-share]"));
        const head = svg.querySelector<SVGGElement>("[data-head]")!;
        const spines = Array.from(svg.querySelectorAll<SVGGElement>("[data-spine]"));

        // Body width at a share of its length, read off the tapered layers.
        const widthAt = (f: number) => (BODY.find(([, share]) => share >= f) ?? BODY[BODY.length - 1])[0];

        let total = 1;
        let bodyLen = 1;
        let scale = 1;
        let current = 0;
        let frame = 0;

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
            // The head is about 40px tall, so the run above the heading keeps
            // that much clear of it.
            const limit = tr ? tr.top - s.top - 40 * scale - 24 : H + 80;
            const clearX = Math.max(tr ? tr.right - s.left : 0, leadR ? leadR.right - s.left : 0) + 70;
            const lowBot = Math.min(H + 10, limit);
            const lowTop = Math.min(y + h + 14, lowBot - 12);
            const band = lowBot - lowTop;
            const deep = tr ? Math.max(lowBot + 40, tr.bottom - s.top + 10) : lowBot + 60;

            const fx = (f: number) => x + f * w;
            const fy = (f: number) => y + f * h;
            const pts: Pt[] = [
                [-90, fy(0.08)],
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
                [W + 160, deep + 20],
            ];

            svg.setAttribute("width", String(W));
            svg.setAttribute("height", String(deep + 80));
            svg.setAttribute("viewBox", `0 0 ${W} ${deep + 80}`);
            const d = smoothPath(pts);
            svg.querySelectorAll("[data-route], [data-share]").forEach((el) => el.setAttribute("d", d));

            total = route.getTotalLength();
            bodyLen = Math.min(total * 0.32, 1100 * scale);
            svg.style.setProperty("--s", String(scale));
            dashed.forEach((el) => {
                const share = Number(el.dataset.share);
                el.style.strokeDasharray = `${bodyLen * share} ${total + bodyLen * 2}`;
                const width = Number(el.dataset.width);
                if (width) el.style.strokeWidth = String(width * scale);
            });
            draw();
        };

        const draw = () => {
            // Head distance along the route; it runs one body length past the
            // end so the tail clears the screen too.
            const dist = current * (total + bodyLen);
            dashed.forEach((el) => {
                const len = bodyLen * Number(el.dataset.share);
                el.style.strokeDashoffset = String(len - dist);
            });
            const at = Math.min(dist, total);
            const p = route.getPointAtLength(at);
            const q = route.getPointAtLength(Math.max(0, at - 2));
            const angle = (Math.atan2(p.y - q.y, p.x - q.x) * 180) / Math.PI;
            head.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${angle.toFixed(1)}) scale(${(scale * 1.7).toFixed(3)})`);
            head.style.opacity = dist > 0 && dist < total ? "1" : "0";

            // Crystal spikes along the back: each rides a fixed distance
            // behind the head on the creature's left flank (its back), leaning
            // toward the tail, smaller toward the tail.
            spines.forEach((el, i) => {
                const off = 40 * scale + (i + 0.4) * ((bodyLen * 0.7) / SPINES);
                const d = dist - off;
                if (d <= 0 || d >= total) {
                    el.style.opacity = "0";
                    return;
                }
                const a = route.getPointAtLength(d);
                const b = route.getPointAtLength(Math.max(0, d - 2));
                const tx = a.x - b.x;
                const ty = a.y - b.y;
                const tl = Math.hypot(tx, ty) || 1;
                const nx = ty / tl;
                const ny = -tx / tl;
                const f = off / bodyLen;
                const half = (widthAt(f) * scale) / 2;
                const k = scale * (1.5 - f * 1.25);
                const deg = (Math.atan2(ny, nx) * 180) / Math.PI - 32 + 90;
                el.setAttribute(
                    "transform",
                    `translate(${(a.x + nx * half * 0.7).toFixed(1)} ${(a.y + ny * half * 0.7).toFixed(1)}) rotate(${deg.toFixed(1)}) scale(${k.toFixed(3)})`,
                );
                el.style.opacity = "1";
            });
            svg.toggleAttribute("data-on", current > 0.001 && current < 0.999);
        };

        // One swim takes SWIM ms, eased in and out like a creature gliding;
        // while the section stays in view it comes round again after REST ms.
        const SWIM = 9000;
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

        const io = new IntersectionObserver(
            ([entry]) => {
                visible = entry.isIntersecting;
                if (visible && !frame) {
                    start = 0;
                    frame = requestAnimationFrame(tick);
                } else if (!visible) {
                    if (frame) cancelAnimationFrame(frame);
                    frame = 0;
                    current = 0;
                    draw();
                }
            },
            { threshold: 0.45 },
        );

        layout();
        const ro = new ResizeObserver(layout);
        ro.observe(section);
        io.observe(section);
        return () => {
            ro.disconnect();
            io.disconnect();
            if (frame) cancelAnimationFrame(frame);
        };
    }, [sectionRef, bentoRef]);

    const grad = `lev-grad-${uid}`;
    const headGrad = `lev-head-${uid}`;
    const bodyMask = `lev-body-${uid}`;
    const bodyGrad = `lev-body-grad-${uid}`;
    const crystalGrad = `lev-crystal-${uid}`;
    const spineShape = crystal(24, 9);

    return (
        <svg ref={svgRef} className={classes.trail} aria-hidden="true" focusable="false">
            <defs>
                <linearGradient id={grad} gradientUnits="objectBoundingBox" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#0795ed" />
                    <stop offset="0.5" stopColor="#6d28d9" />
                    <stop offset="1" stopColor="#a855f7" />
                </linearGradient>
                <linearGradient id={bodyGrad} gradientUnits="objectBoundingBox" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#3730a3" />
                    <stop offset="0.5" stopColor="#1e1b4b" />
                    <stop offset="1" stopColor="#4c1d95" />
                </linearGradient>
                <linearGradient id={headGrad} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#6366f1" />
                    <stop offset="0.45" stopColor="#312e81" />
                    <stop offset="1" stopColor="#1e1b4b" />
                </linearGradient>
                <linearGradient id={crystalGrad} x1="0" y1="1" x2="0" y2="0">
                    <stop offset="0" stopColor="#818cf8" />
                    <stop offset="0.6" stopColor="#7dd3fc" />
                    <stop offset="1" stopColor="#e0f2fe" />
                </linearGradient>
                {/* The body's silhouette, used to keep the scales and fins on it. */}
                <mask id={bodyMask} maskUnits="userSpaceOnUse">
                    {BODY.map(([width, share]) => (
                        <path key={share} data-share={share} data-width={width * 0.8} fill="none" stroke="#fff" strokeLinecap="round" />
                    ))}
                </mask>
            </defs>

            {/* Route used for measuring; never painted. */}
            <path data-route fill="none" stroke="none" />

            {/* Soft aura in the water around it. */}
            <path className={classes.aura} data-share={0.9} data-width={60} fill="none" stroke={`url(#${grad})`} strokeLinecap="round" />

            {/* Tapered body. */}
            {BODY.map(([width, share]) => (
                <path key={share} data-share={share} data-width={width} fill="none" stroke={`url(#${bodyGrad})`} strokeLinecap="round" />
            ))}

            {/* Blocky plated scales and a lit spine, clipped to the body. */}
            <g mask={`url(#${bodyMask})`}>
                <path data-share={1} data-width={30} className={classes.scales} fill="none" stroke="#a5b4fc" strokeDasharray="8 2.5" />
            </g>
            <path data-share={0.72} data-width={2.4} className={classes.spine} fill="none" stroke="#ffffff" strokeLinecap="round" />

            {/* Crystal spikes along the back, placed each frame. */}
            {Array.from({ length: SPINES }, (_, i) => (
                <g key={i} data-spine className={classes.spineCrystal}>
                    <path d={spineShape.body} fill={`url(#${crystalGrad})`} stroke="rgba(224,242,254,0.7)" strokeWidth="0.6" />
                    <path d={spineShape.lit} fill="rgba(255,255,255,0.4)" />
                    <path d={spineShape.crack} stroke="rgba(30,27,75,0.45)" strokeWidth="0.6" fill="none" />
                </g>
            ))}

            {/* Head, drawn facing +x and placed on the route each frame:
                open fanged jaw, orange slit eye, heavy brow, crystal crown. */}
            <g data-head className={classes.head}>
                {CROWN.map(([cx, cy, tilt, len, w]) => {
                    const c = crystal(len, w);
                    return (
                        <g key={`${cx},${cy}`} transform={`translate(${cx} ${cy}) rotate(${tilt})`}>
                            <path d={c.body} fill={`url(#${crystalGrad})`} stroke="rgba(224,242,254,0.75)" strokeWidth="0.6" />
                            <path d={c.lit} fill="rgba(255,255,255,0.45)" />
                            <path d={c.crack} stroke="rgba(30,27,75,0.5)" strokeWidth="0.6" fill="none" />
                        </g>
                    );
                })}
                {/* Lower jaw, dropped open. */}
                <path d="M12,5 C26,9 42,15 54,19 C57,20 58,23 55,24.5 C44,24.5 26,21 10,16.5 L-9,12 Z" fill="#1e1b4b" />
                <path d="M14,15 C28,19 42,22 54,23" stroke="rgba(165,180,252,0.35)" strokeWidth="0.8" fill="none" />
                {/* Mouth. */}
                <path d="M14,5 L62,0 C60,8 57,15 54,19 C42,15 26,9 14,5 Z" fill="#2e1065" />
                <path
                    d="M19.2,7.3L21.1,3.0L21.5,8.0ZM24.9,9.0L26.4,5.9L27.2,9.7ZM30.5,10.7L32.4,6.5L32.8,11.4ZM36.2,12.4L37.7,9.3L38.5,13.1ZM41.8,14.1L43.7,9.9L44.1,14.8ZM47.5,15.8L49.0,12.7L49.8,16.5Z"
                    fill="#f1f5f9"
                />
                {/* Skull and upper jaw. */}
                <path
                    d="M-9,-12 C2,-17 14,-19.5 24,-17.5 C34,-15.5 46,-12.5 58,-9 C64,-7.8 68.5,-6 68.5,-3 C68.5,-1 66.5,0.2 62,0 L30,2 C24,3 18,4 14,5 L-9,12 Z"
                    fill={`url(#${headGrad})`}
                />
                <path
                    d="M30.0,2.0L31.2,7.2L32.6,1.9ZM35.5,1.7L36.7,5.5L38.1,1.6ZM41.0,1.3L42.2,6.5L43.6,1.2ZM46.5,1.0L47.7,4.8L49.1,0.9ZM52.0,0.7L53.2,5.9L54.6,0.6ZM57.0,0.4L58.2,4.2L59.6,0.3Z"
                    fill="#f1f5f9"
                />
                {/* Plates and ridges. */}
                <path d="M4,-14 C8,-9 9,-3 6,4 M12,-16 C15,-11 16,-5 14,2 M44,-11 C46,-8 46,-5 44,-2" stroke="rgba(165,180,252,0.3)" strokeWidth="0.9" fill="none" />
                <path d="M20,-15.5 C27,-19 36,-17.5 41,-12.5" stroke="#a5b4fc" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.7" />
                {/* Eye. */}
                <circle cx="31" cy="-9.5" r="5.5" fill="rgba(251,146,60,0.35)" />
                <ellipse cx="31" cy="-9.5" rx="3.6" ry="2.6" fill="#f97316" />
                <ellipse cx="31.3" cy="-9.5" rx="0.7" ry="2.3" fill="#1c0a00" />
                <circle cx="30" cy="-10.4" r="0.7" fill="#fff7ed" />
                {/* Nostril. */}
                <ellipse cx="63" cy="-5" rx="1.6" ry="0.9" fill="#0b0820" />
            </g>
        </svg>
    );
}
