const assert=require("node:assert/strict");
const fs=require("node:fs");
const app=fs.readFileSync("app.js","utf8");
const css=fs.readFileSync("styles.css","utf8");
const sectorStart=app.indexOf("const sectors={");
const sectorEnd=app.indexOf("\n };",sectorStart);
assert(sectorStart>=0&&sectorEnd>sectorStart,"sector catalogue must exist");
const sectorBlock=app.slice(sectorStart,sectorEnd);
const sectorKeys=[...sectorBlock.matchAll(/^\s*([a-z]+):\[/gm)].map(m=>m[1]);
const mapStart=app.indexOf("const industryDesign={");
const mapEnd=app.indexOf("};",mapStart);
assert(mapStart>=0&&mapEnd>mapStart,"industryDesign mapping must exist");
const mapBlock=app.slice(mapStart,mapEnd+2);
const mapping=Object.fromEntries([...mapBlock.matchAll(/([a-z]+):"([a-z]+)"/g)].map(m=>[m[1],m[2]]));
const libraryStart=app.indexOf("const designLibrary=[");
const libraryEnd=app.indexOf("];",libraryStart);
const library=app.slice(libraryStart,libraryEnd+2);
const designs=[...library.matchAll(/\{id:"([a-z]+)",name:"[^"]+",sectors:\[([^\]]+)\]\}/g)].map(m=>({id:m[1],sectors:[...m[2].matchAll(/"([a-z]+)"/g)].map(x=>x[1])}));
for(const key of sectorKeys.filter(k=>k!=="general")){
 assert(mapping[key],`missing industry design mapping: ${key}`);
 assert(designs.some(d=>d.id===mapping[key]&&d.sectors.includes(key)),`mapped design ${mapping[key]} is not offered for ${key}`);
}
for(const d of designs)assert(css.includes(".design-"+d.id),`missing CSS design class: ${d.id}`);
assert(app.includes("revision===savedRevision"),"cloud save must not discard edits made during an in-flight save");
assert(app.includes('targeting:{company:')&&app.includes('const targeting=data.targeting||{}'),"target company and role must persist");
assert(app.includes('["targetCompany","targetRole"].forEach(id=>$(id)?.addEventListener("input",schedule))'),"targeting edits must trigger cloud sync");
assert(app.includes('email:"vemail"')&&app.includes('"email","contact"'),"email must render and sync with the resume");
console.log("Market design and cloud-sync regression checks passed.");
