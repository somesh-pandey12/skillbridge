import uuid
import logging
from fastapi import APIRouter, UploadFile, File, HTTPException
from services.groq_service import parse_resume_with_ai
from services.vector_service import upsert_resume, find_matching_jobs

# ------------------ LOGGING ------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s"
)

router = APIRouter()

# ------------------ PDF EXTRACTION ------------------
def extract_text_from_pdf(file_bytes: bytes) -> str:
    import fitz  # PyMuPDF
    import io

    text = ""

    # Primary: PyMuPDF
    try:
        logging.info("Trying PyMuPDF extraction...")
        doc = fitz.open(stream=file_bytes, filetype="pdf")
        for page_num, page in enumerate(doc):
            page_text = page.get_text()
            logging.info(f"Page {page_num} length: {len(page_text or '')}")
            text += page_text or ""
    except Exception as e:
        logging.error(f"PyMuPDF extraction failed: {e}")

    # Fallback: pdfplumber
    if not text.strip():
        try:
            logging.warning("PyMuPDF returned empty, trying pdfplumber...")
            import pdfplumber
            with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
                for i, page in enumerate(pdf.pages):
                    page_text = page.extract_text() or ""
                    logging.info(f"pdfplumber page {i} length: {len(page_text)}")
                    text += page_text
        except Exception as e:
            logging.error(f"pdfplumber extraction failed: {e}")

    return text


# ------------------ MATCHING HELPER ------------------
def _get_matching_jobs(skills: list, top_k: int = 5) -> list:
    if not skills:
        return []
    try:
        matches = find_matching_jobs(" ".join(skills), top_k=top_k)
        return [
            {
                "jobId": m.metadata.get("jobId") if m.metadata else m.id.replace("job_", ""),
                "score": round(float(m.score), 4),
                "company": (m.metadata or {}).get("company", ""),
                "role": (m.metadata or {}).get("role", "")
            }
            for m in matches
        ]
    except Exception as e:
        logging.error(f"Job matching error (non-fatal): {e}")
        return []


# ------------------ PARSE RESUME ------------------
@router.post("/parse-resume")
async def parse_resume(file: UploadFile = File(...)):
    try:
        logging.info(f"File received: {file.filename}, type: {file.content_type}")

        if not file.filename.lower().endswith('.pdf'):
            raise HTTPException(status_code=400, detail="Only PDF files accepted")

        content = await file.read()
        logging.info(f"File size: {len(content)} bytes")

        if len(content) == 0:
            raise HTTPException(status_code=400, detail="Empty file received")

        # Extract text
        raw_text = extract_text_from_pdf(content)

        logging.info(f"Extracted text length: {len(raw_text)}")
        logging.info(f"Preview: {raw_text[:200]}")

        if len(raw_text.strip()) < 50:
            logging.error("Text extraction failed or too short")
            raise HTTPException(
                status_code=400,
                detail="Could not extract text from PDF. Your PDF might be scanned or image-based."
            )

        # AI parsing
        logging.info("Calling AI parser...")
        parsed = await parse_resume_with_ai(raw_text)

        skills = parsed.get("skills", [])
        logging.info(f"Parsed skills: {skills}")

        resume_id = str(uuid.uuid4())

        # Vector DB (non-fatal)
        try:
            upsert_resume(resume_id, " ".join(skills))
            logging.info("Resume stored in vector DB")
        except Exception as e:
            logging.warning(f"Pinecone error (non-fatal): {e}")

        # Job matching
        matching_jobs = _get_matching_jobs(skills)

        return {
            "resumeId": resume_id,
            "originalText": raw_text[:500],
            "parsedSkills": skills,
            "experience": parsed.get("experience", []),
            "education": parsed.get("education", []),
            "vectorId": resume_id,
            "matchingJobs": matching_jobs
        }

    except HTTPException:
        raise
    except Exception as e:
        logging.exception("Unexpected error in parse_resume")
        raise HTTPException(status_code=500, detail=str(e))


# ------------------ ANALYZE TEXT ------------------
@router.post("/analyze-text")
async def analyze_text(data: dict):
    try:
        text = data.get("text", "")
        logging.info(f"Analyze text request length: {len(text)}")

        if len(text) < 30:
            raise HTTPException(status_code=400, detail="Text too short")

        parsed = await parse_resume_with_ai(text)

        skills = parsed.get("skills", [])
        logging.info(f"Parsed skills (text): {skills}")

        resume_id = str(uuid.uuid4())

        try:
            upsert_resume(resume_id, " ".join(skills))
        except Exception as e:
            logging.warning(f"Pinecone error (non-fatal): {e}")

        matching_jobs = _get_matching_jobs(skills)

        return {
            "resumeId": resume_id,
            "originalText": text[:500],
            "parsedSkills": skills,
            "experience": parsed.get("experience", []),
            "education": parsed.get("education", []),
            "vectorId": resume_id,
            "matchingJobs": matching_jobs
        }

    except HTTPException:
        raise
    except Exception as e:
        logging.exception("Analyze text error")
        raise HTTPException(status_code=500, detail=str(e))