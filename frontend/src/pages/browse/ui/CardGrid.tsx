import type { CSSProperties, ReactNode } from "react";
import { MediaCard, SkeletonMediaCard, type MediaCardProps } from "@/entities/media";
import classes from "./CardGrid.module.css";

function Cell({ order, children }: { order: number; children: ReactNode }) {
    return (
        <div className={classes.cell} style={{ "--card-index": order } as CSSProperties}>
            {children}
        </div>
    );
}

/** Columns come from the available width, so the same grid serves the full page and the map split. */
export function MediaCardGrid({ medias }: { medias: MediaCardProps[] }) {
    return (
        <div className={classes.grid}>
            {medias.map((media, i) => (
                <Cell key={media.index} order={i}>
                    <MediaCard {...media} />
                </Cell>
            ))}
        </div>
    );
}

export function SkeletonMediaCardGrid({ count = 8 }: { count?: number }) {
    return (
        <div className={classes.grid}>
            {Array.from({ length: count }, (_, i) => (
                <SkeletonMediaCard key={i} />
            ))}
        </div>
    );
}
