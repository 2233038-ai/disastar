from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import base64
import uuid
import os
import sys
from dotenv import load_dotenv

load_dotenv()

HUGGINGFACE_API_TOKEN = os.getenv("HUGGINGFACE_API_TOKEN")

app = FastAPI()

# CORS settings
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174"],  # Frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

import requests
import io
from PIL import Image, ImageChops, ImageEnhance
import numpy as np

# Hugging Face API Endpoints
API_URL_CAPTION = "https://api-inference.huggingface.co/models/Salesforce/blip-image-captioning-large"
API_URL_ZERSHOT = "https://api-inference.huggingface.co/models/openai/clip-vit-large-patch14"

def query_huggingface(url, payload):
    headers = {"Authorization": f"Bearer {HUGGINGFACE_API_TOKEN}"}
    response = requests.post(url, headers=headers, json=payload)
    return response.json()

def analyze_forensics(image_bytes):
    """
    Perform basic forensic analysis (ELA - Error Level Analysis simulation)
    """
    try:
        original = Image.open(io.BytesIO(image_bytes)).convert('RGB')
        
        # 1. ELA (Error Level Analysis) Simulation
        # Save at a known quality level
        buffer = io.BytesIO()
        original.save(buffer, 'JPEG', quality=90)
        buffer.seek(0)
        resaved = Image.open(buffer)
        
        # Calculate difference
        ela_image = ImageChops.difference(original, resaved)
        
        # Amplify the difference
        extrema = ela_image.getextrema()
        max_diff = max([ex[1] for ex in extrema])
        if max_diff == 0:
            max_diff = 1
        scale = 255.0 / max_diff
        ela_image = ImageEnhance.Brightness(ela_image).enhance(scale)
        
        # Convert to base64 for frontend display
        buffered = io.BytesIO()
        ela_image.save(buffered, format="PNG")
        heatmap_base64 = "data:image/png;base64," + base64.b64encode(buffered.getvalue()).decode()
        
        # Calculate simple noise metric (Laplacian variance proxy)
        # Higher variance in difference image might indicate manipulation or high frequency noise
        np_ela = np.array(ela_image)
        noise_score = np.var(np_ela)
        
        return heatmap_base64, noise_score
    except Exception as e:
        print(f"Forensic Error: {e}")
        # Return dummy red pixel if failed
        return "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", 0

@app.post("/api/analyze")
async def analyze_image(
    image: UploadFile = File(...),
    mode: str = Form(...),
    post_text: Optional[str] = Form(None)
):
    # DEBUG LOGGING TO FILE
    with open("debug_log.txt", "a", encoding="utf-8") as f:
        f.write(f"--- New Request ---\n")
        f.write(f"Received post_text: '{post_text}' (Type: {type(post_text)})\n")

    # Read image bytes
    image_bytes = await image.read()
    
    # 1. Gemini API Analysis (Explanation & Fake Detection)
    import google.generativeai as genai
    import json
    
    caption = "解析中..."
    gemini_objects = []
    gemini_score = 0
    gemini_reason = ""
    consistency_score = None
    consistency_reason = None
    
    try:
        GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
        if not GEMINI_API_KEY:
            raise Exception("GEMINI_API_KEY not found")
            
        genai.configure(api_key=GEMINI_API_KEY)
        # Use gemini-2.5-flash (Verified available)
        model = genai.GenerativeModel('gemini-2.5-flash')
        pil_image = Image.open(io.BytesIO(image_bytes))
        
        # Construct prompt based on whether post_text is provided
        base_prompt = """
        あなたは災害画像の真偽検証を行うAIスペシャリストです。
        この画像を分析し、以下の情報をJSON形式で出力してください。
        """

        if post_text:
            prompt = base_prompt + f"""
            ユーザーから以下の「補足情報」が提供されました:
            "{post_text}"

            JSONのキーは必ず以下のようにしてください:
            {{
                "caption": "画像の詳細な説明（日本語）",
                "objects": ["検出された主な物体や要素（日本語リスト）"],
                "suspicious_score": 0から100の数値（高いほど怪しい・加工やフェイクの疑いがある）,
                "suspicious_reason": "なぜ怪しいと判断したか、またはなぜ本物らしいかの理由（日本語）",
                "is_disaster": true または false,
                "consistency_score": 0から100の数値（100は画像と補足情報が完全に一致、0は完全に矛盾）,
                "consistency_reason": "補足情報と画像の内容が一致しているか、矛盾しているかの理由（日本語）"
            }}
            """
        else:
            prompt = base_prompt + """
            JSONのキーは必ず以下のようにしてください:
            {
                "caption": "画像の詳細な説明（日本語）",
                "objects": ["検出された主な物体や要素（日本語リスト）"],
                "suspicious_score": 0から100の数値（高いほど怪しい・加工やフェイクの疑いがある）,
                "suspicious_reason": "なぜ怪しいと判断したか、またはなぜ本物らしいかの理由（日本語）",
                "is_disaster": true または false
            }
            """
        
        print("DEBUG: Calling Gemini API...", file=sys.stderr)
        response = model.generate_content([prompt, pil_image])
        
        # Extract JSON
        response_text = response.text
        if "```json" in response_text:
            response_text = response_text.split("```json")[1].split("```")[0]
        elif "```" in response_text:
            response_text = response_text.split("```")[1].split("```")[0]
            
        gemini_analysis = json.loads(response_text)
        caption = gemini_analysis.get("caption", "解析完了")
        gemini_objects = gemini_analysis.get("objects", [])
        gemini_score = gemini_analysis.get("suspicious_score", 0)
        gemini_reason = gemini_analysis.get("suspicious_reason", "")
        # consistency items
        consistency_score = gemini_analysis.get("consistency_score", None)
        consistency_reason = gemini_analysis.get("consistency_reason", None)

        print(f"DEBUG: Gemini Analysis: {gemini_analysis}", file=sys.stderr)
        with open("debug_log.txt", "a", encoding="utf-8") as f:
            f.write(f"Gemini Analysis RAW: {gemini_analysis}\n")
            f.write(f"Consistency Score Extracted: {gemini_analysis.get('consistency_score')}\n")

    except Exception as e:
        print(f"Gemini API Exception: {e}", file=sys.stderr)
        with open("debug_log.txt", "a", encoding="utf-8") as f:
            f.write(f"Gemini API Exception: {str(e)}\n")
        caption = f"Gemini解析エラー: {str(e)}"

    # 2. Google Cloud Vision API (Label Detection)
    vision_labels = []
    try:
        GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")
        if GOOGLE_API_KEY:
            vision_url = f"https://vision.googleapis.com/v1/images:annotate?key={GOOGLE_API_KEY}"
            b64_image = base64.b64encode(image_bytes).decode('utf-8')
            payload = {
                "requests": [{
                    "image": {"content": b64_image},
                    "features": [{"type": "LABEL_DETECTION", "maxResults": 10}]
                }]
            }
            print("DEBUG: Calling Google Vision API...", file=sys.stderr)
            v_response = requests.post(vision_url, json=payload)
            if v_response.status_code == 200:
                v_result = v_response.json()
                if v_result.get("responses"):
                    vision_labels = [l['description'] for l in v_result['responses'][0].get('labelAnnotations', [])]
                    print(f"DEBUG: Vision Labels: {vision_labels}", file=sys.stderr)
            else:
                print(f"Google Vision API Error: {v_response.status_code}", file=sys.stderr)
    except Exception as e:
        print(f"Google Vision API Exception: {e}", file=sys.stderr)

    # Use Vision labels if available, otherwise fallback to Gemini objects
    detected_objects = vision_labels if vision_labels else gemini_objects

    # 3. Forensic Analysis (Local ELA) - Keep this as supplementary
    heatmap_base64, noise_score = analyze_forensics(image_bytes)
    
    # 4. Final Scoring Logic
    # Use Gemini's score as base, adjust with local metrics
    suspicious_score = gemini_score
    points = []
    
    if suspicious_score > 50:
        points.append({
            "code": "gemini_flagged",
            "label": "AI判定: 疑義あり",
            "confidence": suspicious_score / 100.0,
            "examples": [gemini_reason]
        })
    else:
         points.append({
            "code": "gemini_safe",
            "label": "AI判定: 整合性あり",
            "confidence": (100 - suspicious_score) / 100.0,
            "examples": [gemini_reason]
        })

    # Noise check (Supplementary)
    if noise_score > 1000:
        # Don't increase score too much if Gemini thinks it's fine, but warn
        if suspicious_score < 80:
            suspicious_score += 10
        points.append({
            "code": "high_noise",
            "label": "高周波ノイズ検出",
            "confidence": 0.6,
            "examples": ["画像の一部に不自然なノイズがあります"]
        })

    summary = f"解析結果: {caption}"
    if suspicious_score > 50:
        summary += f" 注意が必要です。{gemini_reason}"
    else:
        summary += f" {gemini_reason}"

    return {
        "id": str(uuid.uuid4()),
        "suspicious_score": min(int(suspicious_score), 99),
        "summary_comment": summary,
        "points": points,
        "heatmap_base64": heatmap_base64,
        "meta": {
            "filename": image.filename,
            "content_type": image.content_type,
            "mode": mode
        },
        "explain": {
            "caption": caption,
            "detected_objects": detected_objects,
            "forensic_metrics": {
                "laplacian_var": noise_score,
                "hf_energy": 0.0
            },
            "clip_similarity": None,
            "consistency_score": consistency_score,
            "consistency_reason": consistency_reason,
            "technical_details": "Gemini 2.0 Flash Exp (Multimodal Analysis) + ELA解析"
        }
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
