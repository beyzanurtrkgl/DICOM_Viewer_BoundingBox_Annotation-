# backend/app.py - Simple YOLO for Medical CT
from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
import cv2
import base64
from PIL import Image
import io
from ultralytics import YOLO
import logging

app = Flask(__name__)
CORS(app)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

model = None
MODEL_PATH = 'yolov8m.pt'  # Buraya medical model path'i gelecek

def load_model():
    global model
    try:
        logger.info(f"Model yükleniyor: {MODEL_PATH}")
        model = YOLO(MODEL_PATH)
        logger.info("✓ Model yüklendi!")
        return True
    except Exception as e:
        logger.error(f"✗ Model hatası: {e}")
        return False

@app.route('/api/detect/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'ready' if model else 'loading',
        'model_type': 'yolov8',
        'model_path': MODEL_PATH
    })

@app.route('/api/detect', methods=['POST'])
def detect_objects():
    try:
        if not model:
            return jsonify({'success': False, 'error': 'Model yüklenmedi'}), 503

        data = request.json
        image_data = data.get('image', '')
        
        if image_data.startswith('data:image'):
            image_data = image_data.split(',')[1]
        
        image_bytes = base64.b64decode(image_data)
        image = Image.open(io.BytesIO(image_bytes))
        img_array = np.array(image)
        
        if len(img_array.shape) == 3 and img_array.shape[-1] == 4:
            img_array = cv2.cvtColor(img_array, cv2.COLOR_RGBA2RGB)
        
        confidence_threshold = float(data.get('confidence_threshold', 0.1))  # Düşük threshold
        
        logger.info("YOLO detection...")
        results = model(img_array, conf=confidence_threshold, verbose=False)
        
        detections = []
        for result in results:
            boxes = result.boxes
            for box in boxes:
                x1, y1, x2, y2 = box.xyxy[0].cpu().numpy()
                confidence = float(box.conf[0])
                class_id = int(box.cls[0])
                
                detections.append({
                    'x': float(x1),
                    'y': float(y1),
                    'width': float(x2 - x1),
                    'height': float(y2 - y1),
                    'confidence': confidence,
                    'label': result.names[class_id],
                    'class_id': class_id
                })
        
        logger.info(f"✓ {len(detections)} detection")
        
        return jsonify({
            'success': True,
            'detections': detections,
            'count': len(detections)
        })
        
    except Exception as e:
        logger.error(f"Hata: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

if __name__ == '__main__':
    print("\n" + "="*60)
    print("YOLO DETECTION API")
    print("="*60)
    print(f"Model: {MODEL_PATH}")
    print("NOT: Medical .pt modeli ekleyin")
    print("="*60 + "\n")
    
    load_model()
    app.run(host='0.0.0.0', port=5000, debug=True)