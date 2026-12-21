"use client";
import type { CSSProperties } from "react";

import { Box, Button, Tooltip } from "@mantine/core";
import { IconBuildingStore, IconCheck, IconDeviceTv, IconMapPin, type TablerIcon } from "@tabler/icons-react";
import { useLocale, useTranslations } from "next-intl";
import { useUser } from "@auth0/nextjs-auth0/client";
import { Bundle, BundlePriceQuote } from "../model/bundle";
import { BuyerQuoteNote, isUnavailableForBuyer } from "./BuyerQuoteNote";
import { formatCurrency } from "@/shared/lib/formatCurrency";
import { Link } from "@/shared/lib/i18n";
import { trackGlassLight } from "@/shared/lib/glassLight";
import styles from "./BundleCard.module.css";

export interface BundleCardLargeStats {
    citiesCovered: number;
    venueTypes: number;
}

export interface BundleCardLargeProps {
    bundle: Bundle;
    /** Network-wide counts for the stat row; accurate because this card is the full network. */
    stats?: BundleCardLargeStats | null;
    /** Wired to the subscribe modal in M4; unused in M3 (discovery only). */
    onSubscribe?: (bundle: Bundle) => void;
    /** See BundleCard.tsx — swaps the CTA for a link to the subscriptions page (D46). */
    alreadySubscribed?: boolean;
    /** See BundleCard.tsx — the advertiser's own quote when their business type removes screens. */
    buyerQuote?: BundlePriceQuote | null;
}

const NETWORK_VENUE_TYPE_COUNT = 5;

/**
 * The flagship full-network bundle, rendered as a wide two-zone feature card:
 * value on the left (eyebrow, title, stat row, benefits) and the decision on the
 * right (a full-height action rail with the price, the per-screen value hook, the
 * CTA, and a risk-reducer). Uses only data we have; the prototype's savings line
 * and "most popular"/region tags are omitted (no discount until P2, one badge per
 * bundle in the model). See P1-PROGRESS decision log.
 */
export function BundleCardLarge({ bundle, stats, onSubscribe, alreadySubscribed, buyerQuote }: BundleCardLargeProps) {
    const t = useTranslations("bundles");
    const locale = useLocale();
    const { user } = useUser();

    const name = locale === "fr" ? bundle.nameFr : bundle.nameEn;
    const description = locale === "fr" ? bundle.descriptionFr : bundle.descriptionEn;
    const idealFor = locale === "fr" ? bundle.idealForFr : bundle.idealForEn;
    const hasScreens = bundle.screenCount > 0;
    // See BundleCard.tsx — onSubscribe is left undefined for a signed-in user with
    // no organization, which used to render the button enabled but inert.
    const noOrganization = !!user && !onSubscribe;
    const unavailableForBuyer = isUnavailableForBuyer(buyerQuote);
    const disabled = !hasScreens || noOrganization || unavailableForBuyer;

    // Where the screens actually are, not generic feature bullets — mirrors the
    // prototype's venue-type list, ending with the posting-frequency line.
    const venueTypeRows = [
        ...Array.from({ length: NETWORK_VENUE_TYPE_COUNT }, (_, i) => t(`card.networkVenueTypes.${i}`)),
        t("card.networkFrequency"),
    ];

    const statBoxes: { value: number; label: string; Icon: TablerIcon }[] = [
        { value: bundle.screenCount, label: t("card.stats.screens"), Icon: IconDeviceTv },
        ...(stats ? [{ value: stats.citiesCovered, label: t("card.stats.cities"), Icon: IconMapPin }] : []),
        ...(stats ? [{ value: stats.venueTypes, label: t("card.stats.venueTypes"), Icon: IconBuildingStore }] : []),
    ];

    const isDiscounted = bundle.discountPercent > 0;

    // Value hook: exact per-screen price when every screen shares one, else the
    // average (flagged with ≈ so it stays honest). Both are real, no fabrication.
    // Under a discount it becomes a before/after comparison.
    const perScreen = bundle.perScreenPrice ?? (hasScreens ? bundle.basePrice / bundle.screenCount : null);
    const perScreenExact = bundle.perScreenPrice != null;
    const discountedPerScreen =
        bundle.discountedPerScreenPrice ??
        (isDiscounted && hasScreens ? bundle.finalPrice / bundle.screenCount : null);
    const approx = perScreenExact ? "" : "≈ ";
    const perScreenHook =
        isDiscounted && perScreen != null && discountedPerScreen != null
            ? t("card.perScreenHookDiscounted", {
                  was: approx + formatCurrency(perScreen, { locale }),
                  now: approx + formatCurrency(discountedPerScreen, { locale }),
              })
            : perScreen != null
              ? t("card.perScreenHook", { price: approx + formatCurrency(perScreen, { locale }) })
              : null;

    const tooltipLabel = alreadySubscribed
        ? null
        : !hasScreens
          ? t("card.noScreens")
          : noOrganization
            ? t("card.noOrganization")
            : unavailableForBuyer
              ? t("card.notAvailableForBusinessType")
              : null;

    const subscribeButton = alreadySubscribed ? (
        <Button fullWidth variant="light" size="md" radius="xl" component={Link} href="/dashboard/advertiser/subscriptions">
            {t("card.manageSubscription")}
        </Button>
    ) : (
        <Button
            fullWidth
            variant="gradient"
            size="md"
            radius="xl"
            className={styles.sheen}
            disabled={disabled}
            component={disabled || user ? "button" : "a"}
            href={disabled || user ? undefined : `/auth/login?ui_locales=${locale}`}
            onClick={!disabled && user && onSubscribe ? () => onSubscribe(bundle) : undefined}
        >
            {t("card.subscribe")}
        </Button>
    );

    return (
        <article className={styles.feature} onPointerMove={trackGlassLight}>
            <div className={styles.featureGrid}>
                {/* Value zone: what the network is and where the screens are. */}
                <div style={{ display: "flex", flexDirection: "column", gap: 18, minWidth: 0 }}>
                    <div>
                        <span className={styles.nameChip} style={{ marginBottom: 10 }}>
                            <span className={styles.dot} style={{ background: bundle.badgeColor, color: bundle.badgeColor }} aria-hidden />
                            {t("card.eyebrow")}
                        </span>
                        <h3 className={styles.featureTitle}>{name}</h3>
                        {description && <p className={styles.featureDescription}>{description}</p>}
                    </div>

                    <div className={styles.stats} style={{ "--stat-count": statBoxes.length } as CSSProperties}>
                        {statBoxes.map(({ value, label, Icon }) => (
                            <div key={label} className={styles.stat}>
                                <span className={styles.statValue}>
                                    <Icon size={20} stroke={1.75} aria-hidden />
                                    {value}
                                </span>
                                <span className={styles.statLabel}>{label}</span>
                            </div>
                        ))}
                    </div>

                    {/* Hidden on phone widths — too much vertical space for a full checklist above the fold there. */}
                    <Box visibleFrom="xs">
                        <ul className={styles.checksTwoCol}>
                            {venueTypeRows.map((row, i) => (
                                <li key={i} className={styles.check}>
                                    <span className={styles.checkIcon} aria-hidden>
                                        <IconCheck size={12} stroke={3} />
                                    </span>
                                    {row}
                                </li>
                            ))}
                        </ul>
                    </Box>

                    {idealFor && (
                        <p className={styles.idealFor} style={{ margin: 0 }}>
                            <strong>{t("card.idealFor")}</strong> {idealFor}
                        </p>
                    )}
                </div>

                {/* The decision: price, value hook, CTA, risk-reducer. */}
                <div className={styles.rail}>
                    {(alreadySubscribed || isDiscounted) && (
                        <span className={styles.pills}>
                            {alreadySubscribed && (
                                <span className={styles.subscribed}>
                                    <IconCheck size={14} stroke={2.5} aria-hidden />
                                    {t("card.alreadySubscribed")}
                                </span>
                            )}
                            {isDiscounted && (
                                <span className={styles.discount}>
                                    {t("card.discountBadge", { percent: bundle.discountPercent })}
                                </span>
                            )}
                        </span>
                    )}

                    <span className={styles.featurePrice}>
                        {formatCurrency(bundle.finalPrice ?? 0, { locale })}
                        <span className={styles.perMonth}>{t("card.perMonth")}</span>
                    </span>

                    {isDiscounted && (
                        <span className={styles.was}>{formatCurrency(bundle.basePrice ?? 0, { locale })}</span>
                    )}

                    {perScreenHook && <span className={styles.hook}>{perScreenHook}</span>}

                    <BuyerQuoteNote buyerQuote={buyerQuote} />

                    <Box w="100%" mt={6}>
                        {tooltipLabel ? (
                            <Tooltip label={tooltipLabel} withArrow>
                                {/* Tooltip needs a non-disabled wrapper to receive hover events. */}
                                <Box>{subscribeButton}</Box>
                            </Tooltip>
                        ) : (
                            subscribeButton
                        )}
                    </Box>

                    <span className={styles.reassurance}>{t("card.reassurance")}</span>
                </div>
            </div>
        </article>
    );
}

export default BundleCardLarge;
