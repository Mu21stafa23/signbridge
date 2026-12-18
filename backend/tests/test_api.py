import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def make_hand(extended):
    """Build 21 synthetic landmarks; `extended` = set of finger names up."""
    pts = [{"x": 0.5, "y": 0.9, "z": 0.0} for _ in range(21)]  # wrist etc.
    pts[0] = {"x": 0.5, "y": 0.95, "z": 0.0}
    # knuckles row
    for idx, x in [(5, 0.42), (9, 0.5), (13, 0.58), (17, 0.66)]:
        pts[idx] = {"x": x, "y": 0.6, "z": 0.0}
    fingers = {"index": (8, 6, 0.42), "middle": (12, 10, 0.5),
               "ring": (16, 14, 0.58), "pinky": (20, 18, 0.66)}
    for name, (tip, pip, x) in fingers.items():
        pts[pip] = {"x": x, "y": 0.45, "z": 0.0}
        pts[tip] = {"x": x, "y": 0.25 if name in extended else 0.55, "z": 0.0}
    # thumb tip: far from pinky knuckle when extended, close when not
    pts[4] = {"x": 0.15, "y": 0.35, "z": 0.0} if "thumb" in extended \
        else {"x": 0.6, "y": 0.62, "z": 0.0}
    return pts


def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"
    assert r.json()["phrases"] >= 20


def test_text_to_sign_arabic():
    r = client.post("/translate/text-to-sign", json={"text": "شكرًا لك", "lang": "ar"})
    assert r.status_code == 200
    body = r.json()
    assert body["phrase_id"] == "thank_you"
    assert body["gloss"] == ["شكر", "لك"]
    assert body["fingerspelled"] is False


def test_text_to_sign_english_asl():
    r = client.post("/translate/text-to-sign", json={"text": "Hello", "lang": "en"})
    assert r.json()["gloss"] == ["HELLO"]


def test_text_to_sign_fingerspelling_fallback():
    r = client.post("/translate/text-to-sign", json={"text": "Mustafa", "lang": "en"})
    body = r.json()
    assert body["phrase_id"] is None
    assert body["fingerspelled"] is True
    assert body["gloss"] == list("Mustafa")


def test_sign_to_text_gloss():
    r = client.post("/translate/sign-to-text", json={"gloss": ["HELP", "NEED"], "lang": "en"})
    body = r.json()
    assert body["matched"] is True
    assert body["text"] == "I need help"


def test_gesture_open_palm():
    hand = make_hand({"thumb", "index", "middle", "ring", "pinky"})
    r = client.post("/recognize/gesture", json={"landmarks": hand, "lang": "ar"})
    body = r.json()
    assert body["gesture"] == "open_palm"
    assert body["phrase_id"] == "hello"
    assert body["text"] == "مرحبًا"


def test_gesture_fist_and_peace_and_pointing():
    fist = client.post("/recognize/gesture", json={"landmarks": make_hand(set())}).json()
    assert fist["gesture"] == "fist"
    peace = client.post(
        "/recognize/gesture", json={"landmarks": make_hand({"index", "middle"})}).json()
    assert peace["gesture"] == "peace"
    pointing = client.post(
        "/recognize/gesture", json={"landmarks": make_hand({"index"})}).json()
    assert pointing["gesture"] == "pointing"


def test_gesture_rejects_wrong_landmark_count():
    r = client.post("/recognize/gesture", json={"landmarks": [{"x": 0, "y": 0}] * 5})
    assert r.status_code == 422
