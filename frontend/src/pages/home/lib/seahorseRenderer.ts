/*
 * Draws the seahorse mascot live, with plain WebGL 2. The mesh is the
 * mascot's own Blender model, reduced; its studio light is stored as a small
 * picture of a lit sphere (left: light on the skin, right: reflections), so
 * the skin keeps the look of the Blender render from every angle. The logo on
 * its belly is raised in the shader, from a picture that holds the distance to
 * the logo's outline: it bends, turns and shines with the body.
 *
 * Its limbs bend along their length. A line runs from the root of a limb to its
 * tip, cut into short joints; every point of the skin belongs to its place
 * along that line and turns with it. So the coils of the tail, which touch each
 * other, still move on their own, and nothing is stretched. The head is one
 * solid piece.
 *
 * Model space is Blender's: x to the side, -y to the front, z up.
 */

import type { MeshShape, SeahorseMesh } from "./seahorseMesh";

/** Everything that can move, in radians unless said otherwise. */
export interface SeahorsePose {
    /** Body: 0 faces the visitor, positive turns to the image's right. */
    yaw: number;
    /** Nose down when positive. */
    pitch: number;
    /** Leans to the image's right when positive. */
    roll: number;
    /** Head, relative to the visitor for yaw, to the body for the others. */
    headYaw: number;
    headPitch: number;
    headRoll: number;
    /** Where the eyes point, relative to the visitor: right and up are positive. */
    gazeX: number;
    gazeY: number;
    /** 0 open, 1 shut. */
    blink: number;
    /** Mouth: 0 open and laughing, 1 closed in a smile. */
    smile: number;
    /** Tail: how far it swings back, how far it swings sideways, and how far its coil opens. */
    curl: number;
    sway: number;
    open: number;
    /** The stroke that runs down the body to the tip of the tail, and its strength at the tip. */
    wavePhase: number;
    waveSize: number;
    /** Fins: the beat of each, its strength at the tip, how far each is raised, and how far the tip trails when it is. */
    finPhaseL: number;
    finPhaseR: number;
    flap: number;
    liftL: number;
    liftR: number;
    trail: number;
}

/** The square canvas spans this many model units; the seahorse is 2.2 tall. */
export const VIEW_UNITS = 3;

const NECK = [0, -0.044, 1.604] as const;
const EYES = [
    [0.264, -0.16, 0.072],
    [-0.264, -0.16, 0.072],
] as const;
const FINS = [
    [0.156, 0.01, 1.012],
    [-0.156, 0.01, 1.012],
] as const;
/** Each limb is cut into this many joints. */
const JOINTS = 32;
/** From the root of a fin to its edge. */
const FIN_LENGTH = 0.254;
/** The logo on the belly: its height, and half of the side of its square. */
const MARK_Z = 0.86;
const MARK_HALF = 0.27;
/** How far it stands out of the belly. */
const MARK_DEPTH = 0.035;
/** Distances in its picture run this far to each side of the outline, in squares. */
const MARK_RANGE = 0.06;

/** The eyes stay inside their sockets. */
const EYE_REACH = 0.52;

const PART = { head: 0, body: 1, fin: 2, eye: 3, lid: 4 } as const;

const VERT = `#version 300 es
layout(location=0) in vec4 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec4 aColor;
layout(location=3) in vec4 aShutPos;
layout(location=4) in vec3 aShutNormal;
layout(location=5) in vec4 aShutColor;
layout(location=6) in float aAlong;
uniform int uPart;
uniform mat3 uTurn;
uniform mat3 uLocal;
uniform vec3 uOrigin;
uniform mat4 uJoint[${JOINTS + 1}];
uniform vec2 uRipple;
uniform float uSmile;
out vec3 vNormal;
out vec4 vColor;
out float vAo;
out vec3 vDir;
out vec3 vBelly;
void main() {
    vec3 p = aPos.xyz;
    vec3 n = aNormal;
    vColor = aColor;
    vAo = aPos.w;
    if (uPart == ${PART.head}) {
        p = mix(p, aShutPos.xyz, uSmile);
        n = mix(n, aShutNormal, uSmile);
        vAo = mix(vAo, aShutPos.w, uSmile);
        // The inside of the mouth only takes the skin's colour once the lips meet.
        vColor = mix(aColor, aShutColor, smoothstep(0.8, 1.0, uSmile));
    }
    vDir = p;
    // The belly without its rings, a smooth ground for the logo.
    vBelly = uTurn * normalize(vec3(p.x / 0.053, p.y / 0.084, (p.z - 0.88) * 25.0 * abs(p.y)));
    if (uPart == ${PART.body} || uPart == ${PART.fin}) {
        float at = uPart == ${PART.body} ? aAlong : min(abs(p.x) / ${FIN_LENGTH.toFixed(3)}, 1.0);
        // a fin also ripples from its top to its bottom
        if (uPart == ${PART.fin}) p.y += uRipple.y * sin(uRipple.x + p.z * 9.0) * at * at;
        // The two joints it lies between carry it.
        at *= ${JOINTS.toFixed(1)};
        int k = min(int(at), ${JOINTS - 1});
        mat4 joint = uJoint[k] * (1.0 - at + float(k)) + uJoint[k + 1] * (at - float(k));
        p = (joint * vec4(p, 1.0)).xyz;
        n = mat3(joint) * n;
    }
    p = uTurn * (uLocal * p + uOrigin - vec3(0.0, 0.0, 1.05));
    vNormal = uTurn * uLocal * n;
    // The Blender camera: 6.3 units away.
    gl_Position = vec4(p.x / ${(VIEW_UNITS / 2).toFixed(2)}, p.z / ${(VIEW_UNITS / 2).toFixed(2)}, p.y * 0.1, 1.0 + p.y / 6.3);
}`;

const FRAG = `#version 300 es
precision highp float;
precision highp int;
in vec3 vNormal;
in vec4 vColor;
in float vAo;
in vec3 vDir;
in vec3 vBelly;
uniform int uPart;
uniform mat3 uTurn;
uniform mat3 uEye;
uniform float uSmile;
uniform sampler2D uLight;
uniform sampler2D uMark;
out vec4 outColor;

vec3 toLinear(vec3 c) { return pow(c, vec3(2.2)); }

// Khronos PBR Neutral, the look the mascot was rendered with.
vec3 neutral(vec3 c) {
    float x = min(c.r, min(c.g, c.b));
    float o = x < 0.08 ? x - 6.25 * x * x : 0.04;
    c -= o;
    float peak = max(c.r, max(c.g, c.b));
    if (peak < 0.76) return c;
    float d = 0.24;
    float np = 1.0 - d * d / (peak + d - 0.76);
    c *= np / peak;
    float g = 1.0 - 1.0 / (0.15 * (peak - np) + 1.0);
    return mix(c, vec3(np), g);
}

// Distance to the logo's outline, in squares: positive inside. The outline is
// a touch fuller than the flat logo's, to stay clear at the size it is seen.
float mark(vec2 at) { return (texture(uMark, at).r - 0.5) * ${(MARK_RANGE * 2).toFixed(3)} + 0.005; }
// Its rounded edge: 0 at the outline, 1 on the flat top.
float rise(vec2 at) {
    float t = clamp(mark(at) / 0.034, 0.0, 1.0);
    return sqrt(t * (2.0 - t));
}

void main() {
    vec3 n = normalize(vNormal);
    vec3 base = toLinear(vColor.rgb);
    float ao = vAo;
    float gloss = 1.0 - vColor.a * 0.92;
    if (uPart == ${PART.body}) {
        // Laid around the belly, not projected through it.
        vec2 at = vec2(asin(clamp(vDir.x / 0.24, -1.0, 1.0)) * 0.24, ${MARK_Z.toFixed(3)} - vDir.z) / ${(MARK_HALF * 2).toFixed(3)} + 0.5;
        vec2 px = fwidth(at);
        if (vDir.y < -0.03 && all(greaterThan(at, vec2(0.0))) && all(lessThan(at, vec2(1.0)))) {
            float e = max(max(px.x, px.y) * 0.6, 0.002);
            vec3 ground = normalize(mix(n, normalize(vBelly), 0.85));
            // It stands out of the belly: seen at an angle, its top shifts
            // towards the visitor's side and uncovers its flank.
            vec2 lean = -vec2(uTurn[0].y, -uTurn[2].y) / max(-ground.y, 0.6) * ${(MARK_DEPTH / (MARK_HALF * 2)).toFixed(4)};
            float flank = 0.0;
            for (int i = 0; i < 9; i++) flank = max(flank, smoothstep(-e, e, mark(at + lean * float(i) / 9.0)));
            vec2 lid = at + lean;
            float on = smoothstep(-e, e, mark(lid));
            float s = max(max(px.x, px.y) * 0.5, 0.006);
            vec2 slope = vec2(rise(lid + vec2(s, 0.0)) - rise(lid - vec2(s, 0.0)), rise(lid - vec2(0.0, s)) - rise(lid + vec2(0.0, s))) / (2.0 * s) * 0.034;
            vec3 top = normalize(ground - 1.1 * (uTurn[0] * slope.x + uTurn[2] * slope.y));
            // the shade it casts on the belly, a little below it
            float shade = smoothstep(-0.05, 0.01, mark(at - vec2(0.006, 0.026)));
            base = mix(base * (1.0 - 0.5 * shade * vec3(1.0, 0.9, 0.6)), vec3(0.002, 0.075, 0.42), flank);
            base = mix(base, vec3(0.002, 0.18, 0.74), on);
            n = normalize(mix(n, top, on));
            ao = mix(ao, 1.0, on * 0.8);
            gloss *= 1.0 - flank * (1.0 - on);
            gloss = mix(gloss, 1.0, on);
        }
    }
    if (uPart == ${PART.head} && uSmile > 0.8 && vDir.y < -0.1 && vDir.y > -0.36) {
        // The line of the closed mouth, which the mesh's lips meet on.
        float x = abs(vDir.x);
        float off = (vDir.z - (-0.222 + 1.75 * x * x)) / sqrt(1.0 + 12.25 * x * x);
        float e = max(fwidth(vDir.z), 0.001);
        float wide = max(0.0062, e * 0.8) * (1.0 - smoothstep(0.17, 0.225, x) * 0.7);
        float line = (1.0 - smoothstep(wide - e * 0.6, wide + e * 0.6, abs(off))) * (1.0 - smoothstep(0.215, 0.225, x));
        // a soft fold under it
        float fold = (1.0 - smoothstep(0.0, 0.035, abs(off + 0.006))) * (1.0 - smoothstep(0.15, 0.23, x));
        float on = smoothstep(0.8, 1.0, uSmile);
        base *= 1.0 - 0.22 * fold * on * vec3(0.8, 1.0, 0.7);
        base = mix(base, vec3(0.07, 0.006, 0.05), line * on);
        gloss *= 1.0 - 0.9 * line * on;
    }
    vec3 v = vec3(n.x, n.z, -n.y);
    if (v.z < 0.0) v = uPart == ${PART.fin} ? -v : normalize(vec3(v.xy, 0.0));
    vec2 at = vec2(0.5 + v.x * 0.485, 0.5 - v.y * 0.485);
    vec3 skin = texture(uLight, vec2(at.x * 0.5, at.y)).rgb;
    vec3 shine = texture(uLight, vec2(at.x * 0.5 + 0.5, at.y)).rgb;
    skin *= skin * 2.5;
    shine *= shine * 6.0;

    vec3 glow = vec3(0.0);
    if (uPart == ${PART.eye}) {
        vec3 d = normalize(transpose(uEye) * vDir);
        float a = acos(clamp(-d.y, -1.0, 1.0));
        float e = max(fwidth(a), 0.002);
        float up = clamp(d.z / 0.53 * 0.5 + 0.5, 0.0, 1.0);
        vec3 iris = up < 0.5
            ? mix(vec3(0.041, 0.456, 1.0), vec3(0.020, 0.171, 0.959), up * 2.0)
            : mix(vec3(0.020, 0.171, 0.959), vec3(0.023, 0.028, 0.624), up * 2.0 - 1.0);
        base = mix(iris, vec3(0.965, 0.965, 1.0), smoothstep(0.5585 - e, 0.5585 + e, a));
        base = mix(vec3(0.0075, 0.0075, 0.0116), base, smoothstep(0.349 - e, 0.349 + e, a));
        float s1 = acos(clamp(dot(d, normalize(vec3(-0.0348, -0.1654, 0.0418))), -1.0, 1.0));
        float s2 = acos(clamp(dot(d, normalize(vec3(0.0332, -0.1692, -0.0297))), -1.0, 1.0));
        float spark = max(1.0 - smoothstep(0.151 - e, 0.151 + e, s1), 1.0 - smoothstep(0.068 - e, 0.068 + e, s2));
        base = mix(base, vec3(1.0), spark);
        glow = vec3(spark);
        // the lid's shade on the top of the eye
        ao = mix(1.0, 0.72, smoothstep(0.35, 0.95, normalize(vDir).z));
        gloss = 1.0;
    } else if (uPart == ${PART.fin}) {
        // thin and translucent: light comes through, so folds stay bright
        ao = mix(ao, 1.0, 0.75);
        base = mix(base, vec3(0.86, 0.80, 1.0), 0.16);
    } else if (uPart == ${PART.lid}) {
        base = vec3(0.44, 0.09, 0.86);
        ao = 1.0;
        gloss = 1.0;
    }
    // light that bounces between coloured surfaces keeps creases from going grey
    vec3 occ = pow(vec3(ao), 1.0 - 0.45 * base);
    vec3 c = base * skin * occ * 0.95 + shine * gloss * smoothstep(0.05, 0.75, ao) + glow;
    c = neutral(c);
    outColor = vec4(pow(max(c, 0.0), vec3(1.0 / 2.2)), 1.0);
}`;

type Mat3 = Float32Array;

/** Column-major product. */
function mul(a: Mat3, b: Mat3): Mat3 {
    const o = new Float32Array(9);
    for (let c = 0; c < 3; c++)
        for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2];
    return o;
}
const rotX = (a: number): Mat3 => new Float32Array([1, 0, 0, 0, Math.cos(a), Math.sin(a), 0, -Math.sin(a), Math.cos(a)]);
const rotY = (a: number): Mat3 => new Float32Array([Math.cos(a), 0, -Math.sin(a), 0, 1, 0, Math.sin(a), 0, Math.cos(a)]);
const rotZ = (a: number): Mat3 => new Float32Array([Math.cos(a), Math.sin(a), 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 1]);
const IDENTITY = rotX(0);

const soft = (t: number) => {
    const c = Math.max(0, Math.min(1, t));
    return c * c * (3 - 2 * c);
};

/**
 * Bends a limb: `rest` is its line, `turn` gives how far each place on it is
 * turned. Writes one matrix a joint, which takes the skin there from rest to
 * its new place.
 */
function bend(rest: readonly number[][], turn: (s: number) => Mat3, out: Float32Array) {
    let from = turn(0);
    let way = rest[0];
    for (let k = 0; k <= JOINTS; k++) {
        const now = turn(k / JOINTS);
        const at = rest[k];
        if (k) {
            const d = [0, 1, 2].map((i) => at[i] - rest[k - 1][i]);
            way = way.map((w, r) => w + [0, 1, 2].reduce((sum, c) => sum + ((from[c * 3 + r] + now[c * 3 + r]) / 2) * d[c], 0));
        }
        for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) out[k * 16 + c * 4 + r] = now[c * 3 + r];
        for (let r = 0; r < 3; r++) out[k * 16 + 12 + r] = way[r] - now[r] * at[0] - now[3 + r] * at[1] - now[6 + r] * at[2];
        out[k * 16 + 15] = 1;
        from = now;
    }
}

/** A unit sphere from the pole down to `end` (π is a full ball). */
function ball(radius: number, end: number) {
    const cols = 40;
    const rows = 28;
    const verts: number[] = [];
    const index: number[] = [];
    for (let r = 0; r <= rows; r++) {
        const t = (r / rows) * end;
        for (let c = 0; c <= cols; c++) {
            const p = (c / cols) * Math.PI * 2;
            verts.push(Math.sin(t) * Math.cos(p) * radius, Math.sin(t) * Math.sin(p) * radius, Math.cos(t) * radius);
            if (r < rows && c < cols) {
                const i = r * (cols + 1) + c;
                index.push(i, i + cols + 1, i + 1, i + 1, i + cols + 1, i + cols + 2);
            }
        }
    }
    return { verts: new Float32Array(verts), index: new Uint16Array(index) };
}

export interface SeahorseRenderer {
    draw(pose: SeahorsePose): void;
}

/** Null when the browser cannot draw it. */
export function createSeahorse(canvas: HTMLCanvasElement, mesh: SeahorseMesh, light: TexImageSource, logo: TexImageSource): SeahorseRenderer | null {
    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) return null;

    const prog = gl.createProgram();
    for (const [type, src] of [
        [gl.VERTEX_SHADER, VERT],
        [gl.FRAGMENT_SHADER, FRAG],
    ] as const) {
        const sh = gl.createShader(type)!;
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    const u = (name: string) => gl.getUniformLocation(prog, name);
    const uPart = u("uPart");
    const uTurn = u("uTurn");
    const uLocal = u("uLocal");
    const uOrigin = u("uOrigin");
    const uJoint = u("uJoint");
    const uRipple = u("uRipple");
    const uEye = u("uEye");
    const uSmile = u("uSmile");

    const skin = gl.createVertexArray();
    gl.bindVertexArray(skin);
    const attribute = (data: ArrayBufferView<ArrayBuffer>, at: number, size: number, type: number, normalized = false) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, size, type, normalized, 0, 0);
    };
    const shape = ({ positions, normals, colors }: MeshShape, first: number) => {
        attribute(positions as Float32Array<ArrayBuffer>, first, 4, gl.FLOAT);
        attribute(normals as Int8Array<ArrayBuffer>, first + 1, 4, gl.BYTE, true);
        attribute(colors as Uint8Array<ArrayBuffer>, first + 2, 4, gl.UNSIGNED_BYTE, true);
    };
    shape(mesh.open, 0);
    shape(mesh.shut, 3);
    attribute(mesh.along as Float32Array<ArrayBuffer>, 6, 1, gl.FLOAT);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices as Uint16Array<ArrayBuffer>, gl.STATIC_DRAW);

    const round = (radius: number, end: number) => {
        const { verts, index } = ball(radius, end);
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
        // On a ball the position is the normal too.
        for (const loc of [0, 1]) {
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
        }
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
        return { vao, count: index.length };
    };
    const eye = round(0.176, Math.PI);
    const lid = round(0.1815, Math.PI / 2);

    [light, logo].forEach((picture, unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
        for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
        for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
    });
    gl.uniform1i(u("uLight"), 0);
    gl.uniform1i(u("uMark"), 1);

    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);

    const part = (kind: number, local: Mat3, origin: readonly number[]) => {
        gl.uniform1i(uPart, kind);
        gl.uniformMatrix3fv(uLocal, false, local);
        gl.uniform3f(uOrigin, origin[0], origin[1], origin[2]);
    };
    const triangles = (i: number) => {
        const [first, count] = mesh.parts[i];
        gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, first * 2);
    };

    const joints = new Float32Array((JOINTS + 1) * 16);
    const places = Array.from({ length: JOINTS + 1 }, (_, k) => k);
    const spine = places.map((k) => [0, mesh.line[k * 2], mesh.line[k * 2 + 1]]);
    const finLines = [1, -1].map((side) => places.map((k) => [(side * FIN_LENGTH * k) / JOINTS, 0, 0]));

    /** The body: still at the neck, and from the waist on it follows the tail. */
    const bendBody = (p: SeahorsePose) => {
        bend(
            spine,
            (s) => {
                const hold = soft((s - 0.08) / 0.36);
                // Each place does what the one above it did a moment ago.
                const stroke = p.wavePhase - s * 3.4;
                const back = p.curl * hold + p.waveSize * hold * Math.sin(stroke) + p.open * soft((s - 0.3) / 0.7) * (1 + 0.45 * Math.sin(stroke * 0.61 + 1));
                const side = p.sway * hold + 0.55 * p.waveSize * hold * Math.sin(stroke * 0.73 + 0.8);
                return mul(rotZ(-side * 0.9), mul(rotY(-side), rotX(back)));
            },
            joints,
        );
        gl.uniformMatrix4fv(uJoint, false, joints);
    };
    /** A fin: it beats from the shoulder, and its edge trails behind. */
    const bendFin = (i: number, phase: number, p: SeahorsePose) => {
        const side = i ? -1 : 1;
        const trail = (i ? p.liftR : p.liftL) > 0 ? p.trail : 0;
        bend(
            finLines[i],
            (s) => {
                const grown = 0.3 + 0.7 * soft(s * 1.1);
                return mul(rotZ(side * p.flap * grown * Math.sin(phase - s * 1.5)), rotY(-side * trail * soft(s)));
            },
            joints,
        );
        gl.uniformMatrix4fv(uJoint, false, joints);
        gl.uniform2f(uRipple, phase * 0.8, 0.012 + 0.03 * p.flap);
    };

    return {
        draw(p) {
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            gl.uniformMatrix3fv(uTurn, false, mul(rotY(p.roll), mul(rotZ(p.yaw), rotX(p.pitch))));
            gl.uniform1f(uSmile, p.smile);

            gl.bindVertexArray(skin);
            const headTurn = mul(rotZ(p.headYaw - p.yaw), mul(rotX(p.headPitch), rotY(p.headRoll)));
            part(PART.head, headTurn, NECK);
            triangles(0);
            bendBody(p);
            part(PART.body, IDENTITY, [0, 0, 0]);
            triangles(1);
            bendFin(0, p.finPhaseL, p);
            part(PART.fin, rotY(-p.liftL), FINS[0]);
            triangles(2);
            bendFin(1, p.finPhaseR, p);
            part(PART.fin, rotY(p.liftR), FINS[1]);
            triangles(3);

            // The eyes aim on their own, whatever the head does.
            let gx = p.gazeX - p.headYaw;
            let gy = p.gazeY + p.headPitch + p.pitch;
            const far = Math.hypot(gx, gy);
            if (far > EYE_REACH) {
                gx *= EYE_REACH / far;
                gy *= EYE_REACH / far;
            }
            const aim = mul(rotZ(gx), rotX(-gy));
            for (const e of EYES) {
                const at = [0, 1, 2].map((r) => NECK[r] + headTurn[r] * e[0] + headTurn[3 + r] * e[1] + headTurn[6 + r] * e[2]);
                gl.bindVertexArray(eye.vao);
                part(PART.eye, headTurn, at);
                gl.uniformMatrix3fv(uEye, false, aim);
                gl.drawElements(gl.TRIANGLES, eye.count, gl.UNSIGNED_SHORT, 0);
                if (p.blink > 0.02) {
                    gl.bindVertexArray(lid.vao);
                    part(PART.lid, mul(headTurn, rotX(-0.26 + p.blink * 1.31)), at);
                    gl.drawElements(gl.TRIANGLES, lid.count, gl.UNSIGNED_SHORT, 0);
                }
            }
        },
    };
}
