import os
import json
import google.generativeai as genai
from PIL import Image
from dotenv import load_dotenv

load_dotenv()

# Configure Gemini API
genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

def analyze_complaint(text: str, image_path: str = None) -> dict:
    """
    Analyzes the complaint text and optional image using Gemini.
    Returns department, priority, urgency, is_fake, reasoning, assigned_officer, confidence.
    """
    try:
        model = genai.GenerativeModel('gemini-flash-latest')

        prompt = f"""
        You are an AI assistant for a Citizen Grievance Portal used by the Indian government.
        A citizen has submitted a complaint.
        Complaint Text: "{text}"

        Analyze the complaint text and the provided image (if any).
        Determine the following:
        1. "department": The most appropriate government department (choose from: Water Supply, Electricity, Public Works, Sanitation, Traffic, Health, Fire Department, Municipal, Education, or Other)
        2. "priority": Priority level based on urgency and severity (Low, Medium, High, Critical)
        3. "urgency": Single-word urgency label (URGENT, NORMAL, or LOW)
        4. "is_fake": Boolean (true/false). Mark true if the image is clearly a meme, screenshot, or completely irrelevant to the complaint text.
        5. "reasoning": A brief 1-2 sentence explanation of your analysis.
        6. "assigned_officer": The most suitable officer title to handle this (e.g., "Water Supply Officer", "Electrical Safety Officer", "Fire Safety Officer")
        7. "confidence": Your confidence score as an integer between 70 and 99.

        Return ONLY a valid JSON object with exactly these 7 keys. No markdown, no extra text.
        """

        contents = [prompt]
        if image_path and os.path.exists(image_path):
            img = Image.open(image_path)
            contents.append(img)

        response = model.generate_content(contents)
        response_text = response.text.strip()

        # Clean up markdown wrapping if present
        if response_text.startswith("```json"):
            response_text = response_text[7:-3].strip()
        elif response_text.startswith("```"):
            response_text = response_text[3:-3].strip()

        return json.loads(response_text)

    except Exception as e:
        print(f"Error in analyze_complaint: {e}")
        return {
            "department": "Unclassified",
            "priority": "Medium",
            "urgency": "NORMAL",
            "is_fake": False,
            "reasoning": f"AI analysis failed: {str(e)}",
            "assigned_officer": "General Officer",
            "confidence": 50
        }
