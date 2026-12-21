"use client";

import React from "react";
import { useLocalStorage, useMediaQuery } from "@mantine/hooks";
import { Box, Center, Group, Loader, UnstyledButton } from "@mantine/core";
import { IconChevronLeft } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import { SideBar } from "@/widgets/app-navigation";
import { useOrganization } from "@/entities/organization";
import { usePermissions } from "@/shared/lib/permissions";
import { isAdmin as computeIsAdmin } from "@/shared/lib/auth";
import styles from "./DashboardLayout.module.css";

const SIDEBAR_WIDTH = 260;
const SIDEBAR_COLLAPSED_WIDTH = 76;

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const isMobile = useMediaQuery("(max-width: 768px)");
    const { organization, loading: orgLoading } = useOrganization();
    const { permissions, loading: permissionsLoading } = usePermissions();
    const t = useTranslations("sideBar");
    const [collapsed, setCollapsed] = useLocalStorage({
        key: "envision-ad:sidebar-collapsed",
        defaultValue: false,
    });

    const isAdmin = computeIsAdmin(permissions);

    if (orgLoading || permissionsLoading) {
        return (
            <Center style={{ minHeight: "calc(100vh - 80px)" }}>
                <Loader />
            </Center>
        );
    }

    return (
        <Box className={styles.ground}>
            <Group align="flex-start" gap="lg" wrap="nowrap" px={{ base: 0, md: "lg" }} py={{ base: 0, md: "lg" }}>
                {!isMobile && (!!organization || isAdmin) && (
                    <Box
                        component="aside"
                        className={styles.sidebar}
                        w={collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH}
                    >
                        <div className={styles.panel}>
                            <SideBar collapsed={collapsed} />
                        </div>
                        <UnstyledButton
                            className={styles.toggle}
                            onClick={() => setCollapsed((value) => !value)}
                            aria-label={collapsed ? t("expand") : t("collapse")}
                            title={collapsed ? t("expand") : t("collapse")}
                            aria-expanded={!collapsed}
                        >
                            <IconChevronLeft size={14} stroke={2.25} className={styles.toggleIcon} data-flipped={collapsed || undefined} />
                        </UnstyledButton>
                    </Box>
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                    {children}
                </div>
            </Group>
        </Box>
    );
}