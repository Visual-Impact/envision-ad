import { Skeleton } from "@mantine/core";
import styles from "./MediaCard.module.css";

/** Placeholder with the exact frame of a MediaCard, so nothing shifts when the screens arrive. */
function SkeletonMediaCard() {
    return (
        <div className={styles.card} aria-hidden="true">
            <div className={styles.media}>
                <Skeleton height="100%" radius={0} />
            </div>
            <div className={styles.body}>
                <Skeleton height={13} width="40%" />
                <Skeleton height={18} width="85%" mt={8} />
                <div className={styles.facts}>
                    <Skeleton height={14} width="65%" mt={4} />
                    <Skeleton height={14} width="45%" mt={4} />
                </div>
                <div className={styles.foot}>
                    <Skeleton height={22} width="45%" />
                    <Skeleton height={20} width="35%" radius="xl" />
                </div>
            </div>
        </div>
    );
}

export default SkeletonMediaCard;
