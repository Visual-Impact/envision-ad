"use client";

import React from "react";
import Image from "next/image";
import { IconBrandLinkedin, IconBrandInstagram } from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { useTranslations } from "next-intl";
import { SUPPORT_EMAIL } from "@/shared/config";
import { Link } from "@/shared/lib/i18n";
import styles from "./Footer.module.css";

interface FooterProps {
    bookMeetingUrl: string | null;
}

export default function Footer({ bookMeetingUrl }: FooterProps) {
    const t = useTranslations("footer");
    const tNav = useTranslations("nav");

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
        <footer className={styles.footer}>
            <div className={styles.gradientBar} aria-hidden="true" />

            <div className={styles.container}>
                <div className={styles.main}>
                    <div>
                        <Link href="/" className={styles.brandLink}>
                            <Image
                                src="/images/logo-envision-ad.png"
                                alt=""
                                width={96}
                                height={96}
                                className={styles.logo}
                            />
                            <span>{tNav("platformName")}</span>
                        </Link>
                        <p className={styles.maker}>{t("maker")}</p>
                        <a href={`mailto:${SUPPORT_EMAIL}`} className={styles.link}>
                            {SUPPORT_EMAIL}
                        </a>
                    </div>

                    <div className={styles.side}>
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
                        </nav>
                        <div className={styles.social}>
                            <a
                                href="https://www.linkedin.com/company/visual-impact-lhamidi/"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={t("linkedin")}
                                className={styles.socialIcon}
                            >
                                <IconBrandLinkedin size={22} stroke={1.6} aria-hidden="true" />
                            </a>
                            <a
                                href="https://www.instagram.com/visual_impact.ad/"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={t("instagram")}
                                className={styles.socialIcon}
                            >
                                <IconBrandInstagram size={22} stroke={1.6} aria-hidden="true" />
                            </a>
                        </div>
                    </div>
                </div>

                <p className={styles.copyright}>{t("copyright", { year: new Date().getFullYear() })}</p>
            </div>
        </footer>
    );
}
