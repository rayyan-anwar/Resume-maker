fastapi>=0.110,<1
uvicorn[standard]>=0.27,<1
pydantic>=2.6,<3
scikit-learn>=1.4,<2
pytest>=8,<9
httpx>=0.27,<1


## Forma Design Studio and Canva Connect
- The native Design Studio adds direct in-page text editing, live typography/accent/spacing controls, section reordering and the existing live resume preview.
- Canva Connect uses Canva's OAuth authorization-code flow with PKCE. The backend exchanges authorization codes, encrypts tokens at rest and refreshes them server-side. The static frontend never receives the Canva client secret or OAuth refresh token. After OAuth, it receives a single-use code and exchanges it for a short-lived one-hour API bearer held only in browser memory; reconnect after a full page reload.
- To activate Canva: create a **Public or Private** Canva Developer app (not a service app), enable the Canva scopes `design:meta:read` and `design:content:write`, then set the redirect URL to `https://YOUR-API-HOST/api/v1/canva/callback`, and deploy this FastAPI backend with persistent storage. Use `.env.example` as the variable checklist, and configure these values in the backend host's secret manager (never commit real values). Configure backend environment variables: `CANVA_CLIENT_ID`, `CANVA_CLIENT_SECRET`, `CANVA_REDIRECT_URI`, `CANVA_SESSION_SECRET` (long random value), `CANVA_TOKEN_ENCRYPTION_KEY` (Fernet key), and `FORMA_FRONTEND_URL`. Generate a Fernet key with `python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"`.
- Set `window.FORMA_CONFIG.apiBase` in `app-config.js` to the deployed HTTPS API URL, or paste the backend URL into the Canva panel in Forma (the URL is saved locally in that browser). Set `FORMA_ALLOWED_ORIGINS=https://rayyan-anwar.github.io` (plus any custom frontend origin) so credentialed CORS is limited to your site. Use HTTPS on both hosts; the session cookie is Secure and SameSite=None for cross-origin requests. The OAuth callback uses a short-lived, single-use code exchange and subsequent API calls use a one-hour in-memory bearer token, avoiding third-party-cookie dependence between GitHub Pages and the backend. The backend host must provide persistent storage for `FORMA_CANVA_DB` (the Docker image defaults to `/data/forma_canva.sqlite3`; mount a persistent disk at `/data`).
- The current connection supports Canva account authorization, browsing/opening existing designs, and sending the current resume preview as a PDF into Canva through Canva Design Import. Canva converts supported PDF content into an editable design; text/layout fidelity depends on the imported PDF and Canva conversion. Canva's returned edit URL is temporary (30 days). Forma's native editor and PDF export remain fully available independently.
