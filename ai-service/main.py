import os
import secrets
from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

load_dotenv()
from routers import resume, matching

key = os.environ["AI_SERVICE_KEY"]
if len(key) < 32:
    raise RuntimeError("AI_SERVICE_KEY needs at least 32 characters")

app = FastAPI(title="SkillBridge AI")


@app.middleware("http")
async def require_server(request: Request, call_next):
    if request.url.path != "/health" and not secrets.compare_digest(
        request.headers.get("x-service-key", "").encode(), key.encode()
    ):
        return JSONResponse({"detail": "Unauthorized"}, status_code=401)
    return await call_next(request)


app.include_router(resume.router, prefix="/api")
app.include_router(matching.router, prefix="/api")


@app.get("/health")
def health():
    import shutil

    return {
        "status": "ok",
        "ocr": bool(shutil.which("tesseract")),
        "groq": bool(matching.client),
    }
