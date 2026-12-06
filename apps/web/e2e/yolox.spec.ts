import { expect, test } from "@playwright/test";
import { gridDecode, postprocess } from "../src/components/lab/yolox";

const COLS = 85;
/** One row of raw head output in the first (stride 8) grid cell, class `cls`. */
function rows(n: number, set: Record<number, { cls: number; obj: number; cls_p: number; raw: number[] }>) {
  const a = new Float32Array(n * COLS);
  for (let r = 0; r < n; r++) a[r * COLS + 4] = 0; // objectness 0 everywhere else
  for (const [r, v] of Object.entries(set)) {
    const o = Number(r) * COLS;
    a.set(v.raw, o);
    a[o + 4] = v.obj;
    a[o + 5 + v.cls] = v.cls_p;
  }
  return a;
}

test("yolox: grid decode and postprocess give person and phone boxes in frame pixels, drop other classes", () => {
  const n = 80 * 80 + 40 * 40 + 20 * 20;
  // stride 8 cell (gx=3, gy=2) = row 2*80+3; raw (0.5, 0.5, ln 2, ln 4) -> centre (3.5*8, 2.5*8)=(28,20), size 16x32
  // a phone in stride-16 cell (gx=1, gy=1) = row 6400 + 1*40 + 1; a cup (class 41) must be ignored
  const raw = rows(n, {
    [2 * 80 + 3]: { cls: 0, obj: 0.9, cls_p: 0.9, raw: [0.5, 0.5, Math.log(2), Math.log(4)] },
    [6400 + 41]: { cls: 67, obj: 0.8, cls_p: 0.8, raw: [0, 0, Math.log(1), Math.log(1)] },
    [6400 + 42]: { cls: 41, obj: 0.9, cls_p: 0.9, raw: [0, 0, 0, 0] },
  });
  const boxes = postprocess(gridDecode(raw), 0.5, 1000, 1000); // scale 0.5: frame pixels are 2x the letterboxed ones
  expect(boxes.map((b) => b.label).sort()).toEqual(["cell phone", "person"]);
  const person = boxes.find((b) => b.label === "person")!;
  expect(person.score).toBeCloseTo(0.81, 5);
  expect([person.x, person.y, person.w, person.h]).toEqual([40, 8, 32, 64]); // (28-8, 20-16) / 0.5 ...
  const phone = boxes.find((b) => b.label === "cell phone")!;
  expect([phone.x, phone.y]).toEqual([2 * (16 - 8), 2 * (16 - 8)]); // centre (1*16, 1*16) = (16,16), size 16
});

test("yolox: overlapping boxes of one class collapse to the best, boxes of two classes both stay", () => {
  const n = 80 * 80 + 40 * 40 + 20 * 20;
  const same = [0.5, 0.5, Math.log(2), Math.log(2)];
  const raw = rows(n, {
    0: { cls: 0, obj: 0.9, cls_p: 0.9, raw: same },
    1: { cls: 0, obj: 0.7, cls_p: 0.7, raw: [-0.5, 0.5, Math.log(2), Math.log(2)] }, // next cell, same centre
    2: { cls: 67, obj: 0.9, cls_p: 0.9, raw: [-1.5, 0.5, Math.log(2), Math.log(2)] },
  });
  const boxes = postprocess(gridDecode(raw), 1, 640, 640);
  expect(boxes.filter((b) => b.label === "person")).toHaveLength(1);
  expect(boxes.filter((b) => b.label === "cell phone")).toHaveLength(1);
});
