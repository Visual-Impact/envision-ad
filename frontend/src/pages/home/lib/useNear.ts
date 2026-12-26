import { useEffect, useState, type RefObject } from "react";

/** Turns true, for good, once the element is less than `margin` away from the screen. */
export function useNear(ref: RefObject<Element | null>, margin = "700px"): boolean {
    const [near, setNear] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const io = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) return;
                setNear(true);
                io.disconnect();
            },
            { rootMargin: `${margin} 0px` },
        );
        io.observe(el);
        return () => io.disconnect();
    }, [ref, margin]);

    return near;
}
