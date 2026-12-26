"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Box, Container } from "@mantine/core";
import { IconCheck, IconCirclePlus, IconEye, IconLink, IconLock, IconX } from "@tabler/icons-react";
import { useLocale, useTranslations } from "next-intl";
import { Bubbles, SeaItem, SeaScene } from "./SeaLife";
import { useNear } from "../lib/useNear";
import { PhoneText } from "./PhoneText";
import section from "./Section.module.css";
import classes from "./IncludedSection.module.css";

const VENUE_PHOTO = "/images/home-page-gallery-pictures/IMG_6148.jpg";
// Venue photo (IMG_6006) with the "Your ad" slide composited onto its screen
// (one per locale), so the card shows the product, not a third-party brand.
const proofPhoto = (locale: string) => `/images/home/proof-of-display-${locale === "fr" ? "fr" : "en"}.jpg`;
const GROWTH_PHOTOS = ["IMG_5900", "IMG_6006", "IMG_6148", "IMG_5669"].map(
    (f) => `/images/home-page-gallery-pictures/${f}.jpg`,
);

/* Relative bar heights for the dashboard sketch: a shape, not data. */
const BARS = [34, 42, 38, 51, 47, 58, 55, 66, 61, 72, 70, 84];

/**
 * What a bundle subscription includes, as a bento of small demonstrations
 * rather than an icon grid. Every statement mirrors behaviour the app already
 * implements (bundle rules, business-type exclusion, proof of display,
 * dashboard metrics, monthly Stripe billing).
 */
export function IncludedSection() {
    const t = useTranslations("homepage.included");
    const locale = useLocale();
    const tBundles = useTranslations("bundles.card");
    const venueTypes = tBundles.raw("networkVenueTypes") as string[];

    // Business-type exclusion example: the visitor runs a barbershop, so the
    // barbershop screen drops out while the others stay in.
    const exclusionRows = [
        { label: venueTypes[4], excluded: false },
        { label: venueTypes[3], excluded: true },
        { label: venueTypes[2], excluded: false },
    ];

    // On phones the bento becomes a swipeable row; track which card is in
    // view for the page dots under it.
    const bentoRef = useRef<HTMLDivElement>(null);
    const near = useNear(bentoRef);
    const [active, setActive] = useState(0);
    const [count, setCount] = useState(0);

    useEffect(() => {
        const row = bentoRef.current;
        if (!row) return;
        const cards = Array.from(row.children) as HTMLElement[];
        setCount(cards.length);
        let frame = 0;
        const update = () => {
            frame = 0;
            const left = row.getBoundingClientRect().left;
            let best = 0;
            let bestDist = Infinity;
            cards.forEach((card, i) => {
                const dist = Math.abs(card.getBoundingClientRect().left - left - 16);
                if (dist < bestDist) {
                    bestDist = dist;
                    best = i;
                }
            });
            setActive(best);
        };
        const onScroll = () => {
            if (!frame) frame = window.requestAnimationFrame(update);
        };
        row.addEventListener("scroll", onScroll, { passive: true });
        return () => {
            row.removeEventListener("scroll", onScroll);
            if (frame) window.cancelAnimationFrame(frame);
        };
    }, []);

    return (
        <Box component="section" className={`${section.screen} ${classes.section}`} aria-labelledby="home-included-title">
            <SeaScene>
                <Bubbles count={10} seed={2} sides />
                <SeaItem name="weed" className={classes.weedLeft} />
                <SeaItem name="weed" className={classes.weedRight} />
            </SeaScene>
            <Container size={1280} className={classes.inner}>
                <div className={classes.head}>
                    <h2 id="home-included-title" className={section.title}>
                        {t("title")}
                    </h2>
                    <p className={section.lead}>
                        <PhoneText full={t("lead")} phone={t("leadShort")} />
                    </p>
                </div>

                <div ref={bentoRef} className={classes.bento} data-mascot="cards">
                    {/* Venues */}
                    <article className={`${classes.tile} ${classes.venues}`}>
                        <div className={classes.venuePhoto}>
                            {near && (
                                <Image
                                    src={VENUE_PHOTO}
                                    alt=""
                                    fill
                                    // Phones: twice its pixels is as sharp as the eye sees, three times only weighs more.
                                    sizes="(max-width: 48em) 62vw, (max-width: 62em) 92vw, 45vw"
                                    className={classes.venueImage}
                                />
                            )}
                            {/* A slow marquee of venue types; the copy after the
                                first set exists only to make the loop seamless. */}
                            <div className={classes.marquee}>
                                <ul className={classes.chips}>
                                    {venueTypes.map((v) => (
                                        <li key={v} className={classes.chip}>
                                            {v}
                                        </li>
                                    ))}
                                </ul>
                                <ul className={classes.chips} aria-hidden="true">
                                    {venueTypes.map((v) => (
                                        <li key={v} className={classes.chip}>
                                            {v}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                        <div className={classes.venueBody}>
                            <h3 className={classes.tileTitle}>{t("venues.title")}</h3>
                            <p className={classes.tileBody}>{t("venues.body")}</p>
                        </div>
                    </article>

                    {/* Growth */}
                    <article className={`${classes.tile} ${classes.growth}`}>
                        <div className={classes.growthVisual}>
                            <div className={classes.screensStack} aria-hidden="true">
                                {GROWTH_PHOTOS.map((src, i) => (
                                    <span
                                        key={src}
                                        className={`${classes.miniScreen} ${i === GROWTH_PHOTOS.length - 1 ? classes.miniScreenNew : ""}`}
                                    >
                                        {near && <Image src={src} alt="" fill sizes="80px" />}
                                    </span>
                                ))}
                            </div>
                            <p className={classes.newPill}>
                                <IconCirclePlus size={16} stroke={2} aria-hidden="true" />
                                {t("growth.pill")}
                            </p>
                        </div>
                        <h3 className={classes.tileTitle}>{t("growth.title")}</h3>
                        <p className={classes.tileBody}>{t("growth.body")}</p>
                    </article>

                    {/* Competitors */}
                    <article className={`${classes.tile} ${classes.third}`}>
                        <ul className={classes.exclusion}>
                            {exclusionRows.map((row) => (
                                <li key={row.label} className={classes.exRow} data-excluded={row.excluded || undefined}>
                                    <span className={classes.exIcon} aria-hidden="true">
                                        {row.excluded ? <IconX size={14} stroke={2.4} /> : <IconCheck size={14} stroke={2.4} />}
                                    </span>
                                    <span className={classes.exText}>
                                        <span className={classes.exLabel}>{row.label}</span>
                                        <span className={classes.exNote}>
                                            {row.excluded
                                                ? `${t("competitors.rowYou")} · ${t("competitors.rowExcluded")}`
                                                : t("competitors.rowIncluded")}
                                        </span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                        <h3 className={classes.tileTitle}>{t("competitors.title")}</h3>
                        <p className={classes.tileBody}>{t("competitors.body")}</p>
                    </article>

                    {/* Proof of display */}
                    <article className={`${classes.tile} ${classes.third}`}>
                        <div className={classes.proofFrame} aria-hidden="true">
                            <div className={classes.proofCard}>
                                <div
                                    className={classes.proofPhoto}
                                    style={near ? { backgroundImage: `url(${proofPhoto(locale)})` } : undefined}
                                />
                                <div className={classes.proofMeta}>
                                    <span className={classes.proofLink}>
                                        <IconLink size={14} stroke={2} />
                                        {t("proof.chip")}
                                    </span>
                                    <span className={classes.proofBy}>{t("proof.meta")}</span>
                                    <span className={classes.proofView}>
                                        <IconEye size={13} stroke={2} />
                                        {t("proof.view")}
                                    </span>
                                </div>
                            </div>
                        </div>
                        <h3 className={classes.tileTitle}>{t("proof.title")}</h3>
                        <p className={classes.tileBody}>{t("proof.body")}</p>
                    </article>

                    {/* Dashboard */}
                    <article className={`${classes.tile} ${classes.third}`}>
                        <div className={classes.chart} aria-hidden="true">
                            <span className={classes.chartLabel}>{t("dashboard.chartLabel")}</span>
                            <div className={classes.bars}>
                                {BARS.map((h, i) => (
                                    <span
                                        key={i}
                                        className={classes.bar}
                                        style={{ height: `${h}%` }}
                                    />
                                ))}
                            </div>
                        </div>
                        <h3 className={classes.tileTitle}>{t("dashboard.title")}</h3>
                        <p className={classes.tileBody}>{t("dashboard.body")}</p>
                    </article>

                    {/* Terms */}
                    <article className={`${classes.tile} ${classes.terms}`}>
                        <span className={classes.termsIcon} aria-hidden="true">
                            <IconLock size={22} stroke={1.8} />
                        </span>
                        <div>
                            <h3 className={classes.tileTitle}>{t("terms.title")}</h3>
                            <p className={classes.tileBody}>{t("terms.body")}</p>
                        </div>
                    </article>
                </div>

                <div className={classes.dots} aria-hidden="true">
                    {Array.from({ length: count }, (_, i) => (
                        <span key={i} data-active={i === active || undefined} />
                    ))}
                </div>
            </Container>
        </Box>
    );
}
