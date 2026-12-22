import type { CSSProperties } from "react";
import classes from "./StatOdometer.module.css";

/* Two full turns of the reel before landing, so even a "5" spins past. */
const REEL = Array.from({ length: 30 }, (_, i) => i % 10);

/**
 * A stat rendered as signage reels: each digit is a column of 0-9 that spins
 * up and settles on its value, the way a split-flap or LED board lands.
 * Pure CSS (the final position is in the markup), so it renders correctly
 * on the server and without JS; the spin is only the entrance animation.
 * `order` staggers stats across the board.
 */
export function StatOdometer({ value, order, className }: { value: string; order: number; className?: string }) {
    const chars = [...value];
    let digitIndex = 0;

    return (
        <dd className={`${classes.root} ${className ?? ""}`} aria-label={value}>
            <span className={classes.line} aria-hidden="true">
                {chars.map((ch, i) => {
                    if (!/\d/.test(ch)) {
                        return (
                            <span key={i} className={classes.glyph} style={{ "--order": order } as CSSProperties}>
                                {ch}
                            </span>
                        );
                    }
                    const d = Number(ch);
                    const style = {
                        "--stop": 20 + d,
                        "--order": order,
                        "--digit": digitIndex++,
                    } as CSSProperties;
                    return (
                        <span key={i} className={classes.window}>
                            {/* Sizer keeps the window exactly one digit wide. */}
                            <span className={classes.sizer}>{ch}</span>
                            <span className={classes.reel} style={style}>
                                {REEL.map((n, k) => (
                                    <span key={k} className={classes.cell}>
                                        {n}
                                    </span>
                                ))}
                            </span>
                        </span>
                    );
                })}
            </span>
        </dd>
    );
}
