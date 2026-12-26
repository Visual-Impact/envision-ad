/**
 * Marks every section of the page that is off screen with data-asleep, on
 * which the endless animations in the style sheets pause. Gives back how to stop.
 */
export function restOffScreen(page: HTMLElement): () => void {
    const io = new IntersectionObserver(
        (entries) => {
            for (const { target, isIntersecting } of entries) target.toggleAttribute("data-asleep", !isIntersecting);
        },
        { rootMargin: "60px 0px" },
    );
    page.querySelectorAll("section").forEach((section) => io.observe(section));
    return () => io.disconnect();
}
