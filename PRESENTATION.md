# SentinelAI

> **"Real-Time, Hybrid Threat Detection for the Modern Web."**

## Problem Statement
Traditional Web Application Firewalls (WAFs) rely heavily on static, rule-based detection systems. As attackers become more sophisticated, they deploy zero-day attacks and complex obfuscation techniques that easily bypass these static rules. Additionally, modern applications require real-time mitigation to limit damage gracefully.

## Solution Overview
**SentinelAI** is a Full-Stack AI-powered Web Application Firewall and Intrusion Detection System built for real-time monitoring and defense. We employ a **Hybrid Detection Model**, simultaneously utilizing lightning-fast regular expressions for known signatures alongside a Machine Learning core (RandomForestClassifier) trained to generalize and catch obscure payloads for anomalies like SQLi, XSS, and Path Traversals.

## Architecture Diagram

```text
       [ External Traffic ]
                | (HTTP Requests)
                v
      +--------------------+
      |   SentinelAI WAF   | <========== Socket.IO ======> [ React 3D Dashboard ]
      |  (Node.js/Express) |
      +---------+----------+
                |
    +-----------|-----------+
    |           |           |
    v           v           v
[Rules Engine] [Risk Scorer] <--- HTTP POST ---> [ ML Service ]
(Regex Logic)                     /predict     (Python/Flask/Scikit-learn)
    |           |           |                    | (RandomForest)
    +-----------|-----------+                    |
                |
                v
        [ MongoDB Atlas / Local ]
        (Persists Alerts & Requests)
```

## Key Features
- **⚡ Real-Time Mitigation**: Socket.io ensures the frontend is updated the exact millisecond a malicious payload is blocked.
- **🧠 Hybrid AI Detection**: Both rule-based (deterministic) and Machine Learning (probabilistic) scoring.
- **🛡️ Comprehensive Coverage**: Coverage for SQLi, XSS, and Path Traversal out-of-the-box.
- **🌐 3D Interactive UI**: Next-gen modern 3D UI interface using Three.js / React Three Fiber.
- **🔍 OSINT Integration**: Quickly pivots to third-party analysis logic for source IPs.

## Technical Stack
- **Frontend**: React.js, @mui/material, Recharts, Three.js (@react-three/drei), Socket.io-client.
- **Backend**: Node.js, Express, Mongoose v7+, Socket.io.
- **ML Engine**: Python, Flask, Scikit-learn (RandomForestClassifier).
- **Database**: MongoDB.

## Unique Selling Points
- Falls back gracefully: if the ML service is overwhelmed or unreachable, SentinelAI instantly relies back securely on the Rules Engine.
- Dynamic Risk Severity computation (0-100 score).

## Demo Script
1. Open the stunning 3D Analytics Dashboard.
2. Send a benign request (`GET /api/health`). It appears green in the dash.
3. Send an XSS attack (`curl "http://localhost:5000/api/test?name=<script>alert('XSS')</script>"`).
4. Watch the 3D grid and dashboard alert turn RED in real-time, instantly blocking the request.
5. Send an SQLi attack: (`curl "http://localhost:5000/api/test?username=' OR '1'='1"`). See the distribution charts instantly adapt.

## Future Enhancements
- Fine-tune transformer models for packet sequence anomalies.
- Advanced IP reputation lookup scaling (native VirusTotal/AbuseIPDB integrations).
- Geo-IP mapping in the 3D globe.
