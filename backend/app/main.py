"""SignBridge AI service (FastAPI).

Endpoints:
  GET  /health
  POST /translate/text-to-sign   {text, lang} -> gloss sequence
  POST /translate/sign-to-text   {gloss} or {landmarks} -> text
  POST /recognize/gesture        {landmarks} -> gesture + phrase
"""

from typing import List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .dictionary import PHRASES, find_by_gloss, find_phrase, fingerspell
from .gesture import GESTURE_PHRASE, classify_gesture

app = FastAPI(title="SignBridge AI", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # tighten to your frontend domain in production
    allow_methods=["*"],
    allow_headers=["*"],
)


class TextToSignIn(BaseModel):
    text: str
    lang: str = Field(default="ar", pattern="^(ar|en)$")


class Landmark(BaseModel):
    x: float
    y: float
    z: float = 0.0


class SignToTextIn(BaseModel):
    gloss: Optional[List[str]] = None
    landmarks: Optional[List[Landmark]] = None
    lang: str = Field(default="ar", pattern="^(ar|en)$")


class GestureIn(BaseModel):
    landmarks: List[Landmark]
    lang: str = Field(default="ar", pattern="^(ar|en)$")


def _phrase_payload(phrase, lang):
    return {
        "phrase_id": phrase["id"],
        "text_ar": phrase["ar"],
        "text_en": phrase["en"],
        "text": phrase["ar"] if lang == "ar" else phrase["en"],
        "gloss_ar": phrase["gloss_ar"],
        "gloss_asl": phrase["gloss_asl"],
    }


@app.get("/health")
def health():
    return {"status": "ok", "service": "signbridge-ai", "phrases": len(PHRASES)}


@app.post("/translate/text-to-sign")
def text_to_sign(body: TextToSignIn):
    text = body.text.strip()
    if not text:
        raise HTTPException(status_code=422, detail="text must not be empty")
    phrase = find_phrase(text)
    if phrase:
        gloss = phrase["gloss_ar"] if body.lang == "ar" else phrase["gloss_asl"]
        return {
            "phrase_id": phrase["id"],
            "gloss": gloss,
            "gloss_ar": phrase["gloss_ar"],
            "gloss_asl": phrase["gloss_asl"],
            "fingerspelled": False,
            "lang": body.lang,
        }
    # Unknown text: fingerspelling fallback, letter by letter.
    return {
        "phrase_id": None,
        "gloss": fingerspell(text),
        "gloss_ar": fingerspell(text),
        "gloss_asl": fingerspell(text.upper()),
        "fingerspelled": True,
        "lang": body.lang,
    }


@app.post("/translate/sign-to-text")
def sign_to_text(body: SignToTextIn):
    if body.landmarks:
        return _gesture_result(body.landmarks, body.lang)
    if body.gloss:
        phrase = find_by_gloss(body.gloss)
        if phrase:
            return {**_phrase_payload(phrase, body.lang), "matched": True}
        return {
            "phrase_id": None,
            "text": " ".join(body.gloss),
            "text_ar": None,
            "text_en": None,
            "gloss_ar": body.gloss,
            "gloss_asl": body.gloss,
            "matched": False,
        }
    raise HTTPException(status_code=422, detail="provide gloss or landmarks")


@app.post("/recognize/gesture")
def recognize_gesture(body: GestureIn):
    return _gesture_result(body.landmarks, body.lang)


def _gesture_result(landmarks, lang):
    points = [lm.model_dump() for lm in landmarks]
    try:
        gesture, confidence, ext = classify_gesture(points)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    phrase_id = GESTURE_PHRASE.get(gesture)
    phrase = next((p for p in PHRASES if p["id"] == phrase_id), None)
    result = {
        "gesture": gesture,
        "confidence": confidence,
        "extended_fingers": ext,
        "phrase_id": phrase_id,
        "text": None,
        "text_ar": None,
        "text_en": None,
        "gloss_ar": [],
        "gloss_asl": [],
    }
    if phrase:
        result.update(_phrase_payload(phrase, lang))
    return result
