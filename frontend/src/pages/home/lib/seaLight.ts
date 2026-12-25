export interface SeaLight {
    resize(width: number, height: number): void;
    draw(seconds: number): void;
    dispose(): void;
}

const VERTEX = `
attribute vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

// Sun rays fan out from above the surface, and the net of light that waves
// throw on everything under water plays below them, both blue on the left
// and purple on the right.
const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float time;
uniform float unit;
uniform float pale;

float beams(float a, float t) {
    float v = 0.5 + 0.5 * sin(a * 13.0 + t * 0.31);
    v *= 0.5 + 0.5 * sin(a * 23.0 - t * 0.23 + 1.7);
    v += 0.45 * (0.5 + 0.5 * sin(a * 41.0 + t * 0.4)) * (0.5 + 0.5 * sin(a * 7.0 - t * 0.17));
    return v;
}

float net(vec2 p, float t) {
    vec2 q = mod(p * 6.2831853, 6.2831853) - 250.0;
    vec2 i = q;
    float c = 1.0;
    for (int n = 0; n < 4; n++) {
        float s = t * (1.0 - 3.5 / float(n + 1));
        i = q + vec2(cos(s - i.x) + sin(s + i.y), sin(s - i.y) + cos(s + i.x));
        c += 1.0 / length(vec2(q.x / (sin(i.x + s) / 0.005), q.y / (cos(i.y + s) / 0.005)));
    }
    c = 1.17 - pow(c / 4.0, 1.4);
    return clamp(pow(abs(c), 8.0), 0.0, 1.0);
}

void main() {
    vec2 uv = gl_FragCoord.xy / size;
    float down = 1.0 - uv.y;
    vec2 px = gl_FragCoord.xy * unit;
    vec2 sun = vec2(size.x * unit * 0.62, size.y * unit * 1.35);
    vec2 d = px - sun;
    float ray = beams(atan(d.x, -d.y), time) * pow(1.0 - down, 1.3);
    float glint = net(px / 520.0 + vec2(time * 0.006, 0.0), time * 0.42 + 23.0);
    vec3 tint = mix(vec3(0.05, 0.62, 1.0), vec3(0.68, 0.36, 1.0), smoothstep(0.1, 0.95, uv.x + 0.12 * sin(time * 0.2 + uv.y * 3.0)));
    // It fades in below the top edge, so the ground there meets the waves.
    float light = (ray * 0.42 + glint * mix(0.30, 0.10, down)) * smoothstep(0.0, 0.14, down);
    // On a coloured ground the light has to be paler than the ground.
    tint = mix(tint, vec3(0.86, 0.9, 1.0), pale);
    light *= 1.0 - 0.45 * pale;
    gl_FragColor = vec4(mix(tint * light * light * 1.6, tint * clamp(light * 1.6, 0.0, 1.0), pale), clamp(light * 1.6, 0.0, 1.0));
}`;

/** Light under water, on a canvas of its own. Null when WebGL is missing. */
export function createSeaLight(canvas: HTMLCanvasElement, pale = false): SeaLight | null {
    const gl = canvas.getContext("webgl", { alpha: true, antialias: false, depth: false, powerPreference: "low-power" });
    if (!gl) return null;
    const program = gl.createProgram();
    if (!program) return null;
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
    // one triangle that covers everything
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    const size = gl.getUniformLocation(program, "size");
    const time = gl.getUniformLocation(program, "time");
    const unit = gl.getUniformLocation(program, "unit");

    gl.uniform1f(gl.getUniformLocation(program, "pale"), pale ? 1 : 0);

    return {
        resize(width, height) {
            // Soft light needs few pixels: it is drawn small and stretched.
            const scale = Math.min(0.5, 640 / width);
            canvas.width = Math.max(1, Math.round(width * scale));
            canvas.height = Math.max(1, Math.round(height * scale));
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.uniform2f(size, canvas.width, canvas.height);
            gl.uniform1f(unit, 1 / scale);
        },
        draw(seconds) {
            gl.uniform1f(time, seconds);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
        dispose() {
            gl.deleteProgram(program);
        },
    };
}
