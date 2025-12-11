from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import numpy as np

# Load trained model
model = joblib.load("model.pkl")

app = Flask(__name__)
CORS(app)

@app.route("/analyze", methods=["POST"])
def analyze():
    data = request.json
    features = np.array([[data["requests_per_sec"], data["unique_ips"], data["avg_packet_size"]]])
    prediction = model.predict(features)[0]

    result = "🚨 DoS Attack" if prediction == 1 else "✅ Normal"
    return jsonify({"result": result})

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8000)
