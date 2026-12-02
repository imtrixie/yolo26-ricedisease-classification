FROM python:3.11-slim

WORKDIR /app

# Thư viện hệ thống cho OpenCV/Pillow
RUN apt-get update && apt-get install -y --no-install-recommends \
    libglib2.0-0 libgl1 && \
    rm -rf /var/lib/apt/lists/*

# Cài PyTorch bản CPU trước để giảm dung lượng Docker (~1.2GB thay vì >4GB)
RUN pip install --no-cache-dir torch torchvision --extra-index-url https://download.pytorch.org/whl/cpu

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app.py predict.py config.py ./
# Đảm bảo bạn đã commit file best.pt (hoặc đổi tên best.pt thành yolo26s-cls.pt) ở thư mục gốc
COPY *.pt ./

# Hugging Face Spaces chạy với user không phải root: trỏ cache về /tmp để không lỗi quyền ghi
ENV HOME=/tmp
ENV YOLO_CONFIG_DIR=/tmp/Ultralytics
ENV MPLCONFIGDIR=/tmp/matplotlib
ENV PORT=7860

EXPOSE 7860

CMD ["gunicorn", "--bind", "0.0.0.0:7860", "--workers", "1", "--threads", "2", "--timeout", "120", "app:app"]
