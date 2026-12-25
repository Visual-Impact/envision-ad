"use client";

import { Box, Container } from "@mantine/core";
import { useTranslations } from "next-intl";
import { Link } from "@/shared/lib/i18n";
import { Bubbles, FishSchool, SeaItem, SeaScene } from "./SeaLife";
import { SeaLight } from "./SeaLight";
import section from "./Section.module.css";
import classes from "./FinalCta.module.css";

interface FinalCtaProps {
    bookMeetingUrl: string | null;
    onBookMeetingClick: (e: React.MouseEvent) => void;
}

/** Closing band: the same two actions as the hero, after the visitor has the full picture. */
export function FinalCta({ bookMeetingUrl, onBookMeetingClick }: FinalCtaProps) {
    const t = useTranslations("homepage");

    return (
        <Box component="section" className={`${section.screen} ${classes.section}`} aria-labelledby="home-final-title">
            <Container size={1280}>
                <div className={classes.band}>
                    <div className={classes.screens} aria-hidden="true">
                        {Array.from({ length: 24 }, (_, i) => (
                            <span key={i} className={classes.tile} style={{ "--i": i } as React.CSSProperties} />
                        ))}
                    </div>
                    <SeaScene className={classes.sea}>
                        <SeaLight pale />
                        <Bubbles count={12} seed={8} />
                        <SeaScene className={classes.lane}>
                            <FishSchool className={classes.school} count={4} toLeft />
                        </SeaScene>
                        <SeaItem name="reefRight" className={classes.reef} />
                    </SeaScene>
                    <div className={classes.copy}>
                        <h2 id="home-final-title" className={`${section.title} ${section.titleOnDark} ${classes.title}`}>
                            {t("finalCta.title")}
                        </h2>
                        <p className={`${section.lead} ${classes.lead}`}>{t("finalCta.lead")}</p>
                        <div className={classes.actions}>
                            <a
                                href={bookMeetingUrl ?? "#"}
                                target={bookMeetingUrl ? "_blank" : undefined}
                                rel={bookMeetingUrl ? "noopener noreferrer" : undefined}
                                onClick={onBookMeetingClick}
                                className={section.btnLight}
                                data-book-cta
                            >
                                {t("ctaMeeting")}
                            </a>
                            <Link href="/browse" className={section.btnGhost}>
                                {t("ctaPackages")}
                            </Link>
                        </div>
                    </div>
                </div>
            </Container>
        </Box>
    );
}
