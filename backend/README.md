# SignBridge AI backend (Python + FastAPI)

خدمة الذكاء الاصطناعي لتطبيق SignBridge: ترجمة نص ↔ إشارة وتصنيف إيماءات اليد.

## Run

```bash
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
curl http://localhost:8000/health
```

## Tests

```bash
python -m pytest tests/ -q
```

## Endpoints

- `GET /health`
- `POST /translate/text-to-sign` — `{"text": "Hello", "lang": "en"}` → gloss sequence (dictionary + fingerspelling fallback)
- `POST /translate/sign-to-text` — `{"gloss": ["HELLO"], "lang": "en"}` or `{"landmarks": [...]}` → text
- `POST /recognize/gesture` — `{"landmarks": [21 MediaPipe points], "lang": "ar"}` → gesture + phrase

Interactive docs at `http://localhost:8000/docs` when running.
