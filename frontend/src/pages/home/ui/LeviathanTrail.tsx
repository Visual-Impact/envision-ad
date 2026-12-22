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
    [30, 0.28],
    [26, 0.44],
    [21, 0.6],
    [15, 0.75],
    [9, 0.88],
    [4, 1],
];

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
            const marginR = Math.max(24, W - (x + w));

            // Stay clear of the next section's heading on the way out.
            const nextTitle = section.nextElementSibling?.querySelector("h2");
            const limit = nextTitle ? nextTitle.getBoundingClientRect().top - s.top - 62 : H + 80;
            const lowTop = y + h + 14;
            const lowBot = Math.max(lowTop + 22, Math.min(limit, H + 24));
            const band = lowBot - lowTop;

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
                [fx(0.07), lowTop + band * 0.45],
                [fx(0.16), lowBot],
                [fx(0.55), lowBot],
                [W + 160, lowBot - 6],
            ];

            svg.setAttribute("width", String(W));
            svg.setAttribute("height", String(lowBot + 60));
            svg.setAttribute("viewBox", `0 0 ${W} ${lowBot + 60}`);
            const d = smoothPath(pts);
            svg.querySelectorAll("[data-route], [data-share]").forEach((el) => el.setAttribute("d", d));

            total = route.getTotalLength();
            scale = Math.min(1, Math.max(0.6, w / 1300));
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
            head.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${angle.toFixed(1)}) scale(${(scale * 1.3).toFixed(3)})`);
            head.style.opacity = dist > 0 && dist < total ? "1" : "0";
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
    const frontMask = `lev-front-${uid}`;

    return (
        <svg ref={svgRef} className={classes.trail} aria-hidden="true" focusable="false">
            <defs>
                <linearGradient id={grad} gradientUnits="objectBoundingBox" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#0795ed" />
                    <stop offset="0.5" stopColor="#6d28d9" />
                    <stop offset="1" stopColor="#a855f7" />
                </linearGradient>
                <linearGradient id={headGrad} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#38bdf8" />
                    <stop offset="0.55" stopColor="#4f46e5" />
                    <stop offset="1" stopColor="#7c3aed" />
                </linearGradient>
                {/* The body's silhouette, used to keep the scales and fins on it. */}
                <mask id={bodyMask} maskUnits="userSpaceOnUse">
                    {BODY.map(([width, share]) => (
                        <path key={share} data-share={share} data-width={width * 0.8} fill="none" stroke="#fff" strokeLinecap="round" />
                    ))}
                </mask>
                <mask id={frontMask} maskUnits="userSpaceOnUse">
                    <path data-share={0.55} data-width={80} fill="none" stroke="#fff" strokeLinecap="round" />
                </mask>
            </defs>

            {/* Route used for measuring; never painted. */}
            <path data-route fill="none" stroke="none" />

            {/* Soft aura in the water around it. */}
            <path className={classes.aura} data-share={0.9} data-width={60} fill="none" stroke={`url(#${grad})`} strokeLinecap="round" />

            {/* Paired fins along the front half: a dashed wide stroke reads as
                fins on both flanks, kept to the front by a mask. */}
            <g mask={`url(#${frontMask})`}>
                <path data-share={1} data-width={58} className={classes.fins} fill="none" stroke={`url(#${grad})`} strokeDasharray="5 46" />
            </g>

            {/* Tapered body. */}
            {BODY.map(([width, share]) => (
                <path key={share} data-share={share} data-width={width} fill="none" stroke={`url(#${grad})`} strokeLinecap="round" />
            ))}

            {/* Scales and a lit spine, clipped to the body. */}
            <g mask={`url(#${bodyMask})`}>
                <path data-share={1} data-width={30} className={classes.scales} fill="none" stroke="#ffffff" strokeDasharray="2 9" />
            </g>
            <path data-share={0.72} data-width={2.4} className={classes.spine} fill="none" stroke="#ffffff" strokeLinecap="round" />

            {/* Head, drawn facing +x and placed on the route each frame. */}
            <g data-head className={classes.head}>
                <path d="M4,-9 C-6,-19 -16,-24 -30,-23" stroke="#a855f7" strokeWidth="3.4" strokeLinecap="round" fill="none" />
                <path d="M4,9 C-6,19 -16,24 -30,23" stroke="#a855f7" strokeWidth="3.4" strokeLinecap="round" fill="none" />
                <path d="M-10,-11.5 C6,-15 22,-11 35,-3.5 C39,-1.2 39,1.2 35,3.5 C22,11 6,15 -10,11.5 Z" fill={`url(#${headGrad})`} />
                <path d="M12,3.2 C22,5.4 29,4.4 35.5,1.6" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" fill="none" strokeLinecap="round" />
                <path d="M-2,-8 C8,-10.5 18,-9 26,-5" stroke="rgba(255,255,255,0.35)" strokeWidth="1.4" fill="none" strokeLinecap="round" />
                <circle cx="17" cy="-4.6" r="6.5" fill="rgba(125,211,252,0.35)" />
                <circle cx="17" cy="-4.6" r="2.9" fill="#e0f2fe" />
                <ellipse cx="17.6" cy="-4.6" rx="0.9" ry="2.1" fill="#0b1020" />
                <path d="M33,3 C39,9 46,13 56,12" stroke="#7dd3fc" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.7" />
                <path d="M33,-3 C39,-9 46,-13 56,-12" stroke="#7dd3fc" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.7" />
            </g>
        </svg>
    );
}
