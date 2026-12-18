"""Rule-based hand-gesture classifier over MediaPipe-style landmarks.

Input: 21 landmarks, each {"x": float, "y": float, "z": float?} in
image coordinates (y grows downward), MediaPipe Hands ordering:
0 wrist, 1-4 thumb, 5-8 index, 9-12 middle, 13-16 ring, 17-20 pinky.

This is a transparent baseline. A trained model (e.g. on landmark
sequences) can replace `classify_gesture` without changing the API.
"""

import math

# finger -> (tip index, pip index)
_FINGERS = {
    "index": (8, 6),
    "middle": (12, 10),
    "ring": (16, 14),
    "pinky": (20, 18),
}

# gesture -> dictionary phrase id it suggests
GESTURE_PHRASE = {
    "open_palm": "hello",
    "fist": "yes",
    "thumbs_up": "i_am_fine",
    "peace": "love",
    "pointing": "come",
    "three_fingers": "water",
    "ily": "love",
    "unknown": None,
}


def _dist(a, b):
    return math.hypot(a["x"] - b["x"], a["y"] - b["y"])


def extended_fingers(landmarks):
    """Return dict finger->bool. Assumes a roughly upright hand."""
    ext = {}
    for name, (tip, pip) in _FINGERS.items():
        ext[name] = landmarks[tip]["y"] < landmarks[pip]["y"]
    # Thumb: extended when its tip is far from the pinky knuckle
    # relative to hand size (wrist -> middle knuckle).
    hand_size = _dist(landmarks[0], landmarks[9]) or 1.0
    ext["thumb"] = _dist(landmarks[4], landmarks[17]) > 0.9 * hand_size
    return ext


def classify_gesture(landmarks):
    """Return (gesture_name, confidence 0..1, extended_fingers dict)."""
    if len(landmarks) != 21:
        raise ValueError("expected exactly 21 hand landmarks")
    ext = extended_fingers(landmarks)
    count = sum(ext.values())
    thumb_up = ext["thumb"] and landmarks[4]["y"] < landmarks[0]["y"]

    if count == 5:
        return "open_palm", 0.95, ext
    if count == 0:
        return "fist", 0.9, ext
    if ext["thumb"] and count == 1 and thumb_up:
        return "thumbs_up", 0.9, ext
    if ext["index"] and ext["middle"] and count == 2:
        return "peace", 0.9, ext
    if ext["index"] and count == 1:
        return "pointing", 0.85, ext
    if ext["thumb"] and ext["index"] and ext["pinky"] and count == 3:
        return "ily", 0.85, ext
    if count == 3 and ext["index"] and ext["middle"] and ext["ring"]:
        return "three_fingers", 0.8, ext
    return "unknown", 0.3, ext
