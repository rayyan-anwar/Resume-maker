fastapi>=0.110,<1
uvicorn[standard]>=0.27,<1
pydantic>=2.6,<3
scikit-learn>=1.4,<2
pytest>=8,<9
httpx>=0.27,<1


## Forma Design Studio and private Canva owner console

- Resume users use Forma's native in-app visual editor. There is no Canva login, Canva button, or Canva account requirement in the public resume builder.
- Canva editing is not embedded as a white-label editor inside Forma. The private owner console (`/admin-canva.html`) connects the owner's Canva account, lists owner designs and imports owner-approved PDF template drafts into Canva. Inspect imported designs because Canva conversion may alter layout or fonts.
- Protect the owner console by setting `FORMA_CANVA_ADMIN_KEY` in the backend secret manager. Also configure `CANVA_CLIENT_ID`, `CANVA_CLIENT_SECRET`, `CANVA_REDIRECT_URI`, `CANVA_SESSION_SECRET`, `CANVA_TOKEN_ENCRYPTION_KEY`, `FORMA_FRONTEND_URL`, `FORMA_ALLOWED_ORIGINS`, and persistent `FORMA_CANVA_DB` storage. Never put secrets in GitHub Pages or `app-config.js`.
- Canva Developer app redirect URL must be `https://YOUR-API-HOST/api/v1/canva/callback`; enable the least scopes needed for design metadata and content import. Generate a Fernet key with `python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"`.
- The owner console requires HTTPS and a time-limited admin session. Admin cookies are HttpOnly and Secure; Canva access tokens are held in memory by the owner console and tokens at rest are encrypted by the backend. A deployed backend, Canva app credentials and owner admin key are still required before the connection can work.
