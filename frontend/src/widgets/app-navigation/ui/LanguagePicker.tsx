import { useTransition } from "react";
import { UnstyledButton } from "@mantine/core";
import { useRouter, usePathname } from "@/shared/lib/i18n";
import { useLocale } from "next-intl";
import { useUser } from "@auth0/nextjs-auth0/client";
import { useSearchParams } from "next/navigation";
import styles from "./LanguagePicker.module.css";

const locales = [
  { locale: "en", label: "EN" },
  { locale: "fr", label: "FR" },
];

export function LanguagePicker() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentLocale = useLocale();
  const [isPending, startTransition] = useTransition();
  const { user } = useUser();

  const handleToggle = async () => {
    const nextLocale = currentLocale === "en" ? "fr" : "en";

    if (user) {
      try {
        const response = await fetch(`/api/auth0/update-user-language/${encodeURIComponent(user.sub)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ locale: nextLocale }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          console.error('Failed to save language preference:', response.status, errorData.error || response.statusText);
        }
      } catch (err) {
        console.error('Failed to save language preference', err);
      }
    }

    startTransition(() => {
      router.replace(
          {
            pathname,
            query: Object.fromEntries(searchParams?.entries() || [])
          },
          { locale: nextLocale }
      );
    });
  };

  const current =
      locales.find((item) => item.locale !== currentLocale) || locales[1];

  return (
      <UnstyledButton
          className={styles.button}
          onClick={handleToggle}
          disabled={isPending}
          aria-label={`Switch language: ${current.label}`}
      >
        {current.label}
      </UnstyledButton>
  );
}