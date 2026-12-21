"use client";

import React from "react";
import { useLocalStorage, useMediaQuery } from "@mantine/hooks";
import { Box, Center, Group, Loader, Paper, UnstyledButton } from "@mantine/core";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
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
        <Box>
            <Group align="flex-start" gap="lg" wrap="nowrap" px={{ base: 0, md: "lg" }} py={{ base: 0, md: "lg" }}>
                {!isMobile && (!!organization || isAdmin) && (
                    <Box
                        component="aside"
                        className={styles.sidebar}
                        w={collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH}
                    >
                        <Paper
                            p="md"
                            radius="lg"
                            shadow="sm"
                            withBorder
                            bg="gray.0"
                            className={styles.panel}
                        >
                            <SideBar collapsed={collapsed} />
                        </Paper>
                        <UnstyledButton
                            className={styles.toggle}
                            onClick={() => setCollapsed((value) => !value)}
                            aria-label={collapsed ? t("expand") : t("collapse")}
                            title={collapsed ? t("expand") : t("collapse")}
                            aria-expanded={!collapsed}
                        >
                            {collapsed ? <IconChevronRight size={16} stroke={2} /> : <IconChevronLeft size={16} stroke={2} />}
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