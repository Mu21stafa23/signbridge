"""Built-in sign dictionary: ~20 common phrases in Arabic sign + ASL gloss.

This mirrors lib/phrases.ts in the frontend. Replace / extend with a
trained model later; the API contract stays the same.
"""

PHRASES = [
    {"id": "hello", "ar": "مرحبًا", "en": "Hello", "gloss_ar": ["سلام"], "gloss_asl": ["HELLO"]},
    {"id": "thank_you", "ar": "شكرًا لك", "en": "Thank you", "gloss_ar": ["شكر", "لك"], "gloss_asl": ["THANK-YOU"]},
    {"id": "please", "ar": "من فضلك", "en": "Please", "gloss_ar": ["فضل"], "gloss_asl": ["PLEASE"]},
    {"id": "yes", "ar": "نعم", "en": "Yes", "gloss_ar": ["نعم"], "gloss_asl": ["YES"]},
    {"id": "no", "ar": "لا", "en": "No", "gloss_ar": ["لا"], "gloss_asl": ["NO"]},
    {"id": "sorry", "ar": "آسف", "en": "Sorry", "gloss_ar": ["أسف"], "gloss_asl": ["SORRY"]},
    {"id": "help", "ar": "أحتاج مساعدة", "en": "I need help", "gloss_ar": ["أنا", "مساعدة", "أحتاج"], "gloss_asl": ["HELP", "NEED"]},
    {"id": "water", "ar": "أريد ماء", "en": "I want water", "gloss_ar": ["أنا", "ماء", "أريد"], "gloss_asl": ["WATER", "WANT"]},
    {"id": "food", "ar": "أريد طعامًا", "en": "I want food", "gloss_ar": ["أنا", "طعام", "أريد"], "gloss_asl": ["FOOD", "WANT"]},
    {"id": "doctor", "ar": "أحتاج طبيبًا", "en": "I need a doctor", "gloss_ar": ["طبيب", "أحتاج"], "gloss_asl": ["DOCTOR", "NEED"]},
    {"id": "emergency", "ar": "طوارئ!", "en": "Emergency!", "gloss_ar": ["طوارئ"], "gloss_asl": ["EMERGENCY"]},
    {"id": "good_morning", "ar": "صباح الخير", "en": "Good morning", "gloss_ar": ["صباح", "خير"], "gloss_asl": ["GOOD", "MORNING"]},
    {"id": "how_are_you", "ar": "كيف حالك؟", "en": "How are you?", "gloss_ar": ["أنت", "حال", "كيف"], "gloss_asl": ["HOW", "YOU"]},
    {"id": "i_am_fine", "ar": "أنا بخير", "en": "I am fine", "gloss_ar": ["أنا", "خير"], "gloss_asl": ["FINE"]},
    {"id": "goodbye", "ar": "إلى اللقاء", "en": "Goodbye", "gloss_ar": ["لقاء"], "gloss_asl": ["GOODBYE"]},
    {"id": "wait", "ar": "انتظر من فضلك", "en": "Please wait", "gloss_ar": ["انتظر"], "gloss_asl": ["WAIT"]},
    {"id": "come", "ar": "تعال هنا", "en": "Come here", "gloss_ar": ["تعال"], "gloss_asl": ["COME"]},
    {"id": "go", "ar": "اذهب", "en": "Go", "gloss_ar": ["اذهب"], "gloss_asl": ["GO"]},
    {"id": "love", "ar": "أحبك", "en": "I love you", "gloss_ar": ["أنا", "حب", "أنت"], "gloss_asl": ["I-LOVE-YOU"]},
    {"id": "understand", "ar": "هل تفهم؟", "en": "Do you understand?", "gloss_ar": ["أنت", "فهم"], "gloss_asl": ["UNDERSTAND"]},
]

_PUNCT = "؟?!.,،"


def _normalize(text: str) -> str:
    return text.strip().lower().strip(_PUNCT).strip()


def find_phrase(text: str):
    t = _normalize(text)
    for p in PHRASES:
        if _normalize(p["ar"]) == t or _normalize(p["en"]) == t:
            return p
    return None


def find_by_gloss(gloss):
    """Match a gloss sequence (Arabic sign or ASL) to a phrase."""
    g = [str(x).strip() for x in gloss]
    g_upper = [x.upper() for x in g]
    for p in PHRASES:
        if p["gloss_ar"] == g or p["gloss_asl"] == g_upper:
            return p
    # single-gloss fallback
    if len(g) == 1:
        for p in PHRASES:
            if g[0] in p["gloss_ar"] or g_upper[0] in p["gloss_asl"]:
                return p
    return None


def fingerspell(text: str):
    return [c for c in text.strip() if not c.isspace()]
