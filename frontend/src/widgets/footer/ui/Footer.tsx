"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import { IconBrandInstagram } from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { useTranslations } from "next-intl";
import { SUPPORT_EMAIL } from "@/shared/config";
import { Link } from "@/shared/lib/i18n";
import { AxoMark, HorizonMark, LinkedinMark, MontraMark, RecifMark } from "./FooterIcons";
import styles from "./Footer.module.css";

// An app without an address is shown, but is not a link.
const SISTER_APPS = [
    { name: "Montra", href: "https://montra-screen.fly.dev/", Mark: MontraMark },
    { name: "Axo", href: "https://visual-impact-portal.fly.dev/home", Mark: AxoMark },
    { name: "Récif", href: null, Mark: RecifMark },
    { name: "Horizon", href: null, Mark: HorizonMark },
];

interface FooterProps {
    bookMeetingUrl: string | null;
}

export default function Footer({ bookMeetingUrl }: FooterProps) {
    const t = useTranslations("footer");
    const tNav = useTranslations("nav");

    const ref = useRef<HTMLElement>(null);

    // The glass takes shape the first time the footer comes into view. Without
    // script, under reduced motion, or if it is already in view, it is just there.
    useEffect(() => {
        const footer = ref.current;
        if (!footer || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        if (footer.getBoundingClientRect().top < window.innerHeight) return;
        footer.dataset.glass = "waiting";
        const io = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) return;
                footer.dataset.glass = "forming";
                io.disconnect();
            },
            { threshold: 0.2 },
        );
        io.observe(footer);
        return () => {
            io.disconnect();
            delete footer.dataset.glass;
        };
    }, []);

    const handleBookMeeting = (e: React.MouseEvent) => {
        if (!bookMeetingUrl) {
            e.preventDefault();
            notifications.show({
                title: tNav("bookMeetingUrlNotSet"),
                message: "",
                color: "red",
            });
        }
    };

    return (
        <footer ref={ref} className={styles.footer}>
            <div className={styles.water} aria-hidden="true" />

            <div className={styles.container}>
                <div className={styles.glassRow}>
                    <ul role="list" className={styles.apps} aria-label={t("apps")}>
                        <li>
                            <Link href="/" className={`${styles.glass} ${styles.current}`}>
                                <Image
                                    src="/images/logo-envision-ad.png"
                                    alt=""
                                    width={48}
                                    height={48}
                                    className={styles.compass}
                                />
                                {tNav("platformName")}
                            </Link>
                        </li>
                        {SISTER_APPS.map(({ name, href, Mark }) => (
                            <li key={name}>
                                {href ? (
                                    <a href={href} target="_blank" rel="noopener noreferrer" className={styles.glass}>
                                        <Mark />
                                        {name}
                                    </a>
                                ) : (
                                    <span className={styles.glass}>
                                        <Mark />
                                        {name}
                                    </span>
                                )}
                            </li>
                        ))}
                    </ul>

                    <ul role="list" className={styles.social}>
                        <li>
                            <a
                                href="https://www.instagram.com/visual_impact.ad/"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={t("instagram")}
                                className={`${styles.glass} ${styles.round}`}
                            >
                                <IconBrandInstagram size={28} stroke={2.2} aria-hidden="true" />
                            </a>
                        </li>
                        <li>
                            <a
                                href="https://www.linkedin.com/company/visual-impact-lhamidi/"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={t("linkedin")}
                                className={`${styles.glass} ${styles.round}`}
                            >
                                <LinkedinMark />
                            </a>
                        </li>
                    </ul>
                </div>

                <nav className={styles.links} aria-label={t("navLabel")}>
                    <Link href="/browse" className={styles.link}>{tNav("browse")}</Link>
                    <a
                        href={bookMeetingUrl ?? "#"}
                        target={bookMeetingUrl ? "_blank" : undefined}
                        rel={bookMeetingUrl ? "noopener noreferrer" : undefined}
                        onClick={handleBookMeeting}
                        className={styles.link}
                    >
                        {tNav("bookMeeting")}
                    </a>
                    <Link href="/terms" className={styles.link}>{t("terms")}</Link>
                    <Link href="/privacy" className={styles.link}>{t("privacy")}</Link>
                    <a href={`mailto:${SUPPORT_EMAIL}`} className={styles.link}>{SUPPORT_EMAIL}</a>
                </nav>

                <p className={styles.copyright}>{t("copyright", { year: new Date().getFullYear() })}</p>
            </div>
        </footer>
    );
}
