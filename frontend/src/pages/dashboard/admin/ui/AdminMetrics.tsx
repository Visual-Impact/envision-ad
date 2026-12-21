"use client";

import { useEffect, useState } from "react";
import { Skeleton, Text } from "@mantine/core";
import {
  IconBuilding,
  IconCurrencyDollar,
  IconDeviceTv,
  IconUsers,
} from "@tabler/icons-react";
import { useTranslations } from "next-intl";

import {
  getAdminOverview,
  type AdminOverviewResponse,
} from "../api";

import { DashboardHeader, GlassPanel, StatStrip } from "@/shared/ui";
import styles from "./AdminMetrics.module.css";

export default function AdminMetricsPage() {
  const t = useTranslations("admin.metricsPage");

  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await getAdminOverview();
        if (!cancelled) setData(res);
      } catch (e) {
        console.error(e);
        if (!cancelled) setError(t("errors.loadFailed"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [t]);

  if (loading) {
    return (
        <main className={styles.page} role="status" aria-live="polite" aria-label={t("loading")}>
          <Skeleton h={34} w={240} radius="md" />
          <Skeleton h={120} radius={20} />
          <Skeleton h={150} radius={20} />
        </main>
    );
  }

  if (error) {
    return (
        <main className={styles.page}>
          <DashboardHeader title={t("title")} />
          <Text c="red" fw={500} role="alert">
            {error}
          </Text>
        </main>
    );
  }

  if (!data) return <Text p="md">{t("empty")}</Text>;

  const mediaOwners = Number(data.totalMediaOwners ?? 0);
  const advertisers = Number(data.totalAdvertisers ?? 0);
  const totalRoles = mediaOwners + advertisers;
  const pct = (value: number) => (totalRoles ? Math.round((value / totalRoles) * 100) : 0);

  return (
      <main className={styles.page}>
        <DashboardHeader title={t("title")} />

        {/*
          The first figure reports MRR, not cumulative revenue (P1 M6, decision D43). Before bundles
          it summed every CONFIRMED reservation's total_price — a lifetime figure. Its bundle
          successor sums monthly_amount across ACTIVE/PAST_DUE subscriptions, which is a
          run-rate: the same number appears again next month rather than accumulating.
        */}
        <StatStrip
            items={[
              {
                key: "mrr",
                label: t("cards.monthlyRecurringRevenue"),
                value: `$${Number(data.totalPlatformRevenue ?? 0).toFixed(2)}`,
                description: t("cards.monthlyRecurringRevenueDesc"),
                icon: <IconCurrencyDollar size={15} stroke={2} />,
              },
              {
                key: "organizations",
                label: t("cards.totalOrganizations"),
                value: `${data.totalOrganizations ?? 0}`,
                description: t("cards.totalOrganizationsDesc"),
                icon: <IconBuilding size={15} stroke={2} />,
              },
              {
                key: "media",
                label: t("cards.totalMediaListings"),
                value: `${data.totalMediaListings ?? 0}`,
                description: t("cards.totalMediaListingsDesc"),
                icon: <IconDeviceTv size={15} stroke={2} />,
              },
              {
                key: "users",
                label: t("cards.totalUsers"),
                value: `${data.totalUsers ?? 0}`,
                description: t("cards.totalUsersDesc"),
                icon: <IconUsers size={15} stroke={2} />,
              },
            ]}
        />

        <GlassPanel aria-labelledby="admin-role-split">
          <div className={styles.panelHead}>
            <h2 id="admin-role-split" className={styles.panelTitle}>{t("chart.title")}</h2>
            <span className={styles.panelNote}>{t("chart.basedOn")}</span>
          </div>

          <div
              className={styles.bar}
              role="img"
              aria-label={t("chart.ariaLabel", {
                total: totalRoles,
                mediaOwners,
                advertisers,
              })}
          >
            {mediaOwners > 0 && <span className={styles.segOwners} style={{ flex: mediaOwners }} />}
            {advertisers > 0 && <span className={styles.segAdvertisers} style={{ flex: advertisers }} />}
          </div>

          <div className={styles.legend}>
            <div className={styles.legendItem}>
              <span className={styles.dot} style={{ background: "#0795ed" }} aria-hidden />
              <span className={styles.legendLabel}>{t("cards.mediaOwners")}</span>
              <span className={styles.legendValue}>
                {mediaOwners}
                <span className={styles.legendPct}>{pct(mediaOwners)}%</span>
              </span>
              <span className={styles.legendDesc}>{t("cards.mediaOwnersDesc")}</span>
            </div>
            <div className={styles.legendItem}>
              <span className={styles.dot} style={{ background: "#a855f7" }} aria-hidden />
              <span className={styles.legendLabel}>{t("cards.advertisers")}</span>
              <span className={styles.legendValue}>
                {advertisers}
                <span className={styles.legendPct}>{pct(advertisers)}%</span>
              </span>
              <span className={styles.legendDesc}>{t("cards.advertisersDesc")}</span>
            </div>
          </div>
        </GlassPanel>
      </main>
  );
}
