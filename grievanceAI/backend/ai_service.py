import os
import json
import google.generativeai as genai
from PIL import Image
from dotenv import load_dotenv

load_dotenv()

# Configure Gemini API
genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

def analyze_complaint(text: str, image_path: str = None, video_path: str = None, audio_path: str = None, valid_departments: list = None) -> dict:
    """
    Analyzes the complaint text and optional media (image, video, audio) using Gemini.
    """
    try:
        model = genai.GenerativeModel('gemini-flash-latest')

        prompt = f"""
        You are an advanced AI assistant for the Indian Citizen Grievance Portal. 
        A citizen has submitted a complaint. Analyze it deeply for intent, severity, and emotion.

        TEXT INPUT: "{text or '[No text provided, check media content]'}"
        
        CRITICAL RULES:
        1. MULTILINGUAL: The text or media content may be in English, Hindi, Hinglish, or a mix.
        2. EMOTIONAL ANALYSIS: Detect anger, frustration, or fear. Escalate priority if the user seems highly distressed.
        3. SEVERITY: Medical negligence, fire, and safety issues are CRITICAL.
        4. CATEGORY: Strictly choose from: {', '.join([d['name'] for d in valid_departments]) if valid_departments else 'Water Supply, Electricity, Public Works, Sanitation, Traffic, Health, Fire Department, Municipal, Education, Food Department'}.
        5. FAKE DETECTION: If the media (image/video/audio) provided COMPLETELY CONTRADICTS the text (e.g., text says "water shortage" but image shows "fire"), set "is_fake" to true.
        6. COMPLETENESS: If the complaint is too vague, set "follow_up" to a polite question. If complete, set "follow_up" to null.

        Determine:
        1. "department": The correct department.
        2. "priority": (Low, Medium, High, Critical).
        3. "urgency": (URGENT, NORMAL, LOW).
        4. "is_fake": Boolean.
        5. "reasoning": Brief explanation.
        6. "assigned_officer": The specific officer for this department.
        7. "confidence": Integer 70-99.
        8. "semantic_intent": A 5-10 word summary.
        9. "follow_up": A string question if more info is needed, else null.

        Return ONLY a valid JSON object.
        """

        contents = [prompt]
        
        # Add Image if present
        if image_path and os.path.exists(image_path):
            img = Image.open(image_path)
            contents.append(img)
            
        # Add Audio/Video if present (Note: Flash supports these as file uploads)
        # For simplicity in this environment, we'll try to use the GenAI file API if available, 
        # or just rely on text/image if the file is too complex.
        # However, Flash-latest *can* handle byte streams for smaller files.
        for path in [video_path, audio_path]:
            if path and os.path.exists(path):
                # We'll use the file upload if it's a real file
                try:
                    uploaded_file = genai.upload_file(path)
                    contents.append(uploaded_file)
                except Exception as fe:
                    print(f"Media upload error: {fe}")

        response = model.generate_content(contents)
        response_text = response.text.strip()

        if response_text.startswith("```json"):
            response_text = response_text[7:-3].strip()
        elif response_text.startswith("```"):
            response_text = response_text[3:-3].strip()

        return json.loads(response_text)

    except Exception as e:
        print(f"Error in analyze_complaint: {e}")
        
        dept_name = "Unclassified"
        assigned_officer = "General Officer"
        priority = "Medium"
        urgency = "NORMAL"
        
        # Enhanced Fallback
        keyword_map = {
            "water": ("Water Supply", "High"), "pani": ("Water Supply", "High"), 
            "electricity": ("Electricity", "Medium"), "bijli": ("Electricity", "Medium"),
            "hospital": ("Health", "High"), "medicine": ("Health", "Critical"), "dawai": ("Health", "Critical"),
            "fire": ("Fire Department", "Critical"), "aag": ("Fire Department", "Critical")
        }

        text_lower = text.lower()
        for kw, (d, p) in keyword_map.items():
            if kw in text_lower:
                match = next((vd for vd in valid_departments if vd['name'].lower() == d.lower()), None)
                if match:
                    dept_name = match['name']
                    assigned_officer = match['officer']
                    priority = p
                    break
        
        return {
            "department": dept_name,
            "priority": priority,
            "urgency": urgency,
            "is_fake": False,
            "reasoning": "Fallback analysis triggered.",
            "assigned_officer": assigned_officer,
            "confidence": 50,
            "semantic_intent": "Generic " + dept_name,
            "follow_up": None
        }
