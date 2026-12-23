import type { Dispatch, ReactNode, SetStateAction } from "react";
import { SortOptions, SpecialSort } from "@/features/media-management";
import { Select } from "@mantine/core";
import { IconArrowsSort } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import classes from "./BrowsePage.module.css";

interface BrowseActionsProps {
    filters?: ReactNode;
    setSortBy: Dispatch<SetStateAction<string>>;
    sortSelectValue?: string;
}

/** Filters and sort: on phones the filters share one row and sort gets the next, all in view. */
export default function BrowseActions({ filters, setSortBy, sortSelectValue }: BrowseActionsProps) {
    const t = useTranslations("browse.browseactions");
    const sortSelectData = [
        { value: SpecialSort.nearest, label: t("sort.nearest") },
        { value: SortOptions.priceAsc, label: t("sort.price") + t("sort.asc") },
        { value: SortOptions.priceDesc, label: t("sort.price") + t("sort.desc") },
        { value: SpecialSort.weeklyImpressionsAsc, label: t("sort.impressions") + t("sort.asc") },
        { value: SpecialSort.weeklyImpressionsDesc, label: t("sort.impressions") + t("sort.desc") },
        { value: SortOptions.loopDurationAsc, label: t("sort.loop") + t("sort.asc") },
        { value: SortOptions.loopDurationDesc, label: t("sort.loop") + t("sort.desc") },
    ];

    return (
        <div className={classes.actions}>
            {filters}
            <Select
                id="SortSelect"
                aria-label={t("sort.actionName")}
                className={classes.sort}
                classNames={{ input: classes.sortInput, section: classes.fieldSection, dropdown: classes.dropdown, option: classes.option }}
                leftSection={<IconArrowsSort size={16} stroke={1.9} aria-hidden="true" />}
                data={sortSelectData}
                value={sortSelectValue}
                defaultValue={SpecialSort.nearest}
                allowDeselect={false}
                onOptionSubmit={setSortBy}
                comboboxProps={{ width: "max-content", position: "bottom-end", offset: 10 }}
            />
        </div>
    );
}
