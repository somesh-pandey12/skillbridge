import os
import io
import uuid
import httpx

requests = httpx.Client(trust_env=False, timeout=120)
import pymupdf
from PIL import Image
from playwright.sync_api import sync_playwright

api = "http://localhost:5000/api"
email = uuid.uuid4().hex + "@example.com"
password = uuid.uuid4().hex
doc = pymupdf.open()
page = doc.new_page()
page.insert_text(
    (45, 100),
    "Software Engineer - React JavaScript CSS\nPython MongoDB Express.js Node.js SQL",
    fontsize=21,
)
pdf = doc.tobytes()
png = page.get_pixmap(matrix=pymupdf.Matrix(2, 2)).tobytes("png")
scan = pymupdf.open()
scan.new_page().insert_image(page.rect, stream=png)
jpg = io.BytesIO()
Image.open(io.BytesIO(png)).save(jpg, "JPEG")
assert requests.get(api + "/resume").status_code == 401
with sync_playwright() as p:
    b = p.chromium.launch(
        executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"]
    )
    tab = b.new_page()
    tab.set_default_timeout(6000)
    tab.on("pageerror", lambda e: print(e))
    tab.on("response", lambda r: print(r.status, r.url) if r.status >= 400 else None)
    tab.goto("http://localhost:5173/")
    click = lambda text: tab.get_by_role("button", name=text, exact=True).first.click()
    click("Create account")
    tab.fill("[name=name]", "Test Candidate")
    tab.fill("[name=email]", email)
    tab.fill("[name=password]", password)
    click("Create account")
    tab.set_input_files(
        "input[type=file]",
        {"name": "test.pdf", "mimeType": "application/pdf", "buffer": pdf},
    )
    click("Analyze resume")
    tab.get_by_text("Company matches", exact=True).wait_for()
    for width in [390, 1366]:
        tab.set_viewport_size({"width": width, "height": 850})
        assert tab.evaluate("document.documentElement.scrollWidth<=innerWidth")
    click("Practise interview")
    click("Start interview")
    for i in range(5):
        tab.fill("textarea", "I used React because the components can be reused.")
        click("Get feedback")
        click("Next question" if i < 4 else "See summary")
    tab.get_by_text("Practice complete").wait_for()
    click("Sign out")
    tab.fill("[name=email]", email)
    tab.fill("[name=password]", password)
    click("Sign in")
    tab.get_by_text("Your resumes").wait_for()
    auth = {"Authorization": "Bearer " + tab.evaluate("localStorage.getItem('token')")}
    b.close()
print("Browser flow passed")
assert "password" not in requests.get(api + "/auth/me", headers=auth).json()
for kind, content in [
    ("image/png", png),
    ("image/jpeg", jpg.getvalue()),
    ("application/pdf", scan.tobytes(deflate=True)),
]:
    r = requests.post(
        api + "/resume/upload",
        files={"resume": ("resume", content, kind)},
        headers=auth,
    )
    assert r.is_success and "React" in r.json()["parsedSkills"], r.text
    print(kind, "OCR passed")
for content, expected in [(b"bad", 422), (b"x" * 5300000, 413)]:
    assert (
        requests.post(
            api + "/resume/upload",
            files={"resume": ("test.pdf", content, "application/pdf")},
            headers=auth,
        ).status_code
        == expected
    )
other = requests.post(
    api + "/auth/register",
    json={"email": "other" + email, "password": password, "name": "Second"},
).json()["token"]
assert (
    requests.get(
        api + "/jobs/profiles/" + r.json()["_id"],
        headers={"Authorization": "Bearer " + other},
    ).status_code
    == 404
)
print("Validation and isolation passed")
