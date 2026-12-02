from ultralytics import YOLO
from config import (
    DISEASE_MAPPING_VI,
    get_treatment,
    get_confidence_level,
)
import os


def resolve_model_path():
    configured = os.environ.get("RICE_DISEASE_MODEL_PATH")
    base_dir = os.path.dirname(os.path.abspath(__file__))
    candidates = [
        configured,
        os.path.join(base_dir, "best.pt"),
        os.path.join(base_dir, "models", "best.pt"),
        os.path.join(base_dir, "yolo26s-cls.pt"),
    ]
    for candidate in candidates:
        if candidate and os.path.isfile(candidate):
            return candidate
    raise FileNotFoundError(
        "Không tìm thấy model YOLO. Hãy đặt file best.pt ở thư mục gốc hoặc set RICE_DISEASE_MODEL_PATH."
    )


MODEL_PATH = resolve_model_path()
model = YOLO(MODEL_PATH)

if len(model.names) != len(DISEASE_MAPPING_VI):
    print(
        f"[WARN] Model {MODEL_PATH} có {len(model.names)} lớp (khác 10 lớp bệnh lúa). "
        "Hãy kiểm tra lại xem bạn đã dùng đúng file best.pt đã train chưa."
    )


def predict_image(image_path):
    results = model(image_path, verbose=False)
    probs = results[0].probs
    top1_idx = int(probs.top1)
    confidence = float(probs.top1conf)
    disease_en = model.names[top1_idx]
    disease_vi = DISEASE_MAPPING_VI.get(disease_en, disease_en)

    return {
        "disease_en": disease_en,
        "disease_vi": disease_vi,
        "confidence": round(confidence * 100, 2),
        "confidence_level": get_confidence_level(confidence),
        "treatment": get_treatment(disease_en),
    }
