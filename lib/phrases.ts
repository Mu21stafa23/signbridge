export type Lang = "ar" | "en";

export interface Phrase {
  id: string;
  ar: string;
  en: string;
  /** Arabic sign gloss (word order as signed) */
  glossAr: string[];
  /** ASL gloss */
  glossAsl: string[];
  /**
   * Avatar pose keyframes:
   * [leftArm, rightArm, leftForearm, rightForearm, headTilt, leftHand, rightHand]
   * angles in degrees; hand codes: 0 open, 1 fist, 2 point, 3 flat, 4 pinch,
   * 5 thumbs-up, 6 ILY, 7 peace, 8 cup, 9 spread/wave
   */
  poses: [number, number, number, number, number, number, number][];
}

export const PHRASES: Phrase[] = [
  { id: "hello", ar: "مرحبًا", en: "Hello", glossAr: ["سلام"], glossAsl: ["HELLO"], poses: [[10, -150, 0, -40, 0, 0, 9], [10, -120, 0, -70, 5, 0, 9], [10, -150, 0, -40, 0, 0, 9]] },
  { id: "thank_you", ar: "شكرًا لك", en: "Thank you", glossAr: ["شكر", "لك"], glossAsl: ["THANK-YOU"], poses: [[10, -60, -20, -90, 0, 0, 3], [10, -30, -20, -20, 8, 0, 3]] },
  { id: "please", ar: "من فضلك", en: "Please", glossAr: ["فضل"], glossAsl: ["PLEASE"], poses: [[10, -50, 0, -80, 0, 0, 3], [10, -50, 0, -50, 0, 0, 3], [10, -50, 0, -80, 0, 0, 3]] },
  { id: "yes", ar: "نعم", en: "Yes", glossAr: ["نعم"], glossAsl: ["YES"], poses: [[10, -70, 0, -60, 0, 0, 1], [10, -70, 0, -20, 10, 0, 1], [10, -70, 0, -60, 0, 0, 1]] },
  { id: "no", ar: "لا", en: "No", glossAr: ["لا"], glossAsl: ["NO"], poses: [[10, -80, 0, -40, -6, 0, 4], [10, -80, 0, -40, 6, 0, 4], [10, -80, 0, -40, -6, 0, 4]] },
  { id: "sorry", ar: "آسف", en: "Sorry", glossAr: ["أسف"], glossAsl: ["SORRY"], poses: [[-40, -50, -70, 0, 10, 1, 1], [-40, -50, -70, -30, 10, 1, 1], [-40, -50, -70, 0, 10, 1, 1]] },
  { id: "help", ar: "أحتاج مساعدة", en: "I need help", glossAr: ["أنا", "مساعدة", "أحتاج"], glossAsl: ["HELP", "NEED"], poses: [[-90, -90, -20, -20, 0, 3, 1], [-60, -60, -60, -60, -5, 3, 1]] },
  { id: "water", ar: "أريد ماء", en: "I want water", glossAr: ["أنا", "ماء", "أريد"], glossAsl: ["WATER", "WANT"], poses: [[10, -100, 0, -100, 0, 0, 6], [10, -60, 0, -120, -8, 0, 6]] },
  { id: "food", ar: "أريد طعامًا", en: "I want food", glossAr: ["أنا", "طعام", "أريد"], glossAsl: ["FOOD", "WANT"], poses: [[10, -60, 0, -110, 0, 0, 4], [10, -60, 0, -80, 6, 0, 4], [10, -60, 0, -110, 0, 0, 4]] },
  { id: "doctor", ar: "أحتاج طبيبًا", en: "I need a doctor", glossAr: ["طبيب", "أحتاج"], glossAsl: ["DOCTOR", "NEED"], poses: [[-70, -40, -90, -90, 0, 3, 2], [-70, -40, -60, -90, 0, 3, 2]] },
  { id: "emergency", ar: "طوارئ!", en: "Emergency!", glossAr: ["طوارئ"], glossAsl: ["EMERGENCY"], poses: [[-160, -160, -20, -20, 0, 9, 9], [-120, -120, -50, -50, 0, 9, 9], [-160, -160, -20, -20, 0, 9, 9]] },
  { id: "good_morning", ar: "صباح الخير", en: "Good morning", glossAr: ["صباح", "خير"], glossAsl: ["GOOD", "MORNING"], poses: [[-30, -30, -100, -100, 0, 3, 3], [-140, -140, -10, -10, -5, 3, 3]] },
  { id: "how_are_you", ar: "كيف حالك؟", en: "How are you?", glossAr: ["أنت", "حال", "كيف"], glossAsl: ["HOW", "YOU"], poses: [[-50, -50, -40, -40, 6, 9, 9], [-80, -80, -10, -10, -6, 9, 9]] },
  { id: "i_am_fine", ar: "أنا بخير", en: "I am fine", glossAr: ["أنا", "خير"], glossAsl: ["FINE"], poses: [[-40, -40, -90, -90, 0, 3, 3], [-20, -20, -30, -30, 0, 3, 3]] },
  { id: "goodbye", ar: "إلى اللقاء", en: "Goodbye", glossAr: ["لقاء"], glossAsl: ["GOODBYE"], poses: [[10, -140, 0, -30, 0, 0, 9], [10, -140, 0, -80, 5, 0, 9], [10, -140, 0, -30, 0, 0, 9]] },
  { id: "wait", ar: "انتظر من فضلك", en: "Please wait", glossAr: ["انتظر"], glossAsl: ["WAIT"], poses: [[-80, -80, -30, -30, 0, 9, 9], [-80, -80, -60, -60, 0, 9, 9], [-80, -80, -30, -30, 0, 9, 9]] },
  { id: "come", ar: "تعال هنا", en: "Come here", glossAr: ["تعال"], glossAsl: ["COME"], poses: [[10, -90, 0, -20, 0, 0, 3], [10, -90, 0, -110, 0, 0, 3], [10, -90, 0, -20, 0, 0, 3]] },
  { id: "go", ar: "اذهب", en: "Go", glossAr: ["اذهب"], glossAsl: ["GO"], poses: [[10, -90, 0, -110, 0, 0, 2], [10, -90, 0, -10, 0, 0, 2]] },
  { id: "love", ar: "أحبك", en: "I love you", glossAr: ["أنا", "حب", "أنت"], glossAsl: ["I-LOVE-YOU"], poses: [[-60, -60, -100, -100, 0, 6, 6], [-90, -90, -90, -90, 5, 6, 6]] },
  { id: "understand", ar: "هل تفهم؟", en: "Do you understand?", glossAr: ["أنت", "فهم"], glossAsl: ["UNDERSTAND"], poses: [[10, -120, 0, -110, 6, 0, 4], [10, -120, 0, -40, -6, 0, 4]] },
];

export function findPhrase(text: string): Phrase | undefined {
  const t = text.trim().toLowerCase().replace(/[؟?!.,]/g, "");
  return PHRASES.find(
    (p) => p.ar.replace(/[؟?!.,]/g, "") === t || p.en.toLowerCase().replace(/[؟?!.,]/g, "") === t
  );
}

/** Fingerspelling fallback: split unknown text into letters. */
export function fingerspell(text: string): string[] {
  return text.trim().split("").filter((c) => c.trim().length > 0);
}

export interface SignResult {
  phraseId: string | null;
  gloss: string[];
  fingerspelled: boolean;
  source: "ai-api" | "local";
}

export function textToSignLocal(text: string, lang: Lang): SignResult {
  const phrase = findPhrase(text);
  if (phrase) {
    return {
      phraseId: phrase.id,
      gloss: lang === "ar" ? phrase.glossAr : phrase.glossAsl,
      fingerspelled: false,
      source: "local",
    };
  }
  return { phraseId: null, gloss: fingerspell(text), fingerspelled: true, source: "local" };
}
