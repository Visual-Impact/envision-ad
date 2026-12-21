"use client";

import { useState } from "react";
import { Box, Container } from "@mantine/core";
import { IconArrowRight, IconCirclePlus } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import section from "./Section.module.css";
import classes from "./ReachMap.module.css";

type Reach = "FULL_NETWORK" | "REGION" | "CITY" | "VENUE";
const REACHES: Reach[] = ["FULL_NETWORK", "REGION", "CITY", "VENUE"];

type Region = "island" | "south";
type Venue = "mall" | "campus" | "grocery" | "salon" | "gym";

interface Dot {
    x: number;
    y: number;
    region: Region;
    city: string;
    venue: Venue;
}

/* Illustrative positions only (the map says so): clusters stand for cities,
   colours never encode real data. */
const DOTS: Dot[] = [
    // Island, west cluster
    { x: 168, y: 176, region: "island", city: "iw", venue: "mall" },
    { x: 196, y: 162, region: "island", city: "iw", venue: "gym" },
    { x: 214, y: 186, region: "island", city: "iw", venue: "salon" },
    { x: 182, y: 202, region: "island", city: "iw", venue: "grocery" },
    { x: 236, y: 160, region: "island", city: "iw", venue: "campus" },
    // Island, east cluster
    { x: 352, y: 112, region: "island", city: "ie", venue: "campus" },
    { x: 380, y: 96, region: "island", city: "ie", venue: "gym" },
    { x: 402, y: 118, region: "island", city: "ie", venue: "mall" },
    { x: 428, y: 82, region: "island", city: "ie", venue: "salon" },
    { x: 300, y: 136, region: "island", city: "ie", venue: "grocery" },
    // South Shore, central city (the one highlighted for "a city")
    { x: 372, y: 262, region: "south", city: "sc", venue: "mall" },
    { x: 398, y: 248, region: "south", city: "sc", venue: "salon" },
    { x: 410, y: 278, region: "south", city: "sc", venue: "gym" },
    { x: 384, y: 296, region: "south", city: "sc", venue: "grocery" },
    { x: 350, y: 286, region: "south", city: "sc", venue: "campus" },
    { x: 428, y: 300, region: "south", city: "sc", venue: "salon" },
    // South Shore, west
    { x: 182, y: 338, region: "south", city: "sw", venue: "grocery" },
    { x: 210, y: 356, region: "south", city: "sw", venue: "gym" },
    { x: 232, y: 330, region: "south", city: "sw", venue: "salon" },
    { x: 160, y: 366, region: "south", city: "sw", venue: "mall" },
    // South Shore, east
    { x: 500, y: 214, region: "south", city: "se", venue: "salon" },
    { x: 526, y: 232, region: "south", city: "se", venue: "grocery" },
    { x: 512, y: 256, region: "south", city: "se", venue: "gym" },
    { x: 548, y: 206, region: "south", city: "se", venue: "mall" },
];

const HIGHLIGHT_CITY = "sc";
const HIGHLIGHT_VENUE: Venue = "gym";

function isLit(dot: Dot, reach: Reach): boolean {
    switch (reach) {
        case "FULL_NETWORK":
            return true;
        case "REGION":
            return dot.region === "south";
        case "CITY":
            return dot.city === HIGHLIGHT_CITY;
        case "VENUE":
            return dot.venue === HIGHLIGHT_VENUE;
    }
}

/**
 * Explains bundle scopes with an illustrative network map: the visitor picks a
 * reach and the screens it covers light up. Feeds into the Bundles section
 * below (same four scopes, same order as its tabs).
 */
export function ReachMap() {
    const t = useTranslations("homepage.reach");
    const [reach, setReach] = useState<Reach>("FULL_NETWORK");
    const litCount = DOTS.filter((d) => isLit(d, reach)).length;

    return (
        <Box component="section" className={classes.section} aria-labelledby="home-reach-title">
            <Container size={1280}>
                <div className={classes.head}>
                    <h2 id="home-reach-title" className={section.title}>
                        {t("title")}
                    </h2>
                    <p className={section.lead}>{t("lead")}</p>
                </div>

                <div className={classes.board}>
                    <div className={classes.controls}>
                        <div className={classes.segmented} role="radiogroup" aria-label={t("title")}>
                            {REACHES.map((r) => (
                                <button
                                    key={r}
                                    type="button"
                                    role="radio"
                                    aria-checked={reach === r}
                                    className={classes.segment}
                                    onClick={() => setReach(r)}
                                >
                                    {t(`options.${r}.label`)}
                                </button>
                            ))}
                        </div>

                        <div className={classes.detail} key={reach}>
                            <p className={classes.detailTitle}>{t(`options.${reach}.label`)}</p>
                            <p className={classes.detailBody}>{t(`options.${reach}.body`)}</p>
                        </div>

                        <p className={classes.growing}>
                            <IconCirclePlus size={20} stroke={1.7} aria-hidden="true" />
                            {t("growing")}
                        </p>

                        <a href="#bundles" className={classes.cta}>
                            {t("cta")}
                            <IconArrowRight size={18} stroke={2} aria-hidden="true" />
                        </a>
                    </div>

                    <figure className={classes.mapWrap}>
                        <svg
                            className={classes.map}
                            viewBox="0 0 600 420"
                            role="img"
                            aria-label={`${t("mapLabel")}: ${t(`options.${reach}.label`)} (${litCount})`}
                            data-reach={reach}
                        >
                            <defs>
                                <linearGradient id="reachDot" x1="0" y1="0" x2="1" y2="1">
                                    <stop offset="0%" stopColor="#0795ed" />
                                    <stop offset="100%" stopColor="#a855f7" />
                                </linearGradient>
                                <pattern id="reachGrid" width="24" height="24" patternUnits="userSpaceOnUse">
                                    <path d="M24 0H0V24" fill="none" stroke="#e3e8f1" strokeWidth="1" />
                                </pattern>
                            </defs>

                            <rect width="600" height="420" fill="url(#reachGrid)" />

                            {/* South Shore: tinted when the region is selected */}
                            <path
                                className={classes.southShore}
                                d="M0,316 C80,310 150,292 230,286 C300,280 330,250 380,230 C440,206 480,194 530,164 C560,146 590,136 600,132 L600,420 L0,420 Z"
                            />

                            {/* St. Lawrence */}
                            <path
                                className={classes.river}
                                d="M-10,292 C80,286 150,268 230,262 C300,256 330,226 380,206 C440,182 480,170 530,140 C560,122 590,112 610,106"
                            />

                            {/* Island of Montreal */}
                            <path
                                className={classes.island}
                                d="M62,206 C70,184 96,176 118,166 C140,156 150,140 176,134 C204,128 216,112 246,104 C276,96 290,82 322,76 C352,70 372,56 404,50 C432,45 452,36 476,38 C498,40 512,52 502,66 C492,80 470,86 452,98 C430,112 410,118 388,132 C364,148 338,150 316,164 C292,180 262,186 238,198 C212,210 186,218 160,226 C134,234 108,240 86,236 C64,232 54,222 62,206 Z"
                            />

                            <circle
                                className={classes.cityRing}
                                cx="390"
                                cy="274"
                                r="62"
                                data-show={reach === "CITY" || undefined}
                            />

                            <text x="132" y="126" className={classes.mapLabel}>
                                {t("island")}
                            </text>
                            <text x="70" y="402" className={classes.mapLabel}>
                                {t("southShore")}
                            </text>
                            <text x="470" y="146" className={classes.riverLabel} transform="rotate(-18 470 146)">
                                {t("river")}
                            </text>

                            {DOTS.map((d, i) => {
                                const lit = isLit(d, reach);
                                return (
                                    <g
                                        key={i}
                                        className={classes.dot}
                                        data-lit={lit || undefined}
                                        style={{
                                            transform: `translate(${d.x}px, ${d.y}px)`,
                                            transitionDelay: lit ? `${(i % 8) * 28}ms` : "0ms",
                                        }}
                                    >
                                        <circle className={classes.dotHalo} r="13" />
                                        <circle className={classes.dotCore} r="6" />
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
