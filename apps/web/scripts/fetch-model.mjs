// Puts the YOLOX-s demo model in public/models/ for the Lab page (Apache-2.0, COCO). Never fails the build:
// without the file the Lab says the model is unavailable and the other detector still works.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const MODEL = "https://github.com/Megvii-BaseDetection/YOLOX/releases/download/0.1.1rc0/yolox_s.onnx";
const SHA256 = "c5c2d13e59ae883e6af3b45daea64af4833a4951c92d116ec270d9ddbe998063";
const OUT = new URL("../public/models/yolox_s.onnx", import.meta.url);

// The Lab only exists in demo builds, so other builds (Docker, on-prem) must not download 36 MB nobody can reach.
const envFile = new URL("../.env.local", import.meta.url);
const demo = process.env.NEXT_PUBLIC_DEMO === "1" || (existsSync(envFile) && /^NEXT_PUBLIC_DEMO=1\s*$/m.test(readFileSync(envFile, "utf8")));

if (demo && !existsSync(OUT)) {
  try {
    const res = await fetch(MODEL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const bytes = Buffer.from(await res.arrayBuffer());
    if (createHash("sha256").update(bytes).digest("hex") !== SHA256) throw new Error("checksum mismatch");
    mkdirSync(new URL("../public/models/", import.meta.url), { recursive: true });
    writeFileSync(OUT, bytes);
    console.log("fetched yolox_s.onnx");
  } catch (e) {
    console.warn(`yolox_s.onnx not fetched (${e.message}); the Lab YOLOX option will be unavailable`);
  }
}
