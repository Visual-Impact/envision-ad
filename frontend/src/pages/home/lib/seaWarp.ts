/*
 * Moves the sea life. Each creature is one still picture laid on a fine grid,
 * and the grid bends the way the creature does: a jellyfish pulses and its
 * threads follow, seaweed sways from the root, a fish beats its tail. WebGL
 * draws one round of that movement a single time, as a film of small frames,
 * and from then on playing it is only copying pictures. The films used to be
 * downloaded, at thirty times the weight of the stills.
 */

export const WARPS = { jelly: 0, weed: 1, fish: 2 } as const;
export type Warp = keyof typeof WARPS;

/** One round of each movement: how long it takes, in seconds, and in how many frames. */
const ROUNDS: Record<Warp, { seconds: number; frames: number }> = {
    jelly: { seconds: 2.7, frames: 48 },
    weed: { seconds: 4.5, frames: 54 },
    fish: { seconds: 1.08, frames: 24 },
};
const COLUMNS = 28;
const ROWS = 40;
/** Films are made at these shares of the picture's size: the smallest that is sharp. */
const SCALES = [0.25, 0.5, 0.75, 1];
const MAX_SHEET = 2048;

// `turn` runs from 0 to 2π in a round, and only whole multiples of it are
// used, so that the last frame leads back to the first.
const VERTEX = `
attribute vec2 p;
uniform float turn;
uniform int kind;
varying vec2 at;
float beat(float t) { return 0.5 + 0.5 * sin(t) - 0.12 * sin(t * 2.0); }
void main() {
    at = p;
    vec2 q = p;
    if (kind == ${WARPS.jelly}) {
        // The bell closes and opens, and what hangs below follows a little later.
        float low = max(0.0, p.y - 0.38);
        float shut = beat(turn - low * 2.5);
        q.x = 0.5 + (p.x - 0.5) * (1.0 - 0.24 * shut) + sin(turn - p.y * 7.0 + p.x * 3.0) * 0.08 * low;
        q.y = p.y - 0.045 * beat(turn) * (1.0 - low * 0.9) - max(0.0, 0.38 - p.y) * 0.05 * shut;
    } else if (kind == ${WARPS.weed}) {
        // Rooted at the bottom; the tips trail behind, and neighbours lean a little later.
        float up = 1.0 - p.y;
        float room = min(1.0, min(p.x, 1.0 - p.x) / 0.14);
        q.x = p.x + 0.075 * pow(up, 1.4) * room * sin(turn - up * 2.8 + p.x * 2.4);
    } else {
        // The tail beats towards the visitor and away, so from the side it grows and shrinks.
        float tail = max(0.0, 0.3 - p.x);
        q.x = p.x - tail * 0.36 * (0.5 + 0.5 * sin(turn));
        q.y = p.y + 0.05 * max(0.0, 0.75 - p.x) * sin(turn + p.x * 4.0);
    }
    gl_Position = vec4(q.x * 2.0 - 1.0, 1.0 - q.y * 2.0, 0.0, 1.0);
}`;

const FRAGMENT = `
precision mediump float;
varying vec2 at;
uniform sampler2D picture;
void main() { gl_FragColor = texture2D(picture, at); }`;

interface Film {
    sheet: HTMLCanvasElement;
    columns: number;
    width: number;
    height: number;
}

interface Creature {
    kind: Warp;
    paper: CanvasRenderingContext2D;
    film: Film;
    /** Seconds it is ahead of the others, so that no two move together. */
    ahead: number;
    /** The frame it shows. */
    shown: number;
}

interface Stage {
    gl: WebGLRenderingContext;
    turn: WebGLUniformLocation | null;
    kind: WebGLUniformLocation | null;
}

/** Undefined until the first film is made, null when it cannot be had. */
let stage: Stage | null | undefined;
const films = new Map<string, Film | null>();
const moving = new Set<Creature>();
let ticking = 0;

function createStage(): Stage | null {
    const sheet = document.createElement("canvas");
    const gl = sheet.getContext("webgl", { alpha: true, antialias: false, depth: false, powerPreference: "low-power" });
    const program = gl?.createProgram();
    const copy = document.createElement("canvas").getContext("2d");
    if (!gl || !program || !copy) return null;
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
        const shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);

    const points: number[] = [];
    for (let y = 0; y <= ROWS; y++) for (let x = 0; x <= COLUMNS; x++) points.push(x / COLUMNS, y / ROWS);
    const cells: number[] = [];
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLUMNS; x++) {
            const a = y * (COLUMNS + 1) + x;
            const b = a + COLUMNS + 1;
            cells.push(a, a + 1, b, a + 1, b + 1, b);
        }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(cells), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    sheet.addEventListener("webglcontextlost", () => (stage = null));
    return { gl, turn: gl.getUniformLocation(program, "turn"), kind: gl.getUniformLocation(program, "kind") };
}

/** Films one round of a creature's movement. Null when the browser cannot. */
function makeFilm(picture: HTMLImageElement, kind: Warp, scale: number): Film | null {
    if (stage === undefined) stage = createStage();
    if (!stage) return null;
    const { gl } = stage;
    const { frames } = ROUNDS[kind];
    const width = Math.round(picture.naturalWidth * scale);
    const height = Math.round(picture.naturalHeight * scale);
    const columns = Math.floor(MAX_SHEET / width);
    const sheet = document.createElement("canvas");
    sheet.width = columns * width;
    sheet.height = Math.ceil(frames / columns) * height;
    const paper = sheet.getContext("2d");
    const square = document.createElement("canvas");
    // A square of a power of two, so that WebGL 1 can shrink it smoothly.
    square.width = square.height = 512;
    const flat = square.getContext("2d");
    const texture = gl.createTexture();
    if (!paper || !flat || !texture) return null;
    flat.drawImage(picture, 0, 0, 512, 512);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, square);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    gl.canvas.width = sheet.width;
    gl.canvas.height = sheet.height;
    gl.uniform1i(stage.kind, WARPS[kind]);
    for (let i = 0; i < frames; i++) {
        gl.viewport((i % columns) * width, sheet.height - (Math.floor(i / columns) + 1) * height, width, height);
        gl.uniform1f(stage.turn, (i / frames) * Math.PI * 2);
        gl.drawElements(gl.TRIANGLES, COLUMNS * ROWS * 6, gl.UNSIGNED_SHORT, 0);
    }
    paper.drawImage(gl.canvas, 0, 0);
    gl.deleteTexture(texture);
    // Its memory goes back until the next film.
    gl.canvas.width = gl.canvas.height = 1;
    return gl.isContextLost() ? null : { sheet, columns, width, height };
}

function show(creature: Creature, seconds: number) {
    const { film, paper, kind } = creature;
    const round = ROUNDS[kind];
    const i = Math.floor((((seconds + creature.ahead) / round.seconds) % 1) * round.frames);
    if (i === creature.shown) return;
    creature.shown = i;
    paper.globalCompositeOperation = "copy";
    const { sheet, columns, width, height } = film;
    paper.drawImage(sheet, (i % columns) * width, Math.floor(i / columns) * height, width, height, 0, 0, width, height);
}

function tick(now: number) {
    for (const creature of moving) show(creature, now / 1000);
    ticking = moving.size ? requestAnimationFrame(tick) : 0;
}

/**
 * Sets a creature moving on `canvas`, from its loaded picture, which is shown
 * `width` wide. Gives back how to rest it, or null when the browser cannot
 * move it: the picture stays.
 */
export function startWarp(
    canvas: HTMLCanvasElement,
    picture: HTMLImageElement,
    { kind, width, ahead }: { kind: Warp; width: number; ahead: number },
): (() => void) | null {
    const paper = canvas.getContext("2d");
    if (!paper) return null;
    const needed = (width * Math.min(2, window.devicePixelRatio || 1)) / picture.naturalWidth;
    const scale = SCALES.find((s) => s >= needed * 0.95) ?? 1;
    const key = `${picture.src} ${scale}`;
    let film = films.get(key);
    if (film === undefined) films.set(key, (film = makeFilm(picture, kind, scale)));
    if (!film) return null;
    canvas.width = film.width;
    canvas.height = film.height;
    const creature: Creature = { kind, paper, film, ahead, shown: -1 };
    show(creature, performance.now() / 1000);
    moving.add(creature);
    if (!ticking) ticking = requestAnimationFrame(tick);
    return () => moving.delete(creature);
}
