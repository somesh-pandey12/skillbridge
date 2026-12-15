# SkillBridge AI

React 19 / Vite / Tailwind → Express / Mongoose → FastAPI / PyMuPDF / Tesseract / optional Groq.

## Run locally on Windows

Use Node 24, Python 3.11 or 3.12, MongoDB locally or Atlas, and Tesseract with English language data. If Tesseract is missing from PATH, set TESSERACT_CMD=C:/Program Files/Tesseract-OCR/tesseract.exe in ai-service/.env. Alternatively use the included Dockerfile.

Open PowerShell at the extracted project root. Run once on a fresh copy. If upgrading an existing installation, merge the new keys into your existing environment instead of overwriting it.

```powershell
Copy-Item client/.env.example client/.env
Copy-Item server/.env.example server/.env
Copy-Item ai-service/.env.example ai-service/.env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Paste the random value as AI_SERVICE_KEY in **both** server and ai-service. Run the node command again to generate a separate JWT_SECRET for server. Use the existing JWT_SECRET if strong and retaining sessions. Never commit .env. Start MongoDB or set MONGO_URI to the Atlas database URI including the database name. Allow access for your backend's network in Atlas.

Run each block in a separate terminal at the project root.

```powershell
cd ai-service
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn main:app --port 8000
```

Docker alternative for the first terminal, from the root after filling in ai-service/.env. Leave TESSERACT_CMD empty in Docker.

```powershell
docker build -t skillbridge-ai ./ai-service
docker run --rm --env-file ai-service/.env -p 8000:8000 skillbridge-ai
```

```powershell
cd server
npm ci
npm start
```

```powershell
cd client
npm ci
npm run dev
```

Open http://localhost:5173. Keep localhost consistent with CLIENT_URL. Check http://127.0.0.1:8000/health for ocr and groq flags (configuration only) and http://localhost:5000/health for Express.

## Configuration and deployment

The three .env.example files list all variables. In production use host environment settings. No secret belongs in VITE_*.

1. Deploy ai-service as a Docker web service, root ai-service. The container installs English OCR. Set AI_SERVICE_KEY. Set GROQ_API_KEY and a supported GROQ_MODEL for AI enrichment, tailored questions, feedback, chat and cover letters. Keep ENABLE_VECTOR_MATCHING=false for the standard flow. Optional legacy vector endpoints need pinecone and sentence-transformers installed separately, a PINECONE_API_KEY, adequate memory and indexed jobs. Do not enable that flag on the default image.
2. Deploy server as Node with root server, build npm ci, start npm start. Set NODE_ENV=production, MONGO_URI, JWT_SECRET, AI_SERVICE_KEY, AI_SERVICE_URL=https://your-ai-host and CLIENT_URL=https://your-client-host. Neither URL ends with a slash or /api. Use provider PORT. Deploy the Node and Python updates together because Python now authenticates server requests. Use HTTPS.
3. Deploy client on Vercel with root client, framework Vite, npm run build, output dist. Set VITE_API_URL=https://your-node-host/api. Rebuild after changing client variables. vercel.json handles browser refreshes.
4. Optional Google sign-in uses server-side Passport. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and GOOGLE_CALLBACK_URL=https://your-node-host/api/auth/google/callback on Express. Register that exact redirect URI with Google. Set VITE_GOOGLE_ENABLED=true on the client and rebuild. Keep false for email-only. Existing email accounts are not automatically linked to Google. Use a shared production session store for OAuth before scaling beyond one instance. JWT is stored in localStorage, expires after seven days and is removed locally on logout. Use a dedicated frontend origin and avoid untrusted scripts.
5. Verify sign-up, PDF and scan uploads, matches, feedback, refresh and logout on a staging deployment before switching production traffic. Keep the old deployment available for rollback. No live deployment credentials or production data are included.

## Flow and review notes

- Email registration/login uses bcrypt and JWT. Protected API calls validate the user. The previous /auth/me response could include the password hash. It is now excluded. The OAuth callback no longer logs tokens or sends them as a query parameter. The unauthenticated seed route that deleted all jobs was removed.
- Workspace upload sends multipart field resume to POST /api/resume/upload. Express forwards the actual type as file. FastAPI checks content. PDF pages with fewer than 40 extracted characters use OCR. Limits are 5 MB, 1–5 PDF pages and 16 MP per image. Clear, upright English scans work best. Text and voice are alternatives. Speech recognition requires browser support and permission.
- New uploads save skills and any extracted experience and education, without saving source files or full text to MongoDB. Old records remain unchanged. History displays the latest ten, not a retention policy. When configured, Groq receives resume text excerpts and interview inputs. Without a working key, local skill detection, role matching and guided practice still work. Structure tips do not assess technical correctness. Chat and letter generation require Groq.
- GET /api/jobs/profiles/:id checks ownership. JOB_SOURCE=sample uses 13 illustrative profiles in server/src/config/profiles.js. These are not verified vacancies. JOB_SOURCE=mongo uses your jobs collection instead. Example document {"company":"Example Labs","title":"Frontend Intern","required_skills":["React","CSS","JavaScript"]}. Import current, reviewed roles yourself before switching. There is no live hiring feed. Skills are compared by normalized names. Zero overlaps are excluded. Coverage is a percentage of role requirements, not a hiring probability.
- Choose a role to pass matched skills and gaps into five questions. Without matches use general practice. Review answers before leaving. Interview state is in memory only. Resume history persists. The optional legacy vector API is separate from these scores.

## Verification

Run npm run lint and npm run build in client, npm test in server and python -m unittest in ai-service. For the integration test start all three apps with default local ports, an isolated disposable database and no Groq credentials. Install httpx and playwright alongside the Python requirements and run python -m playwright install chromium then python tests/smoke.py from the root. CHROMIUM_PATH optionally overrides the browser executable. The test creates two accounts and synthetic resume records. Never point it at production.

If uploads fail check that the service keys match, /health reports OCR enabled, and the AI base URL omits /api. For login issues check CORS origin, MongoDB connectivity and the client API suffix. For missing matches check JOB_SOURCE and the exact skill names.
