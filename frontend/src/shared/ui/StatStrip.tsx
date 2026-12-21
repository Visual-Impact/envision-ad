import type { CSSProperties, ReactNode } from "react";
import { GlassPanel } from "./GlassPanel";
import styles from "./StatStrip.module.css";

export type StatStripItem = {
    key: string;
    label: string;
    value: string;
    description?: string;
    icon?: ReactNode;
    /** Shown beside the value, e.g. a change against the previous period. */
    trend?: ReactNode;
};

type StatStripProps = {
    items: StatStripItem[];
    "aria-label"?: string;
};

/** A row of headline figures in one glass panel; wraps to two columns on narrow screens. */
export function StatStrip({ items, "aria-label": ariaLabel }: StatStripProps) {
    return (
        <GlassPanel padded={false} aria-label={ariaLabel}>
            <dl
                className={styles.strip}
                style={{ "--stat-count": items.length, margin: 0 } as CSSProperties}
            >
                {items.map((item) => (
                    <div key={item.key} className={styles.stat}>
                        <dt className={styles.head}>
                            {item.icon ? (
                                <span className={styles.icon} aria-hidden>
                                    {item.icon}
                                </span>
                            ) : null}
                            <span className={styles.label} title={item.label}>
                                {item.label}
                            </span>
                        </dt>
                        <dd style={{ margin: 0 }} className={styles.valueRow}>
                            <span className={styles.value}>{item.value}</span>
                            {item.trend}
                        </dd>
                        {item.description ? (
                            <dd style={{ margin: 0 }} className={styles.description}>
                                {item.description}
                            </dd>
                        ) : null}
                    </div>
                ))}
            </dl>
        </GlassPanel>
    );
}
