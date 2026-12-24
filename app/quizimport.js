// Ridwan Academy · Quick import: turns a Word (.docx), PDF or text quiz into questions.
// Correct answers are found from: bold / highlighted / coloured options (Word), * or ✓ next to an option,
// an "Answer: B" line under the question, or an answer key at the end ("1-B, 2-D").
(function(){
"use strict";
const AR_LET="أبجدهوزح",AR_LET2="ابجدهوزح";
const toWest=s=>String(s).replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d));
const norm=s=>String(s||"").toLowerCase().normalize("NFKD").replace(/[\u064B-\u065F\u0670\u0300-\u036f]/g,"").replace(/[إأآ]/g,"ا").replace(/ة/g,"ه").replace(/[^\p{L}\p{N}]+/gu," ").trim();
const letterIdx=l=>{l=String(l).trim();if(/^[a-h]$/i.test(l))return l.toLowerCase().charCodeAt(0)-97;let i=AR_LET.indexOf(l);if(i<0)i=AR_LET2.indexOf(l);return i};
const MARK_RE=/(^\s*[\*✓✔☑]+\s*)|(\s*[\*✓✔☑]+\s*$)|\s*\((?:correct|bonne réponse|صحيح|الصحيح)\)\s*$|^\s*\[x\]\s*/i;
const Q_RE=/^\s*(?:(?:q(?:uestion)?|سؤال|السؤال)\s*)?([0-9٠-٩۰-۹]{1,3})\s*[.)\-–:،]\s*(.+)$/i;
const OPT_RE=/^\s*(?:\(?\s*([a-hA-H]|[أابجدهوزح])\s*[.)\-:]|\(\s*([a-hA-H]|[أابجدهوزح])\s*\))\s*(.+)$/;
const BUL_RE=/^\s*(?:[\-•○●◯□☐▢◦▪➢]|\(\s*\)|\[\s*\])\s*(.+)$/;
const ANS_RE=/^\s*(?:the\s+)?(?:correct\s+)?(?:answer|ans|key|r[ée]ponse(?:\s+correcte)?|bonne\s+r[ée]ponse|الجواب(?:\s+الصحيح)?|الإجابة(?:\s+الصحيحة)?|الاجابة(?:\s+الصحيحة)?)\s*[:：\-=]\s*(.+)$/i;
const KEY_HEAD=/^\s*(answer\s*key|answers|key|corrig[ée]|r[ée]ponses|الإجابات|الاجابات|مفتاح\s+الإجابة|مفتاح\s+الاجابة|الأجوبة|نموذج\s+الإجابة)\s*[:：]?\s*$/i;
const PTS_RE=/[\(\[]\s*([0-9٠-٩]+(?:[.,][0-9]+)?)\s*(?:points?|pts?|marks?|درجات|درجة|نقاط|نقطة)\s*[\)\]]/i;
const EACH_RE=/(?:each\s+question\s+is\s+worth|chaque\s+question\s+vaut|كل\s+سؤال\s+(?:ب|له)?)\s*([0-9٠-٩]+(?:[.,][0-9]+)?)/i;
const TRUE=/^(true|vrai|صح|صحيح|نعم|yes)$/i,FALSE=/^(false|faux|خطأ|خطا|غلط|لا|no)$/i;

function clean(t){return String(t||"").replace(/\u00a0/g," ").replace(/[ \t]+/g," ").trim()}
function strip(t){const m=MARK_RE.test(t);return {text:clean(t.replace(MARK_RE," ")),marked:m}}
// Answer key pairs anywhere in a line: "1-B 2-C", "1. B", "١- ب", "3: True"
function keyPairs(line){const out=[];const re=/([0-9٠-٩]{1,3})\s*[\-.):=]\s*([a-hA-H]|[أابجدهوزح]|true|false|vrai|faux|صح|خطأ)(?:\s*[,،&و]\s*([a-hA-H]|[أابجدهوزح]))*(?=[\s,;،]|$)/gi;let m;
 while((m=re.exec(line))){const full=m[0].replace(/^[0-9٠-٩]{1,3}\s*[\-.):=]\s*/,"");out.push([+toWest(m[1]),full.split(/\s*[,،&و]\s*/).map(x=>x.trim()).filter(Boolean)])}return out}

function parse(lines,opt={}){
 // lines: [{text, emph}]
 const L=lines.map(x=>typeof x==="string"?{text:x,emph:false}:x).map(x=>({...x,text:clean(x.text)})).filter(x=>x.text);
 const warnings=[];let each=null,keyMap=new Map();
 // answer key at the end
 let cut=L.length;
 for(let i=0;i<L.length;i++)if(KEY_HEAD.test(L[i].text)){cut=i;break}
 if(cut===L.length){ // trailing lines made only of pairs
  let j=L.length;while(j>0){const t=L[j-1].text,p=keyPairs(t);if(p.length&&t.replace(/[0-9٠-٩]{1,3}\s*[\-.):=]\s*([a-hA-H]|[أابجدهوزح]|true|false|vrai|faux|صح|خطأ)([,،&و]\s*([a-hA-H]|[أابجدهوزح]))*/gi,"").replace(/[\s,;،.]/g,"")==="")j--;else break}
  if(j<L.length&&L.length-j>=1&&L.slice(j).reduce((n,x)=>n+keyPairs(x.text).length,0)>=2)cut=j
 }
 for(const x of L.slice(cut))for(const [n,v] of keyPairs(x.text))keyMap.set(n,v);
 const body=L.slice(0,cut);
 const numbered=body.filter(x=>Q_RE.test(x.text)&&!OPT_RE.test(x.text)).length>=2||body.some(x=>x.lvl===0);
 const qs=[],head=[];let q=null;
 const start=(text,num)=>{q={num,text,opts:[],ans:null,emphAll:true,lines:[]};qs.push(q)};
 for(const x of body){
  let t=x.text;
  if(!q&&EACH_RE.test(t)){each=+toWest(t.match(EACH_RE)[1]).replace(",",".")}
  const a=t.match(ANS_RE);
  if(a&&q){q.ans=clean(a[1]);continue}
  if(x.lvl===0){start(t,qs.length+1);continue}
  if(x.lvl>=1&&q){const s=strip(t);q.opts.push({text:s.text,marked:s.marked,emph:!!x.emph});continue}
  const qm=numbered&&!OPT_RE.test(t)?t.match(Q_RE):null;
  if(qm){start(clean(qm[2]),+toWest(qm[1]));continue}
  if(q&&(TRUE.test(strip(t).text)||FALSE.test(strip(t).text))){const s=strip(t);q.opts.push({text:s.text,marked:s.marked,emph:!!x.emph});continue}
  const om=q&&(t.match(OPT_RE)||(q.opts.length||/[?؟:]\s*$/.test(q.text)?t.match(BUL_RE):null));
  if(om){const s=strip(om[3]||om[1]);q.opts.push({text:s.text,marked:s.marked,emph:!!x.emph});continue}
  if(!numbered&&/[?؟]\s*$/.test(t)&&t.length>3){start(t,qs.length+1);continue}
  if(!q){head.push(t);continue}
  // unnumbered docs (like Google Forms copies): short lines after a question are its options
  if(!numbered&&t.length<=160){const s=strip(t);q.opts.push({text:s.text,marked:s.marked,emph:!!x.emph});continue}
  if(q.opts.length){q.opts[q.opts.length-1].text+=" "+t}else q.text+=" "+t
 }
 const title=head[0]||"",description=head.slice(1).filter(h=>!/^(name|nom|الاسم)\b/i.test(h)).join("\n");
 const out=qs.map((q,i)=>{
  let text=q.text,points=null;const pm=text.match(PTS_RE);if(pm){points=+toWest(pm[1]).replace(",",".");text=clean(text.replace(PTS_RE," "))}
  let choices=q.opts.map(o=>o.text).filter(Boolean);
  // keep unique options
  choices=choices.filter((c,j)=>choices.indexOf(c)===j);
  let keys=[];
  const byLetters=arr=>arr.map(v=>{const v2=String(v).trim();const li=letterIdx(v2.replace(/[).\s]/g,""));if(li>=0&&li<choices.length&&v2.replace(/[).\s]/g,"").length===1)return choices[li];
   if(TRUE.test(v2))return choices.find(c=>TRUE.test(c))||v2;if(FALSE.test(v2))return choices.find(c=>FALSE.test(c))||v2;
   const n=norm(v2.replace(/^\(?[a-hA-Hأابجدهوزح]\s*[.)\-:]\s*/,""));return choices.find(c=>norm(c)===n)||choices.find(c=>n&&norm(c).includes(n))||null}).filter(Boolean);
  if(q.ans){const parts=q.ans.split(/\s*(?:,|،|&|\band\b|\bet\b|\s+و\s+)\s*/i).filter(Boolean);keys=choices.length?byLetters(parts.length>1?parts:[q.ans]):[]}
  if(!keys.length&&keyMap.has(q.num))keys=byLetters(keyMap.get(q.num));
  if(!keys.length){const mk=q.opts.filter(o=>o.marked).map(o=>o.text);if(mk.length)keys=mk}
  if(!keys.length){const em=q.opts.filter(o=>o.emph);if(em.length&&em.length<q.opts.length)keys=em.map(o=>o.text)}
  keys=keys.filter((k,j)=>keys.indexOf(k)===j);
  let type,key;
  const tf=choices.length===2&&choices.some(c=>TRUE.test(c))&&choices.some(c=>FALSE.test(c));
  if(!choices.length){const ans=q.ans||"";type=ans&&ans.length<=80?2:3;key=ans}
  else if(keys.length>1){type=4;key=keys}
  else{type=tf?1:0;key=keys[0]||""}
  if(choices.length&&!keys.length)warnings.push(i+1);
  if(choices.length===1){type=2;key=choices[0];choices=[]}
  return {text,type,choices:type===2||type===3?[]:choices,key,points:points||each||(type===3?5:1),required:true,fb:""}
 }).filter(q=>q.text);
 return {title,description,questions:out,warnings}
}

// ---- Word (.docx): read word/document.xml from the zip, keep bold/highlight/colour per paragraph
async function unzipEntry(buf,name){
 const dv=new DataView(buf),u8=new Uint8Array(buf);let e=-1;
 for(let i=buf.byteLength-22;i>=Math.max(0,buf.byteLength-65557);i--)if(dv.getUint32(i,true)===0x06054b50){e=i;break}
 if(e<0)throw Error("Not a Word file");
 let p=dv.getUint32(e+16,true);const n=dv.getUint16(e+10,true);
 for(let k=0;k<n;k++){
  const method=dv.getUint16(p+10,true),csize=dv.getUint32(p+20,true),fl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),off=dv.getUint32(p+42,true);
  const fname=new TextDecoder().decode(u8.subarray(p+46,p+46+fl));
  if(fname===name){const lfl=dv.getUint16(off+26,true),lxl=dv.getUint16(off+28,true);const data=u8.subarray(off+30+lfl+lxl,off+30+lfl+lxl+csize);
   if(method===0)return new TextDecoder().decode(data);
   const ds=new DecompressionStream("deflate-raw");const out=await new Response(new Blob([data]).stream().pipeThrough(ds)).arrayBuffer();return new TextDecoder().decode(out)}
  p+=46+fl+xl+cl
 }
 throw Error("Not a Word file")
}
async function fromDocx(file){
 const xml=await unzipEntry(await file.arrayBuffer(),"word/document.xml");
 const doc=new DOMParser().parseFromString(xml,"application/xml");const W="http://schemas.openxmlformats.org/wordprocessingml/2006/main";
 const lines=[];
 for(const p of doc.getElementsByTagNameNS(W,"p")){
  let text="",em=0,all=0;
  for(const r of p.getElementsByTagNameNS(W,"r")){
   let t="";for(const c of r.childNodes){if(c.localName==="t")t+=c.textContent;else if(c.localName==="tab")t+=" ";else if(c.localName==="br")t+=" "}
   if(!t.trim()){text+=t;continue}
   const pr=r.getElementsByTagNameNS(W,"rPr")[0];let e=false;
   if(pr){const b=pr.getElementsByTagNameNS(W,"b")[0],h=pr.getElementsByTagNameNS(W,"highlight")[0],c=pr.getElementsByTagNameNS(W,"color")[0],s=pr.getElementsByTagNameNS(W,"shd")[0],u=pr.getElementsByTagNameNS(W,"u")[0];
    const on=x=>x&&!/^(0|false|none)$/i.test(x.getAttributeNS(W,"val")||x.getAttribute("w:val")||"");
    const col=c&&(c.getAttributeNS(W,"val")||c.getAttribute("w:val")||"");const fill=s&&(s.getAttributeNS(W,"fill")||s.getAttribute("w:fill")||"");
    e=on(b)||on(h)||on(u)||(col&&!/^(auto|000000)$/i.test(col))||(fill&&!/^(auto|ffffff)$/i.test(fill))}
   text+=t;all+=t.trim().length;if(e)em+=t.trim().length
  }
  const num=p.getElementsByTagNameNS(W,"numPr")[0];let lvl;
  if(num){const il=num.getElementsByTagNameNS(W,"ilvl")[0];lvl=+(il?.getAttributeNS(W,"val")||il?.getAttribute("w:val")||0)}
  if(text.trim())lines.push({text,emph:all>0&&em/all>.6,lvl})
 }
 // Lists only help when the document numbers questions at one level and options at another
 if(!lines.some(x=>x.lvl>=1))for(const x of lines)delete x.lvl;
 return lines
}
// ---- PDF: text lines with pdf.js (hosted on our own site)
let PDFJS=null;
async function loadPdf(){if(PDFJS)return PDFJS;await new Promise((res,rej)=>{const s=document.createElement("script");s.src="/app/vendor/pdf.min.js";s.onload=res;s.onerror=()=>rej(Error("PDF reader did not load"));document.head.appendChild(s)});
 PDFJS=window.pdfjsLib;PDFJS.GlobalWorkerOptions.workerSrc="/app/vendor/pdf.worker.min.js";return PDFJS}
async function fromPdf(file){const lib=await loadPdf();const pdf=await lib.getDocument({data:await file.arrayBuffer()}).promise;const lines=[];
 for(let n=1;n<=pdf.numPages;n++){const page=await pdf.getPage(n),tc=await page.getTextContent();const rows=[];
  for(const it of tc.items){if(!it.str)continue;const y=Math.round(it.transform[5]),x=it.transform[4];let r=rows.find(r=>Math.abs(r.y-y)<=3);if(!r){r={y,items:[]};rows.push(r)}r.items.push({x,s:it.str,rtl:it.dir==="rtl",bold:/bold|black|heavy/i.test((tc.styles[it.fontName]||{}).fontFamily||it.fontName||"")})}
  rows.sort((a,b)=>b.y-a.y);
  for(const r of rows){const rtl=r.items.filter(i=>i.rtl).length>r.items.length/2;r.items.sort((a,b)=>rtl?b.x-a.x:a.x-b.x);const text=r.items.map(i=>i.s).join(" ").replace(/\s+/g," ");const chars=r.items.reduce((a,i)=>a+i.s.trim().length,0),bold=r.items.filter(i=>i.bold).reduce((a,i)=>a+i.s.trim().length,0);if(text.trim())lines.push({text,emph:chars>0&&bold/chars>.6})}
 }
 // PDFs often print every option in the same weight: only trust bold when a minority of lines use it
 const share=lines.filter(l=>l.emph).length/Math.max(1,lines.length);if(share>.5)lines.forEach(l=>l.emph=false);
 return lines}
async function fromFile(file){const n=file.name.toLowerCase();
 if(n.endsWith(".docx"))return fromDocx(file);
 if(n.endsWith(".pdf"))return fromPdf(file);
 if(n.endsWith(".doc"))throw Error("Old .doc files: open in Word and Save As .docx, then import.");
 return (await file.text()).split(/\r?\n/).map(text=>({text,emph:false}))}
window.RQuiz={parse,fromFile,fromText:t=>parse(String(t||"").split(/\r?\n/)),norm};
})();
