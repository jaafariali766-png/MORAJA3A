'use strict';
/* ====================================================================
   db.js — الثوابت، الأدوات، التخزين المحلي (IndexedDB)، الحساب التربوي
   ==================================================================== */
const LS_KEY='muraja3a.v1';            // مفتاح النسخة الأولى (للترحيل فقط) ونسخة الطوارئ
const APP_VERSION=2;
const DEF_SUBJ={
 ar:{name:'اللغة العربية',short:'العربية',color:'#1f8a63',on:true},
 fr:{name:'اللغة الفرنسية',short:'الفرنسية',color:'#2563a8',on:true},
 math:{name:'الرياضيات',short:'الرياضيات',color:'#b7791f',on:true}};
const PALETTE=['#8e44ad','#c0392b','#16a085','#d35400','#2c3e50','#7f8c8d'];
const SUBJ={};const SK=[];             // SUBJ: كل المواد، SK: المواد المفعّلة فقط
const SCALE={1:'لم يكتسب المهارة',2:'في بداية الاكتساب',3:'في طور التحكم',4:'متمكن من المهارة'};
const LEVELS={1:'الأول ابتدائي',2:'الثاني ابتدائي',3:'الثالث ابتدائي',4:'الرابع ابتدائي',5:'الخامس ابتدائي',6:'السادس ابتدائي'};
const DST={todo:'لم تعالج بعد',doing:'قيد المعالجة',done:'تم تجاوزها'};
const PST={up:['متحسن','b-up'],flat:['مستقر','b-flat'],down:['متراجع','b-down'],na:['لا يكفي للحكم','b-na']};
const ATYPES=['تشخيصي أولي','قبلي','مرحلي','بعدي'];
const BKINDS=['المواظبة','المشاركة','الانضباط','أخرى'];
const MONTHS=['يناير','فبراير','مارس','أبريل','ماي','يونيو','يوليوز','غشت','شتنبر','أكتوبر','نونبر','دجنبر'];
const DEF_DIFF={
 ar:['صعوبة التمييز بين الحروف المتشابهة','صعوبة الربط بين الحرف والصوت','صعوبة فك الرموز والقراءة','ضعف الطلاقة القرائية','صعوبة فهم المقروء','صعوبة استخراج المعلومات من النص','ضعف الإملاء','صعوبة استعمال التراكيب','صعوبة الصرف والتحويل','ضعف التعبير الكتابي','صعوبة بناء الجمل والفقرات'],
 fr:['صعوبة التعرف على الحروف','صعوبة الربط بين الحروف والأصوات','صعوبة قراءة المقاطع والكلمات','ضعف الطلاقة القرائية','صعوبة فهم النصوص','ضعف الرصيد المعجمي','صعوبة القواعد','صعوبة تصريف الأفعال','صعوبة بناء الجمل','ضعف الإنتاج الكتابي'],
 math:['صعوبة قراءة وكتابة الأعداد','عدم التحكم في القيمة المكانية للأرقام','صعوبة المقارنة والترتيب','صعوبة الجمع والطرح','صعوبة الضرب والقسمة','صعوبة التعامل مع الكسور','صعوبة القياس وتحويل الوحدات','صعوبة الهندسة','صعوبة حل المسائل','صعوبة اختيار العملية المناسبة']};
const DEF_SKILL={
 ar:['التمييز بين الحروف المتشابهة','ربط الحرف بالصوت','فك الرموز وقراءة الكلمات والجمل','الطلاقة القرائية','فهم المقروء','استخراج المعلومات من نص','الكتابة الإملائية السليمة','توظيف التراكيب','الصرف والتحويل','التعبير الكتابي','بناء الجمل والفقرات'],
 fr:['التعرف على الحروف','ربط الحروف بالأصوات','قراءة المقاطع والكلمات','الطلاقة القرائية','فهم النصوص','الرصيد المعجمي','القواعد','تصريف الأفعال','بناء الجمل','الإنتاج الكتابي'],
 math:['قراءة الأعداد وكتابتها','القيمة المكانية','المقارنة والترتيب','الجمع والطرح','الضرب والقسمة','الكسور','القياس وتحويل الوحدات','الهندسة','حل المسائل','اختيار العملية المناسبة']};
const DEF_GROUPS=[['دعم القراءة باللغة العربية','ar'],['دعم الفهم القرائي','ar'],['دعم الإملاء','ar'],['دعم الحساب','math'],['دعم حل المسائل','math'],['دعم القراءة باللغة الفرنسية','fr']];

/* ============ أدوات ============ */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>iso(new Date());
const parseD=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const addDays=(s,n)=>{const d=parseD(s);d.setDate(d.getDate()+n);return iso(d)};
const diffDays=(a,b)=>Math.round((parseD(b)-parseD(a))/864e5);
const fmt=s=>{if(!s)return '—';const d=parseD(s);return d.getDate()+' '+MONTHS[d.getMonth()]+' '+d.getFullYear()};
const fmtS=s=>{const d=parseD(s);return d.getDate()+' '+MONTHS[d.getMonth()]};
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const sgp=v=>`<bdi dir="ltr">${v>0?'+':''}${Math.round(v)}%</bdi>`;
const n1=n=>n==null?'—':(Math.round(n*10)/10).toFixed(1);
const ico=n=>`<svg class="i"><use href="#i-${n}"/></svg>`;
const weekStart=s=>addDays(s,-((parseD(s).getDay()+6)%7));
const bKey=(s,b)=>b==='day'?s:b==='month'?s.slice(0,7):weekStart(s);
const bLabel=(k,b)=>b==='day'?fmtS(k):b==='month'?MONTHS[+k.slice(5)-1]+' '+k.slice(0,4):'أسبوع '+fmtS(k);
const lvl=l=>LEVELS[l]||'مستويات مختلطة';
const subjName=k=>SUBJ[k]?SUBJ[k].name:'(مادة محذوفة)';
const subjBadge=s=>{const o=SUBJ[s];if(!o)return '';return `<span class="badge" style="background:${o.color}1f;color:${o.color}">${esc(o.short||o.name)}</span>`};
const scBadge=n=>`<span class="sc s${n||0}" title="${SCALE[n]||''}">${n||'–'}</span>`;
const pBadge=st=>`<span class="badge ${PST[st][1]}">${PST[st][0]}</span>`;
const sColor=v=>v==null?'#cfd8dd':v<1.75?'var(--s1)':v<2.5?'var(--s2)':v<3.4?'var(--s3)':'var(--s4)';
/* تطبيع الأسماء العربية لاكتشاف التكرار */
const nrm=s=>String(s||'').replace(/[ً-ٰٟـ]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/\s+/g,' ').trim().toLowerCase();
function schoolYear(){const d=new Date(),y=d.getFullYear();return d.getMonth()>=8?y+'-'+(y+1):(y-1)+'-'+y}

/* ============ نموذج البيانات ============ */
function defaults(){const diffs=[],skills=[];for(const s of Object.keys(DEF_DIFF)){DEF_DIFF[s].forEach((n,i)=>diffs.push({id:'d_'+s+i,subject:s,name:n}));DEF_SKILL[s].forEach((n,i)=>skills.push({id:'k_'+s+i,subject:s,name:n}))}return{diffs,skills}}
function freshSettings(){return{teacher:'',school:'',year:schoolYear(),alertDays:14,levels:[3,4,5,6],subjects:JSON.parse(JSON.stringify(DEF_SUBJ)),report:{chart:true,sign:true,footer:''},logo:'',backupDays:30,lastBackup:''}}
function fresh(){const d=defaults();return{v:APP_VERSION,settings:freshSettings(),students:[],sessions:[],assessments:[],sdiffs:[],diffs:d.diffs,skills:d.skills,activities:[],groups:[],absences:[],notes:[],surveys:[]}}
const COLS=['students','sessions','assessments','sdiffs','diffs','skills','activities','groups','absences','notes','surveys'];
function normalizeDB(o){
 const f=fresh();o=o||{};
 for(const c of COLS)if(!Array.isArray(o[c]))o[c]=f[c];
 const fs=freshSettings();o.settings=Object.assign(fs,o.settings||{});
 o.settings.report=Object.assign({chart:true,sign:true,footer:''},(o.settings.report||{}));
 if(!o.settings.subjects||!Object.keys(o.settings.subjects).length)o.settings.subjects=fs.subjects;
 if(!Array.isArray(o.settings.levels)||!o.settings.levels.length)o.settings.levels=[3,4,5,6];
 const am={'تشخيصي':'تشخيصي أولي','تكويني':'مرحلي','إجمالي':'بعدي'};
 o.assessments.forEach(a=>{if(am[a.type])a.type=am[a.type];if(a.skillId===undefined)a.skillId=''});
 o.sdiffs.forEach(r=>{if(!r.hist)r.hist=[{date:r.since,status:r.status}]});
 o.students.forEach(s=>{if(!s.diag)s.diag={};if(!s.subjects)s.subjects=[]});
 o.v=APP_VERSION;
 return o;
}
let DB=fresh();
let STORE_MODE='idb';
const stu=id=>DB.students.find(s=>s.id===id);
const skillBy=id=>DB.skills.find(s=>s.id===id);
const diffBy=id=>DB.diffs.find(s=>s.id===id);
const actBy=id=>DB.activities.find(s=>s.id===id);
const grpBy=id=>DB.groups.find(s=>s.id===id);
function syncSubjects(){
 for(const k of Object.keys(SUBJ))delete SUBJ[k];
 Object.assign(SUBJ,DB.settings.subjects);
 SK.length=0;for(const k in SUBJ)if(SUBJ[k].on!==false)SK.push(k);
}
const lvList=()=>DB.settings.levels.slice().sort();

/* ============ التخزين: IndexedDB (مع نسخة طوارئ localStorage) ============ */
let _db=null,_t=null,_dirty=false;
function idbOpen(){return new Promise((res,rej)=>{
 if(!window.indexedDB)return rej(new Error('no idb'));
 const r=indexedDB.open('muraja3a',2);
 r.onupgradeneeded=()=>{const d=r.result;[...COLS,'meta'].forEach(s=>{if(!d.objectStoreNames.contains(s))d.createObjectStore(s,{keyPath:'id'})})};
 r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);r.onblocked=()=>rej(new Error('blocked'))})}
const idbAll=s=>new Promise((res,rej)=>{const r=_db.transaction(s).objectStore(s).getAll();r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
async function dbInit(){
 try{
  _db=await idbOpen();
  const meta=await idbAll('meta'),st=meta.find(m=>m.id==='settings');
  if(st){const o={settings:st.data};for(const c of COLS)o[c]=await idbAll(c);DB=normalizeDB(o)}
  else{
   let old=null;try{const r=localStorage.getItem(LS_KEY);if(r)old=JSON.parse(r)}catch(e){}
   DB=normalizeDB(old);save();            // ترحيل من النسخة الأولى (إن وُجدت) أو بدء نظيف
  }
 }catch(e){
  STORE_MODE='ls';
  try{const r=localStorage.getItem(LS_KEY);DB=normalizeDB(r?JSON.parse(r):null)}catch(_){DB=fresh()}
 }
 syncSubjects();
 if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
}
function flush(){
 if(!_dirty)return Promise.resolve();_dirty=false;
 if(STORE_MODE==='ls'){try{localStorage.setItem(LS_KEY,JSON.stringify(DB))}catch(e){if(window.toast)toast('تعذر حفظ البيانات على هذا الجهاز')}return Promise.resolve()}
 return new Promise(res=>{
  try{
   const tx=_db.transaction([...COLS,'meta'],'readwrite');
   COLS.forEach(c=>{const s=tx.objectStore(c);s.clear();DB[c].forEach(r=>s.put(r))});
   tx.objectStore('meta').put({id:'settings',data:DB.settings});
   tx.oncomplete=()=>res();tx.onerror=tx.onabort=()=>{if(window.toast)toast('تعذر حفظ البيانات');res()};
  }catch(e){if(window.toast)toast('تعذر حفظ البيانات');res()}
 });
}
function save(){_dirty=true;clearTimeout(_t);_t=setTimeout(flush,60)}
addEventListener('pagehide',flush);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush()});
function backupJSON(){DB.settings.lastBackup=today();save();return JSON.stringify(DB,null,1)}
function restoreJSON(txt){const o=JSON.parse(txt);if(!o||!Array.isArray(o.students)||!Array.isArray(o.sessions))throw new Error('bad');DB=normalizeDB(o);syncSubjects();save()}

/* ============ الحساب التربوي ============ */
function resultsFor(sid){
 const out=[];
 for(const s of DB.sessions){const p=s.parts.find(x=>x.sid===sid);if(p&&p.score>=1)out.push({date:s.date,ts:s.ts,subject:s.subject,skillId:s.skillId,diffId:s.diffId,score:p.score,sess:s.id,note:p.note||''})}
 return out.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.ts-b.ts);
}
/* الدرجة المرجعية = آخر تقييم قبل بداية الفترة (إن وُجد) وإلا أول تقييم داخلها؛ الدرجة الحالية = آخر تقييم داخل الفترة.
   مؤشر التطور = متوسط (الحالية − المرجعية) للمهارات المقيَّمة مرتين فأكثر ÷ 3 × 100 */
function progress(sid,o={}){
 const from=o.from||'',to=o.to||'9999-12-31';
 const all=resultsFor(sid).filter(r=>!o.subject||r.subject===o.subject);
 const by={};all.forEach(r=>(by[r.skillId]=by[r.skillId]||[]).push(r));
 const rows=[];
 for(const k in by){
  const arr=by[k];const inR=arr.filter(r=>(!from||r.date>=from)&&r.date<=to);
  if(!inR.length)continue;
  const before=from?arr.filter(r=>r.date<from).pop():null;
  const last=inR[inR.length-1],base=before||inR[0];
  rows.push({skillId:k,subject:last.subject,first:base.score,last:last.score,delta:last.score-base.score,comparable:base!==last,n:inR.length,baseDate:base.date,lastDate:last.date});
 }
 const comp=rows.filter(r=>r.comparable);
 const idx=comp.length?avg(comp.map(r=>r.delta))/3*100:null;
 const status=idx==null?'na':idx>0?'up':idx<0?'down':'flat';
 return{rows,comp,idx,status,avgFirst:avg(rows.map(r=>r.first)),avgLast:avg(rows.map(r=>r.last)),up:comp.filter(r=>r.delta>0).length,down:comp.filter(r=>r.delta<0).length};
}
function skillStates(sid,subject){
 const last={};resultsFor(sid).forEach(r=>{if(!subject||r.subject===subject)last[r.skillId]=r});
 const out={acq:[],prog:[],none:[]};
 for(const k in last){const r=last[k];(r.score===4?out.acq:r.score===1?out.none:out.prog).push(r)}
 return out;
}
const openDiffs=sid=>DB.sdiffs.filter(x=>x.sid===sid&&x.status!=='done');
function studentStats(s){
 const pr=progress(s.id),st=skillStates(s.id),od=openDiffs(s.id);
 const latest=[...st.acq,...st.prog,...st.none];
 const struggle=od.length>0||st.none.length>0||st.prog.some(r=>r.score<=2);
 return{s,pr,st,od,struggle,level:avg(latest.map(r=>r.score)),sessions:DB.sessions.filter(x=>x.parts.some(p=>p.sid===s.id)).length};
}
function setDiffStatus(rec,status,date){
 date=date||today();if(rec.status===status)return;
 rec.status=status;rec.hist=rec.hist||[];rec.hist.push({date,status});rec.resolved=status==='done'?date:'';
}
function newSDiff(sid,diffId,status,since){return{id:uid(),sid,diffId,status,since,resolved:status==='done'?since:'',hist:[{date:since,status}]}}
function buildAlerts(){
 const days=+DB.settings.alertDays||14,t=today(),out=[];
 for(const s of DB.students){
  const res=resultsFor(s.id);const last=res.length?res[res.length-1].date:null;
  if(!res.length){if(diffDays(s.joinDate||t,t)>=days)out.push({sid:s.id,k:'r',t:`لم تُسجَّل له أي حصة أو تقييم منذ التحاقه (${fmt(s.joinDate)})`});continue}
  if(diffDays(last,t)>=days){out.push({sid:s.id,k:'r',t:`لا توجد حصة مسجلة منذ ${diffDays(last,t)} يوماً`});continue}
  const pr=progress(s.id,{from:addDays(t,-days),to:t});
  if(pr.comp.length&&pr.idx<=0)out.push({sid:s.id,k:'a',t:`لم يسجل تقدماً خلال آخر ${days} يوماً`});
 }
 return out;
}
function diffSummary(sid,from,to,subject){
 const first=resultsFor(sid)[0];const fs=first?first.date:null;
 const recs=DB.sdiffs.filter(x=>x.sid===sid&&(!subject||(diffBy(x.diffId)||{}).subject===subject));
 const out={done:[],persist:[],fresh:[]};
 for(const r of recs){
  if(r.status==='done'){if(!r.resolved||((!from||r.resolved>=from)&&r.resolved<=to))out.done.push(r);continue}
  if(r.since>to)continue;
  if(fs&&r.since>fs&&(!from||r.since>=from))out.fresh.push(r);else out.persist.push(r);
 }
 return out;
}
/* أنشطة مقترحة من بنك الأنشطة لصعوبة معينة (حسب الربط الذي أنشأه الأستاذ) */
const actsForDiff=id=>DB.activities.filter(a=>a.diffId===id);
function recos(sid,rows){
 const out=[];const st=skillStates(sid);
 st.none.slice(0,4).forEach(r=>out.push(`إعادة بناء المهارة «${(skillBy(r.skillId)||{}).name}» (${subjName(r.subject)}) بأنشطة محسوسة وخطوات صغيرة مع تغذية راجعة فورية.`));
 st.prog.filter(r=>r.score===2).slice(0,3).forEach(r=>out.push(`مواصلة التدريب الموجَّه على «${(skillBy(r.skillId)||{}).name}» مع تنويع التمارين.`));
 st.prog.filter(r=>r.score===3).slice(0,3).forEach(r=>out.push(`الانتقال بالمهارة «${(skillBy(r.skillId)||{}).name}» إلى تمارين مستقلة لتثبيت التحكم.`));
 openDiffs(sid).filter(x=>x.status==='todo').slice(0,3).forEach(x=>{const a=actsForDiff(x.diffId)[0];out.push(`برمجة حصة لمعالجة «${(diffBy(x.diffId)||{}).name}» التي لم تُعالج بعد`+(a?` (نشاط مقترح من البنك: ${a.name}).`:'.'))});
 if(rows&&rows.down)out.push('مراجعة طريقة المعالجة في المهارات التي سجلت تراجعاً، وإعادة تقويمها بعد حصتين.');
 if(st.acq.length&&!out.length)out.push('تعزيز المكتسبات بأنشطة توسيعية وتقليص وتيرة الدعم تدريجياً.');
 return out;
}

/* ============ المساعد التربوي المحلي (قواعد صريحة، بلا ذكاء اصطناعي خارجي) ============ */
function insights(){
 const t=today(),days=+DB.settings.alertDays||14;
 const dc={};DB.sdiffs.filter(r=>r.status!=='done'&&stu(r.sid)).forEach(r=>{(dc[r.diffId]=dc[r.diffId]||new Set()).add(r.sid)});
 const common=Object.entries(dc).map(([id,set])=>({diff:diffBy(id),n:set.size,sids:[...set]})).filter(x=>x.diff).sort((a,b)=>b.n-a.n);
 const noProg=[],reeval=[],stuckBy={},overcomeSk=[];
 for(const s of DB.students){
  const res=resultsFor(s.id),pr=progress(s.id),sesN=new Set(res.map(r=>r.sess)).size;
  if(sesN>=3&&pr.comp.length&&pr.idx<=0)noProg.push({s,idx:pr.idx,sesN,comp:pr.comp.length});
  const as=DB.assessments.filter(a=>a.sid===s.id).map(a=>a.date).sort().pop();
  const why=[];
  if(res.length||DB.sdiffs.some(r=>r.sid===s.id)){
   if(!as)why.push('لا يتوفر أي تقويم منقَّط على 20');else if(diffDays(as,t)>=30)why.push(`آخر تقويم منقَّط منذ ${diffDays(as,t)} يوماً`);
   const single=pr.rows.filter(r=>!r.comparable).length;if(single>=3)why.push(`${single} مهارات قُيِّمت مرة واحدة فقط ولا يمكن الحكم على تطورها`);
  }
  if(why.length)reeval.push({s,why});
  const by={};res.forEach(r=>(by[r.skillId]=by[r.skillId]||[]).push(r));
  for(const k in by){
   const a=by[k];
   if(a.length>=2&&a[a.length-1].score<=2&&a[a.length-1].score<=a[0].score)(stuckBy[k]=stuckBy[k]||[]).push(s.id);
   const l=a[a.length-1];
   if(l.score===4&&a.length>1&&a.some(x=>x.score<4)&&diffDays(l.date,t)<=30)overcomeSk.push({s,skillId:k,date:l.date});
  }
 }
 const stuck=Object.entries(stuckBy).map(([k,a])=>({skill:skillBy(k),n:a.length,sids:a})).filter(x=>x.skill).sort((a,b)=>b.n-a.n);
 const overcomeDiff=DB.sdiffs.filter(r=>r.status==='done'&&stu(r.sid)&&r.resolved&&diffDays(r.resolved,t)<=30);
 return{common,noProg,reeval,stuck,overcomeSk,overcomeDiff,days};
}
