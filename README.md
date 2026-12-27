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


## Permanent resume sync (Firebase Authentication + Cloud Firestore)

The public builder now syncs the signed-in user's resume to a private Firestore document at `users/{uid}/resumes/default`. Only the matching authenticated UID can read or write that document. Resume content is not stored in browser localStorage as the authoritative copy.

1. Create or select a Firebase project and register a Web app.
2. Enable **Authentication → Google** and **Email/Password** providers.
3. Create a **Cloud Firestore** database.
4. Copy the Firebase Web app's `apiKey`, `authDomain`, `projectId`, and `appId` into `firebase-config.js` (these are public client configuration values, not service-account secrets).
5. Publish the repository's `firestore.rules` rules in Firebase Console → Firestore Database → Rules.
6. Add the GitHub Pages origin `https://rayyan-anwar.github.io` to Firebase Authentication → Settings → Authorized domains.
7. Sign in from Forma. Resume form fields, country/sector/template choice, and editor typography/accent settings are saved to the user's account and restored after sign-in on another device.

Firestore Free usage is subject to Firebase quotas and project availability. Configure billing alerts and export user data before making production availability promises. This integration does not store AI-provider API keys or Canva credentials.
