# Resume Studio

Browser-first resume and professional document workspace consolidating the capabilities of the two standalone resume-analysis repositories.

## Global resume market coverage
- Country-specific market presets for all 195 widely recognised sovereign-state markets (193 UN member states plus the Holy See and State of Palestine), with Hong Kong and Taiwan also available as separate hiring-market selections.
- Country presets use the appropriate broad regional layout family and paper size where configured. For markets without verified country-specific guidance, the app explicitly falls back to employer instructions instead of inventing photo, length, privacy or legal requirements.
- Industry and career-stage recommendations can be combined with a country selection; no employer-specific template is claimed to be official unless the employer supplies it.

## Features
- Live resume builder with Classic, Modern and Compact layouts.
- Browser print-to-PDF export (choose Save as PDF).
- Editable cover letter, formal application, notice, resignation and experience-letter drafts.
- ATS-style skill coverage, missing-keyword review and explainable score components.
- FastAPI endpoint: POST /api/v1/analyze.
- Local-first frontend; resume text is not uploaded by the static website.

## Run the frontend
Open index.html, or run python -m http.server 8000 and visit http://localhost:8000.

## Run the API
python -m pip install -r requirements.txt
uvicorn backend.app.main:app --reload

Health: GET /health. Analysis JSON: {"resume":"...","job_description":"..."}.

## Method and responsible use
The former ATS analyzer formula double-counted the same skill-coverage term. This implementation uses distinct components: skill coverage (65%), section structure (20%) and resume detail (15%). TF-IDF cosine similarity is exposed separately as a lexical diagnostic, not described as semantic understanding. Skill matching uses a limited explicit vocabulary and exact phrase matching.

Scores are heuristic writing feedback only. They are not validated hiring predictors, candidate rankings, or job-performance measures. Do not use them for automated hiring or rejection. Verify every suggestion and never add skills or experience you do not have.

## Source projects consolidated
- https://github.com/rayyan-anwar/ats-resume-analyzer
- https://github.com/rayyan-anwar/explainable-ai-resume-analyzer

Their original repositories and histories remain unchanged.


## Account sign-in setup (owner action required)
GitHub Pages cannot create a Firebase project or enable identity providers on the owner's behalf. To activate Google and email/password sign-in:
1. Create a Firebase project and register a Web app.
2. Copy the Web App config values (apiKey, authDomain, projectId, appId) into firebase-config.js.
3. In Firebase Authentication > Sign-in method, enable Google and Email/Password.
4. In Authentication > Settings > Authorized domains, add the published GitHub Pages hostname.
5. Commit and push firebase-config.js, then test sign-in on the deployed site.

These are public browser configuration values. Never put a service-account JSON or Admin SDK credential in this repository. Until configured, sign-in remains disabled; accounts and cloud sync are not active.

## AI provider compatibility and privacy
- Chat uses an OpenAI-compatible chat-completions request and optional SSE streaming. Other provider schemas require an adapter.
- Image/video generation supports a default JSON request or a custom JSON template with {{model}} and {{prompt}} placeholders, plus a response URL path such as data[0].url. Async job polling and provider-specific SDK flows still require an adapter.
- AI keys stay in tab memory and are sent directly to the endpoint. Chat history is saved in local browser storage on that device only; it is not account-synced or encrypted by Forma. Use Clear in the chat sidebar to delete it.
