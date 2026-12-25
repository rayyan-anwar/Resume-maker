const el=id=>document.getElementById(id);const map={name:"vname",role:"vrole",contact:"vcontact",summary:"vsummary",experience:"vexperience",education:"veducation",skills:"vskills",projects:"vprojects"};function render(){Object.keys(map).forEach(k=>el(map[k]).textContent=el(k).value)}Object.keys(map).forEach(k=>el(k).addEventListener("input",render));render();el("template").onchange=()=>{el("preview").className="paper "+el("template").value.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")};el("pdf").onclick=()=>window.print();const drafts={"Cover letter":r=>"Dear "+r+",\n\nI am writing to apply for the opportunity. My background and skills align with the role requirements. I would welcome the opportunity to discuss how I can contribute.\n\nSincerely,\n[Your Name]","Formal application":r=>"To,\n"+r+"\n\nSubject: "+el("subject").value+"\n\nRespected Sir/Madam,\n\nI request your consideration for [state request and details].\n\nYours faithfully,\n[Your Name]\n[Date]","Notice":r=>"NOTICE\nDate: [Date]\nSubject: "+el("subject").value+"\n\nThis is to inform [audience] that [announcement, effective date and required action].\n\n[Authorized Signatory]\n[Organization]","Resignation":r=>"Dear "+r+",\n\nPlease accept this letter as formal notice of my resignation from [Position] at [Organization], effective [Last Working Day]. I appreciate the opportunities and will support a smooth transition.\n\nSincerely,\n[Your Name]","Experience":r=>"[ORGANIZATION LETTERHEAD]\n\nTO WHOM IT MAY CONCERN\n\nThis is to certify that [Employee Name] worked with [Organization] as [Designation] from [Start Date] to [End Date], with responsibilities including [verified responsibilities].\n\n[Authorized Signatory]"};el("generate").onclick=()=>el("draft").value=drafts[el("doctype").value](el("recipient").value||"[Recipient]");el("printdraft").onclick=()=>{const w=window.open("","_blank");if(!w){alert("Allow pop-ups to print.");return}const safe=el("draft").value.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");w.document.write("<pre style='white-space:pre-wrap;font:12pt/1.6 Georgia;max-width:760px;margin:50px auto'>"+safe+"</pre>");w.document.close();w.print()};const skills=["python","javascript","typescript","java","c++","sql","machine learning","deep learning","data analysis","pandas","scikit-learn","tensorflow","pytorch","fastapi","react","docker","kubernetes","aws","nlp","computer vision","generative ai","explainable ai","shap","lime","rag","git","communication","leadership","project management","research","statistics","html","css","postgresql","linux","rest api"];const sections=["summary","objective","experience","education","skills","projects","certifications","publications"];function extract(t){const x=t.toLowerCase();return skills.filter(s=>{const i=x.indexOf(s);if(i<0)return false;const word=v=>/[a-z0-9+#]/i.test(v||"");return !word(x[i-1])&&!word(x[i+s.length])})}el("run").onclick=()=>{const r=el("resumeText").value,j=el("jobText").value;if(!r.trim()||!j.trim()){el("result").textContent="Enter both resume and job description.";return}const rs=extract(r),js=extract(j),matched=js.filter(s=>rs.includes(s)),missing=js.filter(s=>!rs.includes(s)),coverage=js.length?matched.length/js.length:0,found=sections.filter(s=>r.split(/\n/).some(line=>line.trim().toLowerCase().replace(/[:\-]$/,"")===s)),words=r.trim().split(/\s+/).length,parts={skill_coverage:Math.round(coverage*65),section_structure:Math.round(Math.min(found.length/6,1)*20),resume_detail:Math.round(Math.min(words/350,1)*15)},score=Object.values(parts).reduce((a,b)=>a+b,0);el("result").innerHTML='<small>HEURISTIC REVIEW · NOT A HIRING PREDICTION</small><div class="score">'+score+' / 100</div><b>Matched skills</b><p>'+ (matched.map(s=>'<span class="tag">'+s+'</span>').join("")||"None detected")+'</p><b>Potential gaps</b><p>'+(missing.map(s=>'<span class="tag">'+s+'</span>').join("")||"No gaps in this limited vocabulary")+'</p><h3>Explainable components</h3>'+Object.keys(parts).map(k=>'<p>'+k.replace(/_/g," ")+': '+parts[k]+' points<div class="bar"><span style="width:'+parts[k]/(k==="skill_coverage"?65:k==="section_structure"?20:15)*100+'%"></span></div></p>').join("")+'<p>Sections: '+found.join(", ")+'</p><p>TF-IDF lexical similarity is available in the API; it is not semantic understanding. The built-in vocabulary is limited. Verify suggestions and never add skills you do not have.</p>'};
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
 function chooseTemplate(name){const select=el("template");if(select){select.value=name;select.dispatchEvent(new Event("change",{bubbles:true}))}choices.forEach(b=>{if(b.classList.contains("template-tile"))b.classList.toggle("selected",b.dataset.templateChoice===name)});const preview=el("preview");if(preview)preview.scrollIntoView({behavior:"smooth",block:"nearest"})}
 choices.forEach(b=>b.addEventListener("click",()=>chooseTemplate(b.dataset.templateChoice)));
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


/* User-supplied model connector: credentials remain in memory for this tab only. */
(function(){
 const byId=id=>document.getElementById(id);
 const connect=byId("connectModel"),generate=byId("generateMedia");
 if(!connect||!generate)return;
 let connected=null;
 const status=byId("modelConnectionStatus"),genStatus=byId("generationStatus"),list=byId("modelList"),output=byId("generatedMedia");
 connect.addEventListener("click",()=>{
  const name=byId("modelName").value.trim(),model=byId("modelId").value.trim(),type=byId("modelType").value,endpoint=byId("modelEndpoint").value.trim(),key=byId("modelKey").value.trim();
  if(!name||!model||!endpoint){status.textContent="Enter a model name, model ID and valid endpoint.";return}
  try{const u=new URL(endpoint);if(!["https:","http:"].includes(u.protocol))throw new Error();}catch(e){status.textContent="Enter a valid HTTP(S) endpoint URL.";return}
  connected={name,model,type,endpoint,key};
  status.textContent="Connected for this browser tab: "+name+" ("+type+")";
  list.textContent="Active model · "+name+" · "+model;
  generate.disabled=false;output.replaceChildren();genStatus.textContent="Ready.";
 });
 generate.addEventListener("click",async()=>{
  if(!connected)return;
  const prompt=byId("generationPrompt").value.trim();if(!prompt){genStatus.textContent="Enter a prompt first.";return}
  generate.disabled=true;genStatus.textContent="Sending request…";output.replaceChildren();
  try{
   const headers={"Content-Type":"application/json"};if(connected.key)headers.Authorization="Bearer "+connected.key;
   const body=connected.type==="image"?{model:connected.model,prompt,n:1,size:"1024x1024"}:{model:connected.model,prompt};
   const response=await fetch(connected.endpoint,{method:"POST",headers,body:JSON.stringify(body)});
   const raw=await response.text();let data;try{data=JSON.parse(raw)}catch(e){throw new Error("Provider returned a non-JSON response ("+response.status+").")}
   if(!response.ok)throw new Error(data.error?.message||data.message||("Provider request failed: HTTP "+response.status));
   const candidate=data.data?.[0]?.url||data.video_url||data.output_url||data.url||data.output?.[0]||data.output;
   const b64=data.data?.[0]?.b64_json;
   let url=typeof candidate==="string"?candidate:"";
   if(b64&&connected.type==="image")url="data:image/png;base64,"+b64;
   if(!url)throw new Error("Request succeeded, but no media URL was found. Adapt the endpoint response to return url, video_url, output_url, output, or data[0].url.");
   const media=connected.type==="video"?document.createElement("video"):document.createElement("img");
   media.controls=connected.type==="video";media.src=url;media.alt=connected.type==="image"?"Generated image":"Generated video";if(connected.type==="video")media.playsInline=true;
   output.append(media);genStatus.textContent="Generation response received.";
  }catch(error){genStatus.textContent=error.message+" Check endpoint CORS, model access and provider request format."}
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


/* Regional and industry-aware resume template matching */
(function(){
 const region=el("resumeRegion"),sector=el("resumeSector"),company=el("targetCompany"),role=el("targetRole");
 const name=el("recommendedTemplate"),reason=el("recommendationReason"),meta=el("recommendationMeta"),apply=el("applyRecommendation"),select=el("template");
 if(!region||!sector||!name||!apply||!select)return;
 const regionProfiles={
  india:{template:"India Professional CV",reason:"Use a clear Indian-market CV structure. Keep education, experience, skills and relevant certifications easy to scan.",meta:"Photo: only if requested · Length: role-dependent · Format: PDF"},
  us:{template:"US Resume",reason:"Use a concise, achievement-led resume. Avoid personal details and a photo unless the employer explicitly requests them.",meta:"Photo: generally omit · Length: often 1–2 pages · Format: PDF"},
  uk:{template:"UK CV",reason:"Use a concise UK-style CV with a clear profile, employment history and education. Follow the vacancy's requested format.",meta:"Photo: generally omit · Length: commonly up to 2 pages · Format: PDF"},
  canada:{template:"Canada Resume",reason:"Use an ATS-readable, achievement-focused resume. Avoid a photo and unnecessary personal information.",meta:"Photo: generally omit · Length: usually 1–2 pages · Format: PDF"},
  europe:{template:"EU CV",reason:"Use a country-aware European CV. Europass can help for some EU applications, but it is not mandatory for every employer or country.",meta:"Photo: varies by country · Length: role-dependent · Format: PDF / requested portal format"},
  australia:{template:"Australia CV",reason:"Use an Australian / New Zealand-style CV with relevant achievements, work history and role-specific skills.",meta:"Photo: generally omit · Length: often 2–3 pages for experienced applicants · Format: PDF"},
  middleeast:{template:"GCC CV",reason:"Use an international CV with clear experience, qualifications and location/work-eligibility details only where relevant or requested.",meta:"Photo: employer/country-dependent · Length: role-dependent · Format: PDF"},
  singapore:{template:"Singapore CV",reason:"Use a concise, achievement-led CV tailored to the Singapore vacancy. Include work eligibility only when relevant.",meta:"Photo: generally omit unless requested · Length: 1–2 pages is a useful starting point · Format: PDF"},
  japan:{template:"Japan Rirekisho",reason:"Japanese employers may request a prescribed 履歴書 (rirekisho) and a separate 職務経歴書 (work history). This is a starting layout, not an official form.",meta:"Photo: often requested on Japanese forms · Length: prescribed form + separate work history · Format: employer-specified"},
  global:{template:"ATS Clean",reason:"Use a simple, portable, ATS-readable resume and adapt spelling, dates and personal details to the destination market.",meta:"Photo: usually omit · Length: 1–2 pages is a common starting point · Format: PDF"}
 };
 const sectorProfiles={
  general:{template:"ATS Clean",reason:"Prioritize clear headings, reverse-chronological experience and measurable outcomes."},
  technology:{template:"Technology CV",reason:"Emphasize technical skills, shipped projects, systems, impact and links to relevant work."},
  finance:{template:"Finance CV",reason:"Prioritize qualifications, analytical tools, controls/compliance exposure and quantified business outcomes."},
  consulting:{template:"Consulting CV",reason:"Use concise, impact-first bullets that show problem solving, leadership, analysis and measurable results."},
  academic:{template:"Academic CV",reason:"Prioritize education, research interests, publications, teaching, grants, conferences and academic service."},
  government:{template:"Government CV",reason:"Follow the exact public-sector vacancy instructions. Include eligibility, examinations, grade/pay details or prescribed declarations only when requested."},
  healthcare:{template:"Healthcare CV",reason:"Prioritize registration/licensure, clinical or laboratory competencies, training, certifications and relevant experience."},
  creative:{template:"Creative Portfolio",reason:"Use a restrained resume with a separate portfolio link. Keep essential text selectable and ATS-readable."},
  sales:{template:"Modern",reason:"Show revenue, pipeline, conversion, account growth, territory and customer outcomes with verified metrics."},
  engineering:{template:"Technology CV",reason:"Highlight engineering tools, standards, safety, design/manufacturing systems, projects and measurable delivery outcomes."}
 };
 function update(){
  const r=regionProfiles[region.value]||regionProfiles.global,s=sectorProfiles[sector.value]||sectorProfiles.general;
  let template=s.template!=="ATS Clean"?s.template:r.template;
  let explanation=s.reason;
  if(sector.value==="general")explanation=r.reason;
  if(region.value==="japan"&&sector.value==="academic"){template="Academic CV";explanation="For Japanese academic applications, follow the institution's prescribed rirekisho and research/teaching history requirements."}
  if(region.value==="japan"&&sector.value==="government"){template="Japan Rirekisho";explanation="Use the official employer or public-service application form where provided; this template is only a drafting aid."}
  name.textContent=template;
  reason.textContent=(company.value.trim()?"For "+company.value.trim()+": ":"")+explanation;
  meta.textContent=r.meta;
  apply.dataset.template=template;
  const options=[...select.options];
  if(!options.some(o=>o.value===template)){const opt=document.createElement("option");opt.value=template;opt.textContent=template;select.append(opt)}
 }
 [region,sector].forEach(x=>x.addEventListener("change",update));
 [company,role].forEach(x=>x.addEventListener("input",update));
 apply.addEventListener("click",()=>{
  const template=apply.dataset.template;
  if(![...select.options].some(o=>o.value===template)){const opt=document.createElement("option");opt.value=template;opt.textContent=template;select.append(opt)}
  select.value=template;select.dispatchEvent(new Event("change",{bubbles:true}));
  const preview=el("preview");preview?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"center"});
 });
 update();
})();
