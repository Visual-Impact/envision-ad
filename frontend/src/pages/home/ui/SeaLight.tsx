"use client";

import { useEffect, useRef } from "react";
import { createSeaLight } from "../lib/seaLight";
import classes from "./SeaLife.module.css";

const FRAME_MS = 1000 / 30;

/**
 * Sun rays and rippling light over a dark or coloured ground. It only draws
 * while on screen. `pale` suits a bright ground; under reduced motion it is one still picture.
 */
export function SeaLight({ pale = false }: { pale?: boolean }) {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = ref.current;
        if (!canvas) return;
        const light = createSeaLight(canvas, pale);
        if (!light) return;
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let frame = 0;
        let last = 0;

        const tick = (now: number) => {
            frame = requestAnimationFrame(tick);
            if (now - last < FRAME_MS - 2) return;
            last = now;
            light.draw(now / 1000);
        };
        const ro = new ResizeObserver(() => {
            if (!canvas.clientWidth) return;
            light.resize(canvas.clientWidth, canvas.clientHeight);
            light.draw(still ? 8 : performance.now() / 1000);
        });
        ro.observe(canvas);
        const io = new IntersectionObserver(([entry]) => {
            cancelAnimationFrame(frame);
            if (entry.isIntersecting && !still) frame = requestAnimationFrame(tick);
        });
        io.observe(canvas);
        return () => {
            cancelAnimationFrame(frame);
            ro.disconnect();
            io.disconnect();
            light.dispose();
        };
    }, [pale]);

    return <canvas ref={ref} className={classes.light} aria-hidden="true" />;
}
