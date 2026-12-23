import type { ComponentPropsWithRef } from "react";
import type { PopoverProps } from "@mantine/core";
import { IconChevronDown } from "@tabler/icons-react";
import classes from "./FilterChip.module.css";

interface FilterChipProps extends ComponentPropsWithRef<"button"> {
    active?: boolean;
    opened: boolean;
    /** Shown instead of the label on phones, where the three filters share one row. */
    shortLabel?: string;
}

/** The pill that opens a filter; it takes the brand tint while its filter applies. */
export function FilterChip({ active, opened, shortLabel, children, className, ...rest }: FilterChipProps) {
    return (
        <button
            type="button"
            {...rest}
            className={[classes.chip, className].filter(Boolean).join(" ")}
            data-active={active || undefined}
            data-opened={opened || undefined}
        >
            <span className={classes.label} data-has-short={shortLabel ? true : undefined}>{children}</span>
            {shortLabel && <span className={classes.shortLabel}>{shortLabel}</span>}
            <IconChevronDown size={16} stroke={2} className={classes.chevron} aria-hidden="true" />
        </button>
    );
}

/** Every filter panel is the same sheet of glass, materializing out of its chip. */
export const filterPopoverProps: Partial<PopoverProps> = {
    position: "bottom-start",
    offset: 14,
    shadow: undefined,
    classNames: { dropdown: classes.panel },
    transitionProps: {
        duration: 240,
        exitDuration: 160,
        timingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
        transition: {
            in: { opacity: 1, transform: "none", filter: "blur(0)" },
            out: { opacity: 0, transform: "translateY(-6px) scale(0.94)", filter: "blur(6px)" },
            common: { transformOrigin: "top left" },
            transitionProperty: "opacity, transform, filter",
        },
    },
};
