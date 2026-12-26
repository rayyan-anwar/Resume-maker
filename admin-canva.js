(() => {
  const $ = id => document.getElementById(id);
  let apiToken = null;
  let apiBase = (window.FORMA_CONFIG && window.FORMA_CONFIG.apiBase || "").replace(/\/$/, "");
  try { apiBase = localStorage.getItem("forma-api-base") || apiBase; } catch (e) {}
  $("apiBase").value = apiBase;
  const status = message => { $("status").textContent = message; if ($("loginStatus")) $("loginStatus").textContent = message; };
  const request = async (path, options = {}) => {
    if (!apiBase) throw new Error("Set the HTTPS Forma API URL first.");
    const headers = Object.assign({}, options.headers || {});
    if (apiToken) headers.Authorization = "Bearer " + apiToken;
    const response = await fetch(apiBase + path, Object.assign({}, options, { headers, credentials: "include" }));
    let data = {};
    try { data = await response.json(); } catch (e) {}
    if (!response.ok) throw new Error(data.detail || ("Request failed (HTTP " + response.status + ")."));
    return data;
  };
  const showWorkspace = () => { $("loginPanel").hidden = true; $("workspace").hidden = false; };
  function renderDesigns(items) {
    const host = $("designs");
    host.replaceChildren();
    if (!items.length) { host.textContent = "No Canva designs returned. Create or share a design in the connected owner account, then refresh."; return; }
    items.forEach(item => {
      const row = document.createElement("div"); row.className = "owner-design";
      const name = document.createElement("strong"); name.textContent = item.title || "Untitled design";
      const link = document.createElement("a"); link.href = (item.urls && (item.urls.edit_url || item.urls.view_url)) || "https://www.canva.com/";
      link.target = "_blank"; link.rel = "noopener"; link.textContent = "Open in Canva ↗";
      row.append(name, link); host.append(row);
    });
  }
  async function refresh() {
    const data = await request("/api/v1/canva/designs");
    const items = data.items || data.designs || [];
    renderDesigns(items);
    status("Owner Canva account connected. " + items.length + " designs loaded.");
  }
  async function login() {
    const key = $("adminKey").value;
    if (!key) { status("Enter the Forma admin key."); return; }
    try {
      await request("/api/v1/admin/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key }) });
      $("adminKey").value = "";
      showWorkspace();
      const state = await request("/api/v1/canva/status");
      status(state.configured ? "Owner console unlocked. Connect Canva when ready." : "Owner console unlocked. Canva Developer credentials are not configured.");
    } catch (error) { status(error.message); }
  }
  $("loginButton").addEventListener("click", login);
  $("adminKey").addEventListener("keydown", event => { if (event.key === "Enter") login(); });
  $("saveApi").addEventListener("click", () => {
    try {
      const value = $("apiBase").value.trim().replace(/\/+$/, "");
      if (new URL(value).protocol !== "https:") throw new Error("Use an HTTPS API URL.");
      apiBase = value; localStorage.setItem("forma-api-base", value); apiToken = null;
      status("API URL saved in this browser.");
    } catch (error) { status(error.message); }
  });
  $("connectButton").addEventListener("click", async () => {
    try {
      const state = await request("/api/v1/canva/status");
      if (!state.configured) throw new Error("Configure Canva Developer credentials in the backend secret manager first.");
      location.href = apiBase + "/api/v1/canva/authorize";
    } catch (error) { status(error.message); }
  });
  $("refreshButton").addEventListener("click", () => refresh().catch(error => status(error.message)));
  $("logoutButton").addEventListener("click", async () => {
    try {
      await request("/api/v1/admin/logout", { method: "POST" });
      apiToken = null; $("workspace").hidden = true; $("loginPanel").hidden = false; status("Signed out.");
    } catch (error) { status(error.message); }
  });
  $("importButton").addEventListener("click", async () => {
    const file = $("pdfFile").files[0];
    if (!file) { status("Choose a PDF file first."); return; }
    if (file.type !== "application/pdf") { status("Only PDF files are supported."); return; }
    const button = $("importButton"); button.disabled = true;
    try {
      let job = await request("/api/v1/canva/import-pdf?title=" + encodeURIComponent(file.name.replace(/\.pdf$/i, "")), {
        method: "POST", headers: { "Content-Type": "application/pdf" }, body: file
      });
      for (let i = 0; job.status === "in_progress" && i < 12; i++) {
        await new Promise(resolve => setTimeout(resolve, 2000));
        job = await request("/api/v1/canva/imports/" + encodeURIComponent(job.job_id));
      }
      if (job.status === "failed") throw new Error((job.error && job.error.message) || "Canva PDF import failed.");
      const design = job.designs && job.designs[0];
      if (design && design.urls && design.urls.edit_url) {
        status("Imported. Inspect the new Canva design before publishing.");
        renderDesigns([{ title: design.title || file.name, urls: design.urls }].concat((job.designs || []).slice(1)));
      } else status("Import is still processing. Refresh shortly.");
    } catch (error) { status(error.message); }
    finally { button.disabled = false; }
  });
  const params = new URLSearchParams(location.search);
  const code = params.get("canva_code");
  if (code) {
    history.replaceState({}, document.title, location.pathname);
    showWorkspace();
    request("/api/v1/canva/exchange", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) })
      .then(async data => { apiToken = data.api_token; status("Canva owner account connected."); await refresh(); })
      .catch(error => status(error.message));
  } else if (params.get("canva") === "error") {
    history.replaceState({}, document.title, location.pathname);
    status("Canva authorization failed or was cancelled.");
  } else {
    request("/api/v1/admin/status").then(async data => {
      if (!data.authenticated) return;
      showWorkspace();
      const state = await request("/api/v1/canva/status");
      if (state.connected) refresh().catch(error => status(error.message));
      else status(state.configured ? "Owner console ready. Connect Canva." : "Canva Developer credentials are not configured.");
    }).catch(() => {});
  }
})();