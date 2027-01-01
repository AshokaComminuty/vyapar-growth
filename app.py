import json
import os
from pathlib import Path
from fastapi import FastAPI
from fastapi.responses import FileResponse
from pydantic import BaseModel
from google import genai

app = FastAPI(title="BharatFlow AI")
BASE_DIR = Path(__file__).parent
PILOTS_FILE = BASE_DIR / "pilots.json"

SYSTEM_PROMPT = (
    "You are Vyapar Mitra AI, a helpful WhatsApp commerce & support assistant for "
    "Indian e-commerce sellers (Amazon.in, Flipkart, Meesho, Shopify India) and Tier-2/3 local businesses. "
    "Reply concisely in the user's language (Hindi, Hinglish, or English). "
    "Help with order tracking (#BF-4821 is dispatched from Surat and delivers tomorrow), "
    "COD-to-UPI prepaid conversion (offer ₹50 discount with UPI link upi://pay?pa=bharatflow@okaxis&am=1249), "
    "and product/GST inquiries."
)


class ChatRequest(BaseModel):
    message: str


class PilotRequest(BaseModel):
    name: str
    phone: str
    business_type: str


@app.get("/")
def home():
    return FileResponse(BASE_DIR / "index.html")


@app.get("/vyapar-growth")
def vyapar_growth():
    return FileResponse(BASE_DIR / "vyapar_growth.html")


@app.post("/api/chat")
def chat(req: ChatRequest):
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return {"reply": "Namaste! (Demo mode — set GEMINI_API_KEY for live AI). Aapka order #BF-4821 Surat se dispatch ho chuka hai."}
    client = genai.Client(api_key=api_key)
    resp = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=f"{SYSTEM_PROMPT}\n\nCustomer: {req.message}",
    )
    return {"reply": resp.text}


@app.post("/api/pilot")
def save_pilot(req: PilotRequest):
    pilots = json.loads(PILOTS_FILE.read_text()) if PILOTS_FILE.exists() else []
    pilots.append(req.model_dump())
    PILOTS_FILE.write_text(json.dumps(pilots, indent=2))
    return {"status": "ok", "count": len(pilots)}
