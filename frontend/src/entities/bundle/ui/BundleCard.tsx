"use client";

import { Box, Button, Tooltip } from "@mantine/core";
import { IconCheck } from "@tabler/icons-react";
import { useLocale, useTranslations } from "next-intl";
import { useUser } from "@auth0/nextjs-auth0/client";
import { Bundle, BundlePriceQuote } from "../model/bundle";
import { BuyerQuoteNote, isUnavailableForBuyer } from "./BuyerQuoteNote";
import { formatCurrency } from "@/shared/lib/formatCurrency";
import { Link } from "@/shared/lib/i18n";
import { trackGlassLight } from "@/shared/lib/glassLight";
import styles from "./BundleCard.module.css";

export interface BundleCardProps {
    bundle: Bundle;
    /**
     * Invoked when an authenticated advertiser clicks Subscribe on a bundle with
     * eligible screens. Left undefined in M3 (discovery only); M4 wires it to the
     * BundleSubscribeModal.
     */
    onSubscribe?: (bundle: Bundle) => void;
    /**
     * True when the business already holds a live (INCOMPLETE/ACTIVE/PAST_DUE)
     * subscription to this bundle. Swaps the Subscribe CTA for a link to the
     * subscriptions page instead of letting the advertiser hit the 409 (D46).
     */
    alreadySubscribed?: boolean;
    /**
     * The signed-in advertiser's own quote for this bundle, when their business type
     * removes screens from it (P4). The card keeps the public numbers and adds a note.
     */
    buyerQuote?: BundlePriceQuote | null;
}

// How many static feature bullets each rule type shows (bundles.features.<TYPE>.<0..n>).
const FEATURE_COUNT = 3;

export function BundleCard({ bundle, onSubscribe, alreadySubscribed, buyerQuote }: BundleCardProps) {
    const t = useTranslations("bundles");
    const locale = useLocale();
    const { user } = useUser();

    const name = locale === "fr" ? bundle.nameFr : bundle.nameEn;
    const description = locale === "fr" ? bundle.descriptionFr : bundle.descriptionEn;
    const idealFor = locale === "fr" ? bundle.idealForFr : bundle.idealForEn;

    const hasScreens = bundle.screenCount > 0;
    // The caller (BundlesSection) leaves onSubscribe undefined for a signed-in user
    // with no organization — there's no businessId to subscribe under. Without this
    // check the button rendered enabled and silently did nothing on click.
    const noOrganization = !!user && !onSubscribe;
    const unavailableForBuyer = isUnavailableForBuyer(buyerQuote);
    const disabled = !hasScreens || noOrganization || unavailableForBuyer;
    const isDiscounted = bundle.discountPercent > 0;

    // With a discount the subline compares per-screen before/after; otherwise it
    // keeps the plain "$X × N screens" form.
    const subline =
        isDiscounted && bundle.discountedPerScreenPrice != null && bundle.perScreenPrice != null
            ? t("card.sublineDiscounted", {
                  was: formatCurrency(bundle.perScreenPrice, { locale }),
                  now: formatCurrency(bundle.discountedPerScreenPrice, { locale }),
                  count: bundle.screenCount,
              })
            : bundle.perScreenPrice != null
              ? t("card.subline", {
                    price: formatCurrency(bundle.perScreenPrice, { locale }),
                    count: bundle.screenCount,
                })
              : t("card.sublineNoPrice", { count: bundle.screenCount });

    const features = Array.from({ length: FEATURE_COUNT }, (_, i) =>
        t(`features.${bundle.ruleType}.${i}`),
    );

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
        <Button fullWidth variant="light" radius="xl" component={Link} href="/dashboard/advertiser/subscriptions">
            {t("card.manageSubscription")}
        </Button>
    ) : (
        <Button
            fullWidth
            variant="gradient"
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
        <article className={styles.card} onPointerMove={trackGlassLight}>
            <div className={styles.head}>
                <span className={styles.nameChip}>
                    <span className={styles.dot} style={{ background: bundle.badgeColor, color: bundle.badgeColor }} aria-hidden />
                    {name}
                </span>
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
            </div>

            <div>
                <div className={styles.priceRow}>
                    <span className={styles.price}>
                        {formatCurrency(bundle.finalPrice ?? 0, { locale })}
                        <span className={styles.perMonth}>{t("card.perMonth")}</span>
                    </span>
                    {isDiscounted && (
                        <span className={styles.was}>{formatCurrency(bundle.basePrice ?? 0, { locale })}</span>
                    )}
                </div>
                <div className={styles.subline}>{subline}</div>
                <BuyerQuoteNote buyerQuote={buyerQuote} />
            </div>

            {description && <p className={styles.featureDescription} style={{ margin: 0, fontSize: 14 }}>{description}</p>}

            <hr className={styles.hairline} />

            <ul className={styles.checks}>
                {features.map((feature, i) => (
                    <li key={i} className={styles.check}>
                        <span className={styles.checkIcon} aria-hidden>
                            <IconCheck size={12} stroke={3} />
                        </span>
                        {feature}
                    </li>
                ))}
            </ul>

            {idealFor && (
                <p className={styles.idealFor} style={{ margin: 0 }}>
                    <strong>{t("card.idealFor")}</strong> {idealFor}
                </p>
            )}

            {/* Push the CTA to the bottom so cards of varying content align. */}
            <div className={styles.cta}>
                {tooltipLabel ? (
                    <Tooltip label={tooltipLabel} withArrow>
                        {/* Tooltip needs a non-disabled wrapper to receive hover events. */}
                        <Box>{subscribeButton}</Box>
                    </Tooltip>
                ) : (
                    subscribeButton
                )}
            </div>
        </article>
    );
}

export default BundleCard;
