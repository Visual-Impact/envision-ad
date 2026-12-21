import type { ComponentPropsWithoutRef } from "react";
import styles from "./GlassPanel.module.css";

type GlassPanelProps = ComponentPropsWithoutRef<"section"> & {
    /** Inner padding; turn off for panels whose content sets its own (tables, strips). @default true */
    padded?: boolean;
};

/** The dashboard's frosted-glass surface, matching the sidebar. */
export function GlassPanel({ padded = true, className, ...rest }: GlassPanelProps) {
    const classes = [styles.panel, padded ? styles.padded : null, className].filter(Boolean).join(" ");
    return <section className={classes} {...rest} />;
}
