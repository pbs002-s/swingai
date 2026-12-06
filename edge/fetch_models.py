"""Download the demo vision models into edge/models/ and check their SHA-256. Run: python fetch_models.py

These are COCO-pretrained starting points for demos and observation mode, not production models:
fine-tune on factory footage first (vision/MODELS.md). The files are not committed to git.
"""

import hashlib
import json
import urllib.request
from pathlib import Path

DIR = Path(__file__).parent / "models"
MODELS = {
    "yolox_s.onnx": (
        "https://github.com/Megvii-BaseDetection/YOLOX/releases/download/0.1.1rc0/yolox_s.onnx",
        "c5c2d13e59ae883e6af3b45daea64af4833a4951c92d116ec270d9ddbe998063",
    ),
    "pose_landmarker_lite.task": (
        "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task",
        "59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a",
    ),
}
YOLOX_SPEC = {
    "format": "yolox",
    "input_size": [640, 640],
    "decoded": False,
    "classes": {"0": "person", "67": "phone"},
    "model_version": "yolox-s-coco-0.1.1rc0",
}


def main() -> None:
    DIR.mkdir(exist_ok=True)
    for name, (url, sha) in MODELS.items():
        path = DIR / name
        if not path.exists():
            urllib.request.urlretrieve(url, path)  # noqa: S310 - fixed https URLs above
        got = hashlib.sha256(path.read_bytes()).hexdigest()
        if got != sha:
            path.unlink()
            raise SystemExit(f"{name}: checksum mismatch (got {got}); file removed")
        print(f"ok {name}")
    (DIR / "yolox_s.json").write_text(json.dumps(YOLOX_SPEC, indent=2), encoding="utf-8")
    print("Set SS_DETECTOR_MODEL=models/yolox_s.onnx and SS_POSE_MODEL=models/pose_landmarker_lite.task")


if __name__ == "__main__":
    main()
