import pandas as pd
import joblib
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report

# Load dataset
data = pd.read_csv("traffic_dataset.csv")
features = ["requests_per_sec", "unique_ips", "avg_packet_size"]
X = data[features]
y = data["label"]

# Split dataset
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

# Train RandomForest
clf = RandomForestClassifier(n_estimators=100, random_state=42, n_jobs=-1)
clf.fit(X_train, y_train)

# Evaluation
y_pred = clf.predict(X_test)
print("\n📊 Model Performance:\n")
print(classification_report(y_test, y_pred, target_names=['Normal (0)', 'DoS Attack (1)']))

# Feature importance: show on dashboard to explain model reasoning
importances = pd.Series(clf.feature_importances_, index=features)
importances = importances.sort_values(ascending=False)
print("\n🚀 Feature Importances:\n", importances)

# Save model and a sample test to visualize in dashboard
joblib.dump(clf, "model.pkl")
X_test.head(20).to_csv("dashboard_sample_test.csv", index=False)
print("\n✅ Model trained and saved as model.pkl")
