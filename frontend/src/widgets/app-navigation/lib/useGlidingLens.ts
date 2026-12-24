import { useEffect, type RefObject } from "react";

/**
 * Moves a lens of colored glass behind the links of a menu: it glides to the link under the
 * mouse or the keyboard focus, and goes back to rest on the current page's link
 * (`aria-current="page"`). The lens is the menu's `[data-lens]` child.
 *
 * `linksKey` changes when the links or the current page do.
 */
export function useGlidingLens(menuRef: RefObject<HTMLElement | null>, linksKey: string) {
    useEffect(() => {
        const menu = menuRef.current;
        const lens = menu?.querySelector<HTMLElement>("[data-lens]");
        if (!menu || !lens) return;

        const moveTo = (link: HTMLElement | null) => {
            if (!link || !link.offsetWidth) {
                lens.removeAttribute("data-on");
                return;
            }
            // Coming from nowhere, it appears in place instead of flying in from the edge.
            const appears = !lens.hasAttribute("data-on");
            if (appears) lens.style.transition = "none";
            lens.style.width = `${link.offsetWidth}px`;
            lens.style.height = `${link.offsetHeight}px`;
            lens.style.transform = `translate(${link.offsetLeft}px, ${link.offsetTop}px)`;
            if (appears) {
                lens.getBoundingClientRect();
                lens.style.transition = "";
            }
            lens.setAttribute("data-on", "");
        };

        const rest = () => moveTo(menu.querySelector<HTMLElement>('[aria-current="page"]'));

        const follow = (event: Event) => {
            if (event instanceof PointerEvent && event.pointerType !== "mouse") return;
            const link = event.target instanceof Element ? event.target.closest("a") : null;
            if (link) moveTo(link);
        };

        // Also runs once on start, and again when fonts or breakpoints resize the links.
        const observer = new ResizeObserver(rest);
        observer.observe(menu);
        rest();

        menu.addEventListener("pointerover", follow);
        menu.addEventListener("focusin", follow);
        menu.addEventListener("pointerleave", rest);
        menu.addEventListener("focusout", rest);
        return () => {
            observer.disconnect();
            menu.removeEventListener("pointerover", follow);
            menu.removeEventListener("focusin", follow);
            menu.removeEventListener("pointerleave", rest);
            menu.removeEventListener("focusout", rest);
        };
    }, [menuRef, linksKey]);
}
