const assert=require("node:assert/strict");
const fs=require("node:fs");
const html=fs.readFileSync("index.html","utf8");
const app=fs.readFileSync("app.js","utf8");
const backend=fs.readFileSync("backend/app/main.py","utf8");

for(const id of ["chatModelProvider","chatModelAuthMethod","chatModelKey","connectGoogleCloud","modelProvider","modelAuthMethod","connectGoogleCloudMedia"]) {
  assert(html.includes('id="'+id+'"'),"missing AI connector control: "+id);
}
for(const provider of ["openai","gemini","anthropic","openrouter","deepseek","groq","mistral","custom"]) {
  assert(app.includes(provider+":"),"missing chat provider preset: "+provider);
}
assert.match(app,/api\/v1\/ai\/google\/authorize/,"Google Cloud OAuth authorization route must be wired");
assert.match(app,/api\/v1\/ai\/google\/exchange/,"OAuth callback must exchange its one-time code");
assert.match(app,/api\/v1\/ai\/google\/token/,"Vertex AI access tokens must be fetched from backend");
assert.match(app,/headers\["x-goog-api-key"\]=model.key/,"Gemini media REST requests must use x-goog-api-key");
assert.match(app,/model.provider==="gemini"\)headers.Authorization="Bearer "\+model.key/,"Gemini chat compatibility endpoint must use Bearer API-key auth");
assert.match(app,/u\.protocol!=="https:"&&u\.hostname!=="localhost"/,"provider endpoints must require HTTPS except localhost");
assert.match(app,/sessionStorage\.setItem\("formaGoogleAiSession"/,"Google OAuth session must remain tab-scoped");
assert.match(backend,/https:\/\/www\.googleapis\.com\/auth\/cloud-platform/,"Google OAuth must request Cloud Platform API access");
assert.match(backend,/Fernet\(key\.encode\(\)\)/,"Google OAuth tokens must be encrypted at rest");
assert.match(backend,/hmac\.compare_digest\(row\["sid"\], sid\)/,"OAuth callback must validate its session binding");
assert.match(html,/API keys stay in this tab's memory/,"the UI must disclose tab-only API key handling");
console.log("FORMA AI provider and OAuth regression checks passed.");
