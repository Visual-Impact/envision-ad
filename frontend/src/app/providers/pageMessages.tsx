import type { AbstractIntlMessages } from "next-intl";
import { getLocale, getMessages, getTimeZone } from "next-intl/server";
import type { ReactNode } from "react";
import { IntlErrorProvider } from "./IntlErrorProvider";

// Texts that only the dashboard and the legal pages show. They are most of the
// messages file, so every other page is sent without them, and those pages
// bring them through PageMessages. A namespace used anywhere else must not be
// in this list, or its keys show up in place of its texts.
const PAGE_ONLY = new Set([
    "termsPage",
    "privacyPage",
    "AddAdModal",
    "CreateMediaLocationModal",
    "accountManagement",
    "activeCampaignSlot",
    "adCampaigns",
    "adRequests",
    "admin",
    "advertiserMetrics",
    "bundleManagement",
    "bundleSubscriptions",
    "couponManagement",
    "editAdVenueTags",
    "media",
    "mediaLocations",
    "mediaModal",
    "mediaOwnerMetrics",
    "onboarding",
    "paymentForm",
    "proofOfDisplay",
    "stripe",
    "stripeOnboarding",
    "venueManagement",
]);

/** The messages every page gets. */
export function sharedMessages(messages: AbstractIntlMessages): AbstractIntlMessages {
    return Object.fromEntries(Object.entries(messages).filter(([namespace]) => !PAGE_ONLY.has(namespace)));
}

/** Gives what is inside it all the messages. */
export async function PageMessages({ children }: { children: ReactNode }) {
    const [locale, messages, timeZone] = await Promise.all([getLocale(), getMessages(), getTimeZone()]);
    return (
        <IntlErrorProvider messages={messages} locale={locale} timeZone={timeZone}>
            {children}
        </IntlErrorProvider>
    );
}
