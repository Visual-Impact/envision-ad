"use client";

import { useEffect, useState } from "react";
import { IconArrowRight } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import { Link } from "@/shared/lib/i18n";
import classes from "./MobileCtaDock.module.css";

interface MobileCtaDockProps {
    bookMeetingUrl: string | null;
    onBookMeetingClick: (e: React.MouseEvent) => void;
}

/**
 * Phones only (hidden by CSS above 48em): a floating glass bar with the two
 * primary actions. It materializes as soon as the hero's own buttons have
 * scrolled away, so the booking button is never off screen. It dissolves
 * again when the closing CTA arrives, so it never
 * duplicates buttons that are already on screen.
 */
export function MobileCtaDock({ bookMeetingUrl, onBookMeetingClick }: MobileCtaDockProps) {
    const t = useTranslations("homepage");
    const tNav = useTranslations("nav");
    const [shown, setShown] = useState(false);

    useEffect(() => {
        let frame = 0;
        const update = () => {
            frame = 0;
            const heroCta = document.querySelector("[data-hero-cta]");
            const final = document.querySelector("[data-final-cta]");
            if (!heroCta || !final) return;
            const pastHero = heroCta.getBoundingClientRect().bottom < 0;
            const atFinal = final.getBoundingClientRect().top < window.innerHeight;
            setShown(pastHero && !atFinal);
        };
        const onScroll = () => {
            if (!frame) frame = window.requestAnimationFrame(update);
        };
        update();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        return () => {
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
            if (frame) window.cancelAnimationFrame(frame);
        };
    }, []);

    return (
        <div className={classes.dock} data-shown={shown || undefined} aria-hidden={!shown} inert={!shown}>
            <a
                href={bookMeetingUrl ?? "#"}
                target={bookMeetingUrl ? "_blank" : undefined}
                rel={bookMeetingUrl ? "noopener noreferrer" : undefined}
                onClick={onBookMeetingClick}
                className={classes.primary}
            >
                {t("ctaMeeting")}
            </a>
            <Link href="/browse" className={classes.secondary}>
                {tNav("browse")}
                <IconArrowRight size={16} stroke={2} aria-hidden="true" />
            </Link>
        </div>
    );
}
