"use client";

import { useEffect, useRef, type RefObject } from "react";
import classes from "./SeaSnake.module.css";

interface SeaSnakeProps {
    /** Wraps the sections it swims through, from the gallery to "how it works". */
    stageRef: RefObject<HTMLElement | null>;
}

type Pt = [number, number];

/*
 * An ocean sea snake. The head is rendered in Blender (Cycles): one sheet
 * holds it from ANGLES headings with the studio lights fixed, the other
 * holds TURN frames of it rearing up to face the visitor with its jaws
 * opening, then the same last frame with its tongue out.
 *
 * The body is drawn live with WebGL as a lit tube along the route, covered
 * in the same domed scales as the head (a Voronoi pattern of the same cell
 * size), so it bends smoothly and meets the head without a seam.
 */
const ANGLES = 24;
const TURN = 8;
// Versioned file names: a new render gets a new name, so no cache can hand
// the new layout an old sheet.
const CRAWL = { src: "/images/home/sea-snake/crawl-v6.webp", cell: 512, cols: 6, frames: ANGLES };
const FACE = { src: "/images/home/sea-snake/face-v6.webp", cell: 640, cols: 3, frames: TURN + 1 };
/** One head unit in body thicknesses; the renders span 4.2 units. */
const UNIT = 1.12;
const HEAD_UNITS = 4.2 * UNIT;
/** Scale cells across the body's radius, sized like the rendered head's. */
const CELLS_AROUND = 2.6;

const VERT = `
attribute vec2 aCenter;
attribute vec2 aSide;
attribute float aV;
attribute float aA;
attribute float aF;
attribute float aHw;
uniform vec2 uView;
uniform vec2 uOffset;
uniform float uWiden;
varying vec2 vSide;
varying float vV;
varying float vA;
varying float vF;
varying float vHw;
void main() {
    vec2 p = aCenter + aSide * aV * aHw * uWiden + uOffset;
    gl_Position = vec4(p.x / uView.x * 2.0 - 1.0, 1.0 - p.y / uView.y * 2.0, 0.0, 1.0);
    vSide = vec2(aSide.x, -aSide.y);
    vV = aV;
    vA = aA;
    vF = aF;
    vHw = aHw;
}`;

const FRAG = `
precision highp float;
varying vec2 vSide;
varying float vV;
varying float vA;
varying float vF;
varying float vHw;
uniform float uShadow;
uniform vec2 uFade;
uniform float uDpr;

vec2 hash2(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return fract(sin(p) * 43758.5453);
}

void main() {
    float av = abs(vV);
    if (uShadow > 0.5) {
        float s = max(0.0, 1.0 - av * av);
        float a = s * s * 0.12 * smoothstep(0.0, 0.08, vF);
        gl_FragColor = vec4(vec3(0.118, 0.106, 0.294) * a, a);
        return;
    }
    // Anti-aliased silhouette: v runs past 1 by a couple of device pixels.
    float alpha = clamp((1.0 - av) * vHw * uDpr + 0.5, 0.0, 1.0);
    // a soft end under the head image, never a cut edge
    alpha *= smoothstep(uFade.x, uFade.y, vF);
    if (alpha <= 0.0) discard;

    float vc = clamp(vV, -0.995, 0.995);
    float nz = sqrt(1.0 - vc * vc);
    vec3 side = vec3(vSide, 0.0);
    vec3 n = side * vc + vec3(0.0, 0.0, nz);
    vec3 along = vec3(vSide.y, -vSide.x, 0.0);
    vec3 around = side * nz - vec3(0.0, 0.0, vc);

    // Domed scales: nearest and second-nearest cell centres.
    vec2 uv = vec2(vA, asin(vc) * ${CELLS_AROUND.toFixed(1)});
    vec2 ip = floor(uv);
    vec2 fp = fract(uv);
    float f1 = 8.0;
    float f2 = 8.0;
    vec2 d1 = vec2(0.0);
    vec2 id = vec2(0.0);
    for (int j = -1; j <= 1; j++) {
        for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 r = g + hash2(ip + g) * 0.8 + 0.1 - fp;
            float d = dot(r, r);
            if (d < f1) { f2 = f1; f1 = d; d1 = r; id = ip + g; }
            else if (d < f2) { f2 = d; }
        }
    }
    f1 = sqrt(f1);
    f2 = sqrt(f2);
    float groove = smoothstep(0.0, 0.11, f2 - f1);
    n = normalize(n - (along * d1.x + around * d1.y) * 0.3 * groove);

    vec3 blue = vec3(0.027, 0.584, 0.929);
    vec3 purple = vec3(0.659, 0.333, 0.969);
    vec3 base = mix(blue, purple, smoothstep(0.0, 1.0, vF));
    base = mix(base, base * 0.6, smoothstep(0.5, 1.0, nz) * 0.35);
    base *= 0.9 + 0.28 * hash2(id).x;
    float band = smoothstep(0.30, 0.36, abs(fract(vA / 18.0) - 0.5));
    base = mix(base, base * 0.62, band * smoothstep(0.04, 0.1, vF));
    base = mix(base * vec3(0.48, 0.5, 0.62), base, groove);
    base = mix(base, vec3(dot(base, vec3(0.3, 0.5, 0.2))), 0.3) * 0.94;

    vec3 key = normalize(vec3(-0.45, 0.62, 0.66));
    vec3 fill = normalize(vec3(0.45, -0.55, 0.7));
    float diff = max(dot(n, key), 0.0);
    float diff2 = max(dot(n, fill), 0.0);
    vec3 col = base * vec3(1.0, 0.9, 1.0) * (0.56 + 0.42 * diff) + base * vec3(0.55, 0.72, 1.0) * diff2 * 0.2;
    vec3 h = normalize(key + vec3(0.0, 0.0, 1.0));
    float spec = pow(max(dot(n, h), 0.0), 30.0) * 0.1 * groove + pow(max(dot(n, h), 0.0), 8.0) * 0.06;
    col += vec3(spec);
    float rim = pow(1.0 - nz, 2.5);
    col = mix(col, mix(vec3(0.3, 0.8, 1.0), vec3(0.62, 0.5, 1.0), step(vV, 0.0)), rim * 0.45);
    gl_FragColor = vec4(col * alpha, alpha);
}`;

/** Smooth path through points (Catmull-Rom turned into cubic Béziers). */
function smoothPath(p: Pt[]): string {
    let d = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
    for (let i = 0; i < p.length - 1; i++) {
        const p0 = p[i - 1] ?? p[i];
        const p1 = p[i];
        const p2 = p[i + 1];
        const p3 = p[i + 2] ?? p2;
        const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
        const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
        d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    return d;
}

function loadImage(src: string) {
    return new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });
}

const smooth = (t: number) => {
    const x = Math.max(0, Math.min(1, t));
    return x * x * (3 - 2 * x);
};

function compile(gl: WebGLRenderingContext, type: number, src: string) {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
}

/**
 * A sea snake that swims down the page with the scroll: it appears under
 * the display gallery, winds behind the map and the subscription cards, and
 * comes to rest in the empty corner of "how it works", where it rears up and
 * bares its fangs at the visitor. Purely decorative; it sits under the
 * sections' content, and its images load only when the gallery comes near.
 */
export function SeaSnake({ stageRef }: SeaSnakeProps) {
    const bodyRef = useRef<HTMLCanvasElement>(null);
    const headRef = useRef<HTMLCanvasElement>(null);
    const bandRef = useRef<HTMLDivElement>(null);
    const routeRef = useRef<SVGPathElement>(null);

    useEffect(() => {
        const stage = stageRef.current;
        const bodyCanvas = bodyRef.current;
        const headCanvas = headRef.current;
        const band = bandRef.current;
        const route = routeRef.current;
        if (!stage || !bodyCanvas || !headCanvas || !band || !route) return;

        // The tinted band behind the included section (the stage's sections
        // drop their own backgrounds so the snake can show under them).
        const included = stage.querySelector("[data-snake='cards']")?.closest("section");
        const placeBand = () => {
            if (!included) return;
            const s = stage.getBoundingClientRect();
            const r = included.getBoundingClientRect();
            band.style.top = `${r.top - s.top}px`;
            band.style.height = `${r.height}px`;
        };
        placeBand();
        const bandRo = new ResizeObserver(placeBand);
        bandRo.observe(stage);

        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const gl = still ? null : bodyCanvas.getContext("webgl", { premultipliedAlpha: true, antialias: false });
        const ctx = headCanvas.getContext("2d");
        if (!gl || !ctx) return () => bandRo.disconnect();

        const vs = compile(gl, gl.VERTEX_SHADER, VERT);
        const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
        const prog = gl.createProgram()!;
        if (!vs || !fs) return () => bandRo.disconnect();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return () => bandRo.disconnect();
        gl.useProgram(prog);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        const STRIDE = 8;
        const attrs: [string, number, number][] = [
            ["aCenter", 2, 0],
            ["aSide", 2, 2],
            ["aV", 1, 4],
            ["aA", 1, 5],
            ["aF", 1, 6],
            ["aHw", 1, 7],
        ];
        for (const [name, size, offset] of attrs) {
            const loc = gl.getAttribLocation(prog, name);
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, size, gl.FLOAT, false, STRIDE * 4, offset * 4);
        }
        const uView = gl.getUniformLocation(prog, "uView");
        const uOffset = gl.getUniformLocation(prog, "uOffset");
        const uWiden = gl.getUniformLocation(prog, "uWiden");
        const uShadow = gl.getUniformLocation(prog, "uShadow");
        const uDpr = gl.getUniformLocation(prog, "uDpr");
        const uFade = gl.getUniformLocation(prog, "uFade");
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

        let crawl: HTMLImageElement | null = null;
        let face: HTMLImageElement | null = null;

        // The route sampled every STEP px, with the lowest point reached so
        // far, so the scroll can be turned into a distance along it.
        const STEP = 2;
        let xs = new Float32Array(0);
        let ys = new Float32Array(0);
        let reach = new Float32Array(0);
        let total = 1;
        let start = 0; // where the head first shows (the route's entry point)
        let D = 56; // body thickness, px
        let bodyLen = 1;
        let verts = new Float32Array(0);

        const pointAt = (d: number): Pt => {
            const f = Math.max(0, Math.min(xs.length - 1, d / STEP));
            const i = Math.floor(f);
            const j = Math.min(xs.length - 1, i + 1);
            const t = f - i;
            return [xs[i] + (xs[j] - xs[i]) * t, ys[i] + (ys[j] - ys[i]) * t];
        };
        /** Unit tangent at a distance (y down). */
        const tangentAt = (d: number): Pt => {
            const a = pointAt(d - 4);
            const b = pointAt(d + 4);
            const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
            return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
        };

        const layout = () => {
            const s = stage.getBoundingClientRect();
            const W = s.width;
            const rel = (el: Element | null | undefined) => {
                const r = el?.getBoundingClientRect();
                return r ? { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height, b: r.bottom - s.top, r: r.right - s.left } : null;
            };
            const [gEl, rEl, iEl, tEl] = Array.from(stage.querySelectorAll(":scope > section"));
            const G = rel(gEl);
            const R = rel(rEl);
            const I = rel(iEl);
            const T = rel(tEl);
            const cards = rel(iEl?.querySelector("[data-snake='cards']"));
            const tTitle = rel(tEl?.querySelector("h2"));
            if (!G || !R || !I || !T || !cards || !tTitle) return;
            const photos = Array.from(gEl.querySelectorAll("img")).map((img) => img.getBoundingClientRect().bottom - s.top);
            const gTrack = photos.length ? Math.max(...photos) : G.y + G.h * 0.8;

            const phone = W < 720;
            D = phone ? 38 : Math.min(70, Math.max(46, W / 22));

            // Headings and leads are full-width blocks: measure their text.
            const inkRight = (el: Element | null | undefined) => {
                if (!el) return 0;
                const range = document.createRange();
                range.selectNodeContents(el);
                return range.getBoundingClientRect().right - s.left;
            };
            const tH2 = tEl.querySelector("h2");
            const textRight = Math.max(inkRight(tH2), inkRight(tH2?.nextElementSibling));
            // Where it comes to rest: the empty space right of the heading.
            const restY = phone ? tTitle.y - D * 1.35 : tTitle.y + tTitle.h * 0.55;
            const restX = phone ? W * 0.66 : Math.min(W - D * 2.5, Math.max(textRight + D * 5, W * 0.76));

            const fx = (f: number) => cards.x + f * cards.w;
            const fy = (f: number) => cards.y + f * cards.h;
            const rTitle = rel(rEl.querySelector("h2"));
            const map = rel(rEl.querySelector("[data-snake='map']"));
            const iTitle = rel(iEl.querySelector("h2"));
            const left = Math.max(D * 0.7, cards.x / 2);
            const right = W - Math.max(D * 0.7, (W - cards.r) / 2);
            const tMid = tTitle.y + tTitle.h * 0.5;
            const mapY = map?.y ?? R.y + R.h * 0.3;
            const mapH = map?.h ?? R.h * 0.6;
            // The gallery: it starts under its heading and loops round the photos.
            const gTitle = rel(gEl.querySelector("h2"));
            const pics = Array.from(gEl.querySelectorAll("img")).map((img) => img.getBoundingClientRect());
            const pTop = pics.length ? Math.min(...pics.map((r) => r.top)) - s.top : G.y + G.h * 0.3;
            const pBot = pics.length ? gTrack : G.y + G.h * 0.8;
            const under = (gTitle?.b ?? G.y + 100) + D * 0.45;
            const rMid = rTitle ? rTitle.y + rTitle.h * 0.5 : R.y + 120;
            const rBelow = (rTitle?.b ?? R.y + 160) + D * 1.1;
            // It enters from the left edge and uses the page margins (or the
            // edges beyond them) to cross between sections.
            const pts: Pt[] = phone
                ? [
                      [-D * 4, under],
                      [W * 0.55, under + D * 0.2],
                      [W + D * 1.5, pTop + (pBot - pTop) * 0.5],
                      [W * 0.5, pBot + D * 0.8],
                      [-D * 1.2, rMid],
                      [left, rBelow + D * 0.4],
                      [W * 0.6, rBelow + D * 0.8],
                      [right, mapY + D],
                      [W * 0.5, mapY + mapH * 0.5],
                      [left, R.b - D],
                      [left, (iTitle?.b ?? I.y + 100) + D * 0.6],
                      [fx(0.6), fy(0.35)],
                      [right, fy(0.8)],
                      [W * 0.18, I.b - D * 0.1],
                      [restX - D * 2, restY + D * 0.15],
                      [restX, restY],
                  ]
                : [
                      [-D * 5, under],
                      [W * 0.5, under + D * 0.1],
                      [W + D * 2, pTop + (pBot - pTop) * 0.45],
                      [W - D * 0.5, pTop + (pBot - pTop) * 0.9],
                      [W * 0.4, pBot + D * 0.5],
                      [-D * 1.5, rMid],
                      [D * 1.2, rBelow],
                      [W * 0.42, rBelow + D * 0.3],
                      [W + D * 2, mapY + mapH * 0.3],
                      [W * 0.62, mapY + mapH * 0.55],
                      [W * 0.24, mapY + mapH - D * 0.9],
                      [-D * 2, R.b + D * 0.2],
                      [-D * 2, (iTitle?.b ?? I.y + 120) + D * 0.6],
                      [fx(0.3), fy(0.42)],
                      [fx(0.75), fy(0.56)],
                      [fx(0.45), I.b - D * 0.1],
                      [Math.max(textRight + D * 1.5, W * 0.55), tMid + D * 0.8],
                      [restX - D * 2, restY + D * 0.1],
                      [restX, restY],
                  ];
            // A run-up off screen to the left holds the tail until it trails in.
            bodyLen = D * (phone ? 34 : 42);
            const lead: Pt = [pts[0][0] - bodyLen, pts[0][1]];
            route.setAttribute("d", smoothPath([lead, ...pts]));
            total = route.getTotalLength();
            const n = Math.ceil(total / STEP) + 1;
            xs = new Float32Array(n);
            ys = new Float32Array(n);
            reach = new Float32Array(n);
            let low = -Infinity;
            for (let i = 0; i < n; i++) {
                const p = route.getPointAtLength(Math.min(total, i * STEP));
                xs[i] = p.x;
                ys[i] = p.y;
                low = Math.max(low, p.y);
                reach[i] = low;
            }
            start = bodyLen;
            placeBand();
        };

        const resize = () => {
            const dpr = Math.min(2, window.devicePixelRatio || 1);
            for (const c of [bodyCanvas, headCanvas]) {
                c.width = Math.round(window.innerWidth * dpr);
                c.height = Math.round(window.innerHeight * dpr);
                c.style.width = `${window.innerWidth}px`;
                c.style.height = `${window.innerHeight}px`;
            }
            gl.viewport(0, 0, bodyCanvas.width, bodyCanvas.height);
            gl.uniform2f(uView, window.innerWidth, window.innerHeight);
            gl.uniform1f(uDpr, dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.imageSmoothingQuality = "high";
        };

        /** Head distance the current scroll asks for. */
        const target = () => {
            const s = stage.getBoundingClientRect();
            const line = window.innerHeight * 0.8 - s.top;
            let lo = 0;
            let hi = reach.length - 1;
            if (reach[hi] <= line) return total;
            while (lo < hi) {
                const mid = (lo + hi) >> 1;
                if (reach[mid] > line) hi = mid;
                else lo = mid + 1;
            }
            return Math.max(start, lo * STEP);
        };

        const sheetFrame = (img: HTMLImageElement, sheet: typeof CRAWL, k: number, cx: number, cy: number, rot: number, grow: number) => {
            const size = HEAD_UNITS * D * grow;
            ctx.save();
            ctx.translate(cx, cy);
            if (rot) ctx.rotate(rot);
            ctx.drawImage(img, (k % sheet.cols) * sheet.cell, Math.floor(k / sheet.cols) * sheet.cell, sheet.cell, sheet.cell, -size / 2, -size / 2, size, size);
            ctx.restore();
        };

        let current = 0;
        let furthest = 0; // the furthest the scroll has asked it to go
        let turn = 0; // 0 crawling .. 1 facing the visitor
        let tongueAt = 0;

        const clear = () => {
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
            ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        };

        const draw = (now: number) => {
            clear();
            if (!crawl || !face) return;
            const s = stage.getBoundingClientRect();
            const ox = s.left;
            const oy = s.top;
            const headAt = current;

            // Body: the route behind the head, with a slow swimming wave that
            // grows toward the tail, sampled every few pixels. It starts
            // under the rendered neck, which fades into it.
            const SAMPLE = 3;
            const pts: number[] = [];
            const meta: number[] = [];
            // The head points along the path just behind it, and the body's last
            // stretch eases onto that line, so head and neck turn as one.
            const [hx0, hy0] = pointAt(headAt);
            const [hdx, hdy] = tangentAt(headAt - D * 0.5);
            const STRAIGHT = D * 1.8;
            const startBack = D * 0.35;
            for (let d = headAt - startBack; d > headAt - bodyLen; d -= SAMPLE) {
                const f = (headAt - d) / bodyLen;
                const back = headAt - d;
                const w = 1 - smooth(back / STRAIGHT);
                const [rx, ry] = pointAt(d);
                const px = rx + (hx0 - hdx * back - rx) * w;
                const py = ry + (hy0 - hdy * back - ry) * w;
                const [tx, ty] = tangentAt(d);
                const wave = Math.sin((headAt - d) / (D * 3.2) - now / 700) * D * 0.22 * smooth(f / 0.35);
                pts.push(px - ty * wave + ox, py + tx * wave + oy);
                meta.push(f, 1 - 0.92 * smooth((f - 0.4) / 0.6) + 0.04 * Math.sin(f * Math.PI));
            }
            const n = pts.length / 2;
            if (n >= 2) {
                if (verts.length < n * 2 * STRIDE) verts = new Float32Array(n * 2 * STRIDE * 2);
                let a = 0;
                for (let i = 0; i < n; i++) {
                    const i0 = Math.max(0, i - 1);
                    const i1 = Math.min(n - 1, i + 1);
                    let tx = pts[i1 * 2] - pts[i0 * 2];
                    let ty = pts[i1 * 2 + 1] - pts[i0 * 2 + 1];
                    const l = Math.hypot(tx, ty) || 1;
                    tx /= l;
                    ty /= l;
                    const f = meta[i * 2];
                    const k = meta[i * 2 + 1];
                    // The neck flares into the back of the skull, where the head image takes over.
                    const flare = 1 + 0.3 * (1 - turn) * smooth((1.1 * D - f * bodyLen) / (0.8 * D));
                    const hw = (D * k * flare) / 2;
                    // Scale rows along the body, shrinking with it toward the tail.
                    if (i > 0) a += Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]) / ((D * k) / 6);
                    const pad = 1 + 2 / hw;
                    for (let side = 0; side < 2; side++) {
                        const o = (i * 2 + side) * STRIDE;
                        verts[o] = pts[i * 2];
                        verts[o + 1] = pts[i * 2 + 1];
                        verts[o + 2] = -ty;
                        verts[o + 3] = tx;
                        verts[o + 4] = side ? pad : -pad;
                        verts[o + 5] = a;
                        verts[o + 6] = f;
                        verts[o + 7] = hw;
                    }
                }
                gl.uniform2f(uFade, startBack / bodyLen, (startBack + D * 0.35) / bodyLen);
                gl.bufferData(gl.ARRAY_BUFFER, verts.subarray(0, n * 2 * STRIDE), gl.DYNAMIC_DRAW);
                // Soft shadow first, then the body.
                gl.uniform1f(uShadow, 1);
                gl.uniform1f(uWiden, 1.4);
                gl.uniform2f(uOffset, D * 0.12, D * 0.3);
                gl.drawArrays(gl.TRIANGLE_STRIP, 0, n * 2);
                gl.uniform1f(uShadow, 0);
                gl.uniform1f(uWiden, 1);
                gl.uniform2f(uOffset, 0, 0);
                gl.drawArrays(gl.TRIANGLE_STRIP, 0, n * 2);
            }

            // Head: the nearest rendered heading, rotated by what is left
            // over; at rest it rears up toward the visitor (so it looks a
            // little bigger), opens its jaws and now and then flicks its tongue.
            const hx = hx0 + ox;
            const hy = hy0 + oy;
            if (turn > 0.01) {
                const k = Math.min(TURN - 1, Math.round(turn * (TURN - 1)));
                const flick = k === TURN - 1 && now > tongueAt && now < tongueAt + 420;
                sheetFrame(face, FACE, flick ? TURN : k, hx, hy, 0, 1);
                return;
            }
            const tx = hdx;
            const ty = hdy;
            const theta = Math.atan2(-ty, tx);
            const f = ((theta + Math.PI) / (2 * Math.PI)) * ANGLES;
            const i = ((Math.round(f) % ANGLES) + ANGLES) % ANGLES;
            const rest = theta - (-Math.PI + (2 * Math.PI * i) / ANGLES);
            sheetFrame(crawl, CRAWL, i, hx, hy, -Math.atan2(Math.sin(rest), Math.cos(rest)), 1);
        };

        let frame = 0;
        let visible = false;
        let last = 0;
        const tick = (now: number) => {
            frame = 0;
            const dt = last ? Math.max(0, Math.min(64, now - last)) : 16;
            last = now;
            // It only ever swims forward (scrolling back up leaves it where it
            // got to), and at its own unhurried pace, so it can be noticed.
            furthest = Math.max(furthest, target());
            const step = (furthest - current) * (1 - Math.exp(-dt / 500));
            // far behind (a fast scroll), it hurries to catch up
            current += Math.min(step, (D * 14 + (furthest - current)) * (dt / 1000));
            const atRest = total - current < D * 0.6;
            turn = Math.max(0, Math.min(1, turn + (atRest ? dt : -dt * 2) / 650));
            if (turn < 1) tongueAt = now + 900;
            else if (now > tongueAt + 4200) tongueAt = now;
            draw(now);
            if (visible) frame = requestAnimationFrame(tick);
        };
        const run = () => {
            if (visible && !frame && crawl && face) {
                last = 0;
                frame = requestAnimationFrame(tick);
            }
        };

        const io = new IntersectionObserver(
            ([entry]) => {
                visible = entry.isIntersecting;
                if (visible) run();
                else {
                    if (frame) cancelAnimationFrame(frame);
                    frame = 0;
                    clear();
                }
            },
            { rootMargin: "100px 0px" },
        );

        // Fetch the head renders only once the gallery is getting close.
        let cancelled = false;
        const near = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) return;
                near.disconnect();
                Promise.all([loadImage(CRAWL.src), loadImage(FACE.src)])
                    .then(([c, f]) => {
                        if (cancelled) return;
                        // Only slice a sheet laid out the way we expect.
                        const fits = (img: HTMLImageElement, sheet: typeof CRAWL) =>
                            img.naturalWidth === sheet.cols * sheet.cell &&
                            img.naturalHeight === Math.ceil(sheet.frames / sheet.cols) * sheet.cell;
                        if (!fits(c, CRAWL) || !fits(f, FACE)) return;
                        crawl = c;
                        face = f;
                        current = target();
                        furthest = current;
                        run();
                    })
                    .catch(() => {
                        /* decorative: without its renders it simply stays away */
                    });
            },
            { rootMargin: "800px 0px" },
        );

        resize();
        layout();
        const ro = new ResizeObserver(layout);
        ro.observe(stage);
        window.addEventListener("resize", resize);
        io.observe(stage);
        near.observe(stage);
        return () => {
            cancelled = true;
            bandRo.disconnect();
            ro.disconnect();
            io.disconnect();
            near.disconnect();
            window.removeEventListener("resize", resize);
            if (frame) cancelAnimationFrame(frame);
        };
    }, [stageRef]);

    return (
        <>
            <div ref={bandRef} className={classes.band} aria-hidden="true" />
            {/* Route used only for measuring; never painted. */}
            <svg className={classes.route} aria-hidden="true" focusable="false">
                <path ref={routeRef} />
            </svg>
            <canvas ref={bodyRef} className={classes.layer} aria-hidden="true" />
            <canvas ref={headRef} className={classes.layer} aria-hidden="true" />
        </>
    );
}
