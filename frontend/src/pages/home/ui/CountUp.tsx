"use client";

import { useEffect, useRef, useState } from "react";

const DURATION_MS = 1100;

/* Critically damped feel: fast start, long soft settle, no overshoot. */
function easeOut(t: number): number {
    return 1 - Math.pow(1 - t, 4);
}

/**
 * Counts a stat such as "218K+" up from zero the first time it scrolls into
 * view: the leading number animates, any suffix stays put. The final text is
 * rendered on the server and kept for assistive tech; under
 * prefers-reduced-motion the value simply appears.
 */
export function CountUp({ value, className }: { value: string; className?: string }) {
    const match = /^(\d+)(.*)$/.exec(value);
    const target = match ? Number(match[1]) : null;
    const suffix = match ? match[2] : "";
    const ref = useRef<HTMLElement | null>(null);
    const [shown, setShown] = useState<number | null>(null);

    useEffect(() => {
        const el = ref.current;
        if (target === null || !el) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        let raf = 0;
        let started = false;
        // Park at zero right after mount, before the count starts.
        raf = requestAnimationFrame(() => setShown((v) => (started ? v : 0)));
        const io = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting || started) return;
            started = true;
            io.disconnect();
            const start = performance.now();
            const step = (now: number) => {
                const p = Math.min(1, Math.max(0, (now - start) / DURATION_MS));
                setShown(Math.round(target * easeOut(p)));
                if (p < 1) raf = requestAnimationFrame(step);
                else setShown(null);
            };
            raf = requestAnimationFrame(step);
        });
        io.observe(el);
        return () => {
            io.disconnect();
            cancelAnimationFrame(raf);
        };
    }, [target]);

    return (
        <dd ref={ref} className={className} aria-label={value}>
            <span aria-hidden="true">{shown === null ? value : `${shown}${suffix}`}</span>
        </dd>
    );
}
