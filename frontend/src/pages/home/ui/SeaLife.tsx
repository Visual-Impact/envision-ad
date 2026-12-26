"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { startWarp, type Warp } from "../lib/seaWarp";
import classes from "./SeaLife.module.css";

// Rendered in Blender in Hippo's glossy vinyl. Versioned file names: a new
// render gets a new name, so no cache can keep showing the old one.
const ITEMS = {
    jelly: { file: "jelly-v1-still", width: 260, height: 364, warp: "jelly" },
    blueFish: { file: "fish-blue-v1-still", width: 210, height: 150, warp: "fish" },
    purpleFish: { file: "fish-purple-v1-still", width: 210, height: 150, warp: "fish" },
    weed: { file: "weed-v1-still", width: 300, height: 433, warp: "weed" },
    reefLeft: { file: "reef-left-v1", width: 1200, height: 620, warp: null },
    reefRight: { file: "reef-right-v1", width: 1200, height: 620, warp: null },
    star: { file: "star-v1", width: 320, height: 320, warp: null },
    shell: { file: "shell-v1", width: 237, height: 148, warp: null },
    coral: { file: "coral-v1", width: 420, height: 394, warp: null },
    compass: { file: "compass-v1", width: 600, height: 703, warp: null },
} as const satisfies Record<string, { file: string; width: number; height: number; warp: Warp | null }>;

export type SeaItemName = keyof typeof ITEMS;

// Filming a creature's movement takes a moment, so it waits for a quiet one.
// Safari has no requestIdleCallback.
const whenIdle = (run: () => void): (() => void) => {
    if (typeof window.requestIdleCallback === "function") {
        const id = window.requestIdleCallback(run, { timeout: 1500 });
        return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(run, 60);
    return () => window.clearTimeout(id);
};

/**
 * One sea creature or plant. It is a still picture, which moves on a canvas in
 * its place while it is on screen. Under reduced motion, or without WebGL, the
 * picture stays.
 */
export function SeaItem({ name, className, ahead = 0 }: { name: SeaItemName; className?: string; ahead?: number }) {
    const { file, width, height, warp } = ITEMS[name];
    const pictureRef = useRef<HTMLImageElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const classNames = `${classes.item} ${className ?? ""}`;

    useEffect(() => {
        const picture = pictureRef.current;
        const canvas = canvasRef.current;
        if (!warp || !picture || !canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        let near = false;
        let rest: (() => void) | null = null;
        const showPicture = () => {
            rest = null;
            canvas.style.display = "none";
            picture.style.display = "";
        };
        let cancel: (() => void) | null = null;
        const update = () => {
            cancel?.();
            cancel = near ? whenIdle(start) : null;
            if (near) return;
            rest?.();
            rest = null;
        };
        const start = () => {
            // Before it first moves, the canvas is hidden and has no size.
            const shown = picture.offsetWidth || canvas.offsetWidth;
            if (rest || !shown || !picture.complete || !picture.naturalWidth) return;
            rest = startWarp(canvas, picture, { kind: warp, width: shown, ahead });
            if (!rest) return;
            picture.style.display = "none";
            canvas.style.display = "";
        };
        // Only one of the two is shown at a time, and only that one can be on screen.
        const seen = new Set<Element>();
        const io = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (entry.isIntersecting) seen.add(entry.target);
                    else seen.delete(entry.target);
                }
                near = seen.size > 0;
                update();
            },
            { rootMargin: "80px" },
        );
        io.observe(picture);
        io.observe(canvas);
        picture.addEventListener("load", update);
        return () => {
            io.disconnect();
            picture.removeEventListener("load", update);
            cancel?.();
            rest?.();
            showPicture();
        };
    }, [warp, ahead]);

    const image = (
        // eslint-disable-next-line @next/next/no-img-element -- small, already the right size and format
        <img ref={pictureRef} src={`/images/home/sea/${file}.webp`} width={width} height={height} alt="" loading="lazy" decoding="async" className={classNames} />
    );
    if (!warp) return image;
    return (
        <>
            {image}
            <canvas ref={canvasRef} width={width} height={height} className={classNames} style={{ display: "none" }} />
        </>
    );
}

/** Fills its section, behind the content; everything in it rests while it is off screen. */
export function SeaScene({ children, className }: { children: ReactNode; className?: string }) {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const scene = ref.current;
        if (!scene) return;
        const io = new IntersectionObserver(([entry]) => scene.toggleAttribute("data-live", entry.isIntersecting), {
            rootMargin: "80px 0px",
        });
        io.observe(scene);
        return () => io.disconnect();
    }, []);

    return (
        <div ref={ref} className={`${classes.scene} ${className ?? ""}`} aria-hidden="true">
            {children}
        </div>
    );
}

/** Evenly scattered but irregular numbers from 0 to 1, the same on server and client. */
const scatter = (i: number, seed: number) => (i * 0.618034 + seed * 0.37) % 1;

/** Glassy bubbles that rise through the whole scene. */
export function Bubbles({ count, seed = 1, sides = false }: { count: number; seed?: number; sides?: boolean }) {
    return Array.from({ length: count }, (_, i) => {
        const at = scatter(i + 1, seed);
        // Beside the words rather than behind them, where there are many.
        const left = sides ? (i % 2 ? 100 - at * 9 : at * 9) : at * 100;
        const size = 7 + 21 * scatter(i + 1, seed + 5) ** 2;
        const duration = 11 + 10 * scatter(i + 3, seed + 2);
        return (
            <span
                key={i}
                className={classes.bubble}
                style={
                    {
                        left: `${left.toFixed(2)}%`,
                        "--size": `${size.toFixed(1)}px`,
                        "--rise": `${duration.toFixed(2)}s`,
                        "--still": `${(92 * scatter(i + 1, seed + 7)).toFixed(1)}%`,
                        "--at": `${(-duration * scatter(i + 2, seed + 3)).toFixed(2)}s`,
                    } as CSSProperties
                }
            >
                <span />
            </span>
        );
    });
}

// Where each fish swims in its school: how far behind the first one and off
// its line, in widths of the first fish, and how big it is next to it.
const SCHOOL = [
    { name: "blueFish", back: 0, down: 0, size: 1 },
    { name: "purpleFish", back: 1.05, down: -0.42, size: 0.78 },
    { name: "blueFish", back: 1.3, down: 0.4, size: 0.62 },
    { name: "purpleFish", back: 2.2, down: 0.08, size: 0.55 },
    { name: "blueFish", back: 2.6, down: -0.5, size: 0.48 },
] as const;

/** A small school that crosses the whole scene. Its height, size and pace come from the class. */
export function FishSchool({ className, count = 5, toLeft = false }: { className?: string; count?: number; toLeft?: boolean }) {
    return (
        <div className={`${classes.school} ${toLeft ? classes.toLeft : ""} ${className ?? ""}`}>
            {SCHOOL.slice(0, count).map((fish, i) => (
                <span
                    key={i}
                    className={classes.fish}
                    style={{ "--back": fish.back, "--down": fish.down, "--part": fish.size, "--i": i } as CSSProperties}
                >
                    <SeaItem name={fish.name} ahead={i * 0.37} />
                </span>
            ))}
        </div>
    );
}

// One period of each wave is 720 units wide; every layer holds enough of
// them to slide by one period without showing its end.
const wave = (height: number, top: number) => {
    const bends = Array.from({ length: 6 }, (_, i) => `q 180 ${-height} 360 0 t 360 0`.replace("q", i ? "q" : `M 0 ${top} q`)).join(" ");
    return `${bends} V 121 H 0 Z`;
};

/** The surface of the sea: the hero stands above it, the next section is under it. */
export function Waterline() {
    return (
        <div className={classes.waterline} aria-hidden="true">
            <SeaScene>
                {[wave(34, 38), wave(26, 58), wave(20, 82)].map((d, i) => (
                    <svg key={i} className={classes.wave} viewBox="0 0 4320 120" preserveAspectRatio="none" style={{ "--i": i } as CSSProperties}>
                        <defs>
                            <linearGradient id={`home-wave-${i}`} x1="0" x2="720" y1="0" y2="0" gradientUnits="userSpaceOnUse" spreadMethod="reflect">
                                <stop offset="0" stopColor={i === 2 ? "#070b14" : "#0795ed"} />
                                <stop offset="1" stopColor={i === 2 ? "#070b14" : "#a855f7"} />
                            </linearGradient>
                        </defs>
                        <path d={d} fill={`url(#home-wave-${i})`} />
                    </svg>
                ))}
            </SeaScene>
        </div>
    );
}
