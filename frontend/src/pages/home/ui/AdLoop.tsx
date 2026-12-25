"use client";

import { useEffect, useRef, useState } from "react";
import { Box, Container } from "@mantine/core";
import {
    IconBarbell,
    IconCoffee,
    IconScissors,
    IconShoppingCart,
    IconToolsKitchen2,
    type TablerIcon,
} from "@tabler/icons-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Bubbles, FishSchool, SeaItem, SeaScene } from "./SeaLife";
import { SeaLight } from "./SeaLight";
import { PhoneText } from "./PhoneText";
import section from "./Section.module.css";
import classes from "./AdLoop.module.css";

/* One pass of the loop as shown on the page. The demo runs 10x faster than the
   network so a visitor sees the ad come back within seconds; the countdown is
   expressed in network time (SIM_SLOT_SECONDS per slot, 2:30 per loop), which
   is what "every 2 to 3 minutes" means on a real screen. */
const SLOT_MS = 2500;
const SIM_SLOT_SECONDS = 25;
const TICK_MS = 100;

type SlotKey = "yourAd" | "slotCafe" | "slotGym" | "slotSalon" | "slotGrocery" | "slotRestaurant";

interface Slot {
    key: SlotKey;
    Icon: TablerIcon | null;
    tone: "brand" | "blue" | "purple" | "teal";
}

const SLOTS: Slot[] = [
    { key: "yourAd", Icon: null, tone: "brand" },
    { key: "slotCafe", Icon: IconCoffee, tone: "teal" },
    { key: "slotGym", Icon: IconBarbell, tone: "purple" },
    { key: "slotSalon", Icon: IconScissors, tone: "blue" },
    { key: "slotGrocery", Icon: IconShoppingCart, tone: "teal" },
    { key: "slotRestaurant", Icon: IconToolsKitchen2, tone: "purple" },
];

const LOOP_MS = SLOT_MS * SLOTS.length;

function formatClock(totalSeconds: number): string {
    const s = Math.max(0, Math.ceil(totalSeconds));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * "Your ad, on repeat": a portrait screen cycling through a rotation of local
 * businesses, with a playlist rail and a countdown until the visitor's ad is
 * back. Runs only while on screen; under prefers-reduced-motion it holds a
 * still frame on the visitor's ad.
 */
export function AdLoop() {
    const t = useTranslations("homepage.loop");
    const rootRef = useRef<HTMLDivElement | null>(null);
    const [elapsed, setElapsed] = useState(0);
    const [still, setStill] = useState(false);

    useEffect(() => {
        const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
        let visible = false;
        let timer: number | null = null;

        const stop = () => {
            if (timer !== null) window.clearInterval(timer);
            timer = null;
        };
        const sync = () => {
            setStill(mq.matches);
            if (visible && !mq.matches && !document.hidden) {
                if (timer === null) {
                    timer = window.setInterval(() => setElapsed((e) => (e + TICK_MS) % LOOP_MS), TICK_MS);
                }
            } else {
                stop();
            }
        };

        const io = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            sync();
        });
        if (rootRef.current) io.observe(rootRef.current);
        mq.addEventListener("change", sync);
        document.addEventListener("visibilitychange", sync);
        sync();

        return () => {
            stop();
            io.disconnect();
            mq.removeEventListener("change", sync);
            document.removeEventListener("visibilitychange", sync);
        };
    }, []);

    const now = still ? 0 : elapsed;
    const activeIndex = Math.floor(now / SLOT_MS);
    const slotProgress = still ? 1 : (now % SLOT_MS) / SLOT_MS;
    const isOurs = activeIndex === 0;
    const secondsUntilOurs = ((LOOP_MS - now) / SLOT_MS) * SIM_SLOT_SECONDS;

    const points = t.raw("points") as { title: string; body: string }[];

    return (
        <Box component="section" className={`${section.screen} ${classes.section}`} aria-labelledby="home-loop-title">
            <SeaScene>
                <SeaLight />
                <Bubbles count={16} />
                <SeaItem name="jelly" className={classes.jellyNear} />
                <SeaItem name="jelly" className={classes.jellyFar} />
                <FishSchool className={classes.school} />
                <svg className={classes.floor} viewBox="0 0 1440 90" preserveAspectRatio="none">
                    <defs>
                        <linearGradient id="home-sea-floor" x1="0" x2="1">
                            <stop offset="0" stopColor="#141a4d" />
                            <stop offset="0.5" stopColor="#1d1a5c" />
                            <stop offset="1" stopColor="#2a1c6b" />
                        </linearGradient>
                    </defs>
                    <path d="M0 46 C 220 18 420 74 700 50 S 1180 14 1440 44 V 90 H 0 Z" fill="url(#home-sea-floor)" />
                </svg>
                <SeaItem name="weed" className={classes.weed} />
                <SeaItem name="reefLeft" className={classes.reefLeft} />
                <SeaItem name="reefRight" className={classes.reefRight} />
            </SeaScene>
            <Container size={1280} className={classes.grid}>
                <div className={classes.copy} data-mascot="loop-copy">
                    <h2 id="home-loop-title" className={`${section.title} ${section.titleOnDark}`}>
                        {t("title")}
                    </h2>
                    <p className={`${section.lead} ${section.leadOnDark}`}>
                        <PhoneText full={t("lead")} phone={t("leadShort")} />
                    </p>

                    <ul className={classes.points}>
                        {points.map((p) => (
                            <li key={p.title} className={classes.point}>
                                <span className={classes.pointMark} aria-hidden="true" />
                                <div>
                                    <p className={classes.pointTitle}>{p.title}</p>
                                    <p className={classes.pointBody}>{p.body}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>

                <figure className={classes.stage} ref={rootRef}>
                    {/* The real Visual Impact kiosk. The photo has its screen
                        cut out, so the rotation plays behind the bezel. */}
                    <div className={classes.kiosk} data-mascot="kiosk" data-tone={SLOTS[activeIndex].tone}>
                        <div className={classes.glow} aria-hidden="true" />
                        <div className={classes.spill} aria-hidden="true" />
                        <div className={classes.unit}>
                            <div className={classes.screen} aria-live="off">
                                <div className={classes.statusBar}>
                                    <span className={classes.liveDot} aria-hidden="true" />
                                    {t("nowPlaying")}
                                </div>

                                {SLOTS.map((slot, i) => {
                                    const Icon = slot.Icon;
                                    return (
                                        <div
                                            key={slot.key}
                                            className={`${classes.slide} ${classes[`tone_${slot.tone}`]}`}
                                            data-active={i === activeIndex || undefined}
                                            aria-hidden={i !== activeIndex}
                                        >
                                            {Icon ? (
                                                <>
                                                    <span className={classes.slideIcon}>
                                                        <Icon size={44} stroke={1.5} />
                                                    </span>
                                                    <span className={classes.slideName}>{t(slot.key)}</span>
                                                </>
                                            ) : (
                                                <>
                                                    <span className={classes.yourAdTitle}>{t("yourAd")}</span>
                                                    <span className={classes.yourAdLine}>{t("yourAdLine")}</span>
                                                </>
                                            )}
                                        </div>
                                    );
                                })}
                                <span className={classes.glare} aria-hidden="true" />
                            </div>
                            <Image
                                src="/images/home/kiosk-straight.webp"
                                alt=""
                                width={439}
                                height={918}
                                className={classes.frame}
                                sizes="(max-width: 48em) 170px, 196px"
                            />
                        </div>
                    </div>

                    <div className={classes.rail} aria-hidden="true">
                        {SLOTS.map((slot, i) => {
                            const fill = i < activeIndex ? 1 : i === activeIndex ? slotProgress : 0;
                            return (
                                <span
                                    key={slot.key}
                                    className={classes.railSeg}
                                    data-ours={i === 0 || undefined}
                                >
                                    <span className={classes.railFill} style={{ transform: `scaleX(${fill})` }} />
                                </span>
                            );
                        })}
                    </div>

                    <p className={classes.countdown} data-ours={isOurs || undefined}>
                        {isOurs ? (
                            <>
                                <span className={classes.liveDot} aria-hidden="true" />
                                {t("onScreen")}
                            </>
                        ) : (
                            <>
                                {t("nextIn")} <span className={classes.clock}>{formatClock(secondsUntilOurs)}</span>
                            </>
                        )}
                    </p>

                    <figcaption className={classes.caption}>
                        <PhoneText full={t("caption")} phone={t("captionShort")} />
                    </figcaption>
                </figure>
            </Container>
        </Box>
    );
}
