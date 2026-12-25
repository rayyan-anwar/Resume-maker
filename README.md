# Resume Studio

Browser-first resume and professional document workspace consolidating the capabilities of the two standalone resume-analysis repositories.

## Global resume market coverage
- Country-specific market presets for all 195 widely recognised sovereign-state markets (193 UN member states plus the Holy See and State of Palestine), with Hong Kong and Taiwan also available as separate hiring-market selections.
- Country presets use the appropriate broad regional layout family and paper size where configured. For markets without verified country-specific guidance, the app explicitly falls back to employer instructions instead of inventing photo, length, privacy or legal requirements.
- Industry and career-stage recommendations can be combined with a country selection; no employer-specific template is claimed to be official unless the employer supplies it.

## Features
- Live resume builder with original Forma Editorial, Column, Signal and Executive designs, plus classic, modern, compact and market/sector-specific layouts.
- Country-market targeting for 195 sovereign-state markets plus separate Hong Kong and Taiwan selections; industry, target role and company context can refine the recommendation.
- Country presets select a regional layout family and paper size. Local legal and hiring customs are not assumed where they are not verified; users are directed to follow employer instructions.
- Browser print-to-PDF export (choose Save as PDF).
- Editable cover letter, formal application, notice, resignation and experience-letter drafts.
- ATS-style skill coverage, missing-keyword review and explainable score components.
- Separate AI workspaces: Chat model, Image model and Video model are configured independently; image and video can each have a different provider endpoint/model. Chat supports OpenAI-compatible streaming.
- Bring your own provider API access: users supply API credentials from their own AI-provider accounts. Forma does not bundle an AI subscription. Credentials remain in tab memory; model credentials are not stored or shared between the Chat, Image and Video connectors.
- Template gallery includes a live resume preview that updates as the user edits resume details and switches templates.
- BYO image/video endpoint connectors with separate image and video connection state, custom JSON request templates and configurable response URL paths; provider-specific asynchronous workflows still need adapters.
- Google and email/password authentication UI, ready for owner-supplied Firebase Web App configuration.
- PWA manifest, SVG app icon and service worker.
- FastAPI endpoint: POST /api/v1/analyze.
- Static frontend does not upload resume text to Forma by default. User-configured AI endpoints receive the data and prompts sent to them.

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
- AI keys stay in tab memory and are sent directly to the configured provider endpoint. Chat history is saved in local browser storage on that device only; it is not account-synced or encrypted by Forma. Use Clear in the chat sidebar to delete it.
- BYO API keys are not the same as signing in with a consumer ChatGPT/Gemini account. Users need provider API access and must follow the provider's billing, rate-limit and terms. Direct browser calls require provider CORS support. OAuth-based provider account linking and secure cross-device credential storage require a backend and are not provided by this static GitHub Pages app.
