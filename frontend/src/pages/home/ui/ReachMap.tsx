"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Box, Container } from "@mantine/core";
import { IconArrowRight, IconCirclePlus } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import {
    CITY_KEY,
    CITY_PATH,
    ISLAND_PATH,
    LAND_PATH,
    MAP_DOTS,
    MAP_HEIGHT,
    MAP_WIDTH,
    SOUTH_SHORE_PATH,
    type MapDot,
    type MapVenue,
} from "../lib/montrealMap";
import section from "./Section.module.css";
import classes from "./ReachMap.module.css";

type Reach = "FULL_NETWORK" | "REGION" | "CITY" | "VENUE";
const REACHES: Reach[] = ["FULL_NETWORK", "REGION", "CITY", "VENUE"];

const HIGHLIGHT_VENUE: MapVenue = "gym";

/* Where each reach "starts" on the map: the lit dots ripple out from here. */
const ORIGIN: Record<Reach, [number, number]> = {
    FULL_NETWORK: [510, 374], // downtown Montreal
    REGION: [640, 380],
    CITY: [640, 350],
    VENUE: [510, 374],
};

function isLit(dot: MapDot, reach: Reach): boolean {
    switch (reach) {
        case "FULL_NETWORK":
            return true;
        case "REGION":
            return dot.region === "south";
        case "CITY":
            return dot.city === CITY_KEY;
        case "VENUE":
            return dot.venue === HIGHLIGHT_VENUE;
    }
}

/**
 * Explains bundle scopes on a real map of Greater Montreal: the visitor picks
 * a reach and the screens it covers light up, rippling out from where that
 * reach is centred. Same four scopes, same order, as the Bundles tabs below.
 */
export function ReachMap() {
    const t = useTranslations("homepage.reach");
    const [reach, setReach] = useState<Reach>("FULL_NETWORK");
    const litCount = MAP_DOTS.filter((d) => isLit(d, reach)).length;

    // Sliding selection pill: it moves from wherever it is now to the chosen
    // segment, so a quick second tap redirects it mid-flight.
    const segRefs = useRef<Record<Reach, HTMLButtonElement | null>>({
        FULL_NETWORK: null,
        REGION: null,
        CITY: null,
        VENUE: null,
    });
    const [pill, setPill] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

    useLayoutEffect(() => {
        const measure = () => {
            const el = segRefs.current[reach];
            if (el) setPill({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
        };
        measure();
        window.addEventListener("resize", measure);
        return () => window.removeEventListener("resize", measure);
    }, [reach]);

    const [ox, oy] = ORIGIN[reach];

    return (
        <Box component="section" className={`${section.screen} ${classes.section}`} aria-labelledby="home-reach-title">
            <Container size={1280}>
                <div className={classes.head}>
                    <h2 id="home-reach-title" className={section.title}>
                        {t("title")}
                    </h2>
                    <p className={section.lead}>{t("lead")}</p>
                </div>

                <div className={classes.board}>
                    <div className={classes.controls}>
                        <div className={classes.segmented} data-mascot="tabs" role="radiogroup" aria-label={t("title")}>
                            {pill && (
                                <span
                                    className={classes.pill}
                                    aria-hidden="true"
                                    style={{
                                        width: pill.w,
                                        height: pill.h,
                                        transform: `translate(${pill.x}px, ${pill.y}px)`,
                                    }}
                                >
                                    {/* Re-keyed per choice so the glass stretches as it travels */}
                                    <span key={reach} className={classes.pillGlass} />
                                </span>
                            )}
                            {REACHES.map((r) => (
                                <button
                                    key={r}
                                    ref={(el) => {
                                        segRefs.current[r] = el;
                                    }}
                                    type="button"
                                    role="radio"
                                    aria-checked={reach === r}
                                    className={classes.segment}
                                    data-pill={pill ? true : undefined}
                                    onClick={() => setReach(r)}
                                >
                                    {t(`options.${r}.label`)}
                                </button>
                            ))}
                        </div>

                        <div className={classes.detail} key={reach}>
                            <p className={classes.detailTitle} data-mascot="reach-name">{t(`options.${reach}.label`)}</p>
                            <p className={classes.detailBody}>{t(`options.${reach}.body`)}</p>
                        </div>

                        <p className={classes.growing}>
                            <IconCirclePlus size={20} stroke={1.7} aria-hidden="true" />
                            {t("growing")}
                        </p>

                        <a href="#bundles" className={classes.cta} data-mascot="reach-link">
                            {t("cta")}
                            <IconArrowRight size={18} stroke={2} aria-hidden="true" />
                        </a>
                    </div>

                    <figure className={classes.mapWrap} data-mascot="map">
                        <svg
                            className={classes.map}
                            viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
                            preserveAspectRatio="xMidYMid slice"
                            role="img"
                            aria-label={`${t("mapLabel")}: ${t(`options.${reach}.label`)} (${litCount})`}
                            data-reach={reach}
                        >
                            <defs>
                                <linearGradient id="reachWater" x1="0" y1="0" x2="1" y2="1">
                                    <stop offset="0%" stopColor="#dbe8f7" />
                                    <stop offset="100%" stopColor="#c9dbf1" />
                                </linearGradient>
                                <linearGradient id="reachDot" x1="0" y1="0" x2="1" y2="1">
                                    <stop offset="0%" stopColor="#0795ed" />
                                    <stop offset="100%" stopColor="#a855f7" />
                                </linearGradient>
                                <filter id="reachLandShadow" x="-5%" y="-5%" width="110%" height="110%">
                                    <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" floodColor="#5c7aa6" floodOpacity="0.25" />
                                </filter>
                            </defs>

                            <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#reachWater)" />
                            <path className={classes.land} d={LAND_PATH} filter="url(#reachLandShadow)" />
                            <path className={classes.networkArea} d={ISLAND_PATH} />
                            <path className={classes.networkArea} d={SOUTH_SHORE_PATH} />

                            <path className={classes.region} d={SOUTH_SHORE_PATH} data-show={reach === "REGION" || undefined} />
                            <path className={classes.cityArea} d={CITY_PATH} data-show={reach === "CITY" || undefined} />
                            <path className={classes.island} d={ISLAND_PATH} />

                            <text x="330" y="424" className={classes.mapLabel} textAnchor="middle">
                                {t("island")}
                            </text>
                            <text x="292" y="160" className={classes.mapLabelMuted}>
                                {t("laval")}
                            </text>
                            <text x="788" y="446" className={classes.mapLabel} textAnchor="end">
                                {t("southShore")}
                            </text>
                            <text x="40" y="548" className={classes.waterLabel}>
                                {t("lake")}
                            </text>
                            <text x="0" y="0" className={classes.waterLabel} transform="translate(486 560) rotate(-34)">
                                {t("river")}
                            </text>
                            <text
                                x="712"
                                y="300"
                                className={classes.cityLabel}
                                textAnchor="middle"
                                data-show={reach === "CITY" || undefined}
                            >
                                {t("city")}
                            </text>

                            {MAP_DOTS.map((d, i) => {
                                const lit = isLit(d, reach);
                                const delay = Math.round(Math.hypot(d.x - ox, d.y - oy) * 1.4);
                                return (
                                    <g
                                        key={i}
                                        className={classes.dot}
                                        data-lit={lit || undefined}
                                        style={{
                                            transform: `translate(${d.x}px, ${d.y}px)`,
                                            transitionDelay: lit ? `${delay}ms` : "0ms",
                                        }}
                                    >
                                        <circle className={classes.dotHalo} r="12" />
                                        <circle className={classes.dotCore} r="5.5" />
                                    </g>
                                );
                            })}
                        </svg>
                        <figcaption className={classes.caption}>{t("caption")}</figcaption>
                    </figure>
                </div>
            </Container>
        </Box>
    );
}
