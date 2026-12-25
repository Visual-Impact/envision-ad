"use client";

import { useEffect, useRef } from "react";
import { Bubbles, SeaItem, SeaScene } from "./SeaLife";
import classes from "./SeaFloor.module.css";

/**
 * The bottom of the sea, right above the footer: the compass from the logo has
 * sunk like an anchor and lies tilted, half buried in the sand. It sinks into
 * place the first time it comes into view; without script, or under reduced
 * motion, it simply lies there.
 */
export function SeaFloor() {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const floor = ref.current;
        if (!floor || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        // Already in view: it has landed, nothing jumps.
        if (floor.getBoundingClientRect().top < window.innerHeight) return;
        floor.dataset.compass = "above";
        const io = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) return;
                floor.dataset.compass = "sinks";
                io.disconnect();
            },
            { threshold: 0.45 },
        );
        io.observe(floor);
        return () => {
            io.disconnect();
            delete floor.dataset.compass;
        };
    }, []);

    return (
        <div ref={ref} className={classes.floor} aria-hidden="true" data-mascot="floor">
            <SeaScene className={classes.scene}>
                <Bubbles count={9} seed={11} />
                <svg className={classes.far} viewBox="0 0 1440 200" preserveAspectRatio="none">
                    <path d="M0 96 C 200 30 420 20 700 84 S 1180 120 1440 40 V 200 H 0 Z" />
                </svg>
                <div className={classes.wreck}>
                    <SeaItem name="weed" className={classes.weed} />
                    <SeaItem name="coral" className={classes.coral} />
                    <div className={classes.compass}>
                        <SeaItem name="compass" />
                    </div>
                    <svg className={classes.mound} viewBox="0 0 600 170">
                        <defs>
                            <linearGradient id="home-floor-mound" x1="0" x2="1" y1="0" y2="0.4">
                                <stop offset="0" stopColor="#a9cdfc" />
                                <stop offset="1" stopColor="#b6a8fa" />
                            </linearGradient>
                        </defs>
                        <path
                            d="M0 170 C 60 132 100 92 170 88 C 226 85 250 110 304 104 C 362 97 388 62 444 64 C 512 67 540 136 600 170 Z"
                            fill="url(#home-floor-mound)"
                        />
                    </svg>
                    <span className={classes.dust} />
                </div>
                <svg className={classes.near} viewBox="0 0 1440 130" preserveAspectRatio="none">
                    <defs>
                        <linearGradient id="home-floor-near" x1="0" x2="1">
                            <stop offset="0" stopColor="#6db9f7" />
                            <stop offset="0.5" stopColor="#8099f5" />
                            <stop offset="1" stopColor="#ae7ff5" />
                        </linearGradient>
                    </defs>
                    <path d="M0 74 C 240 96 420 52 720 36 S 1220 12 1440 48 V 130 H 0 Z" fill="url(#home-floor-near)" />
                </svg>
                <SeaItem name="shell" className={classes.shell} />
                <SeaItem name="star" className={classes.star} />
            </SeaScene>
        </div>
    );
}
