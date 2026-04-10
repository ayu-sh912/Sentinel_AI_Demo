import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
import joblib

class SentinelModel:
    def __init__(self):
        self.model = RandomForestClassifier(n_estimators=100, random_state=42)
        self.scaler = StandardScaler()
        self.classes = {0: 'none', 1: 'SQL_INJECTION', 2: 'XSS'}

    def train_synthetic(self):
        """Generates synthetic data and trains the model"""
        print("Generating synthetic data...")
        # Features: [url_length, num_params, num_special_chars, has_sql_keywords, has_xss_patterns, param_count]
        
        # 1. Benign Traffic (1000 samples)
        # Low special chars, no keywords, general lengths
        benign = np.random.normal(loc=[30, 2, 0.5, 0, 0, 2], scale=[10, 1, 0.5, 0, 0, 1], size=(1000, 6))
        benign = np.abs(np.round(benign))
        benign[:, 3] = 0 # No SQL
        benign[:, 4] = 0 # No XSS
        y_benign = np.zeros(1000)

        # 2. SQLi (300 samples)
        # Higher special chars, has sql keywords
        sqli = np.random.normal(loc=[80, 4, 8, 1, 0, 4], scale=[20, 2, 3, 0, 0, 2], size=(300, 6))
        sqli = np.abs(np.round(sqli))
        sqli[:, 3] = 1 # Has SQL
        sqli[:, 4] = 0 # No XSS
        y_sqli = np.ones(300)

        # 3. XSS (300 samples)
        # Has XSS patterns
        xss = np.random.normal(loc=[120, 3, 12, 0, 1, 3], scale=[30, 1, 4, 0, 0, 1], size=(300, 6))
        xss = np.abs(np.round(xss))
        xss[:, 3] = 0 # No SQL
        xss[:, 4] = 1 # Has XSS
        y_xss = np.full(300, 2)

        X = np.vstack((benign, sqli, xss))
        y = np.concatenate((y_benign, y_sqli, y_xss))

        # Scale and Train
        X_scaled = self.scaler.fit_transform(X)
        self.model.fit(X_scaled, y)
        print("Model training complete.")

    def save(self, filepath='sentinel_rf_model.pkl'):
        joblib.dump({'model': self.model, 'scaler': self.scaler}, filepath)
        print(f"Model saved to {filepath}")

    def load(self, filepath='sentinel_rf_model.pkl'):
        try:
            data = joblib.load(filepath)
            self.model = data['model']
            self.scaler = data['scaler']
            return True
        except FileNotFoundError:
            return False

    def predict(self, features_dict):
        # features list order: url_length, num_params, num_special_chars, has_sql_keywords, has_xss_patterns, param_count
        features = np.array([[
            features_dict.get('url_length', 0),
            features_dict.get('num_params', 0),
            features_dict.get('num_special_chars', 0),
            features_dict.get('has_sql_keywords', 0),
            features_dict.get('has_xss_patterns', 0),
            features_dict.get('param_count', 0)
        ]])
        
        scaled_features = self.scaler.transform(features)
        pred_class = self.model.predict(scaled_features)[0]
        probabilities = self.model.predict_proba(scaled_features)[0]
        confidence = probabilities[pred_class]
        
        attack_type = self.classes.get(pred_class, 'none')
        is_malicious = attack_type != 'none'

        return {
            'is_malicious': bool(is_malicious),
            'attack_type': attack_type,
            'confidence': float(confidence),
            'probabilities': probabilities.tolist()
        }
