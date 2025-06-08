import logging
import jwt 
import pickle
from datetime import datetime, timedelta
import hashlib
import numpy as np
import pandas as pd
from flask_cors import CORS
from flask import Flask, request, jsonify


# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

def calculate_entropy(points):
    """Calculate movement entropy from mouse coordinates"""
    if len(points) < 2:
        return 0
    deltas = np.diff(points, axis=0)
    angles = np.arctan2(deltas[:,1], deltas[:,0])
    hist = np.histogram(angles, bins=8, range=(-np.pi, np.pi))[0]
    prob = hist / hist.sum()
    return -np.sum(prob * np.log2(prob + 1e-10))

def calculate_speed_variance(movements):
    if not movements or len(movements) < 2:
        return 0
    speeds = []
    for m in movements:
        try:
            vx = float(m['vx'])
            vy = float(m['vy'])
            speed = np.sqrt(vx**2 + vy**2)
            speeds.append(speed)        
        except (KeyError, TypeError, ValueError):
            continue
    if not speeds:
        return 0
    return np.var(speeds)

def calculate_typing_delay(typing):
    if not typing:
        return 0
    delays = [key.get('delay', 0) for key in typing]
    return sum(delays) / len(delays)



def calculate_click_variance(clicks):
    """Calculate variance of click intervals"""
    if not clicks or len(clicks) < 2:
        return 0    
    intervals = [clicks[i]['t'] - clicks[i-1]['t'] for i in range(1, len(clicks))]
    if not intervals:
        return 0
    return np.var(intervals)

app = Flask(__name__)

app = Flask(__name__)
CORS(app)

# Configuration
SECRET_KEY = "mike" #TODO: change this key for a more secure one
MODEL_PATH = "model/cd_model_adv.pkl"
TOKEN_EXPIRATION_MINUTES = 10
CONFIDENCE_THRESHOLD = 0.75


# Load ML model
with open(MODEL_PATH, 'rb') as f:
    model = pickle.load(f)

def extract_features(session):
    features = {}
    try:
        b = session.get("behavior", {})
        f = session.get("fingerprint", {})
        
        mouse_coords = [(m.get('x', 0), m.get('y', 0)) for m in b.get('mouse', [])]
        # print("mouse_coords:", mouse_coords)  # Debug: Print mouse coordinates
        
        features["mouse_entropy"] = calculate_entropy(mouse_coords)
        print("mouse_entropy:", features["mouse_entropy"])  # Debug: Check entropy

        features["mouse_speed_var"] = calculate_speed_variance(b.get('mouse', []))
        print("mouse_speed_var:", features["mouse_speed_var"])  # Debug: Check speed variance

        features["click_var"] = calculate_click_variance(b.get('clicks', []))
        print("click_var:", features["click_var"])  # Debug: Check click variance

        features["typing_delay_avg"] = calculate_typing_delay(b.get('typing', []))
        print("typing_delay_avg:", features["typing_delay_avg"])  # Debug: Check typing delay

        features["scroll_count"] = len(b.get('scroll', []))
        print("scroll_count:", features["scroll_count"])  # Debug: Check scroll count

        features["click_count"] = len(b.get('clicks', []))
        print("click_count:", features["click_count"])  # Debug: Check click count

        features["typing_count"] = len(b.get('typing', []))
        print("typing_count:", features["typing_count"])  # Debug: Check typing count

        features["plugin_count"] = len(f.get('plugins', []))
        print("plugin_count:", features["plugin_count"])  # Debug: Check plugin count
        features["screen_width"] = f.get('screen', {}).get('width', 0)
        print("screen_width:", features["screen_width"])  # Debug: Check screen width
        features["screen_height"] = f.get('screen', {}).get('height', 0)
        print("screen_height:", features["screen_height"])  # Debug: Check screen height
        timezone = f.get('timezone')
        if timezone:
            features["timezone"] = hash(timezone) % 1000
        else:
            features["timezone"] = None

        return features

    except Exception as e:
        print(f" Error extracting features: {e}")
        return {
            "mouse_entropy": 0,
            "mouse_speed_var": None,
            "click_var": None,
            "typing_delay_avg": None,
            "scroll_count": None,
            "click_count": None,
            "typing_count": None,
            "plugin_count": None,
            "screen_width": None,
            "screen_height": None,
            "timezone": None
        }


@app.route('/api/verify', methods=['POST'])
def verify():
    data = request.json
    logging.info("Received verification request: %s", data)
    try:
        features = extract_features(data)
        # Handle None values
        for key, value in features.items():
            if value is None:
                features[key] = 0
        X_input = pd.DataFrame([features], columns=model.feature_names_in_)
        prediction = model.predict(X_input)
        confidence = model.predict_proba(X_input)[0][1]
        logging.info("Prediction: %s, Confidence: %s", prediction, confidence)
        if prediction == 1 and confidence > CONFIDENCE_THRESHOLD:
            fp_str = f"{data['fingerprint']['userAgent']}-{data['fingerprint']['screen']['width']}"
            fp_hash = hashlib.sha256(fp_str.encode()).hexdigest()
            
            token = jwt.encode( {
                'user_id': fp_hash,
                'exp': datetime.utcnow() + timedelta(minutes=TOKEN_EXPIRATION_MINUTES)
            }, SECRET_KEY, algorithm='HS256')
            
            logging.info("Verification successful, token generated.")
            return jsonify({
                'success': True,
                'token': token,
                'confidence': float(confidence)
            })
        else:
            logging.warning("Failed verification, confidence too low.")
            return jsonify({
                'success': False,
                'error': 'Failed verification',
                'confidence': float(confidence)
            }), 403
    except Exception as e:
        logging.error("Error during verification: %s", str(e))
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/validate-token', methods=['POST'])
def validate_token():
    token = request.json.get('token')
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=['HS256'])
        return jsonify({'valid': True, 'user_id': payload['user_id']})
    except jwt.ExpiredSignatureError:
        return jsonify({'valid': False, 'error': 'Token expired'}), 401
    except jwt.InvalidTokenError:
        return jsonify({'valid': False, 'error': 'Invalid token'}), 401

if __name__ == '__main__':
    app.run(debug=True)