import type { ComponentProps, ElementType, ReactNode } from "react";
import { NavLink, Stack, Accordion, Divider, Tooltip } from "@mantine/core";
import { Link, usePathname } from "@/shared/lib/i18n";
import {
    IconAd,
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

function SideBarLink({ href, label, icon: Icon, active, collapsed = false }: SideBarLinkProps) {
    const chip = (
        <span className={joinClassNames(styles.iconChip, active && styles.iconChipActive)}>
            <Icon size={16} stroke={1.75} />
        </span>
    );

    if (collapsed) {
        return (
            <Tooltip label={label} position="right" withArrow openDelay={150}>
                <NavLink
                    component={Link}
                    href={href}
                    aria-label={label}
                    label={chip}
                    active={active}
                    className={joinClassNames(styles.navLink, styles.navLinkCollapsed, active && styles.navLinkActive)}
                />
            </Tooltip>
        );
    }

    return (
        <NavLink
            component={Link}
            href={href}
            label={label}
            leftSection={chip}
            active={active}
            className={joinClassNames(styles.navLink, active && styles.navLinkActive)}
        />
    );
}

interface SideBarProps {
    /** Icon-only rail: section headers are hidden and labels move into tooltips. */
    collapsed?: boolean;
}

interface SideBarSection {
    value: string;
    title: string;
    items: ReactNode[];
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

    if (collapsed) {
        return (
            <Stack gap={6} align="center">
                {sections.map((section, index) => (
                    <Stack key={section.value} gap={6} align="center" w="100%">
                        {index > 0 && <Divider w="60%" my={4} />}
                        {section.items}
                    </Stack>
                ))}
            </Stack>
        );
    }

    return (
        <Accordion
            multiple
            variant="separated"
            defaultValue={["organization", "media-owner", "advertiser", "admin"]}
            className={styles.accordion}
            classNames={{
                item: styles.accordionItem,
                control: styles.accordionControl,
                label: styles.accordionLabel,
                panel: styles.accordionPanel,
            }}
        >
            {sections.map((section) => (
                <Accordion.Item key={section.value} value={section.value}>
                    <Accordion.Control>{section.title}</Accordion.Control>
                    <Accordion.Panel>
                        <Stack gap="xs">{section.items}</Stack>
                    </Accordion.Panel>
                </Accordion.Item>
            ))}
        </Accordion>
    );
}
