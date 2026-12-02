from ultralytics import YOLO

model = YOLO("/Users/tranngocngan/Downloads/VLU/VLU253/253 - Đồ án 2/project2/yolo26s-cls.pt")

model.train(
    data="/Users/tranngocngan/Downloads/VLU/VLU253/253 - Đồ án 2/project2/paddy-disease-classification/yolo_dataset",
    epochs=50,
    imgsz=224,
    batch=32,
    device="mps",
    workers=2,
    patience=10,
    project="models",
    name="rice_disease_yolo26s"
)