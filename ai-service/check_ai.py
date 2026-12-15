from pathlib import Path
import httpx
from dotenv import dotenv_values

root = Path(__file__).resolve().parent
server = dotenv_values(root.parent / "server" / ".env")
ai = dotenv_values(root / ".env")
key = server.get("AI_SERVICE_KEY")
if not key or key != ai.get("AI_SERVICE_KEY") or len(key) < 32:
    raise SystemExit("FAIL: AI_SERVICE_KEY must match in both .env files (32+ characters).")
url = (server.get("AI_SERVICE_URL") or "").rstrip("/")
if url not in ("http://localhost:8000", "http://127.0.0.1:8000"):
    raise SystemExit("FAIL: set server/.env AI_SERVICE_URL=http://127.0.0.1:8000 for local use.")
with httpx.Client(timeout=35, trust_env=False) as api:
    try:
        health = api.get(url + "/health")
        if not health.is_success or "groq" not in health.json():
            raise SystemExit("FAIL: check which service is running on port 8000.")
        print("FastAPI OK. Groq client configured:", health.json()["groq"])
        response = api.post(url + "/api/chat", headers={"X-Service-Key": key},
                            json={"message": "Reply only with OK.", "history": []})
        if response.is_success and response.json().get("reply"):
            print("PASS: FastAPI accepted the service key and Groq returned text.")
        elif response.status_code == 401:
            print("FAIL: FastAPI rejected AI_SERVICE_KEY. Restart both services.")
        else:
            print("FAIL:", response.status_code, response.json().get("detail", "Check FastAPI logs."))
    except (httpx.HTTPError, ValueError):
        raise SystemExit("FAIL: no valid response from FastAPI on port 8000.")
