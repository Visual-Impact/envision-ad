import type { ReactNode } from "react";
import styles from "./DashboardHeader.module.css";

type DashboardHeaderProps = {
    title: string;
    subtitle?: string;
    /** Controls that act on the whole page, such as a period picker. */
    actions?: ReactNode;
};

/** A dashboard page's title row: the title on the left, page-wide controls on the right. */
export function DashboardHeader({ title, subtitle, actions }: DashboardHeaderProps) {
    return (
        <header className={styles.header}>
            <div style={{ minWidth: 0 }}>
                <h1 className={styles.title}>{title}</h1>
                {subtitle ? <p className={styles.subtitle}>{subtitle}</p> : null}
            </div>
            {actions ? <div className={styles.actions}>{actions}</div> : null}
        </header>
    );
}
