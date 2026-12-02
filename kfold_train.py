import os
import shutil
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.model_selection import StratifiedKFold
from sklearn.metrics import (
    accuracy_score,
    f1_score,
    confusion_matrix,
    classification_report
)
from ultralytics import YOLO
from config import DISEASE_MAPPING_VI

# =========================
# CONFIG
# =========================

SOURCE_DIR = "/Users/tranngocngan/Downloads/project2/paddy-disease-classification/train_images"

KFOLD_DIR  = "/Users/tranngocngan/Downloads/project2/paddy-disease-classification/kfold_tmp"

K          = 5
EPOCHS     = 30
IMGSZ      = 224
BATCH      = 32
DEVICE     = "mps"       # Mac Silicon; đổi "cpu" hoặc "0" nếu dùng GPU
WORKERS    = 2
RANDOM_STATE = 42

# =========================
# THU THẬP ẢNH + NHÃN
# =========================

classes = sorted([
    d for d in os.listdir(SOURCE_DIR)
    if os.path.isdir(os.path.join(SOURCE_DIR, d))
])

print("Classes:", classes)

all_images = []   # đường dẫn tuyệt đối
all_labels = []   # index lớp (int)

for idx, class_name in enumerate(classes):
    class_folder = os.path.join(SOURCE_DIR, class_name)
    imgs = [
        f for f in os.listdir(class_folder)
        if f.lower().endswith((".jpg", ".jpeg", ".png"))
    ]
    for img in imgs:
        all_images.append(os.path.join(class_folder, img))
        all_labels.append(idx)

all_images = np.array(all_images)
all_labels = np.array(all_labels)

print(f"Tổng ảnh: {len(all_images)}")

# =========================
# STRATIFIED K-FOLD
# =========================
# StratifiedKFold đảm bảo mỗi fold có tỉ lệ lớp giống nhau

skf = StratifiedKFold(
    n_splits=K,
    shuffle=True,
    random_state=RANDOM_STATE
)

# =========================
# LƯU KẾT QUẢ TỪNG FOLD
# =========================

fold_results = []   # list of dict

# Ma trận nhầm lẫn tổng (cộng dồn qua các fold)
cm_total = np.zeros((len(classes), len(classes)), dtype=int)

# =========================
# VÒNG LẶP K-FOLD
# =========================

for fold_idx, (train_idx, val_idx) in enumerate(
    skf.split(all_images, all_labels)
):
    fold_num = fold_idx + 1
    print(f"\n{'='*50}")
    print(f"  FOLD {fold_num} / {K}")
    print(f"{'='*50}")

    # ---- tạo thư mục fold ----
    fold_dir  = os.path.join(KFOLD_DIR, f"fold_{fold_num}")
    train_dir = os.path.join(fold_dir, "train")
    val_dir   = os.path.join(fold_dir, "val")

    # xóa fold cũ nếu có
    if os.path.exists(fold_dir):
        shutil.rmtree(fold_dir)

    for class_name in classes:
        os.makedirs(os.path.join(train_dir, class_name), exist_ok=True)
        os.makedirs(os.path.join(val_dir,   class_name), exist_ok=True)

    # ---- copy ảnh train ----
    for i in train_idx:
        src        = all_images[i]
        class_name = classes[all_labels[i]]
        dst        = os.path.join(train_dir, class_name, os.path.basename(src))
        shutil.copy2(src, dst)

    # ---- copy ảnh val ----
    for i in val_idx:
        src        = all_images[i]
        class_name = classes[all_labels[i]]
        dst        = os.path.join(val_dir, class_name, os.path.basename(src))
        shutil.copy2(src, dst)

    print(f"Train: {len(train_idx)} ảnh | Val: {len(val_idx)} ảnh")

    # ---- train model ----
    model = YOLO("yolov8n-cls.pt")

    result_train = model.train(
        data    = fold_dir,
        epochs  = EPOCHS,
        imgsz   = IMGSZ,
        batch   = BATCH,
        device  = DEVICE,
        workers = WORKERS,
        project = os.path.join(KFOLD_DIR, "runs"),
        name    = f"fold_{fold_num}",
        verbose = False
    )

    # ---- load best weights ----
    # Dùng save_dir từ trainer để tránh lỗi tên thư mục bị YOLOv8 đổi
    # (vd: fold_1 → fold_1-2 → fold_1-3 nếu chạy lại nhiều lần)
    save_dir     = model.trainer.save_dir
    best_weights = os.path.join(save_dir, "weights", "best.pt")

    print(f"[Fold {fold_num}] Load weights từ: {best_weights}")
    best_model = YOLO(best_weights)

    # ---- đánh giá trên tập val của fold ----
    fold_preds  = []
    fold_labels = []

    for i in val_idx:
        img_path   = all_images[i]
        true_label = all_labels[i]

        result     = best_model(img_path, verbose=False)
        pred_label = result[0].probs.top1

        fold_preds.append(pred_label)
        fold_labels.append(true_label)

    # ---- tính chỉ số ----
    acc        = accuracy_score(fold_labels, fold_preds)
    f1_macro   = f1_score(fold_labels, fold_preds, average="macro",    zero_division=0)
    f1_weighted= f1_score(fold_labels, fold_preds, average="weighted", zero_division=0)
    cm_fold    = confusion_matrix(fold_labels, fold_preds, labels=list(range(len(classes))))

    cm_total  += cm_fold

    fold_results.append({
        "fold"       : fold_num,
        "accuracy"   : acc,
        "f1_macro"   : f1_macro,
        "f1_weighted": f1_weighted,
    })

    print(f"\n[Fold {fold_num}] Accuracy: {acc*100:.2f}% | F1 Macro: {f1_macro:.4f} | F1 Weighted: {f1_weighted:.4f}")

    # ---- xóa thư mục dữ liệu fold (tiết kiệm ổ đĩa) ----
    shutil.rmtree(fold_dir)

# =========================
# TỔNG KẾT K-FOLD
# =========================

accs         = [r["accuracy"]    for r in fold_results]
f1_macros    = [r["f1_macro"]    for r in fold_results]
f1_weighteds = [r["f1_weighted"] for r in fold_results]

print(f"\n{'='*50}")
print(f"  KẾT QUẢ {K}-FOLD CROSS VALIDATION")
print(f"{'='*50}")

print(f"\n{'Fold':<8} {'Accuracy':>10} {'F1 Macro':>12} {'F1 Weighted':>14}")
print("-" * 48)
for r in fold_results:
    print(f"{r['fold']:<8} {r['accuracy']*100:>9.2f}%  {r['f1_macro']:>12.4f}  {r['f1_weighted']:>14.4f}")

print("-" * 48)
print(f"{'Mean':<8} {np.mean(accs)*100:>9.2f}%  {np.mean(f1_macros):>12.4f}  {np.mean(f1_weighteds):>14.4f}")
print(f"{'Std':<8} {np.std(accs)*100:>9.2f}%  {np.std(f1_macros):>12.4f}  {np.std(f1_weighteds):>14.4f}")

# =========================
# BIỂU ĐỒ ACCURACY / F1 THEO FOLD
# =========================

fig, axes = plt.subplots(1, 2, figsize=(14, 5))
fold_nums = [r["fold"] for r in fold_results]

# -- Accuracy --
axes[0].bar(fold_nums, [a * 100 for a in accs], color="steelblue", width=0.5)
axes[0].axhline(np.mean(accs) * 100, color="red", linestyle="--", label=f"Mean: {np.mean(accs)*100:.2f}%")
axes[0].set_title("Accuracy theo Fold", fontsize=13)
axes[0].set_xlabel("Fold")
axes[0].set_ylabel("Accuracy (%)")
axes[0].set_xticks(fold_nums)
axes[0].legend()
axes[0].set_ylim(0, 105)

# -- F1 Macro --
axes[1].bar(fold_nums, f1_macros, color="darkorange", width=0.5)
axes[1].axhline(np.mean(f1_macros), color="red", linestyle="--", label=f"Mean: {np.mean(f1_macros):.4f}")
axes[1].set_title("F1-Score (Macro) theo Fold", fontsize=13)
axes[1].set_xlabel("Fold")
axes[1].set_ylabel("F1-Score")
axes[1].set_xticks(fold_nums)
axes[1].legend()
axes[1].set_ylim(0, 1.05)

plt.tight_layout()
plt.savefig("kfold_metrics.png", dpi=150)
plt.show()
print("\nĐã lưu biểu đồ → kfold_metrics.png")

# =========================
# MA TRẬN NHẦM LẪN TỔNG
# =========================

class_names_vi = [DISEASE_MAPPING_VI.get(c, c) for c in classes]

fig, ax = plt.subplots(figsize=(13, 11))
sns.heatmap(
    cm_total,
    annot=True,
    fmt="d",
    cmap="Blues",
    xticklabels=class_names_vi,
    yticklabels=class_names_vi,
    linewidths=0.5,
    ax=ax
)
ax.set_xlabel("Dự đoán", fontsize=13)
ax.set_ylabel("Thực tế",  fontsize=13)
ax.set_title(f"Ma trận nhầm lẫn tổng hợp ({K}-Fold)", fontsize=15, pad=15)
plt.xticks(rotation=45, ha="right", fontsize=10)
plt.yticks(rotation=0,  fontsize=10)
plt.tight_layout()
plt.savefig("kfold_confusion_matrix.png", dpi=150)
plt.show()
print("Đã lưu ma trận nhầm lẫn → kfold_confusion_matrix.png")

# =========================
# BÁO CÁO CHI TIẾT TỔNG
# =========================

# Tính lại pred/label tổng từ confusion matrix tổng
all_true_total = []
all_pred_total = []
for true_idx in range(len(classes)):
    for pred_idx in range(len(classes)):
        count = cm_total[true_idx][pred_idx]
        all_true_total.extend([true_idx] * count)
        all_pred_total.extend([pred_idx] * count)

print("\n========== BÁO CÁO CHI TIẾT TỪNG LỚP (TỔNG HỢP) ==========")
print(classification_report(
    all_true_total,
    all_pred_total,
    target_names=class_names_vi,
    zero_division=0
))
