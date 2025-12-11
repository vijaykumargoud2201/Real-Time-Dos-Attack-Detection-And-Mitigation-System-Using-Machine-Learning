from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import pandas as pd
import logging

MODEL_PATH = "model.pkl"
PORT = 5001

app = Flask(__name__)
CORS(app)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger('MLServer')

model = None
try:
    model = joblib.load(MODEL_PATH)
    logger.info(f"✅ ML Model loaded")
except Exception as e:
    logger.error(f"❌ Model load error: {e}")

def predict_traffic(features):
    if model is None:
        logger.warning("Model unavailable")
        return 0
    try:
        # Assume features: [rps, unique_ips, packet_size], define column names exactly as training data
        df = pd.DataFrame([features], columns=["requests_per_sec", "unique_ips", "avg_packet_size"])
        prediction = model.predict(df)[0]
        logger.debug(f"Predicted: {prediction}")
        return int(prediction)
    except Exception as e:
        logger.error(f"Prediction failed: {e}")
        return 0

@app.route("/predict", methods=["POST"])
def predict():
    if model is None:
        return jsonify({"error": "ML unavailable"}), 503
    try:
        data = request.get_json(force=True)
        features = data.get("features")
        if not features or not isinstance(features, list):
            return jsonify({"error": "Invalid features"}), 400
        pred = predict_traffic(features)
        return jsonify({"prediction": pred, "result": "🚨 DoS Attack" if pred ==1 else "✅ Normal"})
    except Exception as e:
        logger.error(f"Invalid input: {e}")
        return jsonify({"error": str(e)}), 400

if __name__ == "__main__":
    app.run(host='0.0.0.0', port=PORT, debug=False, threaded=True, use_reloader=False)
