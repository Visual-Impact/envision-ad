import type { ReactNode } from "react";
import { DashboardLayout } from "@/app/layouts";
import { PageMessages } from "@/app/providers";

export default function Layout({ children }: { children: ReactNode }) {
    return (
        <PageMessages>
            <DashboardLayout>{children}</DashboardLayout>
        </PageMessages>
    );
}
