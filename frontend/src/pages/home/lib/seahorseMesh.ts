/*
 * Reads the mascot's packed mesh. The file is gzipped; inside, every number is
 * stored as its difference from the one before, low bytes and high bytes
 * apart, which packs to less than a third of the plain mesh.
 *
 * In order: the header, the line through the body from the neck to the tip of
 * the tail, then the points (position, shade, normal, colour), the place of
 * each body point along that line, the triangles, and the points that move
 * when the mouth closes with their second shape.
 */

const MAGIC = 0x34534145;
const HEADER_BYTES = 64;
/** Positions are stored in steps of this many units. */
const STEP = (8 * 1.35) / 32767;
const LINE_STEP = 1.35 / 32767;

/** A shape as the graphics card takes it. */
export interface MeshShape {
    /** x, y, z and how much light reaches the point. */
    positions: Float32Array;
    /** Four bytes a point; the last is unused. */
    normals: Int8Array;
    /** Colour, then for the head how much it is the inside of the mouth. */
    colors: Uint8Array;
}

export interface SeahorseMesh {
    vertexCount: number;
    open: MeshShape;
    /** The same points with the mouth closed. */
    shut: MeshShape;
    /** For body points: how far along the line they are, 0 at the neck, 1 at the tip of the tail. */
    along: Float32Array;
    indices: Uint16Array;
    /** Head, body and the two fins: first index and count of each. */
    parts: [number, number][];
    /** The line through the body, evenly spaced, as y and z in turn. */
    line: Float32Array;
}

/** Throws when the file is not the expected one, or the browser cannot unpack it. */
export async function readSeahorse(file: Blob): Promise<SeahorseMesh> {
    const plain = await new Response(file.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    const [magic, vertexCount, indexCount, movedCount, bodyFirst, bodyCount, joints] = new Uint32Array(plain, 0, 8);
    if (magic !== MAGIC) throw new Error("Unexpected mesh");
    const ranges = new Uint32Array(plain, 32, 8);
    const parts = [0, 1, 2, 3].map((i): [number, number] => [ranges[i * 2], ranges[i * 2 + 1]]);
    const line = Float32Array.from(new Int16Array(plain, HEADER_BYTES, (joints + 1) * 2), (v) => v * LINE_STEP);

    let at = HEADER_BYTES + line.length * 2;
    const bytes = new Uint8Array(plain);
    const take = (count: number) => bytes.subarray(at, (at += count));
    const words = (count: number) => {
        const low = take(count);
        const high = take(count);
        return Uint16Array.from(low, (v, i) => v | (high[i] << 8));
    };
    /** Differences back to numbers: each of the `width` columns runs on its own. */
    const column = (stored: Uint8Array | Uint16Array, count: number, c: number, put: (i: number, v: number) => void) => {
        let v = 0;
        for (let i = 0; i < count; i++) {
            const d = stored[c * count + i];
            v += (d >> 1) ^ -(d & 1);
            put(i, v);
        }
    };
    const points = (count: number) => {
        const p = words(count * 3);
        const shade = take(count);
        const n = take(count * 3);
        const col = take(count * 4);
        const shape: MeshShape = { positions: new Float32Array(count * 4), normals: new Int8Array(count * 4), colors: new Uint8Array(count * 4) };
        for (let c = 0; c < 3; c++) {
            column(p, count, c, (i, v) => (shape.positions[i * 4 + c] = v * STEP));
            column(n, count, c, (i, v) => (shape.normals[i * 4 + c] = v));
        }
        column(shade, count, 0, (i, v) => (shape.positions[i * 4 + 3] = (v & 255) / 255));
        for (let c = 0; c < 4; c++) column(col, count, c, (i, v) => (shape.colors[i * 4 + c] = v));
        return shape;
    };

    const open = points(vertexCount);
    const along = new Float32Array(vertexCount);
    column(words(bodyCount), bodyCount, 0, (i, v) => (along[bodyFirst + i] = (v & 65535) / 65535));

    // Triangles count back from the newest point met so far.
    let newest = 0;
    const indices = words(indexCount).map((back) => {
        const v = newest - back;
        if (v === newest) newest++;
        return v;
    });

    const which = words(movedCount);
    const moved = points(movedCount);
    const shut: MeshShape = { positions: open.positions.slice(), normals: open.normals.slice(), colors: open.colors.slice() };
    let v = 0;
    for (let i = 0; i < movedCount; i++) {
        v += which[i];
        for (let c = 0; c < 3; c++) shut.positions[v * 4 + c] += moved.positions[i * 4 + c];
        shut.positions[v * 4 + 3] = moved.positions[i * 4 + 3];
        shut.normals.set(moved.normals.subarray(i * 4, i * 4 + 4), v * 4);
        shut.colors.set(moved.colors.subarray(i * 4, i * 4 + 4), v * 4);
    }
    if (at !== bytes.length) throw new Error("Unexpected mesh");
    return { vertexCount, open, shut, along, indices, parts, line };
}
