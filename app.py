from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import tempfile
from predict import predict_image

app = Flask(__name__)
CORS(app)

ALLOWED_EXTS = {".jpg", ".jpeg", ".png", ".webp"}


@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "status": "ok",
        "message": "Rice disease prediction API",
        "predict_endpoint": "POST /predict",
    })


@app.route("/predict", methods=["POST"])
def predict():
    if "image" not in request.files:
        return jsonify({"error": "No image uploaded"}), 400

    image = request.files["image"]
    if not image.filename:
        return jsonify({"error": "Empty filename"}), 400

    ext = os.path.splitext(image.filename)[1].lower()
    if ext not in ALLOWED_EXTS:
        ext = ".jpg"

    temp_path = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as temp:
            image.save(temp.name)
            temp_path = temp.name

        result = predict_image(temp_path)
        return jsonify(result)
    except Exception as exc:
        return jsonify({"error": f"Prediction failed: {str(exc)}"}), 500
    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)


if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", "7860")),
        debug=False,
    )
