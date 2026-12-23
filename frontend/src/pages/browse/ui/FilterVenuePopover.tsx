"use client";

import { Button, Group, Popover, PopoverDropdown, PopoverTarget, Stack, Text } from "@mantine/core";
import { useLocale, useTranslations } from "next-intl";
import { Dispatch, SetStateAction, useEffect, useState } from "react";
import { Venue } from "@/entities/venue";
import { getAllVenues } from "@/features/venue-management";
import { FilterChip, filterPopoverProps } from "./FilterChip";
import classes from "./FilterChip.module.css";

interface FilterVenuePopoverProps {
    id?: string;
    selectedVenueIds: string[];
    setSelectedVenueIds: Dispatch<SetStateAction<string[]>>;
}

export function FilterVenuePopover({ id, selectedVenueIds, setSelectedVenueIds }: FilterVenuePopoverProps) {
    const t = useTranslations("browse.browseactions.filters");
    const locale = useLocale();
    const [opened, setOpened] = useState(false);
    const [venues, setVenues] = useState<Venue[]>([]);
    const [draft, setDraft] = useState<string[]>(selectedVenueIds);

    useEffect(() => {
        getAllVenues(locale).then(setVenues).catch(() => setVenues([]));
    }, [locale]);


    function toggleDraft(venueId: string) {
        setDraft(prev =>
            prev.includes(venueId) ? prev.filter(id => id !== venueId) : [...prev, venueId]
        );
    }

    function handleApply() {
        setSelectedVenueIds(draft);
        setOpened(false);
    }

    function handleReset() {
        setDraft([]);
        setSelectedVenueIds([]);
        setOpened(false);
    }

    if (venues.length === 0) return null;

    const isActive = selectedVenueIds.length > 0;

    function getButtonLabel() {
        if (!isActive) return t("venue");
        const names = selectedVenueIds.map(id => {
            const v = venues.find(v => v.venueId === id);
            return v ? (locale === "fr" ? v.nameFr : v.nameEn) : null;
        }).filter(Boolean) as string[];
        if (names.length === 1) return names[0];
        if (names.length === 2) return names.join(", ");
        return `${names[0]}, ${names[1]} +${names.length - 2}`;
    }

    return (
        <Popover id={id} opened={opened} onChange={setOpened} trapFocus keepMounted {...filterPopoverProps}>
            <PopoverTarget>
                <FilterChip active={isActive} opened={opened} onClick={() => { if (!opened) setDraft(selectedVenueIds); setOpened(o => !o); }}>
                    {getButtonLabel()}
                </FilterChip>
            </PopoverTarget>
            <PopoverDropdown>
                <Stack gap="xs">
                    <Text size="sm" fw={500}>{t("venue")}</Text>
                    <Group gap={6} wrap="wrap" maw={300}>
                        {venues.map(venue => {
                            const isSelected = draft.includes(venue.venueId);
                            const name = locale === "fr" ? venue.nameFr : venue.nameEn;
                            return (
                                <button
                                    key={venue.venueId}
                                    type="button"
                                    className={classes.venue}
                                    aria-pressed={isSelected}
                                    onClick={() => toggleDraft(venue.venueId)}
                                >
                                    <span className={classes.dot} style={{ background: venue.colorCode }} aria-hidden="true" />
                                    {name}
                                </button>
                            );
                        })}
                    </Group>
                </Stack>
                <Group justify={isActive ? "space-between" : "flex-end"} mt="md">
                    {isActive && (
                        <Button size="xs" radius="xl" variant="subtle" color="gray.7" onClick={handleReset}>
                            {t("clear")}
                        </Button>
                    )}
                    <Button size="xs" radius="xl" className={classes.apply} onClick={handleApply}>
                        {t("showresults")}
                    </Button>
                </Group>
            </PopoverDropdown>
        </Popover>
    );
}
