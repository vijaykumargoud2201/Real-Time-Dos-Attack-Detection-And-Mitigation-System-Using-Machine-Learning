import joblib
import pandas as pd

# Load ML model once (reuse)
model = joblib.load("model.pkl")

def predict_traffic(rps, unique_ips, avg_packet_size):
    """Predict if traffic is DoS attack or normal.

    Args:
        rps (float): Requests Per Second
        unique_ips (int): Number of unique IPs
        avg_packet_size (float): Average packet size

    Returns:
        dict: Prediction result and probability
    """
    # Create DataFrame with named columns for correct input format
    input_df = pd.DataFrame([[rps, unique_ips, avg_packet_size]],
                            columns=["requests_per_sec", "unique_ips", "avg_packet_size"])
    prediction = model.predict(input_df)[0]
    proba = model.predict_proba(input_df)[0][prediction]
    label = "🚨 DoS Attack" if prediction == 1 else "✅ Normal"
    return {
        "label": label,
        "prediction": prediction,
        "probability": proba
    }

if __name__ == "__main__":
    # Test cases: list of [rps, unique_ips, avg_packet_size]
    test_cases = [
        (300, 10, 200),    # Expected attack
        (40, 100, 600),    # Expected normal
        (120, 6, 350),     # Attack borderline
        (55, 150, 500)     # Normal
    ]

    for rps, ips, size in test_cases:
        result = predict_traffic(rps, ips, size)
        print(f"Input: RPS={rps}, IPs={ips}, Packet Size={size}")
        print(f"Prediction: {result['label']} (class={result['prediction']}), Probability={result['probability']:.4f}")
        print("------")
