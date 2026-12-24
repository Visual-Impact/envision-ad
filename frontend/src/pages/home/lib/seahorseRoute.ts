/** A point the seahorse's route goes through, in the stage's pixels. */
export interface Spot {
    /** The centre of the seahorse. */
    x: number;
    y: number;
    /** Its height there. */
    h: number;
    /** Which way it faces when it rests: 1 to the right, -1 to the left. */
    face: 1 | -1;
    /** Whether it can rest there in full view. */
    stop: boolean;
}

export interface Route {
    spots: Spot[];
    /** How far along the route each spot is, in pixels swum. */
    spotAt: number[];
    length: number;
    /** The point this far along. */
    at(distance: number): { x: number; y: number; h: number };
    /** How far along it should be when the screen's middle is at this height. */
    atLine(y: number): number;
}

const PER_LEG = 64;

/** One smooth curve through all the spots, which must go down the page. */
export function layRoute(given: Spot[]): Route {
    const spots = given.map((p) => ({ ...p }));
    for (let i = 1; i < spots.length; i++) spots[i].y = Math.max(spots[i].y, spots[i - 1].y + 20);

    // At each turn the curve runs straight down; elsewhere it follows its
    // neighbours. That gives round bends and no loops or doubling back.
    const slopeX = spots.map((p, i) => {
        const a = spots[i - 1];
        const b = spots[i + 1];
        if (!a || !b || (p.x - a.x) * (b.x - p.x) <= 0) return 0;
        return (b.x - a.x) / 2;
    });
    const slopeY = spots.map((p, i) => {
        const a = spots[i - 1]?.y ?? p.y;
        const b = spots[i + 1]?.y ?? p.y;
        return Math.min(b - a, 3 * (p.y - a || Infinity), 3 * (b - p.y || Infinity)) / 2;
    });
    const curve = (p: number, q: number, mp: number, mq: number, t: number) => {
        const t2 = t * t;
        const t3 = t2 * t;
        return (2 * t3 - 3 * t2 + 1) * p + (t3 - 2 * t2 + t) * mp + (3 * t2 - 2 * t3) * q + (t3 - t2) * mq;
    };

    const xs: number[] = [];
    const ys: number[] = [];
    const hs: number[] = [];
    const run: number[] = [];
    for (let i = 0; i < spots.length - 1; i++) {
        const p = spots[i];
        const q = spots[i + 1];
        for (let k = i ? 1 : 0; k <= PER_LEG; k++) {
            const t = k / PER_LEG;
            xs.push(curve(p.x, q.x, slopeX[i], slopeX[i + 1], t));
            ys.push(curve(p.y, q.y, slopeY[i], slopeY[i + 1], t));
            hs.push(curve(p.h, q.h, 0, 0, t));
            const n = xs.length - 1;
            run.push(n ? run[n - 1] + Math.hypot(xs[n] - xs[n - 1], ys[n] - ys[n - 1]) : 0);
        }
    }
    const spotAt = spots.map((_, i) => run[i * PER_LEG]);
    const length = run[run.length - 1];

    return {
        spots,
        spotAt,
        length,
        at(distance) {
            const d = Math.max(0, Math.min(length, distance));
            let lo = 0;
            let hi = run.length - 1;
            while (hi - lo > 1) {
                const mid = (lo + hi) >> 1;
                if (run[mid] > d) hi = mid;
                else lo = mid;
            }
            const t = (d - run[lo]) / (run[hi] - run[lo] || 1);
            return { x: xs[lo] + (xs[hi] - xs[lo]) * t, y: ys[lo] + (ys[hi] - ys[lo]) * t, h: hs[lo] + (hs[hi] - hs[lo]) * t };
        },
        atLine(y) {
            if (y <= spots[0].y) return 0;
            const i = spots.findIndex((p) => p.y > y);
            if (i < 0) return length;
            // It lingers at each stop: a little scroll there leaves it in place.
            const gap = spots[i].y - spots[i - 1].y;
            const linger = Math.min(90, gap * 0.2);
            const from = spots[i - 1].y + (spots[i - 1].stop ? linger : 0);
            const to = spots[i].y - (spots[i].stop ? linger : 0);
            const t = Math.max(0, Math.min(1, (y - from) / (to - from)));
            const eased = t * 0.6 + t * t * (3 - 2 * t) * 0.4;
            return spotAt[i - 1] + (spotAt[i] - spotAt[i - 1]) * eased;
        },
    };
}

/** The place on a new route that matches a distance along the old one. */
export function carryOver(before: Route, after: Route, distance: number): number {
    const last = Math.min(before.spots.length, after.spots.length) - 1;
    const i = Math.max(1, before.spotAt.findIndex((d) => d >= distance));
    if (i > last) return Math.min(distance, after.length);
    const t = (distance - before.spotAt[i - 1]) / (before.spotAt[i] - before.spotAt[i - 1]);
    return after.spotAt[i - 1] + (after.spotAt[i] - after.spotAt[i - 1]) * t;
}
