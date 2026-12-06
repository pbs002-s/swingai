// YOLOX-s (Apache-2.0, COCO) in the browser through onnxruntime-web (MIT). Same maths as edge/vision/detector.py,
// so the lab and the edge box agree. Lab only: the model file is fetched once and no video leaves this device.
import type { InferenceSession } from "onnxruntime-web";
import type { Box } from "./detector";

export const YOLOX_SIZE = 640;
const STRIDES = [8, 16, 32];
const PAD = 114;
const CLASSES: Record<number, Box["label"]> = { 0: "person", 67: "cell phone" }; // COCO ids
export const MODEL_URL = "/models/yolox_s.onnx"; // put there by scripts/fetch-model.mjs
const WASM_URL = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/";
const COLS = 85; // cx, cy, w, h, objectness, 80 classes

/** Raw head output (N x 85, not decoded) -> pixels in the letterboxed input, in place. */
export function gridDecode(raw: Float32Array, size = YOLOX_SIZE): Float32Array {
  let row = 0;
  for (const s of STRIDES) {
    const n = size / s;
    for (let gy = 0; gy < n; gy++) {
      for (let gx = 0; gx < n; gx++, row++) {
        const o = row * COLS;
        raw[o] = (raw[o] + gx) * s;
        raw[o + 1] = (raw[o + 1] + gy) * s;
        raw[o + 2] = Math.exp(raw[o + 2]) * s;
        raw[o + 3] = Math.exp(raw[o + 3]) * s;
      }
    }
  }
  return raw;
}

type Cand = { label: Box["label"]; cls: number; score: number; x1: number; y1: number; x2: number; y2: number };

function iou(a: Cand, b: Cand): number {
  const w = Math.max(0, Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1));
  const h = Math.max(0, Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1));
  const inter = w * h;
  const union = (a.x2 - a.x1) * (a.y2 - a.y1) + (b.x2 - b.x1) * (b.y2 - b.y1) - inter;
  return inter / Math.max(union, 1e-9);
}

/** Decoded rows -> person / phone boxes in original frame pixels (class-wise NMS). */
export function postprocess(pred: Float32Array, scale: number, frameW: number, frameH: number, minScore = 0.3, maxIou = 0.45): Box[] {
  const cands: Cand[] = [];
  for (let o = 0; o < pred.length; o += COLS) {
    let cls = 0;
    for (let c = 1; c < 80; c++) if (pred[o + 5 + c] > pred[o + 5 + cls]) cls = c;
    const label = CLASSES[cls];
    const score = pred[o + 4] * pred[o + 5 + cls];
    if (!label || score < minScore) continue;
    const [cx, cy, w, h] = [pred[o], pred[o + 1], pred[o + 2], pred[o + 3]];
    const clip = (v: number, max: number) => Math.min(Math.max(v / scale, 0), max);
    cands.push({ label, cls, score, x1: clip(cx - w / 2, frameW), y1: clip(cy - h / 2, frameH), x2: clip(cx + w / 2, frameW), y2: clip(cy + h / 2, frameH) });
  }
  cands.sort((a, b) => b.score - a.score);
  const kept: Cand[] = [];
  for (const c of cands) if (kept.every((k) => k.cls !== c.cls || iou(k, c) <= maxIou)) kept.push(c);
  return kept.map((k) => ({ label: k.label, score: k.score, x: k.x1, y: k.y1, w: k.x2 - k.x1, h: k.y2 - k.y1 }));
}

export type Yolox = { detect: (video: HTMLVideoElement) => Promise<Box[]>; close: () => Promise<void> };

export async function loadYolox(): Promise<Yolox> {
  const ort = await import("onnxruntime-web");
  ort.env.wasm.wasmPaths = WASM_URL;
  ort.env.wasm.numThreads = 1; // multi-thread needs cross-origin isolation headers the app does not set
  const session: InferenceSession = await ort.InferenceSession.create(MODEL_URL, { executionProviders: ["wasm"] });
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = YOLOX_SIZE;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const input = new Float32Array(3 * YOLOX_SIZE * YOLOX_SIZE);
  const plane = YOLOX_SIZE * YOLOX_SIZE;

  return {
    async detect(video) {
      const scale = Math.min(YOLOX_SIZE / video.videoHeight, YOLOX_SIZE / video.videoWidth);
      ctx.fillStyle = `rgb(${PAD},${PAD},${PAD})`;
      ctx.fillRect(0, 0, YOLOX_SIZE, YOLOX_SIZE);
      ctx.drawImage(video, 0, 0, Math.round(video.videoWidth * scale), Math.round(video.videoHeight * scale)); // top-left, like the edge
      const px = ctx.getImageData(0, 0, YOLOX_SIZE, YOLOX_SIZE).data;
      for (let i = 0; i < plane; i++) {
        input[i] = px[i * 4 + 2]; // YOLOX expects BGR, 0-255
        input[plane + i] = px[i * 4 + 1];
        input[2 * plane + i] = px[i * 4];
      }
      const out = await session.run({ [session.inputNames[0]]: new ort.Tensor("float32", input, [1, 3, YOLOX_SIZE, YOLOX_SIZE]) });
      const raw = out[session.outputNames[0]].data as Float32Array;
      return postprocess(gridDecode(raw.slice()), scale, video.videoWidth, video.videoHeight);
    },
    close: () => session.release(),
  };
}
