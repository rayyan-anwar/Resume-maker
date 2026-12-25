fastapi>=0.110,<1
uvicorn[standard]>=0.27,<1
pydantic>=2.6,<3
scikit-learn>=1.4,<2
pytest>=8,<9
httpx>=0.27,<1


## Forma Design Studio and Canva Connect
- The native Design Studio adds direct in-page text editing, live typography/accent/spacing controls, section reordering and the existing live resume preview.
- Canva Connect uses Canva's OAuth authorization-code flow with PKCE. The backend exchanges authorization codes, encrypts tokens at rest and refreshes them server-side. The static GitHub Pages frontend never receives the Canva client secret or OAuth tokens.
- To activate Canva: create a **Public or Private** Canva Developer app (not a service app), set the redirect URL to `https://YOUR-API-HOST/api/v1/canva/callback`, and deploy this FastAPI backend with persistent storage. Use `.env.example` as the variable checklist, and configure these values in the backend host's secret manager (never commit real values). Configure backend environment variables: `CANVA_CLIENT_ID`, `CANVA_CLIENT_SECRET`, `CANVA_REDIRECT_URI`, `CANVA_SESSION_SECRET` (long random value), `CANVA_TOKEN_ENCRYPTION_KEY` (Fernet key), and `FORMA_FRONTEND_URL`. Generate a Fernet key with `python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"`.
- Set `window.FORMA_CONFIG.apiBase` in `app-config.js` to the deployed HTTPS API URL. Set `FORMA_ALLOWED_ORIGINS=https://rayyan-anwar.github.io` (plus any custom frontend origin) so credentialed CORS is limited to your site. Use HTTPS on both hosts; the session cookie is Secure and SameSite=None for cross-origin requests. Browser third-party-cookie restrictions may still require hosting the API on a same-site custom domain. The backend host must provide persistent storage for `FORMA_CANVA_DB`.
- The current connection supports Canva account authorization and browsing/opening existing designs. It does **not** claim to convert Forma's native resume into separately editable Canva text layers; that requires a dedicated Canva template/autofill or import workflow. Forma's native editor and PDF export remain fully available independently.
