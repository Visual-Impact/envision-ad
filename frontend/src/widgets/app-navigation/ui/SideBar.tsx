"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { ComponentProps, ElementType, ReactNode } from "react";
import { Collapse, NavLink, Tooltip, UnstyledButton } from "@mantine/core";
import { Link, usePathname } from "@/shared/lib/i18n";
import {
    IconAd,
    IconChevronDown,
    IconDeviceTv,
    IconLayoutDashboard,
    IconUsers,
    IconShieldCheck,
    IconDiscountCheck,
    IconChartDots,
    IconFileDescription,
    IconRepeat,
    IconTag,
    IconStack2,
    IconSettings,
    IconTicket,
    IconUserPlus,
} from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import { usePermissions } from "@/shared/lib/permissions";
import { useOrganization } from "@/entities/organization";
import styles from "./SideBar.module.css";

function joinClassNames(...classes: Array<string | false | undefined>) {
    return classes.filter(Boolean).join(" ");
}

interface SideBarLinkProps {
    href: ComponentProps<typeof Link>["href"];
    label: string;
    icon: ElementType;
    active: boolean;
    collapsed?: boolean;
}

// One structure for both widths: in the rail the label is clipped and faded rather than
// swapped out, so the icons stay put while the panel narrows around them.
function SideBarLink({ href, label, icon: Icon, active, collapsed = false }: SideBarLinkProps) {
    return (
        <Tooltip label={label} position="right" withArrow openDelay={150} disabled={!collapsed}>
            <NavLink
                component={Link}
                href={href}
                aria-label={collapsed ? label : undefined}
                aria-current={active ? "page" : undefined}
                label={<span className={styles.linkLabel}>{label}</span>}
                leftSection={
                    <span className={joinClassNames(styles.iconChip, active && styles.iconChipActive)}>
                        <Icon size={16} stroke={1.75} />
                    </span>
                }
                active={active}
                className={joinClassNames(styles.navLink, active && styles.navLinkActive)}
            />
        </Tooltip>
    );
}

interface SideBarProps {
    /** Icon-only rail: section headers become dividers and labels move into tooltips. */
    collapsed?: boolean;
}

interface SideBarSection {
    value: string;
    title: string;
    items: ReactNode[];
}

interface IndicatorBox {
    top: number;
    height: number;
}

export default function SideBar({ collapsed = false }: SideBarProps) {
    const { permissions } = usePermissions();
    const { organization } = useOrganization();
    const pathname = usePathname();
    const t = useTranslations("sideBar");

    const mediaOwnerNavItems = organization?.roles?.mediaOwner ? [
        permissions.includes("read:media") && (
            <SideBarLink
                collapsed={collapsed}
                key="metrics"
                href="/dashboard/media-owner/metrics"
                label={t("media-owner.metrics")}
                icon={IconChartDots}
                active={!!pathname?.includes("/media-owner/metrics")}
            />
        ),
        permissions.includes("create:media") && (
            <SideBarLink
                collapsed={collapsed}
                key="media"
                href="/dashboard/media-owner/locations"
                label={t("media-owner.media")}
                icon={IconDeviceTv}
                active={!!pathname?.includes("/media-owner/locations")}
            />
        ),
        permissions.includes("create:media") && (
            <SideBarLink
                collapsed={collapsed}
                key="proof"
                href="/dashboard/media-owner/proof"
                label={t("media-owner.proof")}
                icon={IconFileDescription}
                active={!!pathname?.endsWith("/media-owner/proof")}
            />
        ),
    ].filter(Boolean) : [];

    const advertiserNavItems = organization?.roles?.advertiser ? [
        permissions.includes("read:campaign") && (
            <SideBarLink
                collapsed={collapsed}
                key="metricOverview"
                href="/dashboard/advertiser/metrics"
                label={t("advertiser.metricOverview")}
                icon={IconChartDots}
                active={pathname === "/dashboard/advertiser/metrics"}
            />
        ),
        permissions.includes("read:campaign") && (
            <SideBarLink
                collapsed={collapsed}
                key="campaigns"
                href="/dashboard/advertiser/campaigns"
                label={t("advertiser.myAds")}
                icon={IconAd}
                active={!!pathname?.endsWith("/advertiser/campaigns")}
            />
        ),
        // Gated on read:campaign rather than a new Auth0 permission — it is already the
        // advertiser-role marker, and D21 established that this flow should not be made
        // hostage to a tenant change.
        permissions.includes("read:campaign") && (
            <SideBarLink
                collapsed={collapsed}
                key="subscriptions"
                href="/dashboard/advertiser/subscriptions"
                label={t("advertiser.subscriptions")}
                icon={IconRepeat}
                active={!!pathname?.endsWith("/advertiser/subscriptions")}
            />
        ),
    ].filter(Boolean) : [];

    const adminNavItems = [
        permissions.includes("patch:media_status") && (
            <SideBarLink
                collapsed={collapsed}
                key="adminMetrics"
                href="/dashboard/admin/metrics"
                label={t("admin.metrics")}
                icon={IconChartDots}
                active={!!pathname?.includes("/dashboard/admin/metrics")}
            />
        ),
        permissions.includes("update:verification") && (
            <SideBarLink
                collapsed={collapsed}
                key="pendingMedia"
                href="/dashboard/admin/media/pending"
                label={t("admin.pendingMedia")}
                icon={IconShieldCheck}
                active={!!pathname?.includes("/dashboard/admin/media/pending")}
            />
        ),
        permissions.includes("update:verification") && (
            <SideBarLink
                collapsed={collapsed}
                key="pendingOrganizations"
                href="/dashboard/admin/organization/verification"
                label={t("admin.pendingOrganizations")}
                icon={IconDiscountCheck}
                active={!!pathname?.includes("/dashboard/admin/organization/verification")}
            />
        ),
        permissions.includes("manage:venues") && (
            <SideBarLink
                collapsed={collapsed}
                key="venues"
                href="/dashboard/admin/venues"
                label={t("admin.venues")}
                icon={IconTag}
                active={!!pathname?.includes("/dashboard/admin/venues")}
            />
        ),
        permissions.includes("manage:bundles") && (
            <SideBarLink
                collapsed={collapsed}
                key="bundles"
                href="/dashboard/admin/bundles"
                label={t("admin.bundles")}
                icon={IconStack2}
                active={!!pathname?.includes("/dashboard/admin/bundles")}
            />
        ),
        permissions.includes("manage:coupons") && (
            <SideBarLink
                collapsed={collapsed}
                key="coupons"
                href="/dashboard/admin/coupons"
                label={t("admin.coupons")}
                icon={IconTicket}
                active={!!pathname?.includes("/dashboard/admin/coupons")}
            />
        ),
        permissions.includes("manage:accounts") && (
            <SideBarLink
                collapsed={collapsed}
                key="accounts"
                href="/dashboard/admin/accounts"
                label={t("admin.accounts")}
                icon={IconUserPlus}
                active={!!pathname?.includes("/dashboard/admin/accounts")}
            />
        ),
        permissions.includes("manage:settings") && (
            <SideBarLink
                collapsed={collapsed}
                key="settings"
                href="/dashboard/admin/settings"
                label={t("admin.settings")}
                icon={IconSettings}
                active={!!pathname?.includes("/dashboard/admin/settings")}
            />
        ),
    ].filter(Boolean);

    const organizationNavItems = [
        <SideBarLink
            collapsed={collapsed}
            key="organizationOverview"
            href="/dashboard/organization/overview"
            label={t("organization.overview")}
            icon={IconLayoutDashboard}
            active={!!pathname?.endsWith("/organization/overview")}
        />,
        permissions.includes("read:employee") && (
            <SideBarLink
                collapsed={collapsed}
                key="employees"
                href="/dashboard/organization/employees"
                label={t("organization.employees")}
                icon={IconUsers}
                active={!!pathname?.endsWith("/organization/employees")}
            />
        ),
    ].filter(Boolean);

    const sections: SideBarSection[] = [
        { value: "advertiser", title: t("advertiserTitle"), items: advertiserNavItems },
        { value: "media-owner", title: t("mediaOwnerTitle"), items: mediaOwnerNavItems },
        { value: "organization", title: t("organizationTitle"), items: adminNavItems.length === 0 ? organizationNavItems : [] },
        { value: "admin", title: t("adminTitle"), items: adminNavItems },
    ].filter((section) => section.items.length > 0);

    const [closedSections, setClosedSections] = useState<string[]>([]);
    const toggleSection = (value: string) =>
        setClosedSections((current) =>
            current.includes(value) ? current.filter((v) => v !== value) : [...current, value],
        );

    // A single highlight that glides to the active link instead of each link painting its own.
    const rootRef = useRef<HTMLDivElement>(null);
    const [indicator, setIndicator] = useState<IndicatorBox | null>(null);
    const measure = useCallback(() => {
        const root = rootRef.current;
        const active = root?.querySelector<HTMLElement>("a[data-active]");
        if (!root || !active || active.offsetHeight === 0 || !active.offsetParent) {
            setIndicator(null);
            return;
        }
        const rootBox = root.getBoundingClientRect();
        const box = active.getBoundingClientRect();
        // Inside a section that is still opening or closing, Collapse clips the link.
        const clip = active.closest<HTMLElement>("[data-section-body]")?.getBoundingClientRect();
        if (clip && (box.bottom > clip.bottom + 1 || box.top < clip.top - 1)) {
            setIndicator(null);
            return;
        }
        setIndicator({ top: box.top - rootBox.top, height: box.height });
    }, []);

    useLayoutEffect(() => {
        measure();
        const root = rootRef.current;
        if (!root) return;
        const observer = new ResizeObserver(measure);
        observer.observe(root);
        return () => observer.disconnect();
    }, [measure, pathname, collapsed, closedSections]);

    return (
        <div ref={rootRef} className={styles.root} data-collapsed={collapsed || undefined}>
            <span
                aria-hidden
                className={styles.indicator}
                data-visible={indicator ? true : undefined}
                style={indicator ? { transform: `translateY(${indicator.top}px)`, height: indicator.height } : undefined}
            />
            {sections.map((section) => {
                const open = collapsed || !closedSections.includes(section.value);
                const bodyId = `sidebar-section-${section.value}`;
                return (
                    <section key={section.value} className={styles.section}>
                        <UnstyledButton
                            className={styles.sectionHeader}
                            onClick={() => toggleSection(section.value)}
                            aria-expanded={open}
                            aria-controls={bodyId}
                            disabled={collapsed}
                            tabIndex={collapsed ? -1 : undefined}
                        >
                            <span className={styles.sectionTitle}>{section.title}</span>
                            <IconChevronDown
                                size={14}
                                stroke={2}
                                className={styles.sectionChevron}
                                data-open={open || undefined}
                            />
                        </UnstyledButton>
                        <Collapse in={open} id={bodyId} data-section-body transitionDuration={220}>
                            <div className={styles.sectionBody}>{section.items}</div>
                        </Collapse>
                    </section>
                );
            })}
        </div>
    );
}
