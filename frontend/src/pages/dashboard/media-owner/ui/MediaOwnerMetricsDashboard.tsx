"use client";

import { Group, Select } from "@mantine/core";
import { DatePickerInput } from "@mantine/dates";
import {
    IconArrowDownRight,
    IconArrowUpRight,
    IconChartBar,
    IconCoin,
    IconSpeakerphone,
    IconTrendingUp,
} from "@tabler/icons-react";
import { useLocale, useTranslations } from "next-intl";
import type { ElementType } from "react";
import { DashboardHeader, StatStrip, type StatStripItem } from "@/shared/ui";
import { PayoutHistorySection } from "@/pages/dashboard/media-owner/ui/metrics-dashboard/PayoutHistorySection";
import type { OverviewPeriod } from "@/pages/dashboard/media-owner/model/metricsTypes";
import type { MetricsKpi } from "@/pages/dashboard/media-owner/model/mockMetrics";
import { useMediaOwnerMetricsData } from "@/pages/dashboard/media-owner/model/useMediaOwnerMetricsData";
import { formatCurrency } from "@/pages/dashboard/media-owner/lib/metrics/formatting-utils";
import styles from "./MediaOwnerMetricsDashboard.module.css";

const kpiIconMap: Record<string, ElementType> = {
    weeklyEarnings: IconCoin,
    monthlyEarnings: IconChartBar,
    yearlyEarnings: IconTrendingUp,
    activeCampaigns: IconSpeakerphone,
};

/**
 * Media-owner metrics.
 *
 * P1 M6 (decision D41) removed four sections that were derived from reservations and have no
 * bundle-era source: the earnings trend chart, revenue by location, revenue by media location,
 * and active-campaign details. Each was keyed on a reservation's own `startDate`/`endDate` and
 * its single `mediaId`; a bundle subscription has neither — it covers many screens at once with
 * no per-screen date range, and the split that would let these be rebuilt lives in
 * `bundle_subscription_items`, which no media-owner-facing endpoint exposes.
 *
 * Rebuilding them on subscription data is tracked for M7 rather than treated as an accepted
 * loss. What remains — earnings KPIs and payout history — is sourced from the `bundle_payouts`
 * ledger, i.e. money that actually moved.
 */
export default function MediaOwnerMetricsDashboard() {
    const t = useTranslations("mediaOwnerMetrics");
    const locale = useLocale();
    const {
        overviewPeriod,
        setOverviewPeriod,
        dateRange,
        setDateRange,
        kpis,
        payoutHistoryRows,
        payoutPage,
        payoutTotalPages,
        setPayoutPage,
    } = useMediaOwnerMetricsData();

    const toStat = (kpi: MetricsKpi): StatStripItem => {
        const Icon = kpiIconMap[kpi.id] ?? IconChartBar;
        const isUp = kpi.trend === "up";
        // No previous period to compare against: show a neutral dash and no "increase" claim.
        const hasDelta = kpi.deltaPercent > 0;
        return {
            key: kpi.id,
            label: t(`cards.${kpi.id}`),
            value: kpi.id === "activeCampaigns" ? kpi.value.toString() : formatCurrency(kpi.value, { locale }),
            description: hasDelta
                ? t(isUp ? "cards.increaseComparedToLastPeriod" : "cards.decreaseComparedToLastPeriod")
                : undefined,
            icon: <Icon size={15} stroke={2} />,
            trend: (
                <span className={styles.trend} data-direction={hasDelta ? (isUp ? "up" : "down") : "flat"}>
                    {hasDelta && (isUp ? <IconArrowUpRight size={13} stroke={2.25} /> : <IconArrowDownRight size={13} stroke={2.25} />)}
                    {hasDelta ? `${kpi.deltaPercent}%` : "--"}
                </span>
            ),
        };
    };

    // The period only filters payout history, so its controls sit in that panel's header.
    const periodControls = (
        <Group gap="xs" wrap="wrap">
            {overviewPeriod === "custom" && (
                <DatePickerInput
                    type="range"
                    size="xs"
                    radius="md"
                    value={dateRange}
                    onChange={(val) => setDateRange(val as [Date | null, Date | null])}
                    placeholder={t("period.customPlaceholder")}
                    aria-label={t("period.customPlaceholder")}
                    w={240}
                    clearable
                />
            )}
            <Select
                size="xs"
                radius="md"
                aria-label={t("period.label")}
                value={overviewPeriod}
                onChange={(value) => setOverviewPeriod((value ?? "weekly") as OverviewPeriod)}
                data={[
                    { value: "allTime", label: t("period.allTime") },
                    { value: "yearly", label: t("period.yearly") },
                    { value: "monthly", label: t("period.monthly") },
                    { value: "weekly", label: t("period.weekly") },
                    { value: "custom", label: t("period.custom") },
                ]}
                allowDeselect={false}
                w={130}
            />
        </Group>
    );

    return (
        <div className={styles.page}>
            <DashboardHeader title={t("title")} />

            <StatStrip items={kpis.map(toStat)} />

            <PayoutHistorySection
                rows={payoutHistoryRows}
                currentPage={payoutPage}
                totalPages={payoutTotalPages}
                onPageChange={setPayoutPage}
                controls={periodControls}
            />
        </div>
    );
}
