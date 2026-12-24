import { useEffect } from "react";

/** The logo loses its name after this much scroll, and gets it back closer to the top. */
const FOLD_AT = 48;
const UNFOLD_AT = 16;
/** Above this the bars never hide, so the folded navbar is seen before it leaves. */
const TOP_ZONE = 320;
/** Movement in one direction before the bars react, so a trembling finger doesn't flicker them. */
const SCROLL_TOLERANCE = 10;
/** Room below a hidden bar's place where the mouse already brings it back. */
const MOUSE_MARGIN = 24;

const HIDDEN_ATTRIBUTE = "data-nav-hidden";
const SCROLLED_ATTRIBUTE = "data-nav-scrolled";
const BARS = "[data-hides-on-scroll]";

/** How far down the window the pinned bars reach when shown, even while they are moved out of view. */
function getBarsBottom() {
    let bottom = 0;
    document.querySelectorAll<HTMLElement>(BARS).forEach((bar) => {
        const { position, top } = getComputedStyle(bar);
        if (position !== "fixed" && position !== "sticky") return;
        bottom = Math.max(bottom, (parseFloat(top) || 0) + bar.offsetHeight);
    });
    return bottom;
}

/**
 * Hides the pinned bars while the page scrolls down, and brings them back on scroll up, when
 * the mouse comes near their place, or when the keyboard moves focus into one.
 *
 * It only sets attributes on <html>: `data-nav-scrolled` as soon as the page leaves its top,
 * then `data-nav-hidden` while the bars are hidden. Each bar marks itself with
 * `data-hides-on-scroll` and styles its own states, so pages can move their sticky parts
 * along with the navbar.
 */
export function useHideOnScroll(pathname: string) {
    useEffect(() => {
        const root = document.documentElement;
        let anchorY = window.scrollY;
        let mouseY: number | null = null;

        const isHidden = () => root.hasAttribute(HIDDEN_ATTRIBUTE);
        const show = () => root.removeAttribute(HIDDEN_ATTRIBUTE);
        const isMouseNear = () => mouseY !== null && mouseY <= getBarsBottom() + MOUSE_MARGIN;
        const isMenuOpen = () => document.querySelector(`${BARS} [aria-expanded="true"]`) !== null;

        const onScroll = () => {
            // Safari's rubber band scrolls past both ends of the page.
            const maxY = root.scrollHeight - window.innerHeight;
            const y = Math.max(0, Math.min(window.scrollY, maxY));

            const isFolded = root.hasAttribute(SCROLLED_ATTRIBUTE);
            root.toggleAttribute(SCROLLED_ATTRIBUTE, y > (isFolded ? UNFOLD_AT : FOLD_AT));

            if (y <= TOP_ZONE) {
                anchorY = y;
                show();
                return;
            }

            // The anchor follows the page in the direction that changes nothing.
            anchorY = isHidden() ? Math.max(anchorY, y) : Math.min(anchorY, y);

            if (isHidden()) {
                if (anchorY - y > SCROLL_TOLERANCE) {
                    anchorY = y;
                    show();
                }
            } else if (y - anchorY > SCROLL_TOLERANCE) {
                anchorY = y;
                if (!isMouseNear() && !isMenuOpen()) root.setAttribute(HIDDEN_ATTRIBUTE, "");
            }
        };

        const onPointerMove = (event: PointerEvent) => {
            if (event.pointerType !== "mouse") return;
            mouseY = event.clientY;
            if (isHidden() && isMouseNear()) {
                anchorY = window.scrollY;
                show();
            }
        };

        const onPointerLeave = () => {
            mouseY = null;
        };

        const onFocusIn = (event: FocusEvent) => {
            if (event.target instanceof Element && event.target.closest(BARS)) {
                anchorY = window.scrollY;
                show();
            }
        };

        // The browser may have restored a scrolled position before this ran.
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("pointermove", onPointerMove, { passive: true });
        root.addEventListener("pointerleave", onPointerLeave);
        document.addEventListener("focusin", onFocusIn);
        return () => {
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("pointermove", onPointerMove);
            root.removeEventListener("pointerleave", onPointerLeave);
            document.removeEventListener("focusin", onFocusIn);
            // A new page always starts with its navbar.
            show();
            root.removeAttribute(SCROLLED_ATTRIBUTE);
        };
    }, [pathname]);
}
