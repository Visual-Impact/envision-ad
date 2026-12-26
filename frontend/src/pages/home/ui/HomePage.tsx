"use client";

import React, { useEffect, useRef } from "react";
import { Container, Stack, Title, Text, Box, Group } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconArrowRight, IconCheck } from "@tabler/icons-react";
import { Link } from "@/shared/lib/i18n";
import classes from "./HomePage.module.css";
import { useTranslations } from "next-intl";
import { HeroGridBackground } from "@/shared/ui";
import { HeroScreens } from "./HeroScreens";
import { AdvertiserTimeline } from "./AdvertiserTimeline";
import { BundlesSection } from "./BundlesSection";
import { DisplayGallery } from "./DisplayGallery";
import { AdLoop } from "./AdLoop";
import { ReachMap } from "./ReachMap";
import { IncludedSection } from "./IncludedSection";
import { Bubbles, SeaScene, Waterline } from "./SeaLife";
import { SeahorseMascot } from "./SeahorseMascot";
import { ScreenOwnersSection } from "./ScreenOwnersSection";
import { FaqSection } from "./FaqSection";
import { FinalCta } from "./FinalCta";
import { SeaFloor } from "./SeaFloor";
import { PhoneText } from "./PhoneText";
import { StatOdometer } from "./StatOdometer";
import { restOffScreen } from "../lib/restOffScreen";
import { MobileCtaDock } from "./MobileCtaDock";

interface HomepageStats {
    activeScreens: number;
    citiesCovered: number;
    venueTypes: number;
    monthlyBroadcasts: number;
}

interface HomePageProps {
    bookMeetingUrl: string | null;
    stats: HomepageStats | null;
    galleryImages: string[];
}

function formatStat(value: number): string {
    if (value >= 1_000_000) return `${Math.floor(value / 1_000_000)}M+`;
    if (value >= 1_000) return `${Math.floor(value / 1_000)}K+`;
    return value.toString();
}

export default function HomePage({ bookMeetingUrl, stats, galleryImages }: HomePageProps) {
    const t = useTranslations("homepage");
    const tNav = useTranslations("nav");
    const boardRef = useRef<HTMLElement | null>(null);
    const mascotStageRef = useRef<HTMLDivElement>(null);

    useEffect(() => (mascotStageRef.current ? restOffScreen(mascotStageRef.current) : undefined), []);

    // Start the board's entrance only once it is on screen (it sits below the
    // first screen on phones). Written to a data attribute, no re-render.
    useEffect(() => {
        const board = boardRef.current;
        if (!board) return;
        if (typeof IntersectionObserver === "undefined") {
            board.dataset.inView = "";
            return;
        }
        const io = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    board.dataset.inView = "";
                    io.disconnect();
                }
            },
            { threshold: 0.4 },
        );
        io.observe(board);
        return () => io.disconnect();
    }, []);

    // Specular highlight on the glass board follows a fine pointer. Written
    // straight to CSS variables (no re-render); touch and reduced motion skip it.
    const handleHeroPointer = (e: React.PointerEvent) => {
        const board = boardRef.current;
        if (!board || e.pointerType !== "mouse") return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const r = board.getBoundingClientRect();
        board.style.setProperty("--gx", `${e.clientX - r.left}px`);
        board.style.setProperty("--gy", `${e.clientY - r.top}px`);
    };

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

    // Keep the hero paragraph's screen count in sync with the stat card below.
    const activeScreens = stats?.activeScreens ?? 21;

    const statItems = [
        { value: formatStat(activeScreens),                            label: t("stats.screens") },
        { value: stats ? formatStat(stats.citiesCovered) : "6",        label: t("stats.cities") },
        { value: stats ? formatStat(stats.venueTypes) : "8",           label: t("stats.venueTypes") },
        { value: stats ? formatStat(stats.monthlyBroadcasts) : "400K+", label: t("stats.broadcasts") },
    ];

    return (
        <div className={classes.page}>
            {/* The seahorse mascot swims from section to section as the page
                scrolls, from the hero down to the sea floor. */}
            <div ref={mascotStageRef} className={classes.mascotStage}>
                <div className={classes.upper}>
                    {/* Hero Section */}
                    <Box className={classes.hero} onPointerMove={handleHeroPointer}>
                        {/* Animated grid background (decorative, full-bleed, behind content) */}
                        <HeroGridBackground />

                        {/* Soft white wash keeps left-column text AA-legible over the
                            animated grid, even under the pointer spotlight. It lies
                            under the seahorse mascot, so it never fades it. */}
                        <div className={classes.heroWashFrame} aria-hidden="true">
                            <div className={classes.heroWash} />
                        </div>

                        <SeaScene>
                            <Bubbles count={9} seed={4} />
                        </SeaScene>

                        {/* Content */}
                        <Container
                            size={1360}
                            className={classes.heroContainer}
                            style={{ position: "relative", zIndex: 1 }}
                        >
                            <div className={classes.heroGrid}>
                                <Stack gap="lg" className={classes.heroLeft}>
                                {/* Headline */}
                                <Title order={1} className={classes.heroTitle}>
                                    {t("heroTitlePart1")}{" "}
                                    <span className={classes.heroTitleGradient}>{t("heroTitlePart2")}</span>
                                </Title>

                                {/* Description */}
                                <Text size="lg" c="gray.7" className={classes.heroDescription}>
                                    <PhoneText
                                        full={t("heroDescription", { count: activeScreens })}
                                        phone={t("heroDescriptionShort", { count: activeScreens })}
                                    />
                                </Text>

                                {/* CTA Buttons */}
                                <Group gap="md" className={classes.ctaGroup}>
                                    <Box
                                        component="a"
                                        href={bookMeetingUrl ?? "#"}
                                        target={bookMeetingUrl ? "_blank" : undefined}
                                        rel={bookMeetingUrl ? "noopener noreferrer" : undefined}
                                        onClick={handleBookMeeting}
                                        className={classes.ctaPrimary}
                                        data-book-cta
                                    >
                                        {t("ctaMeeting")}
                                        <IconArrowRight size={18} stroke={2.2} aria-hidden="true" className={classes.ctaArrow} />
                                    </Box>
                                    <Link href="/browse" className={classes.ctaSecondary}>
                                        {t("ctaPackages")}
                                    </Link>
                                </Group>

                                {/* Reassurance right under the buttons: the terms that
                                    remove the risk of saying yes to a first call. */}
                                <ul className={classes.heroPoints}>
                                    {(["noSetup", "cancel", "secure"] as const).map((key) => (
                                        <li key={key}>
                                            <IconCheck size={15} stroke={2.6} aria-hidden="true" />
                                            {t(`heroPoints.${key}`)}
                                        </li>
                                    ))}
                                </ul>
                                </Stack>

                                {/* Right panel — device screen illustrations */}
                                <div className={classes.heroRight}>
                                    <HeroScreens />
                                </div>
                            </div>

                            {/* Live network board: the backend's public counts, shown as a
                                signage strip rather than loose numbers under the CTAs. */}
                            <section ref={boardRef} className={classes.board} aria-label={t("liveBoard.label")} data-hero-board>
                                {/* "Live" only when the counts really came from the backend. */}
                                <p className={classes.boardLive}>
                                    {stats ? (
                                        <>
                                            <span className={classes.liveDot} aria-hidden="true" />
                                            {t("liveBoard.live")}
                                        </>
                                    ) : (
                                        t("liveBoard.network")
                                    )}
                                </p>
                                <dl className={classes.boardStats}>
                                    {statItems.map((stat, i) => (
                                        <div key={stat.label} className={classes.statItem}>
                                            <dt className={classes.statLabel}>{stat.label}</dt>
                                            <StatOdometer className={classes.statValue} value={stat.value} order={i} />
                                        </div>
                                    ))}
                                </dl>
                                <span className={classes.boardRing} aria-hidden="true" />
                                <span className={classes.boardSheen} aria-hidden="true" />
                            </section>
                        </Container>
                    </Box>

                    {/* The hero stands on the shore; everything below is under water. */}
                    <Waterline />

                    {/* Your ad in the rotation: how a screen actually plays it */}
                    <AdLoop />

                    {/* Real-world display gallery */}
                    <DisplayGallery images={galleryImages} />

                    {/* Bundle scopes, explained on an illustrative map */}
                    <ReachMap />

                    {/* What a subscription includes */}
                    <IncludedSection />

                    {/* Animated "how it works" advertiser timeline */}
                    <AdvertiserTimeline bookMeetingUrl={bookMeetingUrl} onBookMeetingClick={handleBookMeeting} />

                    {/* Bundle discovery — a section here rather than a standalone /bundles page */}
                    <BundlesSection stats={stats} />
                </div>

                {/* Supply side: venue operators with a screen */}
                <ScreenOwnersSection bookMeetingUrl={bookMeetingUrl} onBookMeetingClick={handleBookMeeting} />

                <FaqSection />

                <FinalCta bookMeetingUrl={bookMeetingUrl} onBookMeetingClick={handleBookMeeting} />

                {/* The dive ends here: the compass lies on the bottom, just above the footer */}
                <SeaFloor />

                <SeahorseMascot stageRef={mascotStageRef} />
            </div>

            {/* Phones: a floating glass action bar between the hero and the closing CTA */}
            <MobileCtaDock bookMeetingUrl={bookMeetingUrl} onBookMeetingClick={handleBookMeeting} />
        </div>
    );
}
