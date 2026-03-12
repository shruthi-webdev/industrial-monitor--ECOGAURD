from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import numpy as np

app = Flask(__name__)
CORS(app)

# Load all models
pollution_model = joblib.load("models/pollution_model.pkl")
future_model = joblib.load("models/future_pollution_model.pkl")
risk_model = joblib.load("models/risk_model.pkl")
anomaly_model = joblib.load("models/anomaly_model.pkl")

print("Models loaded successfully")


@app.route("/predict", methods=["POST"])
def predict():

    data = request.json

    # Input values
    CO2 = data["CO2"]
    NH3 = data["NH3"]
    Benzene = data["Benzene"]
    Alcohol = data["Alcohol"]
    Smoke = data["Smoke"]
    Noise = data["Noise"]
    temperature = data["temperature"]
    humidity = data["humidity"]
    wind = data["wind"]
    workers = data["workers"]
    age = data["age"]

    # Pollution prediction features
    pollution_features = np.array([[
        CO2, NH3, Benzene, Alcohol, Smoke,
        Noise, temperature, humidity, wind
    ]])

    pollution_result = pollution_model.predict(pollution_features)[0]
    future_result = future_model.predict(pollution_features)[0]

    # Anomaly detection features
    anomaly_features = np.array([[CO2, NH3, Benzene, Alcohol, Smoke]])
    anomaly_result = anomaly_model.predict(anomaly_features)[0]

    # Worker risk prediction
    risk_features = np.array([[CO2, NH3, Smoke, Noise, workers, age]])
    risk_result = risk_model.predict(risk_features)[0]

    return jsonify({
        "pollution_level": int(pollution_result),
        "future_pollution": float(future_result),
        "anomaly": int(anomaly_result),
        "worker_risk": int(risk_result)
    })


if __name__ == "__main__":
    app.run(debug=True)