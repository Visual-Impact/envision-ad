"use client";

import { Box, Container } from "@mantine/core";
import { IconArrowRight } from "@tabler/icons-react";
import { useLocale, useTranslations } from "next-intl";
import { Bubbles, SeaItem, SeaScene } from "./SeaLife";
import { SeaLight } from "./SeaLight";
import { PhoneText } from "./PhoneText";
import section from "./Section.module.css";
import classes from "./ScreenOwnersSection.module.css";

interface ScreenOwnersSectionProps {
    bookMeetingUrl: string | null;
    onBookMeetingClick: (e: React.MouseEvent) => void;
}

/**
 * The supply side of the marketplace: venue operators with a screen. Mirrors
 * the media-owner onboarding steps from the dashboard (organization, Stripe,
 * first media) so the promise matches what they will see after signing up.
 */
export function ScreenOwnersSection({ bookMeetingUrl, onBookMeetingClick }: ScreenOwnersSectionProps) {
    const t = useTranslations("homepage.owners");
    const locale = useLocale();
    const steps = t.raw("steps") as { title: string; body: string }[];

    return (
        <Box component="section" className={`${section.screen} ${classes.section}`} aria-labelledby="home-owners-title" data-mascot="owners">
            <Container size={1280} className={classes.container}>
                <div className={classes.panel}>
                    <SeaScene className={classes.sea}>
                        <SeaLight />
                        <Bubbles count={9} seed={3} />
                    </SeaScene>
                    <div className={classes.copy}>
                        <h2 id="home-owners-title" className={`${section.title} ${section.titleOnDark}`}>
                            {t("title")}
                        </h2>
                        <p className={`${section.lead} ${section.leadOnDark}`}>
                            <PhoneText full={t("lead")} phone={t("leadShort")} />
                        </p>
                        <div className={classes.actions}>
                            <a href={`/auth/login?ui_locales=${locale}`} className={section.btnLight}>
                                {t("cta")}
                                <IconArrowRight size={18} stroke={2} aria-hidden="true" />
                            </a>
                            <a
                                href={bookMeetingUrl ?? "#"}
                                target={bookMeetingUrl ? "_blank" : undefined}
                                rel={bookMeetingUrl ? "noopener noreferrer" : undefined}
                                onClick={onBookMeetingClick}
                                className={section.btnGhost}
                            >
                                {t("secondary")}
                            </a>
                        </div>
                    </div>

                    <ol className={classes.steps}>
                        {steps.map((step, i) => (
                            <li key={step.title} className={classes.step}>
                                <span className={classes.stepNum} aria-hidden="true">
                                    {i + 1}
                                </span>
                                <div>
                                    <p className={classes.stepTitle}>{step.title}</p>
                                    <p className={classes.stepBody}>{step.body}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </div>
                <span className={classes.star} aria-hidden="true">
                    <SeaItem name="star" />
                </span>
            </Container>
        </Box>
    );
}
