import type { CSSProperties } from "react";
import classes from "./StatSignal.module.css";

const MAX_PIPS = 24;

/**
 * The small live visual in the corner of each stat. `count` draws one pip
 * per unit (one per screen, per city, per venue type), lit in turn once the
 * number lands and then swept by a light every few seconds, like content
 * going out across the network. `wave` is the broadcast meter for the
 * monthly plays, where one pip per play makes no sense. Purely decorative.
 */
export function StatSignal({ count, wave, order }: { count?: number; wave?: boolean; order: number }) {
    if (wave) {
        return (
            <span className={classes.wave} aria-hidden="true" style={{ "--order": order } as CSSProperties}>
                {[0, 1, 2, 3, 4].map((i) => (
                    <span key={i} className={classes.bar} style={{ "--i": i } as CSSProperties} />
                ))}
            </span>
        );
    }

    const n = Math.max(0, Math.min(MAX_PIPS, count ?? 0));
    return (
        <span
            className={classes.pips}
            aria-hidden="true"
            style={{ "--order": order, "--n": n } as CSSProperties}
        >
            {Array.from({ length: n }, (_, i) => (
                <span key={i} className={classes.pip} style={{ "--i": i } as CSSProperties} />
            ))}
        </span>
    );
}
