const el=id=>document.getElementById(id);const debounce=(callback,delay=180)=>{let timer;return(...args)=>{clearTimeout(timer);timer=setTimeout(()=>callback(...args),delay)}};const map={name:"vname",role:"vrole",email:"vemail",contact:"vcontact",summary:"vsummary",experience:"vexperience",education:"veducation",skills:"vskills",projects:"vprojects"};function render(){Object.keys(map).forEach(k=>{const target=el(map[k]);if(!target.isContentEditable){const raw=el(k).value||"",lines=raw.split(/\r?\n/);target.replaceChildren();let list=null;lines.forEach((line,index)=>{const bullet=line.match(/^\s*[•*-]\s+(.*)$/),number=line.match(/^\s*\d+[.)]\s+(.*)$/);if(bullet||number){const type=number?"ol":"ul";if(!list||list.tagName.toLowerCase()!==type){list=document.createElement(type);target.append(list)}const li=document.createElement("li");li.textContent=(bullet||number)[1];list.append(li)}else{list=null;if(line.trim()){const span=document.createElement("span");span.textContent=line;target.append(span)}if(index<lines.length-1)target.append(document.createElement("br"))}})}})}const renderDebounced=debounce(render,80);Object.keys(map).forEach(k=>el(k).addEventListener("input",renderDebounced));render();el("template").onchange=()=>{const s=el("template"),o=s.options[s.selectedIndex],family=o?.dataset.family,industry=o?.dataset.industry,design=o?.dataset.design||({"modern":"modern","compact":"compact","ats clean":"ats","us resume":"ats","uk cv":"editorial","canada resume":"modern","eu cv":"timeline","australia cv":"executive","gcc cv":"banner","singapore cv":"modern","japan rirekisho":"rirekisho","academic cv":"academic","government cv":"federal","technology cv":"technical","finance cv":"finance","consulting cv":"executive","creative portfolio":"creative","healthcare cv":"clinical","forma editorial":"journal","forma column":"split","forma signal":"bold","forma executive":"executive"}[o?.textContent?.trim()?.toLowerCase()]||"classic"),paper=o?.dataset.paper;el("preview").className="paper "+(family?"country-"+family:s.value.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""))+(industry?" country-industry-"+industry:"")+" design-"+design;let pageStyle=document.getElementById("dynamicResumePageSize");if(!pageStyle){pageStyle=document.createElement("style");pageStyle.id="dynamicResumePageSize";document.head.append(pageStyle)}pageStyle.textContent=paper?"@page{size:"+paper+";margin:14mm}":""};el("pdf").onclick=async()=>{
 const source=el("preview"),button=el("pdf"),paper=el("template")?.selectedOptions?.[0]?.dataset.paper||"A4";
 if(!source)return;
 if(typeof window.html2pdf!=="function"){window.print();return}
 const wrapper=document.createElement("div");
 wrapper.setAttribute("aria-hidden","true");
 wrapper.style.cssText="position:fixed;left:-10000px;top:0;z-index:-1;pointer-events:none;width:"+(paper==="Letter"?"196mm":"190mm")+";";
 const clone=source.cloneNode(true);
 clone.id="preview";
 clone.style.cssText+=";width:100%;max-width:none;margin:0;box-sizing:border-box;background:#fff;color:#202522;box-shadow:none;";
 clone.querySelectorAll("[contenteditable]").forEach(node=>{node.removeAttribute("contenteditable");node.classList.remove("direct-editable")});
 const style=document.createElement("style");
 style.textContent="#preview{background:#fff!important;color:#202522!important;box-shadow:none!important;border:0!important;margin:0!important}#preview h1,#preview h2,#preview h3,#preview p,#preview li{orphans:3;widows:3}#preview h1,#preview h2,#preview h3{break-after:avoid-page;page-break-after:avoid}#preview li{break-inside:avoid;page-break-inside:avoid}";
 wrapper.append(style,clone);document.body.append(wrapper);
 const base=(el("name")?.value||"Forma-Resume").trim().replace(/[^a-z0-9_-]+/gi,"-").replace(/^-|-$/g,"")||"Forma-Resume";
 button.disabled=true;
 try{
  await window.html2pdf().set({
   margin:[10,10,10,10],filename:base+".pdf",
   image:{type:"jpeg",quality:.98},
   html2canvas:{scale:2,useCORS:true,backgroundColor:"#ffffff",logging:false},
   jsPDF:{unit:"mm",format:paper==="Letter"?"letter":"a4",orientation:"portrait"},
   pagebreak:{mode:["css","legacy"],avoid:["h1","h2","h3"]}
  }).from(clone).save();
 }catch(error){
  console.error("FORMA PDF export failed:",error);
  alert("Direct PDF export failed. The browser print dialog will open; choose Save as PDF.");
  window.print();
 }finally{wrapper.remove();button.disabled=false}
};const drafts={"Cover letter":r=>"Dear "+r+",\n\nI am writing to apply for the opportunity. My background and skills align with the role requirements. I would welcome the opportunity to discuss how I can contribute.\n\nSincerely,\n[Your Name]","Formal application":r=>"To,\n"+r+"\n\nSubject: "+el("subject").value+"\n\nRespected Sir/Madam,\n\nI request your consideration for [state request and details].\n\nYours faithfully,\n[Your Name]\n[Date]","Notice":r=>"NOTICE\nDate: [Date]\nSubject: "+el("subject").value+"\n\nThis is to inform [audience] that [announcement, effective date and required action].\n\n[Authorized Signatory]\n[Organization]","Resignation":r=>"Dear "+r+",\n\nPlease accept this letter as formal notice of my resignation from [Position] at [Organization], effective [Last Working Day]. I appreciate the opportunities and will support a smooth transition.\n\nSincerely,\n[Your Name]","Experience":r=>"[ORGANIZATION LETTERHEAD]\n\nTO WHOM IT MAY CONCERN\n\nThis is to certify that [Employee Name] worked with [Organization] as [Designation] from [Start Date] to [End Date], with responsibilities including [verified responsibilities].\n\n[Authorized Signatory]"};el("generate").onclick=()=>el("draft").value=drafts[el("doctype").value](el("recipient").value||"[Recipient]");el("printdraft").onclick=()=>{const w=window.open("","_blank");if(!w){alert("Allow pop-ups to print.");return}const safe=el("draft").value.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");w.document.write("<pre style='white-space:pre-wrap;font:12pt/1.6 Georgia;max-width:760px;margin:50px auto'>"+safe+"</pre>");w.document.close();w.print()};const skills=["python","javascript","typescript","java","c++","sql","machine learning","deep learning","data analysis","pandas","scikit-learn","tensorflow","pytorch","fastapi","react","docker","kubernetes","aws","nlp","computer vision","generative ai","explainable ai","shap","lime","rag","git","communication","leadership","project management","research","statistics","html","css","postgresql","linux","rest api"];const sections=["summary","objective","experience","education","skills","projects","certifications","publications"];function extract(t){const x=t.toLowerCase();return skills.filter(s=>{const i=x.indexOf(s);if(i<0)return false;const word=v=>/[a-z0-9+#]/i.test(v||"");return !word(x[i-1])&&!word(x[i+s.length])})}el("run").onclick=()=>{const r=el("resumeText").value,j=el("jobText").value;if(!r.trim()||!j.trim()){el("result").textContent="Enter both resume and job description.";return}const rs=extract(r),js=extract(j),matched=js.filter(s=>rs.includes(s)),missing=js.filter(s=>!rs.includes(s)),coverage=js.length?matched.length/js.length:0,found=sections.filter(s=>r.split(/\n/).some(line=>line.trim().toLowerCase().replace(/[:\-]$/,"")===s)),words=r.trim().split(/\s+/).length,parts={skill_coverage:Math.round(coverage*65),section_structure:Math.round(Math.min(found.length/6,1)*20),resume_detail:Math.round(Math.min(words/350,1)*15)},score=Object.values(parts).reduce((a,b)=>a+b,0);el("result").innerHTML='<small>HEURISTIC REVIEW · NOT A HIRING PREDICTION</small><div class="score">'+score+' / 100</div><b>Matched skills</b><p>'+ (matched.map(s=>'<span class="tag">'+s+'</span>').join("")||"None detected")+'</p><b>Potential gaps</b><p>'+(missing.map(s=>'<span class="tag">'+s+'</span>').join("")||"No gaps in this limited vocabulary")+'</p><h3>Explainable components</h3>'+Object.keys(parts).map(k=>'<p>'+k.replace(/_/g," ")+': '+parts[k]+' points<div class="bar"><span style="width:'+parts[k]/(k==="skill_coverage"?65:k==="section_structure"?20:15)*100+'%"></span></div></p>').join("")+'<p>Sections: '+found.join(", ")+'</p><p>TF-IDF lexical similarity is available in the API; it is not semantic understanding. The built-in vocabulary is limited. Verify suggestions and never add skills you do not have.</p>'};
if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));}

/* Template discovery gallery, carousel, and workspace-wide theme switcher */
(function(){
 const themeButtons=[...document.querySelectorAll("[data-theme]")];
 const applyTheme=(mode)=>{const resolved=mode==="system"?(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):mode;document.body.dataset.theme=resolved;themeButtons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.theme===mode)));try{localStorage.setItem("resume-studio-theme",mode)}catch(e){}};
 let saved="dark";try{saved=localStorage.getItem("resume-studio-theme")||"dark"}catch(e){}
 themeButtons.forEach(b=>b.addEventListener("click",()=>applyTheme(b.dataset.theme)));
 applyTheme(saved);
 try{window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>{let mode="light";try{mode=localStorage.getItem("resume-studio-theme")||"light"}catch(e){}if(mode==="system")applyTheme("system")})}catch(e){}
 const choices=[...document.querySelectorAll("[data-template-choice]")];
 function syncGalleryPreview(){const source=el("preview"),host=el("galleryPreviewCanvas"),label=el("galleryPreviewName");if(!source||!host)return;const clone=source.cloneNode(true);clone.removeAttribute("id");clone.classList.add("gallery-preview-paper");clone.querySelectorAll("[contenteditable]").forEach(node=>{node.removeAttribute("contenteditable");node.classList.remove("direct-editable")});host.replaceChildren(clone);if(label)label.textContent=el("template")?.selectedOptions?.[0]?.textContent||"Selected template"}const syncGalleryPreviewDebounced=debounce(syncGalleryPreview,180);function chooseTemplate(name){const select=el("template");if(select){select.value=name;select.dispatchEvent(new Event("change",{bubbles:true}))}choices.forEach(b=>{if(b.classList.contains("template-tile"))b.classList.toggle("selected",b.dataset.templateChoice===name)});syncGalleryPreview()}
 choices.forEach(b=>b.addEventListener("click",()=>chooseTemplate(b.dataset.templateChoice)));document.querySelectorAll("#form input,#form textarea").forEach(input=>input.addEventListener("input",syncGalleryPreviewDebounced));el("template")?.addEventListener("change",syncGalleryPreviewDebounced);syncGalleryPreview();
 const track=el("templateCarousel");
 el("prevTemplate")?.addEventListener("click",()=>track?.scrollBy({left:-340,behavior:"smooth"}));
 el("nextTemplate")?.addEventListener("click",()=>track?.scrollBy({left:340,behavior:"smooth"}));
 track?.addEventListener("keydown",e=>{if(e.key==="ArrowRight")track.scrollBy({left:320,behavior:"smooth"});if(e.key==="ArrowLeft")track.scrollBy({left:-320,behavior:"smooth"})});
})();

/* Accessible canvas pixel-wave image-generation loader preview */
(function(){
 const frame=document.getElementById("imageLoaderFrame"),canvas=document.getElementById("imageGenerationCanvas"),button=document.getElementById("previewImageLoader"),caption=document.getElementById("imageLoaderCaption");
 if(!frame||!canvas||!button||!caption)return;
 const ctx=canvas.getContext("2d");let raf=0,start=0,observer=null;
 function paint(now){const rect=frame.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2),w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}ctx.clearRect(0,0,w,h);const cell=Math.max(5,Math.round(9*dpr)),gap=Math.max(2,Math.round(2*dpr)),cols=Math.ceil(w/(cell+gap)),rows=Math.ceil(h/(cell+gap)),progress=Math.min(1,(now-start)/2600),front=progress*(cols+rows*.45);for(let y=0;y<rows;y++){for(let x=0;x<cols;x++){const wave=x+y*.45,dist=Math.abs(wave-front);if(wave<=front+2){const alpha=Math.max(.05,Math.min(.58,1-dist/7))*(.55+Math.sin((x+y)*.6)*.18);ctx.fillStyle="rgba(210,166,126,"+alpha+")";ctx.fillRect(x*(cell+gap),y*(cell+gap),cell,cell);}}}if(progress<1){raf=requestAnimationFrame(paint)}else{frame.classList.remove("is-loading");caption.textContent="Preview complete";button.disabled=false;button.textContent="Preview again";}};
 function run(){cancelAnimationFrame(raf);start=performance.now();frame.classList.add("is-loading");caption.textContent="Generating image…";button.disabled=true;button.textContent="Animating…";raf=requestAnimationFrame(paint);}
 button.addEventListener("click",run);
 if("IntersectionObserver"in window){observer=new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)cancelAnimationFrame(raf)},{threshold:.05});observer.observe(frame);}
 if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){button.addEventListener("click",()=>{caption.textContent="Static preview (reduced motion enabled)";frame.classList.remove("is-loading")});}
 window.addEventListener("resize",()=>{if(!frame.classList.contains("is-loading")){canvas.width=0;canvas.height=0}});
})();

/* Floating notch interactions: expand/collapse, grouped navigation, Escape and outside click */
(function(){
 const shell=document.getElementById("notchShell"),handle=document.getElementById("notchHandle"),panel=document.getElementById("notchPanel"),close=document.getElementById("notchClose"),label=document.getElementById("notchLabel"),dock=document.getElementById("notchDock");
 if(!shell||!handle||!panel||!close||!dock)return;
 function setOpen(open){shell.classList.toggle("open",open);handle.setAttribute("aria-expanded",String(open));panel.hidden=!open;if(open)close.focus();else handle.focus();}
 handle.addEventListener("click",()=>setOpen(handle.getAttribute("aria-expanded")!=="true"));
 close.addEventListener("click",()=>setOpen(false));
 panel.querySelectorAll("[data-notch-target]").forEach(button=>button.addEventListener("click",()=>{const id=button.dataset.notchTarget,target=document.getElementById(id);if(!target)return;label.textContent=button.querySelector("b")?.textContent||"Quick actions";setOpen(false);target.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});}));
 document.addEventListener("keydown",event=>{if(event.key==="Escape"&&handle.getAttribute("aria-expanded")==="true")setOpen(false)});
 document.addEventListener("pointerdown",event=>{if(handle.getAttribute("aria-expanded")==="true"&&!dock.contains(event.target))setOpen(false)});
})();


/* Shared provider presets and short-lived Google Cloud OAuth session. */
(function(){
 const apiBase=(window.FORMA_CONFIG&&window.FORMA_CONFIG.apiBase)||"https://forma-resume-api.onrender.com";
 let sessionToken="";try{sessionToken=sessionStorage.getItem("formaGoogleAiSession")||""}catch(e){}
 let ready=Promise.resolve();
 const params=new URLSearchParams(location.search),code=params.get("ai_google_code");
 if(params.get("ai_google")==="error")window.FORMA_GOOGLE_OAUTH_ERROR="Google Cloud authorization was cancelled or rejected.";
 if(code){
  ready=fetch(apiBase+"/api/v1/ai/google/exchange",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code})})
   .then(r=>r.ok?r.json():r.json().then(x=>{throw Error(x.detail||"Google Cloud connection failed")}))
   .then(data=>{sessionToken=data.session_token;try{sessionStorage.setItem("formaGoogleAiSession",sessionToken)}catch(e){};history.replaceState(null,"",location.pathname+location.hash)})
   .catch(error=>{console.error("FORMA Google OAuth:",error);history.replaceState(null,"",location.pathname+location.hash);window.FORMA_GOOGLE_OAUTH_ERROR=error.message});
 }
 window.FORMA_AI_AUTH={
  ready,
  async startGoogle(pending){try{sessionStorage.setItem("formaGoogleAiPending",JSON.stringify(pending||{}))}catch(e){};try{const r=await fetch(apiBase+"/api/v1/ai/google/status"),d=await r.json();if(!r.ok||!d.configured){const message="Google Cloud OAuth is not configured on the FORMA backend yet. Add its OAuth client ID, secret, redirect URL and encryption key in Render.";window.FORMA_GOOGLE_OAUTH_ERROR=message;["chatModelStatus","modelConnectionStatus"].forEach(id=>{const el=document.getElementById(id);if(el)el.textContent=message});return}}catch(e){window.FORMA_GOOGLE_OAUTH_ERROR="FORMA backend is unavailable. Try again when it is online.";return}location.href=apiBase+"/api/v1/ai/google/authorize"},
  async accessToken(){await ready;if(!sessionToken)throw Error("Sign in with Google Cloud first.");const r=await fetch(apiBase+"/api/v1/ai/google/token",{headers:{Authorization:"Bearer "+sessionToken}});const d=await r.json();if(!r.ok)throw Error(d.detail||"Could not refresh Google Cloud access.");return d.access_token},
  connected(){return Boolean(sessionToken)}
 };
})();
/* Separate image/video model connections. API keys remain in tab memory only. */
(function(){
 const byId=id=>document.getElementById(id),connect=byId("connectModel"),generate=byId("generateMedia");
 if(!connect||!generate)return;
 let connectedByType={image:null,video:null},generatedWebpUrl=null;
 async function optimizeImageUrl(url){try{const response=await fetch(url,{mode:"cors"});if(!response.ok)return url;const source=await response.blob();if(source.type==="image/webp")return URL.createObjectURL(source);if(!source.type.startsWith("image/"))return url;const bitmap=await createImageBitmap(source),canvas=document.createElement("canvas");canvas.width=bitmap.width;canvas.height=bitmap.height;canvas.getContext("2d").drawImage(bitmap,0,0);bitmap.close();const converted=await new Promise(resolve=>canvas.toBlob(resolve,"image/webp",0.84));if(!converted)return url;return URL.createObjectURL(converted)}catch(error){return url}}
 const status=byId("modelConnectionStatus"),genStatus=byId("generationStatus"),list=byId("modelList"),output=byId("generatedMedia");
 const presets={openai:"https://api.openai.com/v1/images/generations",gemini:"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",custom:""};
 function updateEndpoint(){const p=byId("modelProvider").value,t=byId("modelType").value;byId("modelEndpoint").value=p==="openai"?(t==="image"?presets.openai:""):p==="gemini"?presets.gemini:presets.custom}
 byId("modelProvider")?.addEventListener("change",updateEndpoint);byId("modelType")?.addEventListener("change",updateEndpoint);updateEndpoint();
 byId("connectGoogleCloudMedia")?.addEventListener("click",()=>window.FORMA_AI_AUTH.startGoogle({type:"media"}));
 window.FORMA_AI_AUTH.ready.then(()=>{if(window.FORMA_AI_AUTH.connected())status.textContent="Google Cloud OAuth available for Vertex AI endpoints."});
 connect.addEventListener("click",()=>{
  const name=byId("modelName").value.trim(),model=byId("modelId").value.trim(),type=byId("modelType").value,endpoint=byId("modelEndpoint").value.trim(),key=byId("modelKey").value.trim(),provider=byId("modelProvider").value,auth=byId("modelAuthMethod").value;
  if(!name||!model||!endpoint){status.textContent="Enter a model name, model ID and endpoint.";return}
  if(auth==="api_key"&&!key){status.textContent="Enter the provider API key.";return}
  try{const u=new URL(endpoint.replace("{model}",encodeURIComponent(model)));if(u.protocol!=="https:"&&u.hostname!=="localhost")throw Error()}catch(e){status.textContent="Enter a valid HTTP(S) endpoint URL.";return}
  connectedByType[type]={name,model,type,endpoint:endpoint.replace("{model}",encodeURIComponent(model)),key,provider,auth};
  if(byId("modelKey"))byId("modelKey").value="";
  status.textContent=(type==="image"?"Image":"Video")+" model added for this tab: "+name;
  list.textContent=["image","video"].map(kind=>connectedByType[kind]?(kind.toUpperCase()+" · "+connectedByType[kind].name+" · "+connectedByType[kind].model):kind.toUpperCase()+" · Not connected").join("  |  ");
  generate.disabled=false;output.replaceChildren();genStatus.textContent=type.toUpperCase()+" model ready. Configure the other type separately.";
 });
 generate.addEventListener("click",async()=>{
  const model=connectedByType[byId("modelType").value];if(!model){genStatus.textContent="Connect a separate "+byId("modelType").value+" model first.";return}
  const prompt=byId("generationPrompt").value.trim();if(!prompt){genStatus.textContent="Enter a prompt first.";return}
  generate.disabled=true;genStatus.textContent="Sending request…";output.replaceChildren();
  try{
   const headers={"Content-Type":"application/json"};
   if(model.auth==="google_oauth")headers.Authorization="Bearer "+await window.FORMA_AI_AUTH.accessToken();
   else if(model.provider==="gemini")headers["x-goog-api-key"]=model.key;
   else headers.Authorization="Bearer "+model.key;
   const requestTemplate=byId("modelRequestTemplate").value.trim();let body;
   if(requestTemplate){try{body=JSON.parse(requestTemplate);const applyPlaceholders=value=>{if(Array.isArray(value))return value.map(applyPlaceholders);if(value&&typeof value==="object")return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,applyPlaceholders(v)]));if(value==="{{model}}")return model.model;if(value==="{{prompt}}")return prompt;if(typeof value==="string")return value.replaceAll("{{model}}",model.model).replaceAll("{{prompt}}",prompt);return value};body=applyPlaceholders(body)}catch(e){throw Error("Request JSON must be valid JSON. Use {{model}} and {{prompt}} placeholders.")}}
   else body=model.provider==="gemini"?{contents:[{parts:[{text:prompt}]}]}:model.type==="image"?{model:model.model,prompt,n:1,size:"1024x1024"}:{model:model.model,prompt};
   const response=await fetch(model.endpoint,{method:"POST",headers,body:JSON.stringify(body)}),raw=await response.text();let data;try{data=JSON.parse(raw)}catch(e){throw Error("Provider returned non-JSON (HTTP "+response.status+").")}
   if(!response.ok)throw Error(data.error?.message||data.message||("Provider request failed: HTTP "+response.status));
   const path=byId("modelResponsePath").value.trim();let candidate=path?path.replace(/\[(\d+)\]/g,".$1").split(".").reduce((v,k)=>v?.[k],data):data.data?.[0]?.url||data.video_url||data.output_url||data.url||data.output?.[0]||data.output;
   const inline=data.candidates?.[0]?.content?.parts?.find(part=>part.inlineData)?.inlineData;
   const b64=data.data?.[0]?.b64_json;let url=typeof candidate==="string"?candidate:"";if(inline?.data&&model.type==="image")url="data:"+(inline.mimeType||"image/png")+";base64,"+inline.data;else if(b64&&model.type==="image")url="data:image/png;base64,"+b64;
   if(!url)throw Error("Request succeeded but no media URL was found. Set the response URL path for this provider.");
   const media=document.createElement(model.type==="video"?"video":"img");media.controls=model.type==="video";media.alt=model.type==="image"?"Generated image":"Generated video";if(model.type==="video"){media.playsInline=true;media.preload="metadata";media.src=url}else{media.loading="lazy";media.decoding="async";media.fetchPriority="low";const optimized=await optimizeImageUrl(url);if(generatedWebpUrl)URL.revokeObjectURL(generatedWebpUrl);generatedWebpUrl=optimized.startsWith("blob:")?optimized:null;media.src=optimized}output.replaceChildren(media);genStatus.textContent=model.type==="image"&&generatedWebpUrl?"Generated image optimized as WebP.":"Generation response received.";
  }catch(error){genStatus.textContent=error.message+" Check provider access, endpoint, model and request format."}
  finally{generate.disabled=false}
 });
})();


/* Editorial motion, section reveal, reading progress and mobile navigation */
(function(){
 const bar=document.getElementById("scrollProgressBar");
 const update=()=>{if(!bar)return;const max=document.documentElement.scrollHeight-innerHeight;bar.style.width=(max>0?scrollY/max*100:0)+"%";};
 addEventListener("scroll",update,{passive:true});addEventListener("resize",update);update();
 const targets=[...document.querySelectorAll("main section, .intro-ribbon, .hero-copy, .hero-art, .site-footer")];
 targets.forEach((node,i)=>{if(!node.hasAttribute("data-reveal"))node.setAttribute("data-reveal","");node.style.transitionDelay=(i%3)*90+"ms"});
 document.documentElement.classList.add("reveal-ready");
 if("IntersectionObserver"in window){const io=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add("is-visible");io.unobserve(entry.target)}}),{threshold:.08,rootMargin:"0px 0px -35px 0px"});targets.forEach(node=>io.observe(node));}else targets.forEach(node=>node.classList.add("is-visible"));
 const menu=document.getElementById("mobileMenu"),header=document.querySelector(".site-header");
 menu?.addEventListener("click",()=>{const open=header.classList.toggle("nav-open");menu.setAttribute("aria-expanded",String(open));menu.textContent=open?"×":"☰"});
 header?.querySelectorAll("nav a").forEach(a=>a.addEventListener("click",()=>{header.classList.remove("nav-open");menu?.setAttribute("aria-expanded","false");if(menu)menu.textContent="☰"}));
 const navLinks=[...document.querySelectorAll(".site-header nav a")],sections=navLinks.map(a=>document.querySelector(a.getAttribute("href"))).filter(Boolean);
 if("IntersectionObserver"in window){const active=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){navLinks.forEach(a=>a.classList.toggle("active",a.getAttribute("href")==="#"+e.target.id))}}),{rootMargin:"-35% 0px -55% 0px"});sections.forEach(s=>active.observe(s))}
})();


/* Global country, employer and industry-aware resume matching */
(function(){
 const region=el("resumeCountry"),sector=el("resumeSector"),company=el("targetCompany"),role=el("targetRole");
 const name=el("recommendedTemplate"),reason=el("recommendationReason"),meta=el("recommendationMeta"),apply=el("applyRecommendation"),select=el("template");
 if(!region||!sector||!name||!apply||!select)return;
 const countries=[{"country":"India","key":"India","family":"india","paper":"A4","photo":"Photo usually only if requested","length":"1–2 pages; longer for academic/public-sector","notes":"Indian English; include qualifications, experience and relevant certificates."},{"country":"United States","key":"United States","family":"us","paper":"Letter","photo":"Generally no photo","length":"Often 1 page early-career; 2 pages experienced","notes":"Achievement-led resume; omit date of birth and marital status."},{"country":"United Kingdom","key":"United Kingdom","family":"uk","paper":"A4","photo":"Generally no photo","length":"Commonly up to 2 pages","notes":"UK CV with profile, employment, education and relevant skills."},{"country":"Canada","key":"Canada","family":"canada","paper":"Letter","photo":"Generally no photo","length":"Usually 1–2 pages","notes":"Achievement-led resume; academic CV is a separate longer format."},{"country":"Australia","key":"Australia","family":"australia","paper":"A4","photo":"Generally no photo","length":"Often 2–3 pages depending on experience","notes":"Australian English; relevant achievements and role-specific skills."},{"country":"New Zealand","key":"New Zealand","family":"nz","paper":"A4","photo":"Generally no photo","length":"Often 2–3 pages depending on role","notes":"Concise achievement-led CV; follow employer instructions."},{"country":"Germany","key":"Germany","family":"eu-photo","paper":"A4","photo":"Photo optional; norms vary","length":"Usually 1–2 pages","notes":"German Lebenslauf; clear chronology, qualifications and language skills."},{"country":"France","key":"France","family":"eu","paper":"A4","photo":"Photo optional; not required","length":"Usually 1–2 pages","notes":"French CV; adapt language and personal details to vacancy."},{"country":"Italy","key":"Italy","family":"eu","paper":"A4","photo":"Photo optional","length":"Usually 1–2 pages","notes":"Europass may be accepted in some contexts but is not universal."},{"country":"Spain","key":"Spain","family":"eu","paper":"A4","photo":"Photo optional; varies","length":"Usually 1–2 pages","notes":"Spanish CV; tailor language, qualifications and experience."},{"country":"Netherlands","key":"Netherlands","family":"eu","paper":"A4","photo":"Photo optional","length":"Usually 1–2 pages","notes":"Concise profile, work history and skills."},{"country":"Switzerland","key":"Switzerland","family":"eu-photo","paper":"A4","photo":"Photo may be common but not universal","length":"Usually 1–2 pages","notes":"Match canton, employer language and role."},{"country":"Austria","key":"Austria","family":"eu-photo","paper":"A4","photo":"Photo may be common; check employer","length":"Usually 1–2 pages","notes":"German-language Lebenslauf; follow employer instructions."},{"country":"Belgium","key":"Belgium","family":"eu","paper":"A4","photo":"Optional; varies","length":"Usually 1–2 pages","notes":"Choose language and spelling for region and vacancy."},{"country":"Ireland","key":"Ireland","family":"uk","paper":"A4","photo":"Generally no photo","length":"Usually 1–2 pages","notes":"UK-style CV; concise employment and education history."},{"country":"Sweden","key":"Sweden","family":"eu","paper":"A4","photo":"Generally optional","length":"Usually 1–2 pages","notes":"Skills and experience first; adapt to vacancy language."},{"country":"Norway","key":"Norway","family":"eu","paper":"A4","photo":"Generally optional","length":"Usually 1–2 pages","notes":"Clear chronological CV; relevant certifications and languages."},{"country":"Denmark","key":"Denmark","family":"eu","paper":"A4","photo":"Generally optional","length":"Usually 1–2 pages","notes":"Concise, targeted CV; follow employer's language."},{"country":"Finland","key":"Finland","family":"eu","paper":"A4","photo":"Generally optional","length":"Usually 1–2 pages","notes":"Clear skills, education and work history."},{"country":"Poland","key":"Poland","family":"eu","paper":"A4","photo":"Photo optional; not universal","length":"Usually 1–2 pages","notes":"Data-processing consent only if specifically required; use employer wording."},{"country":"Portugal","key":"Portugal","family":"eu","paper":"A4","photo":"Photo optional","length":"Usually 1–2 pages","notes":"Portuguese or English as requested; Europass optional."},{"country":"Greece","key":"Greece","family":"eu","paper":"A4","photo":"Optional","length":"Usually 1–2 pages","notes":"Clear chronological sections; follow employer instructions."},{"country":"Czechia","key":"Czechia","family":"eu","paper":"A4","photo":"Optional","length":"Usually 1–2 pages","notes":"Czech or English according to vacancy."},{"country":"Romania","key":"Romania","family":"eu","paper":"A4","photo":"Optional","length":"Usually 1–2 pages","notes":"Europass may be used in some contexts; not universal."},{"country":"Hungary","key":"Hungary","family":"eu","paper":"A4","photo":"Optional; varies","length":"Usually 1–2 pages","notes":"Hungarian or English CV tailored to employer."},{"country":"Turkey","key":"Turkey","family":"eu-photo","paper":"A4","photo":"Photo may be used; check vacancy","length":"Usually 1–2 pages","notes":"Turkish or English according to employer."},{"country":"United Arab Emirates","key":"United Arab Emirates","family":"gcc","paper":"A4","photo":"Employer-dependent","length":"Usually 1–3 pages","notes":"International CV; location, notice period and work authorisation only if relevant."},{"country":"Saudi Arabia","key":"Saudi Arabia","family":"gcc","paper":"A4","photo":"Employer-dependent","length":"Usually 1–3 pages","notes":"Highlight credentials, experience, licences and relevant mobility."},{"country":"Qatar","key":"Qatar","family":"gcc","paper":"A4","photo":"Employer-dependent","length":"Usually 1–3 pages","notes":"International CV tailored to sector and employer."},{"country":"Kuwait","key":"Kuwait","family":"gcc","paper":"A4","photo":"Employer-dependent","length":"Usually 1–3 pages","notes":"Clear qualifications and experience; personal details only if requested."},{"country":"Bahrain","key":"Bahrain","family":"gcc","paper":"A4","photo":"Employer-dependent","length":"Usually 1–3 pages","notes":"International CV; vacancy-specific requirements."},{"country":"Oman","key":"Oman","family":"gcc","paper":"A4","photo":"Employer-dependent","length":"Usually 1–3 pages","notes":"Highlight relevant certifications and work eligibility where requested."},{"country":"South Africa","key":"South Africa","family":"international","paper":"A4","photo":"Generally no photo","length":"Usually 2–3 pages","notes":"Achievement-led CV; relevant professional registration."},{"country":"Nigeria","key":"Nigeria","family":"international","paper":"A4","photo":"Employer-dependent","length":"Usually 1–3 pages","notes":"Clear qualifications and experience; avoid unnecessary personal data."},{"country":"Kenya","key":"Kenya","family":"international","paper":"A4","photo":"Employer-dependent","length":"Usually 1–3 pages","notes":"Relevant achievements, education and professional memberships."},{"country":"Egypt","key":"Egypt","family":"gcc","paper":"A4","photo":"Employer-dependent","length":"Usually 1–3 pages","notes":"Arabic or English according to employer."},{"country":"Singapore","key":"Singapore","family":"singapore","paper":"A4","photo":"Generally no photo unless requested","length":"Usually 1–2 pages","notes":"Concise achievement-led resume; work eligibility when relevant."},{"country":"Malaysia","key":"Malaysia","family":"singapore","paper":"A4","photo":"Employer-dependent","length":"Usually 1–2 pages","notes":"English or Malay as requested; photo employer-dependent."},{"country":"Indonesia","key":"Indonesia","family":"asia","paper":"A4","photo":"Photo may be requested by some employers","length":"Usually 1–2 pages","notes":"Follow employer language and application format."},{"country":"Philippines","key":"Philippines","family":"asia","paper":"A4","photo":"Photo optional; employer-dependent","length":"Usually 1–2 pages","notes":"Concise resume; licences and relevant credentials."},{"country":"Thailand","key":"Thailand","family":"asia","paper":"A4","photo":"Photo may be requested in some sectors","length":"Usually 1–2 pages","notes":"Thai or English as requested; personal details only as required."},{"country":"Vietnam","key":"Vietnam","family":"asia","paper":"A4","photo":"Photo may be requested by some employers","length":"Usually 1–2 pages","notes":"Vietnamese or English according to role."},{"country":"Japan","key":"Japan","family":"japan","paper":"A4","photo":"Photo commonly used on prescribed rirekisho","length":"Prescribed rirekisho + separate work-history document","notes":"Many employers request 履歴書 and 職務経歴書; use employer form."},{"country":"South Korea","key":"South Korea","family":"asia","paper":"A4","photo":"Photo sometimes requested; employer-dependent","length":"Usually 1–2 pages","notes":"Korean or English according to vacancy; follow employer rules."},{"country":"China","key":"China","family":"asia","paper":"A4","photo":"Photo often appears but requirements vary","length":"Usually 1–2 pages","notes":"Chinese or English according to employer; adapt personal details."},{"country":"Hong Kong","key":"Hong Kong","family":"asia","paper":"A4","photo":"Usually optional","length":"Usually 1–2 pages","notes":"English or Chinese according to employer."},{"country":"Taiwan","key":"Taiwan","family":"asia","paper":"A4","photo":"Photo often appears on local forms; check employer","length":"Usually 1–2 pages plus autobiography if requested","notes":"May request 履歷 and short autobiography; follow employer form."},{"country":"Brazil","key":"Brazil","family":"international","paper":"A4","photo":"Generally omit unless requested","length":"Usually 1–2 pages","notes":"Portuguese typical for local roles; relevant personal data only."},{"country":"Mexico","key":"Mexico","family":"international","paper":"Letter","photo":"Photo optional; employer-dependent","length":"Usually 1–2 pages","notes":"Spanish CV; local spelling and employer-specific requirements."},{"country":"Argentina","key":"Argentina","family":"international","paper":"A4","photo":"Photo optional; varies","length":"Usually 1–2 pages","notes":"Spanish CV; personal details are not automatically mandatory."},{"country":"Chile","key":"Chile","family":"international","paper":"Letter","photo":"Photo optional; varies","length":"Usually 1–2 pages","notes":"Spanish CV; role-relevant qualifications and outcomes."},{"country":"Colombia","key":"Colombia","family":"international","paper":"Letter","photo":"Employer-dependent","length":"Usually 1–2 pages","notes":"Spanish CV; follow application and privacy expectations."},{"country":"Israel","key":"Israel","family":"international","paper":"A4","photo":"Generally no photo unless requested","length":"Usually 1–2 pages","notes":"English or Hebrew CV; relevant service experience only if appropriate."}];
 const allCountryNames=["Afghanistan","Albania","Algeria","Andorra","Angola","Antigua and Barbuda","Armenia","Azerbaijan","Bahamas","Bangladesh","Barbados","Belarus","Belize","Benin","Bhutan","Bolivia","Bosnia and Herzegovina","Botswana","Brunei","Bulgaria","Burkina Faso","Burundi","Cabo Verde","Cambodia","Cameroon","Comoros","Côte d'Ivoire","Central African Republic","Chad","Congo (Republic of the Congo)","Costa Rica","Croatia","Cuba","Cyprus","Democratic Republic of the Congo","Djibouti","Dominica","Dominican Republic","Ecuador","El Salvador","Equatorial Guinea","Eritrea","Estonia","Eswatini","Ethiopia","Fiji","Gabon","Gambia","Georgia","Ghana","Grenada","Guatemala","Guinea","Guinea-Bissau","Guyana","Haiti","Honduras","Iceland","Iran","Iraq","Jamaica","Jordan","Kazakhstan","Kiribati","Kyrgyzstan","Laos","Latvia","Lebanon","Lesotho","Liberia","Libya","Liechtenstein","Lithuania","Luxembourg","Madagascar","Malawi","Maldives","Mali","Malta","Marshall Islands","Mauritania","Mauritius","Micronesia","Moldova","Monaco","Mongolia","Montenegro","Morocco","Mozambique","Myanmar","Namibia","Nauru","Nepal","Pakistan","Nicaragua","Niger","North Korea","North Macedonia","Palau","Panama","Papua New Guinea","Paraguay","Peru","Russia","Rwanda","Saint Kitts and Nevis","Saint Lucia","Saint Vincent and the Grenadines","Samoa","San Marino","Sao Tome and Principe","Senegal","Serbia","Seychelles","Sierra Leone","Slovakia","Slovenia","Solomon Islands","Somalia","South Sudan","Sri Lanka","Sudan","Suriname","Syria","Tajikistan","Tanzania","Timor-Leste","Togo","Tonga","Trinidad and Tobago","Tunisia","Turkmenistan","Tuvalu","Uganda","Ukraine","Uruguay","Uzbekistan","Vanuatu","Vatican City","Venezuela","Yemen","Zambia","Zimbabwe","Palestine"];
 const familyGroups={eu:new Set(["Albania","Andorra","Belarus","Bosnia and Herzegovina","Bulgaria","Croatia","Cyprus","Estonia","Iceland","Latvia","Liechtenstein","Lithuania","Luxembourg","Malta","Moldova","Monaco","Montenegro","North Macedonia","Russia","San Marino","Serbia","Slovakia","Slovenia","Ukraine","Vatican City"]),asia:new Set(["Afghanistan","Armenia","Azerbaijan","Bangladesh","Bhutan","Brunei","Cambodia","Georgia","Iran","Kazakhstan","Kyrgyzstan","Laos","Maldives","Mongolia","Myanmar","Nepal","Pakistan","North Korea","Pakistan","Sri Lanka","Tajikistan","Timor-Leste","Turkmenistan","Uzbekistan"]),gcc:new Set(["Algeria","Bahrain","Egypt","Iraq","Jordan","Kuwait","Lebanon","Libya","Morocco","Oman","Palestine","Qatar","Saudi Arabia","Sudan","Syria","Tunisia","United Arab Emirates","Yemen"]),africa:new Set(["Angola","Benin","Botswana","Burkina Faso","Burundi","Cabo Verde","Cameroon","Comoros","Côte d'Ivoire","Central African Republic","Chad","Congo (Republic of the Congo)","Democratic Republic of the Congo","Djibouti","Equatorial Guinea","Eritrea","Eswatini","Ethiopia","Gabon","Gambia","Ghana","Guinea","Guinea-Bissau","Kenya","Lesotho","Liberia","Madagascar","Malawi","Mali","Mauritania","Mauritius","Mozambique","Namibia","Niger","Nigeria","Rwanda","Sao Tome and Principe","Senegal","Seychelles","Sierra Leone","Somalia","South Sudan","Tanzania","Togo","Uganda","Zambia","Zimbabwe"]),americas:new Set(["Antigua and Barbuda","Bahamas","Barbados","Belize","Bolivia","Brazil","Costa Rica","Cuba","Dominica","Dominican Republic","Ecuador","El Salvador","Grenada","Guatemala","Guyana","Haiti","Honduras","Jamaica","Mexico","Nicaragua","Panama","Paraguay","Peru","Saint Kitts and Nevis","Saint Lucia","Saint Vincent and the Grenadines","Suriname","Trinidad and Tobago","Uruguay","Venezuela"]),oceania:new Set(["Fiji","Kiribati","Marshall Islands","Micronesia","Nauru","Palau","Papua New Guinea","Samoa","Solomon Islands","Tonga","Tuvalu","Vanuatu"])};
 const knownCountries=new Set(countries.map(c=>c.country));
 allCountryNames.forEach(country=>{if(knownCountries.has(country))return;const family=familyGroups.eu.has(country)?"eu":familyGroups.gcc.has(country)?"gcc":familyGroups.asia.has(country)?"asia":familyGroups.africa.has(country)?"africa":familyGroups.americas.has(country)?"americas":familyGroups.oceania.has(country)?"oceania":"international";countries.push({country,key:country,family,paper:["United States","Canada","Mexico"].includes(country)?"Letter":"A4",photo:"Follow the employer's instructions; a photo is not universally required",length:"Role-, seniority- and sector-dependent",notes:"Use the vacancy language and the employer's current application instructions. There is no single mandatory national CV format.",template:country+" CV"});});
 const sectors={
 general:["ATS Clean","Lead with relevant experience, measurable outcomes and clear standard headings."],
 technology:["Technology CV","Highlight technical stack, shipped products, architecture, scale, security and measurable engineering impact."],
 finance:["Finance CV","Prioritise qualifications, financial systems, risk, audit, controls and quantified commercial outcomes."],
 consulting:["Consulting CV","Use concise impact-first bullets showing structured problem solving, leadership and client outcomes."],
 academic:["Academic CV","Prioritise research, publications, teaching, grants, conferences, supervision and academic service."],
 government:["Government CV","Follow the exact official vacancy format; include eligibility, exam, grade/pay and declarations only where requested."],
 healthcare:["Healthcare CV","Highlight registration, licences, clinical competencies, placements, continuing education and patient-safety experience."],
 creative:["Creative Portfolio","Pair a concise, readable resume with a curated portfolio; keep essential text selectable."],
 sales:["Modern","Show verified revenue, quota attainment, pipeline, conversion, retention and account growth."],
 engineering:["Technology CV","Highlight engineering tools, standards, design, safety, manufacturing, projects and delivery outcomes."],
 law:["Legal CV","Prioritise bar admission, jurisdiction, practice areas, case experience, drafting and legal research."],
 education:["Education CV","Highlight teaching philosophy, grade/subject range, curriculum design, assessment, safeguarding and outcomes."],
 hr:["HR CV","Show talent acquisition, workforce planning, employee relations, HRIS, policy and measurable people outcomes."],
 operations:["Operations CV","Prioritise process improvement, service levels, cost, quality, procurement and team leadership."],
 product:["Product CV","Show product strategy, discovery, roadmaps, launches, adoption and measurable user/business outcomes."],
 cybersecurity:["Cybersecurity CV","Highlight security domains, certifications, incident response, risk controls and tools."],
 data:["Data CV","Show analytical methods, tools, data products, experimentation and measurable impact."],
 science:["Scientific CV","Highlight laboratory methods, instrumentation, protocols, publications and quality systems."],
 hospitality:["Hospitality CV","Emphasise guest experience, service standards, operations, languages and team leadership."],
 construction:["Construction CV","Highlight project scale, budgets, safety credentials, contracts, delivery and technical standards."],
 aviation:["Aviation CV","Prioritise licences, ratings, flight/technical experience, safety training and regulatory compliance."],
 nonprofit:["Development Sector CV","Show programme delivery, grants, monitoring and evaluation, partnerships and community impact."],
 media:["Media CV","Highlight editorial work, published portfolio, audience growth, production tools and communication outcomes."],
 architecture:["Architecture CV","Pair concise experience with a selected project portfolio; show software, codes, project stages and built work."],
 research:["Research & Policy CV","Prioritise methods, policy outputs, publications, stakeholder work, grants and evidence impact."],
 student:["Graduate Resume","Lead with education, projects, internships, skills, relevant coursework and verified achievements."],
 military:["Defence / Service CV","Translate service experience into civilian-readable skills; include clearances only when permitted and relevant."]
 };
 const templates={india:"India Professional CV",us:"US Resume",uk:"UK CV",canada:"Canada Resume",australia:"Australia CV",nz:"New Zealand CV",eu:"European CV","eu-photo":"European CV (photo optional)",gcc:"GCC International CV",international:"International CV",africa:"Africa CV",americas:"Americas CV",oceania:"Oceania CV",singapore:"Singapore CV",asia:"Asia-Pacific CV",japan:"Japan Rirekisho"};
 function slug(s){return s.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}
 function ensureOption(value,label,family){let o=[...select.options].find(x=>x.value===value);if(!o){o=document.createElement("option");o.value=value;o.textContent=label;select.append(o)}o.dataset.family=family;return o}
 countries.forEach(c=>{ensureOption("country-"+slug(c.key),c.country+" — "+(c.template||templates[c.family]||"International CV"),c.family);if(![...region.options].some(o=>o.value===c.key)){const option=document.createElement("option");option.value=c.key;option.textContent=c.country;region.append(option)}});
 const designLibrary=[
{id:"classic",name:"Classic Chronological",sectors:["general","government","operations","hr","sales"]},
{id:"ats",name:"ATS Standard",sectors:["general","technology","finance","consulting","engineering","data","cybersecurity","sales","operations"]},
{id:"modern",name:"Modern Professional",sectors:["general","technology","product","hr","education","hospitality"]},
{id:"executive",name:"Executive Profile",sectors:["general","finance","consulting","government","operations","nonprofit"]},
{id:"minimal",name:"Minimal Clean",sectors:["general","student","technology","education","creative"]},
{id:"split",name:"Two-Column Professional",sectors:["general","technology","finance","hr","sales","student"]},
{id:"editorial",name:"Editorial CV",sectors:["general","academic","research","law","education","science"]},
{id:"portfolio",name:"Portfolio-led Resume",sectors:["general","creative","media","architecture","product"]},
{id:"timeline",name:"Career Timeline",sectors:["general","operations","engineering","construction","nonprofit"]},
{id:"sidebar",name:"Sidebar Profile",sectors:["general","hr","healthcare","hospitality","sales"]},
{id:"banner",name:"Profile Banner",sectors:["general","hospitality","sales","nonprofit","education"]},
{id:"compact",name:"Compact One-Page",sectors:["general","student","technology","finance","sales"]},
{id:"academic",name:"Academic Dossier",sectors:["general","academic","research","science","education"]},
{id:"federal",name:"Public Service Format",sectors:["general","government","military","law"]},
{id:"technical",name:"Technical Skills Matrix",sectors:["general","technology","engineering","cybersecurity","aviation"]},
{id:"clinical",name:"Clinical Credentials",sectors:["general","healthcare","science"]},
{id:"finance",name:"Finance Executive",sectors:["general","finance","consulting"]},
{id:"creative",name:"Creative Studio",sectors:["general","creative","media","architecture"]},
{id:"monogram",name:"Monogram Header",sectors:["general","finance","law","consulting"]},
{id:"horizon",name:"Horizon Header",sectors:["general","sales","education","hospitality"]},
{id:"journal",name:"Research Journal",sectors:["general","academic","research","science","law"]},
{id:"grid",name:"Structured Grid",sectors:["general","data","technology","finance","engineering"]},
{id:"bold",name:"Bold Contemporary",sectors:["general","creative","media","sales","product"]},
{id:"rirekisho",name:"Japan Rirekisho-inspired",sectors:["general","technology","finance","engineering","healthcare","student"]}
];
const countryDesign={india:"classic",us:"ats",uk:"editorial",canada:"modern",australia:"executive",nz:"minimal",eu:"timeline","eu-photo":"sidebar",gcc:"banner",singapore:"modern",asia:"sidebar",japan:"rirekisho",international:"classic",africa:"executive",americas:"ats",oceania:"modern"};
const industryDesign={technology:"technical",finance:"finance",consulting:"executive",academic:"academic",government:"federal",healthcare:"clinical",creative:"creative",sales:"horizon",engineering:"technical",law:"editorial",education:"academic",hr:"sidebar",operations:"timeline",product:"portfolio",cybersecurity:"technical",data:"grid",science:"journal",hospitality:"banner",construction:"timeline",aviation:"technical",nonprofit:"executive",media:"portfolio",architecture:"creative",research:"journal",student:"minimal",military:"federal"};
function countryFormat(c){if(c.family==="japan")return "Japan Rirekisho / Work History";if(c.family==="us")return "US Resume";if(c.family==="uk")return "UK CV";if(c.family==="india")return "India Professional Resume";if(c.family==="eu"||c.family==="eu-photo")return c.country+" CV";if(c.family==="gcc")return c.country+" International CV";return c.country+" Resume / CV"}
function update(){
 const c=countries.find(x=>x.key===region.value)||{country:"Global / Remote",key:"global",family:"international",paper:"A4",photo:"Generally no photo",length:"Adapt to vacancy"};
 const sectorInfo=sectors[sector.value]||sectors.general,sectorTemplate=sectorInfo[0],why=sectorInfo[1];
 const relevant=designLibrary.filter(d=>d.sectors.includes(sector.value));
 const preferred=sector.value==="general"?(countryDesign[c.family]||"classic"):(industryDesign[sector.value]||countryDesign[c.family]||"classic");
 const chosen=(c.family==="japan"?"rirekisho":preferred);
 select.replaceChildren();
 const group=document.createElement("optgroup");group.label=countryFormat(c)+" · "+sector.options[sector.selectedIndex].textContent;
 relevant.forEach(d=>{const o=document.createElement("option");o.value="market-"+slug(c.key)+"-"+slug(sector.value)+"-"+d.id;o.textContent=d.name;o.dataset.family=c.family;o.dataset.industry=sector.value==="general"?"":sector.value;o.dataset.paper=c.paper;o.dataset.design=d.id;o.dataset.marketGenerated="true";group.append(o)});
 select.append(group);
 const actual=relevant.find(d=>d.id===chosen)||relevant[0]||designLibrary[0],value="market-"+slug(c.key)+"-"+slug(sector.value)+"-"+actual.id;
 name.textContent=countryFormat(c)+" · "+sectorTemplate+" · "+actual.name;
 reason.textContent=(company.value.trim()?"For "+company.value.trim()+": ":"")+why+(role.value.trim()?" Target role: "+role.value.trim()+".":"");
 meta.textContent="Country: "+c.country+" · Format: "+countryFormat(c)+" · Paper: "+c.paper+" · Photo: "+c.photo+" · Length: "+c.length+" · "+relevant.length+" sector-relevant designs";
 apply.dataset.template=name.textContent;apply.dataset.countryValue=value;apply.dataset.family=c.family;apply.dataset.industry=sector.value==="general"?"":sector.value;apply.dataset.paper=c.paper;apply.dataset.design=actual.id;
 select.value=value;select.dispatchEvent(new Event("change",{bubbles:true}));
}
 [region,sector].forEach(x=>x.addEventListener("change",update));
 const updateDebounced=debounce(update,220);[company,role].forEach(x=>x.addEventListener("input",updateDebounced));
 apply.addEventListener("click",()=>{
  const family=apply.dataset.family||"international";
  const value=apply.dataset.countryValue;
  let option=[...select.options].find(o=>o.value===value);
  if(!option)option=ensureOption(value,apply.dataset.template,family);
  option.textContent=region.options[region.selectedIndex]?.textContent+" · "+apply.dataset.template;
  option.dataset.family=family;option.dataset.industry=apply.dataset.industry||"";option.dataset.paper=apply.dataset.paper||"A4";option.dataset.design=apply.dataset.design||"classic";select.value=value;select.dispatchEvent(new Event("change",{bubbles:true}));
  el("preview")?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"center"});
 });
 update();
})();

/* AI chat workspace: OpenAI-compatible endpoint, streaming responses, tab-memory credentials. */
(function(){
 const $=id=>document.getElementById(id);
 const messagesEl=$("chatMessages"),promptEl=$("chatPrompt"),send=$("sendChat"),stop=$("stopChat"),panel=$("chatModelPanel");
 if(!messagesEl||!promptEl||!send||!panel)return;
 let model=null,history=[],controller=null,busy=false,conversations=[],activeConversationId=null;
 const HISTORY_KEY="forma-chat-history-v1";
 try{const saved=JSON.parse(localStorage.getItem(HISTORY_KEY)||"[]");if(Array.isArray(saved))conversations=saved.filter(c=>c&&typeof c.id==="string"&&typeof c.title==="string"&&Array.isArray(c.messages)).slice(-40)}catch(e){conversations=[]}
 function persistConversations(){try{localStorage.setItem(HISTORY_KEY,JSON.stringify(conversations.slice(-40)))}catch(e){try{localStorage.setItem(HISTORY_KEY,JSON.stringify(conversations.slice(-10)))}catch(ignore){}}}
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function format(text){let safe=esc(text);safe=safe.replace(/```([\w-]*)\n?([\s\S]*?)```/g,(_,lang,code)=>'<pre><code>'+code+'</code></pre>');safe=safe.replace(/\*\*(.*?)\*\*/g,"<strong>$1</strong>").replace(/`([^\`]+)`/g,"<code>$1</code>");safe=safe.replace(/^### (.*)$/gm,"<h4>$1</h4>").replace(/^## (.*)$/gm,"<h3>$1</h3>").replace(/^# (.*)$/gm,"<h2>$1</h2>").replace(/^\s*[-*] (.*)$/gm,"<li>$1</li>").replace(/(?:<li>.*?<\/li>\n?)+/gs,m=>"<ul>"+m+"</ul>").replace(/\n/g,"<br>");return safe}
 function scrollBottom(){messagesEl.scrollTop=messagesEl.scrollHeight}
 function addMessage(role,content){const welcome=messagesEl.querySelector(".chat-welcome");welcome?.remove();const node=document.createElement("article");node.className="chat-message "+(role==="user"?"from-user":"from-ai");const avatar=document.createElement("div");avatar.className="message-avatar";avatar.textContent=role==="user"?"Y":"✳";const body=document.createElement("div");body.className="message-body";const label=document.createElement("div");label.className="message-label";label.textContent=role==="user"?"You":(model?.name||"AI assistant");const text=document.createElement("div");text.className="message-content";text.innerHTML=format(content);body.append(label,text);node.append(avatar,body);messagesEl.append(node);scrollBottom();return text}
 function setBusy(v){busy=v;send.disabled=v||!model;stop.hidden=!v;send.textContent=v?"…":"↑"}
 function renderHistoryList(){const list=$("chatHistoryList");if(!list)return;list.replaceChildren();[...conversations].reverse().forEach(c=>{const b=document.createElement("button");b.type="button";b.className="history-item"+(c.id===activeConversationId?" active":"");b.textContent="✧ "+c.title;b.addEventListener("click",()=>loadConversation(c.id));list.append(b)})}
 function saveActiveConversation(){if(!activeConversationId||!history.length)return;const first=history.find(m=>m.role==="user")?.content||"New conversation";const item=conversations.find(c=>c.id===activeConversationId);if(item){item.messages=history.map(m=>({...m}));item.title=first.slice(0,30)+(first.length>30?"…":"")}else conversations.push({id:activeConversationId,title:first.slice(0,30),messages:history.map(m=>({...m}))});conversations=conversations.slice(-40);persistConversations();renderHistoryList()}
 function loadConversation(id){saveActiveConversation();const c=conversations.find(x=>x.id===id);if(!c)return;activeConversationId=id;history=c.messages.map(m=>({...m}));messagesEl.replaceChildren();history.forEach(m=>addMessage(m.role,m.content));renderHistoryList()}
 function newConversation(){saveActiveConversation();history=[];activeConversationId=null;messagesEl.replaceChildren();const w=document.createElement("div");w.className="chat-welcome";w.innerHTML='<div class="chat-welcome-mark">✳</div><h3>What would you like to work on?</h3><p>Ask a question, explore an idea, or get help with your resume and career documents.</p><div class="chat-suggestions"><button type="button" data-chat-prompt="Review my resume and suggest improvements.">Improve my resume</button><button type="button" data-chat-prompt="Help me prepare for a technical interview.">Prepare for an interview</button><button type="button" data-chat-prompt="Write a tailored cover letter for a job application.">Draft a cover letter</button></div>';messagesEl.append(w);renderHistoryList()}
 function setModelStatus(text){$("chatModelStatus").textContent=text}
 const chatPresets={
  openai:{name:"OpenAI",id:"gpt-4o-mini",endpoint:"https://api.openai.com/v1/chat/completions"},
  gemini:{name:"Google Gemini",id:"gemini-2.5-flash",endpoint:"https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"},
  anthropic:{name:"Anthropic Claude",id:"claude-3-7-sonnet-latest",endpoint:"https://api.anthropic.com/v1/messages"},
  openrouter:{name:"OpenRouter",id:"openai/gpt-4o-mini",endpoint:"https://openrouter.ai/api/v1/chat/completions"},
  deepseek:{name:"DeepSeek",id:"deepseek-chat",endpoint:"https://api.deepseek.com/chat/completions"},
  groq:{name:"Groq",id:"llama-3.3-70b-versatile",endpoint:"https://api.groq.com/openai/v1/chat/completions"},
  mistral:{name:"Mistral",id:"mistral-small-latest",endpoint:"https://api.mistral.ai/v1/chat/completions"},
  custom:{name:"Custom model",id:"",endpoint:""}
 };
 function applyChatPreset(){const p=$("chatModelProvider").value;if(p==="google-cloud"){$("chatModelAuthMethod").value="google_oauth";$("chatModelEndpoint").value="";$("chatModelName").value="Google Cloud Vertex AI";$("chatModelId").placeholder="e.g. google/gemini-2.5-flash";return}const x=chatPresets[p];if(x){$("chatModelName").value=x.name;$("chatModelId").value=x.id;$("chatModelEndpoint").value=x.endpoint;$("chatModelAuthMethod").value="api_key"}}
 applyChatPreset();
 $("chatModelProvider")?.addEventListener("change",applyChatPreset);
 $("chatModelAuthMethod")?.addEventListener("change",()=>{if($("chatModelAuthMethod").value==="google_oauth"){$("chatModelProvider").value="google-cloud";applyChatPreset()}});
 async function connectModel(){
  const provider=$("chatModelProvider").value,auth=$("chatModelAuthMethod").value,name=$("chatModelName").value.trim(),id=$("chatModelId").value.trim(),key=$("chatModelKey").value.trim();
  let endpoint=$("chatModelEndpoint").value.trim();
  if(provider==="google-cloud"||auth==="google_oauth"){
   const project=$("chatGoogleProject").value.trim(),location=$("chatGoogleLocation").value.trim()||"global";
   if(!project||!id){setModelStatus("Enter your Google Cloud project ID and Vertex AI model ID.");return}
   if(!window.FORMA_AI_AUTH.connected()){window.FORMA_AI_AUTH.startGoogle({type:"chat",name,id,project,location});return}
   const host=location==="global"?"aiplatform.googleapis.com":location+"-aiplatform.googleapis.com";
   endpoint="https://"+host+"/v1beta1/projects/"+encodeURIComponent(project)+"/locations/"+encodeURIComponent(location)+"/endpoints/openapi/chat/completions";
  }else if(!key){setModelStatus("Enter the API key from your provider account.");return}
  if(!name||!id||!endpoint){setModelStatus("Enter model name, model ID and endpoint.");return}
  try{const u=new URL(endpoint);if(u.protocol!=="https:"&&u.hostname!=="localhost")throw Error()}catch(e){setModelStatus("Use a valid HTTPS endpoint (localhost is allowed for testing).");return}
  model={name,id,endpoint,key,provider,auth};$("chatModelKey").value="";$("chatModelLabel").textContent=name+" · "+id;$("chatConnectionLabel").textContent=auth==="google_oauth"?"Google Cloud Vertex AI · OAuth":"Connected in this browser tab";setModelStatus(auth==="google_oauth"?"Google Cloud authorized. Vertex AI requests use short-lived OAuth tokens.":"Provider configured. API key remains in this tab's memory.");$("chatModelToggle").textContent="Change model";panel.hidden=true;send.disabled=false;
 }
 async function sendMessage(){
  const content=promptEl.value.trim();if(!content||busy)return;if(!model){panel.hidden=false;setModelStatus("Connect a model before sending messages.");return}
  promptEl.value="";promptEl.style.height="auto";if(!activeConversationId)activeConversationId=String(Date.now());history.push({role:"user",content});addMessage("user",content);const output=addMessage("assistant","");setBusy(true);controller=new AbortController();let full="";
  try{
   const headers={"Content-Type":"application/json"};let payload;
   if(model.auth==="google_oauth")headers.Authorization="Bearer "+await window.FORMA_AI_AUTH.accessToken();
   else if(model.provider==="gemini")headers.Authorization="Bearer "+model.key;
   else if(model.provider==="anthropic"){headers["x-api-key"]=model.key;headers["anthropic-version"]="2023-06-01";headers["anthropic-dangerous-direct-browser-access"]="true"}
   else headers.Authorization="Bearer "+model.key;
   if(model.provider==="anthropic"){const system=history.filter(m=>m.role==="system").map(m=>m.content).join("\n");payload={model:model.id,max_tokens:4096,messages:history.filter(m=>m.role!=="system"),...(system?{system}:{})}}
   else payload={model:model.id,messages:history,stream:true};
   const response=await fetch(model.endpoint,{method:"POST",headers,body:JSON.stringify(payload),signal:controller.signal});
   if(!response.ok){const detail=await response.text();throw Error("HTTP "+response.status+": "+detail.slice(0,350))}
   if(model.provider==="anthropic"){const data=await response.json();full=(data.content||[]).filter(x=>x.type==="text").map(x=>x.text).join("\n")}
   else{
    const ct=response.headers.get("content-type")||"";
    if(response.body&&ct.includes("text/event-stream")){const reader=response.body.getReader(),decoder=new TextDecoder();let buffer="";while(true){const {value,done}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});const lines=buffer.split("\n");buffer=lines.pop()||"";for(const line of lines){const lineText=line.trim();if(!lineText.startsWith("data:"))continue;const packetText=lineText.slice(5).trim();if(packetText==="[DONE]")continue;let packet;try{packet=JSON.parse(packetText)}catch(e){continue}const token=packet.choices?.[0]?.delta?.content??packet.choices?.[0]?.message?.content??"";if(typeof token==="string"&&token){full+=token;output.innerHTML=format(full);scrollBottom()}}}}
    else{const data=await response.json();full=data.choices?.[0]?.message?.content||data.output_text||data.response||data.message||""}
   }
   if(!full)throw Error("Provider returned no assistant text. Check model access and endpoint compatibility.");output.innerHTML=format(full);history.push({role:"assistant",content:full});saveActiveConversation();
  }catch(e){if(e.name==="AbortError"){output.innerHTML=format(full||"Generation stopped.");if(full){history.push({role:"assistant",content:full});saveActiveConversation()}}else{output.textContent="Could not get a response: "+e.message+" Check provider credentials, model access and endpoint compatibility.";history.pop()}}
  finally{controller=null;setBusy(false);promptEl.focus()}
 }
 $("openChatModel")?.addEventListener("click",()=>{panel.hidden=false;$("chatModelName").focus()});
 $("chatModelToggle")?.addEventListener("click",()=>{panel.hidden=!panel.hidden});
 $("closeChatModel")?.addEventListener("click",()=>panel.hidden=true);
 $("saveChatModel")?.addEventListener("click",connectModel);
 $("connectGoogleCloud")?.addEventListener("click",()=>{const name=$("chatModelName").value.trim()||"Google Cloud Vertex AI",id=$("chatModelId").value.trim(),project=$("chatGoogleProject").value.trim(),location=$("chatGoogleLocation").value.trim()||"global";if(!id||!project){setModelStatus("Enter a Vertex AI model ID and Google Cloud project ID first.");return}window.FORMA_AI_AUTH.startGoogle({type:"chat",name,id,project,location})});
 send.addEventListener("click",sendMessage);
 stop.addEventListener("click",()=>controller?.abort());
 promptEl.addEventListener("input",()=>{promptEl.style.height="auto";promptEl.style.height=Math.min(promptEl.scrollHeight,180)+"px"});
 promptEl.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMessage()}});
 $("newChat")?.addEventListener("click",newConversation);
 $("clearChatHistory")?.addEventListener("click",()=>{if(!confirm("Delete all locally saved chat conversations from this browser?"))return;conversations=[];history=[];activeConversationId=null;persistConversations();messagesEl.replaceChildren();newConversation()});
 renderHistoryList();
 window.FORMA_AI_AUTH.ready.then(()=>{let pending=null;try{pending=JSON.parse(sessionStorage.getItem("formaGoogleAiPending")||"null")}catch(e){};if(pending&&pending.type==="chat"&&window.FORMA_AI_AUTH.connected()){$("chatModelProvider").value="google-cloud";$("chatModelAuthMethod").value="google_oauth";$("chatModelName").value=pending.name||"Google Cloud Vertex AI";$("chatModelId").value=pending.id||"google/gemini-2.5-flash";$("chatGoogleProject").value=pending.project||"";$("chatGoogleLocation").value=pending.location||"global";try{sessionStorage.removeItem("formaGoogleAiPending")}catch(e){};connectModel()}else if(window.FORMA_GOOGLE_OAUTH_ERROR)setModelStatus(window.FORMA_GOOGLE_OAUTH_ERROR)});
 messagesEl.addEventListener("click",e=>{const b=e.target.closest("[data-chat-prompt]");if(b){promptEl.value=b.dataset.chatPrompt;promptEl.focus();promptEl.dispatchEvent(new Event("input"))}});
 $("chatSuggestions")?.addEventListener("click",()=>{});
 document.querySelectorAll("[data-chat-prompt]").forEach(b=>b.addEventListener("click",()=>{promptEl.value=b.dataset.chatPrompt;promptEl.focus();promptEl.dispatchEvent(new Event("input"))}));
 setBusy(false);
})();

/* Firebase Authentication: Google and email/password. Configure firebaseConfig below before enabling sign-in. */
(function(){
 const config=window.FORMA_FIREBASE_CONFIG||{apiKey:"YOUR_FIREBASE_WEB_API_KEY",authDomain:"YOUR_PROJECT_ID.firebaseapp.com",projectId:"YOUR_PROJECT_ID",appId:"YOUR_FIREBASE_APP_ID"};
 const $=id=>document.getElementById(id),overlay=$("authOverlay"),open=$("openAuth"),status=$("authStatus"),form=$("emailAuthForm");
 if(!overlay||!open||!status||!form)return;
 let auth=null,creating=false,user=null;
 const configured=config.apiKey!=="YOUR_FIREBASE_WEB_API_KEY"&&config.projectId!=="YOUR_PROJECT_ID"&&config.appId!=="YOUR_FIREBASE_APP_ID";
 function message(s){status.textContent=s}
 function show(){overlay.hidden=false;message(configured?"Choose a sign-in method.":"Owner setup required: configure firebase-config.js and enable Google + Email/Password in Firebase.");}
 function close(){overlay.hidden=true}
 open.addEventListener("click",show);$("closeAuth").addEventListener("click",close);
 overlay.addEventListener("click",e=>{if(e.target===overlay)close()});
 $("toggleAuthMode").addEventListener("click",()=>{creating=!creating;$("authTitle").textContent=creating?"Create your account":"Welcome back.";$("emailAuthSubmit").textContent=creating?"Create account":"Sign in";$("toggleAuthMode").textContent=creating?"Already have an account? Sign in":"New here? Create an account";$("authPassword").autocomplete=creating?"new-password":"current-password"});
 function updateUser(u){user=u;open.textContent=u?(u.displayName||u.email||"Account"):"Sign in";$("signOut").hidden=!u;if(u)message("Signed in as "+(u.email||u.displayName||"user"));else if(configured)message("You are signed out.");}
 if(configured&&window.firebase){try{firebase.initializeApp(config);auth=firebase.auth();auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(()=>{});auth.onAuthStateChanged(updateUser)}catch(e){message("Firebase initialization error: "+e.message)}}else{$("googleSignIn").disabled=true;$("emailAuthSubmit").disabled=true;message("Firebase setup required before sign-in can work.")}
 $("googleSignIn").addEventListener("click",async()=>{if(!auth){message("Add Firebase configuration first.");return}try{await auth.signInWithPopup(new firebase.auth.GoogleAuthProvider())}catch(e){message(e.message)}});
 form.addEventListener("submit",async e=>{e.preventDefault();if(!auth){message("Add Firebase configuration first.");return}const email=$("authEmail").value.trim(),password=$("authPassword").value;try{if(creating)await auth.createUserWithEmailAndPassword(email,password);else await auth.signInWithEmailAndPassword(email,password)}catch(err){message(err.message)}});
 $("signOut").addEventListener("click",async()=>{try{await auth?.signOut();updateUser(null)}catch(e){message(e.message)}});
 $("chatAccount")?.addEventListener("click",show);
})();


/* Forma native live design editor + Canva account connection */
(function(){
 const $=id=>document.getElementById(id),paper=$("preview");if(!paper)return;
 const editableIds=["vname","vrole","vemail","vcontact","vsummary","vexperience","veducation","vskills","vprojects"];
 const sourceIds={vname:"name",vrole:"role",vemail:"email",vcontact:"contact",vsummary:"summary",vexperience:"experience",veducation:"education",vskills:"skills",vprojects:"projects"};
 const hint=$("editorHint");let editing=false;
 function setEditing(on){editing=on;editableIds.forEach(id=>{const node=$(id);if(node){node.contentEditable=String(on);node.classList.toggle("direct-editable",on)}});$("toggleDirectEdit").textContent=on?"Finish editing ✓":"Edit text on page";if(hint)hint.textContent=on?"Click any name, heading detail or section text on the resume to edit it. Changes sync back to the form.":"Select “Edit text on page” to edit the resume directly. Your form fields remain in sync."}
 $("toggleDirectEdit").addEventListener("click",()=>setEditing(!editing));
 const formatButtons=[...document.querySelectorAll("[data-format]")];
 formatButtons.forEach(button=>button.addEventListener("click",()=>{if(!editing)setEditing(true);paper.focus();document.execCommand(button.dataset.format,false,null)}));
 function refreshSectionPicker(){const picker=$("editorSection");if(!picker)return;const current=picker.value;picker.replaceChildren();sectionPairs().forEach((pair,index)=>{const option=document.createElement("option");option.value=String(index);option.textContent=pair.head.textContent||("Section "+(index+1));picker.append(option)});if(picker.options.length)picker.value=String(Math.min(Number(current)||0,picker.options.length-1))}
 $("addResumeSection")?.addEventListener("click",()=>{const title=prompt("New section heading (e.g. Certifications):","CERTIFICATIONS");if(!title||!title.trim())return;const body=prompt("Add content. Start lines with • for bullets or 1. for numbered points:","• Add your achievement here");if(body===null)return;const heading=document.createElement("h3");heading.dataset.formaCustomSection="true";heading.textContent=title.trim().toUpperCase();heading.contentEditable="true";const content=document.createElement("p");content.dataset.formaCustomSection="true";content.textContent=body;content.contentEditable="true";content.classList.add("direct-editable");paper.append(heading,content);refreshSectionPicker();$("editorSection").value=String(sectionPairs().length-1);paper.dispatchEvent(new Event("input",{bubbles:true}));if(hint)hint.textContent="Section added. Edit its heading and content directly on the page."});
 $("removeResumeSection")?.addEventListener("click",()=>{const pair=sectionPairs()[Number($("editorSection").value)];if(!pair)return;if(!confirm("Remove the "+pair.head.textContent+" section?"))return;pair.head.remove();pair.body.remove();refreshSectionPicker();paper.dispatchEvent(new Event("input",{bubbles:true}));if(hint)hint.textContent="Section removed from this resume."});
 paper.addEventListener("input",refreshSectionPicker);

 paper.addEventListener("input",e=>{const editable=e.target.closest("p[id]"),id=editable?.id,source=sourceIds[id];if(source&&$(source)){const serialize=node=>[...node.childNodes].map(child=>{if(child.tagName==="UL"||child.tagName==="OL")return [...child.children].map((li,index)=>(child.tagName==="UL"?"• ":(index+1)+". ")+li.innerText).join("\n");if(child.tagName==="BR")return "\n";return child.textContent||""}).join("").trim();$(source).value=serialize(editable);$(source).dispatchEvent(new Event("input",{bubbles:true}))}});
 $("editorFont").addEventListener("change",e=>paper.style.fontFamily=e.target.value);
 $("editorAccent").addEventListener("input",e=>{paper.style.setProperty("--resume-accent",e.target.value);paper.style.setProperty("--resume-accent-soft",e.target.value+"22");paper.querySelectorAll("h1,h2,h3").forEach(node=>node.style.color=e.target.value);paper.querySelectorAll("hr").forEach(node=>node.style.borderColor=e.target.value)});
 $("editorScale").addEventListener("change",e=>{paper.classList.remove("editor-compact","editor-balanced","editor-spacious");paper.classList.add("editor-"+e.target.value)});
 function sectionPairs(){const out=[];const heads=[...paper.querySelectorAll("h3")];heads.forEach(head=>{const body=head.nextElementSibling;if(body&&body.tagName==="P")out.push({head,body})});return out}
 function move(delta){const pairs=sectionPairs(),index=Number($("editorSection").value),target=index+delta;if(target<0||target>=pairs.length)return;const a=pairs[index],b=pairs[target];if(delta<0){paper.insertBefore(a.head,b.head);paper.insertBefore(a.body,b.head)}else{paper.insertBefore(b.head,a.head);paper.insertBefore(b.body,a.head)}$("editorSection").value=String(target)}
 $("moveSectionUp").addEventListener("click",()=>move(-1));$("moveSectionDown").addEventListener("click",()=>move(1));
 $("resetEditorStyle").addEventListener("click",()=>{paper.style.fontFamily="";paper.style.removeProperty("--resume-accent");paper.style.removeProperty("--resume-accent-soft");paper.querySelectorAll("h1,h2,h3,hr").forEach(node=>node.style.removeProperty("color"));paper.querySelectorAll("hr").forEach(node=>node.style.removeProperty("border-color"));paper.classList.remove("editor-compact","editor-spacious");paper.classList.add("editor-balanced");$("editorFont").value="Arial, sans-serif";$("editorAccent").value="#8b6c51";$("editorScale").value="balanced";setEditing(false)});
 // Canva account management is isolated in the private owner console at /admin-canva.html.

})();


/* FORMA_CLOUD_RESUME_SYNC_V1: authenticated, per-user Firestore resume sync. */
(function(){
 const ids=["name","role","email","contact","summary","experience","education","skills","projects"];
 const $=id=>document.getElementById(id);
 const preview=$("preview"),openAccount=$("openAuth");
 if(!preview||!openAccount||!window.firebase||!firebase.apps.length||!firebase.firestore)return;
 const db=firebase.firestore();
 const saveButton=document.createElement("button");
 saveButton.type="button";saveButton.id="cloudSaveResume";saveButton.className="secondary";
 saveButton.textContent="Save to account";
 const pdf=$("pdf");if(pdf&&pdf.parentNode)pdf.parentNode.insertBefore(saveButton,pdf.nextSibling);
 const library=document.createElement("div");library.id="resumeCloudLibrary";library.className="resume-cloud-library";
 library.style.cssText="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0";
 const picker=document.createElement("select");picker.id="cloudResumePicker";picker.setAttribute("aria-label","Choose saved resume");
 picker.style.cssText="max-width:220px;min-width:150px";
 const newButton=document.createElement("button");newButton.type="button";newButton.id="newCloudResume";newButton.className="secondary";newButton.textContent="New resume";
 const deleteButton=document.createElement("button");deleteButton.type="button";deleteButton.id="deleteCloudResume";deleteButton.className="secondary";deleteButton.textContent="Delete resume";
 const loadMoreButton=document.createElement("button");loadMoreButton.type="button";loadMoreButton.id="loadMoreCloudResumes";loadMoreButton.className="secondary";loadMoreButton.textContent="Load more resumes";loadMoreButton.hidden=true;
 library.append(picker,newButton,deleteButton,loadMoreButton);saveButton.insertAdjacentElement("afterend",library);
 const status=document.createElement("p");status.id="cloudSaveStatus";status.setAttribute("role","status");status.setAttribute("aria-live","polite");
 status.style.cssText="font-size:12px;min-height:18px;margin:6px 0;color:var(--muted)";
 library.insertAdjacentElement("afterend",status);
 let user=null,loading=false,timer=null,saving=false,dirty=false,revision=0,activeResumeId="default",resumeDocs=[],pageCursor=null,hasMoreResumes=false,loadingPage=false;
 const RESUME_PAGE_SIZE=20;
 const collectionRef=uid=>db.collection("users").doc(uid).collection("resumes");
 const docRef=(uid,id=activeResumeId)=>collectionRef(uid).doc(id);
 function setStatus(message){status.textContent=message}
 function collect(){
  const fields={};ids.forEach(id=>fields[id]=($(id)?.value||"").slice(0,12000));
  const customSections=[...preview.querySelectorAll("h3[data-forma-custom-section]")].map(head=>({title:(head.textContent||"").slice(0,120),body:(head.nextElementSibling?.innerText||"").slice(0,1000)})).slice(0,10);
  return {schemaVersion:1,title:(picker.selectedOptions[0]?.textContent||"My resume").slice(0,80),fields,template:$("template")?.value||"",country:$("resumeCountry")?.value||"",sector:$("resumeSector")?.value||"",targeting:{company:$("targetCompany")?.value||"",role:$("targetRole")?.value||""},customSections:JSON.stringify(customSections).slice(0,12000),editor:{font:$("editorFont")?.value||"",accent:$("editorAccent")?.value||"",scale:$("editorScale")?.value||"balanced"}};
 }
 function schedule(){if(!user||loading)return;dirty=true;revision++;clearTimeout(timer);setStatus("Changes pending…");timer=setTimeout(save,1100)}
 async function save(){
  if(!user||loading||saving||!dirty)return;
  saving=true;saveButton.disabled=true;picker.disabled=true;newButton.disabled=true;deleteButton.disabled=true;const uid=user.uid,savedRevision=revision;
  try{
   const data=collect();await docRef(uid).set({...data,updatedAt:firebase.firestore.FieldValue.serverTimestamp()},{merge:true});
   if(user&&user.uid===uid&&revision===savedRevision){dirty=false;setStatus("Saved securely to your account.")}else if(user&&user.uid===uid){dirty=true;setStatus("Newer edits pending sync…")}
  }catch(error){setStatus("Cloud save failed: "+(error.message||"Check Firestore setup and security rules."));}
  finally{saving=false;saveButton.disabled=false;picker.disabled=false;newButton.disabled=false;deleteButton.disabled=resumeDocs.length<=1;if(dirty&&!loading)timer=setTimeout(save,350)}
 }
 async function restore(){
  const uid=user.uid;loading=true;clearTimeout(timer);revision++;
  try{
   const snapshot=await docRef(uid,activeResumeId).get();
   if(!user||user.uid!==uid)return;
   if(!snapshot.exists){dirty=false;setStatus("No saved resume yet. Your edits will sync to this account.");return}
   const data=snapshot.data()||{},fields=data.fields||{};
   ids.forEach(id=>{if(typeof fields[id]==="string"&&$(id)){$(id).value=fields[id];$(id).dispatchEvent(new Event("input",{bubbles:true}))}});
   if(typeof data.country==="string"&&$("resumeCountry")){$("resumeCountry").value=data.country;$("resumeCountry").dispatchEvent(new Event("change",{bubbles:true}))}
   if(typeof data.sector==="string"&&$("resumeSector")){$("resumeSector").value=data.sector;$("resumeSector").dispatchEvent(new Event("change",{bubbles:true}))}
   const targeting=data.targeting||{};if(typeof targeting.company==="string"&&$("targetCompany")){$("targetCompany").value=targeting.company;$("targetCompany").dispatchEvent(new Event("input",{bubbles:true}))}if(typeof targeting.role==="string"&&$("targetRole")){$("targetRole").value=targeting.role;$("targetRole").dispatchEvent(new Event("input",{bubbles:true}))}
   if(typeof data.template==="string"&&$("template")){const select=$("template");if([...select.options].some(o=>o.value===data.template)){select.value=data.template;select.dispatchEvent(new Event("change",{bubbles:true}))}}
   const editor=data.editor||{};
   if(editor.font&&$("editorFont")){$("editorFont").value=editor.font;$("editorFont").dispatchEvent(new Event("change",{bubbles:true}))}
   if(editor.accent&&/^#[0-9a-f]{6}$/i.test(editor.accent)&&$("editorAccent")){$("editorAccent").value=editor.accent;$("editorAccent").dispatchEvent(new Event("input",{bubbles:true}))}
   if(["compact","balanced","spacious"].includes(editor.scale)&&$("editorScale")){$("editorScale").value=editor.scale;$("editorScale").dispatchEvent(new Event("change",{bubbles:true}))}
   preview.querySelectorAll("[data-forma-custom-section]").forEach(node=>node.remove());
   try{const sections=JSON.parse(data.customSections||"[]");if(Array.isArray(sections))sections.slice(0,10).forEach(section=>{if(!section||typeof section.title!=="string"||typeof section.body!=="string")return;const heading=document.createElement("h3");heading.dataset.formaCustomSection="true";heading.textContent=section.title.slice(0,120);heading.contentEditable="true";const body=document.createElement("p");body.dataset.formaCustomSection="true";body.textContent=section.body.slice(0,1000);body.contentEditable="true";body.classList.add("direct-editable");preview.append(heading,body)})}catch(ignore){}
   if(typeof render==="function")render();
   dirty=false;setStatus("Your saved resume has been restored on this device.");
  }catch(error){setStatus("Could not load your cloud resume: "+(error.message||"Check Firestore setup."))}
  finally{loading=false}
 }
 saveButton.addEventListener("click",()=>{dirty=true;revision++;save()});
 function addResumeOption(item){
  const existing=resumeDocs.find(entry=>entry.id===item.id);
  if(existing){existing.title=item.title;const option=[...picker.options].find(entry=>entry.value===item.id);if(option)option.textContent=item.title;return}
  resumeDocs.push(item);
  const option=document.createElement("option");option.value=item.id;option.textContent=item.title;picker.append(option);
 }
 async function loadMoreResumes(){
  if(!user||loadingPage||(!hasMoreResumes&&pageCursor===null&&resumeDocs.length>0))return;
  loadingPage=true;loadMoreButton.disabled=true;
  try{
   let query=collectionRef(user.uid).orderBy("updatedAt","desc");
   if(pageCursor)query=query.startAfter(pageCursor);
   const snapshot=await query.limit(RESUME_PAGE_SIZE+1).get();
   if(!user)return;
   const page=snapshot.docs.slice(0,RESUME_PAGE_SIZE);
   hasMoreResumes=snapshot.docs.length>RESUME_PAGE_SIZE;
   if(page.length)pageCursor=page[page.length-1];
   page.forEach(doc=>addResumeOption({id:doc.id,title:(doc.data().title||"My resume").slice(0,80)}));
   if(!resumeDocs.some(item=>item.id==="default"))addResumeOption({id:"default",title:"My resume"});
   if(!resumeDocs.some(item=>item.id===activeResumeId))activeResumeId=resumeDocs[0]?.id||"default";
   picker.value=activeResumeId;
   deleteButton.disabled=resumeDocs.length<=1;
   loadMoreButton.hidden=!hasMoreResumes;
   loadMoreButton.textContent="Load more resumes ("+resumeDocs.length+" loaded)";
  }catch(error){setStatus("Could not list saved resumes: "+(error.message||"Check Firestore rules."))}
  finally{loadingPage=false;loadMoreButton.disabled=!hasMoreResumes}
 }
 async function refreshLibrary(preferredId=activeResumeId){
  if(!user)return;
  pageCursor=null;hasMoreResumes=true;resumeDocs=[];picker.replaceChildren();activeResumeId=preferredId;
  loadMoreButton.hidden=false;
  await loadMoreResumes();
 }
 loadMoreButton.addEventListener("click",loadMoreResumes);
 picker.addEventListener("change",async()=>{
  if(!user||picker.value===activeResumeId)return;
  const nextId=picker.value;
  if(dirty){await save();if(dirty){picker.value=activeResumeId;return}}
  activeResumeId=nextId;await restore();
 });
 newButton.addEventListener("click",async()=>{
  if(!user)return;
  if(dirty){await save();if(dirty)return}
  const title=prompt("Name this resume:","New resume");if(!title||!title.trim())return;
  const ref=collectionRef(user.uid).doc();
  activeResumeId=ref.id;loading=true;
  try{await ref.set({schemaVersion:1,title:title.trim().slice(0,80),fields:Object.fromEntries(ids.map(id=>[id,""])),template:$("template")?.value||"",country:$("resumeCountry")?.value||"",sector:$("resumeSector")?.value||"general",targeting:{company:"",role:""},customSections:"[]",editor:{font:$("editorFont")?.value||"",accent:$("editorAccent")?.value||"#8b6c51",scale:$("editorScale")?.value||"balanced"},updatedAt:firebase.firestore.FieldValue.serverTimestamp()});ids.forEach(id=>{if($(id))$(id).value=""});if(typeof render==="function")render();dirty=false;await refreshLibrary(activeResumeId);setStatus("New resume created and saved.");}
  catch(error){setStatus("Could not create resume: "+(error.message||"Check Firestore rules."))}
  finally{loading=false}
 });
 deleteButton.addEventListener("click",async()=>{
  if(!user||resumeDocs.length<=1)return;
  const selected=activeResumeId;if(!confirm("Permanently delete this saved resume?"))return;
  try{await docRef(user.uid,selected).delete();activeResumeId=resumeDocs.find(item=>item.id!==selected)?.id||"default";await refreshLibrary(activeResumeId);await restore();setStatus("Resume deleted.");}
  catch(error){setStatus("Could not delete resume: "+(error.message||"Check Firestore rules."))}
 });
 ids.forEach(id=>$(id)?.addEventListener("input",schedule));
 ["targetCompany","targetRole"].forEach(id=>$(id)?.addEventListener("input",schedule));
 ["template","resumeCountry","resumeSector","editorFont","editorAccent","editorScale"].forEach(id=>$(id)?.addEventListener("change",schedule));
 $("editorAccent")?.addEventListener("input",schedule);
 preview.addEventListener("input",schedule);
 firebase.auth().onAuthStateChanged(async next=>{
  clearTimeout(timer);revision++;if(user?.uid!==next?.uid)activeResumeId="default";user=next;dirty=false;
  if(!user){saveButton.disabled=true;picker.disabled=true;newButton.disabled=true;deleteButton.disabled=true;loadMoreButton.hidden=true;resumeDocs=[];pageCursor=null;hasMoreResumes=false;setStatus("Sign in to sync resumes across devices.");return}
  saveButton.disabled=false;picker.disabled=false;newButton.disabled=false;setStatus("Loading your saved resumes…");await refreshLibrary(activeResumeId);await restore();
 });
})();
