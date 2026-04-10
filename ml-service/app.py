from flask import Flask, request, jsonify
from flask_cors import CORS
from model import SentinelModel
import os

app = Flask(__name__)
CORS(app)

# Initialize and load/train model on startup
sentinel = SentinelModel()
model_path = 'sentinel_rf_model.pkl'

if os.path.exists(model_path):
    print("Loading existing Sentinel Model...")
    sentinel.load(model_path)
else:
    print("No model found. Training synthetic model...")
    sentinel.train_synthetic()
    sentinel.save(model_path)

@app.route('/health', methods=['GET'])
def health():
    return jsonify({"status": "healthy", "service": "Sentinel ML API"})

@app.route('/predict', methods=['POST'])
def predict():
    try:
        data = request.json
        if not data or 'features' not in data:
            return jsonify({"error": "Missing 'features' in request body"}), 400
            
        features = data['features']
        result = sentinel.predict(features)
        
        return jsonify(result)
    except Exception as e:
        print(f"Prediction Error: {e}")
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001, debug=True)
