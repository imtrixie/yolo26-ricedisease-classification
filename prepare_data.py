import os
import shutil
import random
from sklearn.model_selection import train_test_split

# =========================
# CONFIG
# =========================
SOURCE_DIR = "/Users/tranngocngan/Downloads/project2/paddy-disease-classification/train_images"

OUTPUT_DIR = "/Users/tranngocngan/Downloads/project2/paddy-disease-classification/yolo_dataset"

VAL_SIZE = 0.2
RANDOM_STATE = 42

# =========================
# CREATE TRAIN / VAL
# =========================
train_dir = os.path.join(OUTPUT_DIR, "train")
val_dir = os.path.join(OUTPUT_DIR, "val")

os.makedirs(train_dir, exist_ok=True)
os.makedirs(val_dir, exist_ok=True)

# =========================
# GET CLASSES
# =========================
classes = [
    d for d in os.listdir(SOURCE_DIR)
    if os.path.isdir(os.path.join(SOURCE_DIR, d))
]

print("Classes found:")
print(classes)

# =========================
# SPLIT DATA
# =========================
for class_name in classes:

    class_path = os.path.join(SOURCE_DIR, class_name)

    images = [
        f for f in os.listdir(class_path)
        if f.lower().endswith((".jpg", ".jpeg", ".png"))
    ]

    train_imgs, val_imgs = train_test_split(
        images,
        test_size=VAL_SIZE,
        random_state=RANDOM_STATE
    )

    # create class folders
    os.makedirs(os.path.join(train_dir, class_name), exist_ok=True)
    os.makedirs(os.path.join(val_dir, class_name), exist_ok=True)

    # copy train
    for img in train_imgs:
        src = os.path.join(class_path, img)
        dst = os.path.join(train_dir, class_name, img)
        shutil.copy2(src, dst)

    # copy val
    for img in val_imgs:
        src = os.path.join(class_path, img)
        dst = os.path.join(val_dir, class_name, img)
        shutil.copy2(src, dst)

    print(f"{class_name}:")
    print(f"  Train: {len(train_imgs)}")
    print(f"  Val:   {len(val_imgs)}")

print("\nDataset prepared successfully!")