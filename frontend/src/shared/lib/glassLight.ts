import type { PointerEvent } from "react";

/**
 * Glass catches light where the pointer is: this moves a soft highlight (drawn in CSS from
 * --glass-x / --glass-y) to follow it. It writes the custom properties straight onto the
 * element, so the highlight tracks the pointer 1:1 without re-rendering React.
 */
export function trackGlassLight(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== "mouse") return;
    const el = event.currentTarget;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--glass-x", `${event.clientX - rect.left}px`);
    el.style.setProperty("--glass-y", `${event.clientY - rect.top}px`);
}
