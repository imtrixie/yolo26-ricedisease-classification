# Yolo26 Rice Disease Classification

Ứng dụng nhận diện bệnh lá lúa bằng YOLO classification và giao diện web RiceLeaf AI.

## Cấu trúc

- `app.py`: Flask API
- `predict.py`: tải model và thực hiện dự đoán
- `config.py`: mapping bệnh, mức độ tin cậy và khuyến nghị
- `train.py`, `kfold_train.py`, `evaluate.py`: mã huấn luyện và đánh giá
- `ricelleaf-ai-source/`: giao diện web TanStack/Vite
- `*.pt`: các trọng số mẫu có thể được giữ trong bản phân phối mã nguồn

Dataset, thư mục môi trường Python, thư mục `node_modules` và kết quả huấn luyện không được commit.

## Chạy API

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python app.py
```

API chạy tại `http://127.0.0.1:5000`; endpoint dự đoán là `POST /predict` với field multipart `image`.

## Chạy giao diện

```bash
cd ricelleaf-ai-source
npm install
npm run dev -- --host 127.0.0.1
```

Giao diện chạy tại `http://127.0.0.1:8080` theo cấu hình Vite mặc định.

## Model

Thiết lập đường dẫn model bằng biến môi trường:

```bash
export RICE_DISEASE_MODEL_PATH=/đường/dẫn/best.pt
```

Nếu biến môi trường không được thiết lập, ứng dụng thử dùng `yolo26s-cls.pt` trong thư mục gốc.
