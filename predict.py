from ultralytics import YOLO
from config import (
    DISEASE_MAPPING_VI,
    get_treatment,
    get_confidence_level
)
import os


def resolve_model_path():
    configured = os.environ.get("RICE_DISEASE_MODEL_PATH")
    candidates = [
        configured,
        os.path.join(os.path.dirname(__file__), "yolo26s-cls.pt"),
        os.path.join(os.path.dirname(__file__), "yolov8n-cls.pt"),
        "/opt/homebrew/runs/classify/models/rice_disease_yolo26s/weights/best.pt",
    ]
    for candidate in candidates:
        if candidate and os.path.isfile(candidate):
            return candidate
    raise FileNotFoundError(
        "Không tìm thấy model YOLO. Đặt RICE_DISEASE_MODEL_PATH tới file .pt."
    )


MODEL_PATH = resolve_model_path()

model = YOLO(MODEL_PATH)


def predict_image(image_path):

    results = model(image_path, verbose=False)

    probs = results[0].probs

    top1_idx = probs.top1
    confidence = float(probs.top1conf)

    disease_en = model.names[top1_idx]
    disease_vi = DISEASE_MAPPING_VI.get(
        disease_en,
        disease_en
    )

    return {
        "disease_en": disease_en,
        "disease_vi": disease_vi,
        "confidence": round(confidence * 100, 2),
        "confidence_level": get_confidence_level(confidence),
        "treatment": get_treatment(disease_en)
    }


if __name__ == "__main__":

    IMAGE_PATH = "/Users/tranngocngan/Downloads/project2/test.png"

    result = predict_image(IMAGE_PATH)

    print("\n===== KẾT QUẢ NHẬN DIỆN =====")
    print(f"Bệnh: {result['disease_vi']}")
    print(f"Độ tin cậy: {result['confidence']}%")
    print(f"Mức độ: {result['confidence_level']}")
    print(f"Khuyến nghị: {result['treatment']}")