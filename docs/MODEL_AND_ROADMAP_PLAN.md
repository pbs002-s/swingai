# Open models and roadmap

Commercial use is the constraint: StitchSense is sold to factories, so every bundled model and library must allow that (TRD §8).

## Models (already chosen in VISION_AND_SENSING_PLAN §3)

| Task | Start from |
|---|---|
| Person and phone detection | RT-DETR (original repo, PaddleDetection or Hugging Face port) or YOLOX |
| Body and hand pose | RTMPose (MMPose) or MediaPipe |
| Seam anomaly | PatchCore / PaDiM (Anomalib), trained on good seams only |
| Skipped stitch | small CNN (ResNet-18 / MobileNetV3) + stitch-spacing measurement |

Check before shipping any of them (not verified here):
1. Code licence, weights licence and training-data terms can differ. Read the repo LICENSE, the model card and the pretraining datasets. Pose weights are the likeliest place for a non-commercial dataset.
2. Do not use the `ultralytics` package for RT-DETR either; its copy is AGPL.
3. PatchCore uses ImageNet-pretrained backbone weights; check them.
4. Any language model: licences vary by family and size, test Bangla, on-prem only, never on live video, never decides bonus, training or discipline.
5. Keep `THIRD_PARTY_LICENSES` generated in CI.

## Order

1. Production readiness: T-4 rollups (done), 500-station load test, signed live links, monitoring beyond `healthcheck.sh`, optimistic locking (C-4).
2. Close PRD §12: first pilot factory and the face-blur default. R3 needs real footage.
3. R2 sensors (clamp-on current sensor).
4. R3 vision: observation mode, label, fine-tune, export to ONNX, validate against §7 targets.
5. R4 seam anomaly detection.
