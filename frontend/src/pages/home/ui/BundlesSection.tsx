"use client";

import { Box, Container, Grid, GridCol, ScrollArea, SegmentedControl, Skeleton, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Bundle, BundlePriceQuote, BundleRuleType } from "@/entities/bundle";
import { getAllBundles, getBundleQuotes } from "@/features/bundle-management";
import { getBundleSubscriptions } from "@/features/bundle-subscription";
import { useOrganization } from "@/entities/organization";
import { BundleCard } from "@/entities/bundle";
import { BundleCardLarge } from "@/entities/bundle";
import section from "./Section.module.css";
import classes from "./BundlesSection.module.css";

// The checkout and Stripe with it: only for visitors who press Subscribe.
const BundleSubscribeModal = dynamic(() => import("./BundleSubscribeModal").then((m) => m.BundleSubscribeModal), { ssr: false });

// Statuses that occupy a business's one-live-subscription-per-bundle slot (brief
// req. 13) — CANCELED does not, since resubscribing to a bundle after cancelling
// is explicitly allowed.
const LIVE_STATUSES = new Set(["INCOMPLETE", "ACTIVE", "PAST_DUE"]);

type TabValue = BundleRuleType;

// Tab order matches the redesign prototype: whole network first, then narrowing scopes.
const TABS: TabValue[] = ["FULL_NETWORK", "REGION", "CITY", "VENUE"];

interface BundlesSectionProps {
    /** Network-wide counts fed to the full-network feature card's stat row. */
    stats?: { citiesCovered: number; venueTypes: number } | null;
}

/**
 * Bundle discovery as a home-page section (below "How it works"), not a standalone
 * route. Reuses the public GET /bundles and the BundleCard widget; the id lets the
 * section be linked to if a nav anchor is ever reintroduced.
 */
export function BundlesSection({ stats }: BundlesSectionProps) {
    const t = useTranslations("bundles");

    const { organization } = useOrganization();

    const [bundles, setBundles] = useState<Bundle[]>([]);
    const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
    const [activeTab, setActiveTab] = useState<TabValue>("FULL_NETWORK");
    const [subscribingTo, setSubscribingTo] = useState<Bundle | null>(null);
    // Fetched with the first press, then kept for its closing animation.
    const [modalNeeded, setModalNeeded] = useState(false);
    const subscribe = (bundle: Bundle) => {
        setModalNeeded(true);
        setSubscribingTo(bundle);
    };
    const [subscribedBundleIds, setSubscribedBundleIds] = useState<Set<string>>(new Set());
    const [buyerQuotes, setBuyerQuotes] = useState<Map<string, BundlePriceQuote>>(new Map());

    // Load once and filter tabs client-side — the active bundle set is small, so a
    // refetch per tab would be wasteful. Inlined async IIFE with a cancelled guard
    // is the react-hooks/set-state-in-effect-safe pattern used across the repo.
    useEffect(() => {
        let cancelled = false;

        (async () => {
            setStatus("loading");
            try {
                const data = await getAllBundles(undefined, true);
                if (!cancelled) {
                    setBundles(data);
                    setStatus("ready");
                }
            } catch {
                if (!cancelled) {
                    setStatus("error");
                    notifications.show({ title: t("loadFailed"), message: "", color: "red" });
                }
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [t]);

    // Card-level "already subscribed" state (D46) — a cheap authenticated fetch so a
    // business doesn't have to hit the subscribe 409 to learn it already holds a bundle.
    // Silently skipped/cleared without an organization; failure here shouldn't block
    // browsing, so it's not surfaced as a page-level error like the bundles fetch above.
    useEffect(() => {
        let cancelled = false;

        (async () => {
            if (!organization) {
                if (!cancelled) {
                    setSubscribedBundleIds(new Set());
                }
                return;
            }

            try {
                const subscriptions = await getBundleSubscriptions(organization.businessId);
                if (!cancelled) {
                    setSubscribedBundleIds(
                        new Set(
                            subscriptions
                                .filter((s) => LIVE_STATUSES.has(s.status))
                                .map((s) => s.bundleId),
                        ),
                    );
                }
            } catch {
                if (!cancelled) {
                    setSubscribedBundleIds(new Set());
                }
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [organization]);

    // P4: an advertiser with a business type doesn't get the screens in that venue, so the
    // public card overstates what they'd receive and pay. Fetch their own quote for every
    // bundle in one call; the cards keep the public numbers and add a note. Only advertisers
    // with a type can differ from the public listing, so everyone else skips the request.
    const businessTypeVenueId = organization?.roles?.advertiser ? organization.businessTypeVenueId ?? null : null;
    const businessId = organization?.businessId ?? null;
    useEffect(() => {
        let cancelled = false;

        (async () => {
            if (!businessId || !businessTypeVenueId) {
                if (!cancelled) {
                    setBuyerQuotes(new Map());
                }
                return;
            }

            try {
                const quotes = await getBundleQuotes(businessId);
                if (!cancelled) {
                    setBuyerQuotes(new Map(quotes.map((q) => [q.bundleId, q])));
                }
            } catch {
                // Non-blocking: without it the cards show the public numbers and the
                // subscribe modal still shows this buyer's own quote.
                if (!cancelled) {
                    setBuyerQuotes(new Map());
                }
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [businessId, businessTypeVenueId]);

    // A bundle the business already holds keeps the price it was bought at; the buyer quote
    // describes a new purchase, so showing it there would contradict what they actually pay.
    const quoteFor = (bundleId: string) =>
        subscribedBundleIds.has(bundleId) ? null : buyerQuotes.get(bundleId);

    const visibleBundles = useMemo(
        () => bundles.filter((b) => b.ruleType === activeTab),
        [bundles, activeTab],
    );

    // An authenticated user with no organization has no businessId to subscribe under, so
    // the CTA stays inert rather than opening a modal that could never submit.
    const onSubscribe = organization ? subscribe : undefined;

    return (
        <Box component="section" id="bundles" className={`${section.screen} ${classes.section}`} data-mascot="bundles">
            <Container size={1280}>
                <Stack gap="lg" className={classes.stack}>
                    <div className={classes.head}>
                        <h2 className={section.title}>{t("title")}</h2>
                        <p className={section.lead}>{t("subtitle")}</p>
                    </div>

                    {/* A glass capsule whose pill glides between scopes; it scrolls sideways on
                        narrow phones rather than wrapping. */}
                    <ScrollArea type="never" offsetScrollbars={false} data-mascot="bundle-switch">
                        <SegmentedControl
                            value={activeTab}
                            onChange={(v) => setActiveTab((v as TabValue) ?? "FULL_NETWORK")}
                            radius="xl"
                            size="md"
                            classNames={{ root: classes.switch, indicator: classes.switchIndicator, label: classes.switchLabel }}
                            data={TABS.map((tab) => ({ value: tab, label: t(`tabs.${tab}`) }))}
                        />
                    </ScrollArea>

                    {status === "loading" ? (
                        <Grid w="100%" aria-busy="true">
                            {[0, 1, 2].map((i) => (
                                <GridCol key={i} span={{ base: 12, sm: 6, md: 4 }}>
                                    <Skeleton h={360} radius={22} />
                                </GridCol>
                            ))}
                        </Grid>
                    ) : status === "error" ? (
                        <Stack h="20em" justify="center" align="center">
                            <Text>{t("loadFailed")}</Text>
                        </Stack>
                    ) : visibleBundles.length === 0 ? (
                        <Stack h="20em" justify="center" align="center">
                            <Text size="xl">{t("empty.title")}</Text>
                            <Text c="dimmed">{t("empty.subtitle")}</Text>
                        </Stack>
                    ) : (
                        <Grid w="100%" key={activeTab} classNames={{ inner: classes.cards, col: classes.cardCol }}>
                            {visibleBundles.map((bundle, index) =>
                                bundle.ruleType === "FULL_NETWORK" ? (
                                    // The flagship full-network bundle spans the full row as a feature card.
                                    <GridCol key={bundle.bundleId} span={12} style={{ "--card-index": index } as CSSProperties}>
                                        <BundleCardLarge
                                            bundle={bundle}
                                            stats={stats}
                                            onSubscribe={onSubscribe}
                                            alreadySubscribed={subscribedBundleIds.has(bundle.bundleId)}
                                            buyerQuote={quoteFor(bundle.bundleId)}
                                        />
                                    </GridCol>
                                ) : (
                                    <GridCol key={bundle.bundleId} span={{ base: 12, sm: 6, md: 4, lg: 3 }} style={{ "--card-index": index } as CSSProperties}>
                                        <BundleCard
                                            bundle={bundle}
                                            onSubscribe={onSubscribe}
                                            alreadySubscribed={subscribedBundleIds.has(bundle.bundleId)}
                                            buyerQuote={quoteFor(bundle.bundleId)}
                                        />
                                    </GridCol>
                                ),
                            )}
                        </Grid>
                    )}
                </Stack>
            </Container>

            {modalNeeded && (
                <BundleSubscribeModal
                    opened={subscribingTo !== null}
                    onClose={() => setSubscribingTo(null)}
                    bundle={subscribingTo}
                    businessId={organization?.businessId ?? null}
                />
            )}
        </Box>
    );
}

export default BundlesSection;
