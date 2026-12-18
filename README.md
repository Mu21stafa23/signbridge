# SignBridge 🤟

تطبيق ويب للتواصل بلغة الإشارة: دردشة + مكالمة فيديو + ترجمة ذكاء اصطناعي
بين لغة الإشارة العربية والإنجليزية (ASL) والنص والصوت، في الاتجاهين.

A web app for sign-language communication: chat + video calls + AI
translation between Arabic sign language, ASL, text, and voice — both ways.

## المعمارية / Architecture

```
┌─────────────────────────────┐        ┌──────────────────────────────┐
│  Frontend — Next.js (TS)    │  HTTP  │  AI Backend — Python FastAPI │
│  • Arabic/English RTL/LTR   │ ─────► │  • /translate/text-to-sign   │
│  • Chat + captions          │        │  • /translate/sign-to-text   │
│  • Signing avatar (SVG)     │        │  • /recognize/gesture        │
│  • Speech recognition + TTS │        │    (hand-landmark classifier)│
└──────────────┬──────────────┘        └──────────────────────────────┘
               │ WebRTC (PeerJS): video + data-channel chat
               ▼
        Other person's browser
```

- **الواجهة / Frontend:** Next.js App Router + TypeScript. مكالمة الفيديو
  الحقيقية بين متصفحين عبر WebRTC ومكتبة PeerJS (رمز غرفة من 6 خانات)،
  والدردشة تنتقل عبر قناة البيانات نفسها. بدون اتصال يعمل «وضع تجريبي»
  موسوم بوضوح مع الأفاتار.
- **الذكاء الاصطناعي / AI backend:** خدمة Python بـ FastAPI فيها قاموس
  20 عبارة شائعة (إشارة عربية + ASL gloss)، وتهجئة بالأصابع للنصوص غير
  المعروفة، ومصنّف إيماءات يعتمد على نقاط اليد (landmarks) بقواعد واضحة —
  جاهز للاستبدال بنموذج مدرّب لاحقًا دون تغيير الواجهة.
- إذا لم يكن `NEXT_PUBLIC_AI_API_URL` مضبوطًا أو الخدمة متوقفة، تستخدم
  الواجهة القاموس المحلي المدمج تلقائيًا.

## التشغيل محليًا / Run locally

### 1) الخلفية (Python) / Backend

```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # اختياري / optional
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
# تحقق: curl http://localhost:8000/health
```

### 2) الواجهة (Next.js) / Frontend

```bash
cp .env.example .env.local   # NEXT_PUBLIC_AI_API_URL=http://localhost:8000
npm install
npm run dev
# افتح http://localhost:3000
```

للتجربة بين جهازين: افتح التطبيق في متصفحين، أنشئ غرفة في الأول وانسخ
الرمز، ثم انضم بنفس الرمز من الثاني. الكاميرا والميكروفون يحتاجان HTTPS
أو localhost.

### الاختبارات / Tests

```bash
cd backend && python -m pytest tests/ -q
npm run build   # من جذر المشروع / from project root
```

## واجهة الذكاء الاصطناعي / AI API

| Endpoint | Body | Response |
|---|---|---|
| `GET /health` | — | `{"status":"ok", ...}` |
| `POST /translate/text-to-sign` | `{"text":"شكرًا لك","lang":"ar"}` | `{"phrase_id":"thank_you","gloss":["شكر","لك"],...}` |
| `POST /translate/sign-to-text` | `{"gloss":["HELP","NEED"],"lang":"en"}` أو `{"landmarks":[...]}` | النص المطابق |
| `POST /recognize/gesture` | `{"landmarks":[21 نقطة],"lang":"ar"}` | `{"gesture":"open_palm","phrase_id":"hello","text":"مرحبًا"}` |

نقاط اليد بصيغة MediaPipe Hands (21 نقطة، `x/y/z`). الإيماءات المعروفة:
كف مفتوح، قبضة، إبهام لأعلى، علامة النصر، إشارة بالإصبع، ثلاث أصابع، ILY.

## النشر / Deployment

- **الواجهة / Frontend → Vercel:** ارفع المشروع إلى GitHub ثم استورده في
  Vercel (يكتشف Next.js تلقائيًا)، واضبط متغير البيئة
  `NEXT_PUBLIC_AI_API_URL` على رابط خدمة Python.
- **الخلفية / Backend → Render أو Railway:** خدمة ويب من مجلد `backend`،
  أمر البناء `pip install -r requirements.txt` وأمر التشغيل
  `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
  بعد النشر حدّث CORS في `backend/app/main.py` ليقتصر على نطاق الواجهة.

## حدود النسخة الحالية / Current limits

- الترجمة الحالية قاموس 20 عبارة + تهجئة بالأصابع، وليست ترجمة فورية كاملة
  لأي جملة. الخطوة التالية: نموذج تعرّف على الإشارات مدرّب على بيانات
  حقيقية، وأفاتار ثلاثي الأبعاد بحركات إشارة دقيقة.
- مكالمة الفيديو تستخدم وسيط PeerJS العام للإشارة (signaling)؛ للإنتاج
  يُفضّل خادم إشارة خاص + خادم TURN.
