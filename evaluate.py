import os
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from ultralytics import YOLO
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
    classification_report
)
from config import DISEASE_MAPPING_VI

# =========================
# CONFIG
# =========================

MODEL_PATH = "/opt/homebrew/runs/classify/models/rice_disease_yolo26s/weights/best.pt"

VAL_DIR = "/Users/tranngocngan/Downloads/project2/paddy-disease-classification/yolo_dataset/val"

# =========================
# LOAD MODEL
# =========================

model = YOLO(MODEL_PATH)

CLASS_NAMES = list(model.names.values())      # tên tiếng Anh theo index
CLASS_NAMES_VI = [
    DISEASE_MAPPING_VI.get(c, c) for c in CLASS_NAMES
]

# =========================
# COLLECT PREDICTIONS
# =========================

all_preds  = []
all_labels = []

for class_name in CLASS_NAMES:

    class_folder = os.path.join(VAL_DIR, class_name)

    if not os.path.isdir(class_folder):
        print(f"[WARN] Không tìm thấy thư mục: {class_folder}")
        continue

    true_idx = CLASS_NAMES.index(class_name)

    images = [
        f for f in os.listdir(class_folder)
        if f.lower().endswith((".jpg", ".jpeg", ".png"))
    ]

    for img_file in images:

        img_path = os.path.join(class_folder, img_file)
        result   = model(img_path, verbose=False)
        pred_idx = result[0].probs.top1

        all_labels.append(true_idx)
        all_preds.append(pred_idx)

print(f"\nTổng ảnh đánh giá: {len(all_labels)}")

# =========================
# OVERALL METRICS
# =========================

accuracy = accuracy_score(all_labels, all_preds)

precision_macro = precision_score(
    all_labels,
    all_preds,
    average="macro",
    zero_division=0
)

recall_macro = recall_score(
    all_labels,
    all_preds,
    average="macro",
    zero_division=0
)

f1_macro = f1_score(
    all_labels,
    all_preds,
    average="macro",
    zero_division=0
)

precision_weighted = precision_score(
    all_labels,
    all_preds,
    average="weighted",
    zero_division=0
)

recall_weighted = recall_score(
    all_labels,
    all_preds,
    average="weighted",
    zero_division=0
)

f1_weighted = f1_score(
    all_labels,
    all_preds,
    average="weighted",
    zero_division=0
)
# =========================
# PER-CLASS REPORT
# =========================

print("\n========== CHI TIẾT TỪNG LỚP ==========")

report = classification_report(
    all_labels,
    all_preds,
    target_names=CLASS_NAMES_VI,
    zero_division=0
)

print(report)

# =========================
# SAVE CLASSIFICATION REPORT AS IMAGE
# =========================

fig, ax = plt.subplots(figsize=(10, 6))
ax.axis("off")

ax.text(
    0.01,
    0.99,
    report,
    family="monospace",
    fontsize=10,
    va="top"
)

plt.tight_layout()
plt.savefig("classification_report.png", dpi=300, bbox_inches="tight")
plt.close()

print("Đã lưu → classification_report.png")

# =========================
# CONFUSION MATRIX
# =========================

cm = confusion_matrix(all_labels, all_preds)

# --- vẽ confusion matrix ---
fig, ax = plt.subplots(figsize=(12, 10))

sns.heatmap(
    cm,
    annot=True,
    fmt="d",
    cmap="Blues",
    square=True,
    linewidths=0.5,
    linecolor="white",
    cbar=True,
    annot_kws={"fontsize":10},
    xticklabels=CLASS_NAMES_VI,
    yticklabels=CLASS_NAMES_VI,
    ax=ax
)

ax.set_xlabel("Dự đoán",  fontsize=13)
ax.set_ylabel("Thực tế",  fontsize=13)
ax.set_title("Ma trận nhầm lẫn – Phân loại bệnh lúa", fontsize=15, pad=15)

plt.xticks(rotation=45, ha="right", fontsize=10)
plt.yticks(rotation=0,  fontsize=10)
plt.tight_layout()

SAVE_PATH = "confusion_matrix.png"
plt.savefig(SAVE_PATH, dpi=150)
plt.show()

print(f"\nĐã lưu ma trận nhầm lẫn → {SAVE_PATH}")

# =========================
# TÓM TẮT
# =========================

print("\n" + "="*55)
print("           MODEL EVALUATION SUMMARY")
print("="*55)

print(f"Accuracy               : {accuracy*100:.2f}%")

print(f"\nPrecision (Macro)      : {precision_macro:.4f}")
print(f"Recall (Macro)         : {recall_macro:.4f}")
print(f"F1-score (Macro)       : {f1_macro:.4f}")

print(f"\nPrecision (Weighted)   : {precision_weighted:.4f}")
print(f"Recall (Weighted)      : {recall_weighted:.4f}")
print(f"F1-score (Weighted)    : {f1_weighted:.4f}")

print("="*55)