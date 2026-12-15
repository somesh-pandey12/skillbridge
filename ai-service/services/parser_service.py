import io
import os
import re
import subprocess
import pymupdf
from fastapi import HTTPException
from PIL import Image, ImageOps

SKILLS = """React|JavaScript|TypeScript|Python|C++|C#|Java|HTML|CSS|Tailwind CSS|Redux|Next.js|Node.js|Express.js|MongoDB|SQL|MySQL|PostgreSQL|Redis|Docker|AWS|Azure|Git|DSA|REST APIs|Spring Boot|Flask|FastAPI|Machine Learning|TensorFlow|PyTorch|NLP|LLMs|Pandas|NumPy|Power BI|Excel|Tableau|Figma|Linux|Kubernetes|System Design|Django|Go|PHP|Angular|Vue.js|Microservices|Jenkins|Selenium|React Native|Flutter|Kotlin|RAG|LangChain|GraphQL|Firebase|Deep Learning|OpenCV|Scikit-learn|Postman|GitHub""".split(
    "|"
)
ALIASES = {
    "React": ["reactjs", "react.js"],
    "JavaScript": ["js"],
    "TypeScript": ["ts"],
    "REST APIs": ["rest", "rest api", "restful apis"],
    "Tailwind CSS": ["tailwind", "tailwindcss"],
    "DSA": ["data structures and algorithms"],
    "Machine Learning": ["ml"],
    "LLMs": ["llm"],
    "Go": ["golang"],
    "MongoDB": ["mongo db"],
}


def detect(text):
    found = []
    for skill in SKILLS:
        names = [skill, *ALIASES.get(skill, [])]
        if skill.endswith(".js"):
            names.extend([skill[:-3], skill.replace(".", "")])
        if any(
            re.search(
                r"(?<![\w+#])" + re.escape(name) + r"(?![\w+#])",
                text,
                0 if name == "Go" else re.I,
            )
            for name in names
        ):
            found.append(skill)
    if re.search(r"\bMERN\b", text, re.I):
        found.extend(["MongoDB", "Express.js", "React", "Node.js"])
    return list(dict.fromkeys(found))


def ocr(png):
    try:
        result = subprocess.run(
            [os.getenv("TESSERACT_CMD") or "tesseract", "stdin", "stdout", "-l", "eng"],
            input=png,
            capture_output=True,
            check=True,
            timeout=15,
        )
        return result.stdout.decode("utf-8", errors="replace")
    except (OSError, subprocess.SubprocessError):
        raise HTTPException(503, "OCR unavailable or timed out. Try a text PDF.")


def extract(raw):
    if len(raw) > 5 * 1024**2:
        raise HTTPException(413, "Maximum file size is 5 MB.")
    try:
        if raw.startswith(b"%PDF-"):
            with pymupdf.open(stream=raw, filetype="pdf") as doc:
                if doc.needs_pass or not 1 <= len(doc) <= 5:
                    raise HTTPException(422, "Use an unlocked PDF with 1–5 pages.")
                pages = []
                for page in doc:
                    text = page.get_text().strip()
                    if len(text) < 40:
                        zoom = min(3, 2400 / max(page.rect.width, page.rect.height))
                        pix = page.get_pixmap(
                            matrix=pymupdf.Matrix(zoom, zoom), colorspace=pymupdf.csGRAY
                        )
                        text = ocr(pix.tobytes("png")) or text
                    pages.append(text)
                return "\n".join(pages)
        with Image.open(io.BytesIO(raw), formats=["JPEG", "PNG"]) as image:
            if image.width * image.height > 16000000:
                raise HTTPException(422, "Use an image under 16 megapixels.")
            image = ImageOps.exif_transpose(image)
            image.thumbnail((2600, 2600))
            output = io.BytesIO()
            image.save(output, format="PNG")
            return ocr(output.getvalue())
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(422, "Cannot read this file. Use a valid PDF, JPG or PNG.")
