const assert=require("node:assert/strict");
const fs=require("node:fs");
const app=fs.readFileSync("app.js","utf8");
const html=fs.readFileSync("index.html","utf8");
const backend=fs.readFileSync("backend/app/main.py","utf8");
for(const provider of ["openai","gemini","anthropic","openrouter","deepseek","groq","mistral","custom"]) {
 assert.ok(app.includes(provider+":"),"chat preset missing: "+provider);
}
for(const id of ["chatModelProvider","chatModelAuthMethod","chatGoogleProject","chatGoogleLocation","connectGoogleCloud","modelProvider","modelAuthMethod","connectGoogleCloudMedia"]) {
 assert.ok(html.includes('id="'+id+'"'),"missing provider control: "+id);
}
assert.match(app,/model.provider==="gemini"\)headers\["x-goog-api-key"\]=model.key/,"Gemini media REST requests must use x-goog-api-key");
assert.match(app,/model.provider==="gemini"\)headers.Authorization="Bearer "\+model.key/,"Gemini OpenAI-compatible chat must use Bearer API-key auth");
assert.match(app,/inline\?\.data/,"Gemini inline image bytes must render as a data URL");
assert.match(app,/u\.protocol!=="https:"&&u\.hostname!=="localhost"/,"provider endpoints must require HTTPS except localhost");
assert.match(app,/anthropic-dangerous-direct-browser-access/,"Anthropic browser API requests need explicit browser access header");
assert.match(app,/FORMA_AI_AUTH\.accessToken\(\)/,"Google OAuth token must be fetched for provider calls");
assert.match(app,/v1beta1\/projects\//,"Vertex AI chat must use the documented OpenAI-compatible REST endpoint");
assert.match(app,/startGoogle\(pending\)/,"Google Cloud OAuth flow must be wired");
assert.match(backend,/https:\/\/www\.googleapis\.com\/auth\/cloud-platform/,"OAuth must request Google Cloud API scope");
assert.match(backend,/ai_google_tokens/,"Google tokens must be stored encrypted server-side");
assert.match(backend,/GOOGLE_AI_CLIENT_SECRET/,"Google OAuth client secret must stay backend-side");
assert.ok(!/localStorage\.setItem\([^\n]*(?:api.?key|modelKey)/i.test(app),"provider API keys must not be written to localStorage");
console.log("AI provider presets, auth modes and secret-handling checks passed.");
