from fastapi import APIRouter, UploadFile, HTTPException
from starlette.concurrency import run_in_threadpool
from services.parser_service import detect, extract
from services import groq_service

router = APIRouter()


async def analyze(text):
    if len(text.strip()) < 15:
        raise HTTPException(
            422, "Too little readable text. Try a clearer image or paste your resume."
        )
    text = text[:50000]
    skills = detect(text)
    data = {}
    if groq_service.client:
        result = await run_in_threadpool(groq_service.parse_resume_with_ai, text)
        if isinstance(result, dict):
            data = result
            for name in (
                (data.get("skills") or [])
                if isinstance(data.get("skills"), list)
                else []
            ):
                if (
                    isinstance(name, str)
                    and 1 < len(name) <= 50
                    and name.lower() in text.lower()
                ):
                    if name.lower() not in {s.lower() for s in skills} and not detect(
                        name
                    ):
                        skills.append(name)
    if not skills:
        raise HTTPException(
            422,
            "No skills recognized. Paste your resume with a clear technical skills section.",
        )

    def records(key, fields):
        rows = data.get(key)
        if not isinstance(rows, list):
            return []
        return [
            {k: row[k][:120] for k in fields if isinstance(row.get(k), str)}
            for row in rows[:12]
            if isinstance(row, dict)
        ]

    return {
        "parsedSkills": skills[:80],
        "experience": records("experience", ["title", "company", "duration"]),
        "education": records("education", ["degree", "institution"]),
    }


@router.post("/parse-resume")
async def upload(file: UploadFile):
    raw = await file.read(5 * 1024**2 + 1)
    return await analyze(await run_in_threadpool(extract, raw))


@router.post("/analyze-text")
async def analyze_text(data: dict):
    return await analyze(str(data.get("text", "")))
