'use strict';
/* ====================================================================
   surveys.js — استمارات الأساتذة لرصد الصعوبات: تنزيل الاستمارة، استيراد النتائج،
   التحليل، وإدراج التلاميذ في التطبيق. (كل شيء محلي، دون خادم)
   ==================================================================== */
const SV_LIMITS={students:2000,diffs:80,text:600};

/* ---- تنزيل ملف الاستمارة (يحمل بنك الصعوبات الحالي) ---- */
function surveyConfig(){
 const diffs={};SK.forEach(k=>diffs[k]=DB.diffs.filter(d=>d.subject===k).map(d=>d.name));
 return{title:'استمارة رصد الصعوبات والتعثرات الدراسية'+(DB.settings.school?' — '+DB.settings.school:''),year:DB.settings.year,levels:lvList(),subjects:SK.map(k=>({k,name:SUBJ[k].name,color:SUBJ[k].color})),diffs};
}
function downloadSurveyForm(){
 if(typeof SURVEY_TPL==='undefined')return toast('قالب الاستمارة غير متوفر');
 const html=SURVEY_TPL.replace('__CFG__',()=>JSON.stringify(surveyConfig()).replace(/</g,'\\u003c'));
 dlBlob(html,'survey-form.html','text/html');toast('تم تنزيل ملف الاستمارة — أرسله إلى الأساتذة');
}

/* ---- استيراد النتائج ---- */
function svParse(text){
 text=String(text||'').trim();if(!text)throw new Error('فارغ');
 if(text.startsWith('MRJ1:'))text=decodeURIComponent(escape(atob(text.slice(5).replace(/\s+/g,''))));
 const o=JSON.parse(text);
 if(!o||o.type!=='muraja3a-survey'||!Array.isArray(o.students)||!o.id)throw new Error('ليس ملف استمارة صالحاً');
 const cut=(s,n=SV_LIMITS.text)=>String(s??'').slice(0,n);
 const students=o.students.slice(0,SV_LIMITS.students).map(s=>{
  const diffs={};
  if(s&&s.diffs&&typeof s.diffs==='object')for(const k of Object.keys(s.diffs).slice(0,12)){if(Array.isArray(s.diffs[k]))diffs[cut(k,30)]=s.diffs[k].slice(0,SV_LIMITS.diffs).map(x=>cut(x,200)).filter(Boolean)}
  const lv=Math.round(+s.level);
  return{name:cut(s.name,120).trim(),level:lv>=1&&lv<=6?lv:0,none:!!s.none,reviewed:!!s.reviewed,diffs,note:cut(s.note)};
 }).filter(s=>s.name&&s.level);
 return{id:cut(o.id,40),created:cut(o.created,40),teacher:cut(o.teacher,120),school:cut(o.school,160),year:cut(o.year,20),levels:(Array.isArray(o.levels)?o.levels:[]).map(Number).filter(n=>n>=1&&n<=6),students};
}
function svImport(texts){
 let ok=0,dup=0,bad=0;
 texts.forEach(t=>{try{const o=svParse(t);if(DB.surveys.some(s=>s.id===o.id)){dup++;return}DB.surveys.push(Object.assign(o,{importedAt:today(),enrolled:false}));ok++}catch(e){bad++}});
 if(ok)save();
 toast(`استُوردت ${ok} استمارة`+(dup?` · ${dup} مكررة تُجوهلت`:'')+(bad?` · ${bad} غير صالحة`:''));
 render();
}

/* ---- التجميع والتحليل ---- */
function svFlat(f){
 const out=[];
 for(const sv of DB.surveys){
  if(f.teacher&&sv.id!==f.teacher)continue;
  for(const st of sv.students){
   if(f.level&&String(st.level)!==f.level)continue;
   const diffs=[];
   for(const k of Object.keys(st.diffs)){if(f.subject&&k!==f.subject)continue;st.diffs[k].forEach(d=>diffs.push({k,d}))}
   out.push({sv,st,diffs});
  }
 }
 return out;
}
const pct=(a,b)=>b?Math.round(a/b*100):0;
const hbars=(items,max)=>`<div class="hbs">${items.map(i=>`<div class="hb"><div class="hbl">${i.label}</div><div class="hbt"><i style="width:${max?Math.max(2,i.v/max*100):0}%;background:${i.color||'#1d6fa5'}"></i></div><div class="hbv">${i.txt}</div></div>`).join('')}</div>`;
function surveyReport(f){
 const rows=svFlat(f),N=rows.length,withD=rows.filter(r=>r.diffs.length),nD=withD.length;
 const reviewed=rows.filter(r=>r.st.reviewed||r.st.none||Object.keys(r.st.diffs).length).length;
 const sn=k=>SUBJ[k]?SUBJ[k].name:k,sc=k=>SUBJ[k]?SUBJ[k].color:'#7f8c8d';
 const dc={};rows.forEach(r=>r.diffs.forEach(x=>{const key=x.k+'|'+x.d;dc[key]=(dc[key]||0)+1}));
 const top=Object.entries(dc).map(([key,n])=>{const [k,d]=key.split('|');return{k,d,n}}).sort((a,b)=>b.n-a.n);
 const levels=[...new Set(rows.map(r=>r.st.level))].sort();
 const subs=[...new Set(rows.flatMap(r=>Object.keys(r.st.diffs)))].filter(k=>!f.subject||k===f.subject);
 const heat=l=>subs.map(k=>{const a=rows.filter(r=>r.st.level===l);const n=a.filter(r=>(r.st.diffs[k]||[]).length).length,p=pct(n,a.length);return `<span style="display:block;background:rgba(201,71,63,${(p/100*.65).toFixed(2)});padding:2px 8px;border-radius:6px;text-align:center">${p}% <span class="mut sm">(${n})</span></span>`});
 const svs=DB.surveys.filter(s=>!f.teacher||s.id===f.teacher);
 const byT=svs.map(sv=>{const a=rows.filter(r=>r.sv===sv);const w=a.filter(r=>r.diffs.length).length;return[`<b>${esc(sv.teacher)}</b>`,esc(sv.school),sv.levels.map(l=>LEVELS[l]).join('، '),String(a.length),String(w),pct(w,a.length)+'%']});
 const need=withD.slice().sort((a,b)=>b.diffs.length-a.diffs.length).slice(0,15);
 const notes=rows.filter(r=>r.st.note&&r.st.note.trim()).slice(0,40);
 const none=!N;
 return{title:'تحليل استمارات رصد الصعوبات (الأساتذة)',sub:[f.level?LEVELS[f.level]:'كل المستويات',f.subject?sn(f.subject):'كل المواد',f.teacher?'استمارة واحدة':'كل الاستمارات ('+svs.length+')'].join(' — '),
  kpis:[{l:'استمارات واردة',v:svs.length},{l:'تلاميذ شملهم الرصد',v:N},{l:'لديهم صعوبة فأكثر',v:'<bdi dir="ltr">'+nD+' · '+pct(nD,N)+'%</bdi>'},{l:'متوسط الصعوبات لكل تلميذ معنيّ',v:nD?n1(withD.reduce((s,r)=>s+r.diffs.length,0)/nD):'—'},{l:'لم تُراجَع بياناتهم',v:N-reviewed}],
  blocks:none?[]:[
   {h:'الصعوبات الأكثر انتشاراً',html:hbars(top.slice(0,12).map(t=>({label:esc(t.d)+' <span class="mut sm">('+esc(sn(t.k))+')</span>',v:t.n,txt:t.n+' · '+pct(t.n,N)+'%',color:sc(t.k)})),top[0]?top[0].n:0),table:{head:['#','المادة','الصعوبة','عدد التلاميذ','% من التلاميذ'],rows:top.slice(0,30).map((t,i)=>[String(i+1),esc(sn(t.k)),esc(t.d),String(t.n),pct(t.n,N)+'%'])},note:'النسبة محسوبة من مجموع التلاميذ الذين شملهم الرصد بعد تطبيق المرشحات.'},
   {h:'حسب المادة',table:{head:['المادة','تلاميذ لديهم صعوبة','% من التلاميذ','مجموع الصعوبات المرصودة'],rows:subs.map(k=>{const a=rows.filter(r=>(r.st.diffs[k]||[]).length);return[esc(sn(k)),String(a.length),pct(a.length,N)+'%',String(a.reduce((s,r)=>s+r.st.diffs[k].length,0))]})}},
   {h:'حسب المستوى الدراسي',table:{head:['المستوى','تلاميذ','لديهم صعوبة','%','متوسط الصعوبات (للمعنيّين)','أكثر صعوبة شيوعاً'],rows:levels.map(l=>{const a=rows.filter(r=>r.st.level===l),w=a.filter(r=>r.diffs.length);const c={};w.forEach(r=>r.diffs.forEach(x=>c[x.d]=(c[x.d]||0)+1));const t=Object.entries(c).sort((x,y)=>y[1]-x[1])[0];return[LEVELS[l],String(a.length),String(w.length),pct(w.length,a.length)+'%',w.length?n1(w.reduce((s,r)=>s+r.diffs.length,0)/w.length):'—',t?esc(t[0])+' ('+t[1]+')':'—']})}},
   {h:'خريطة حرارية: نسبة التلاميذ المتعثرين (المستوى × المادة)',table:{head:['المستوى',...subs.map(k=>esc(sn(k)))],rows:levels.map(l=>[LEVELS[l],...heat(l)])}},
   {h:'حسب الأستاذ والمؤسسة',table:{head:['الأستاذ(ة)','المؤسسة','المستويات','تلاميذ','لديهم صعوبة','%'],rows:byT}},
   {h:'التلاميذ الأكثر حاجة إلى دعم (أكبر عدد من الصعوبات)',table:{head:['التلميذ','المستوى','المؤسسة','عدد الصعوبات','المواد'],rows:need.map(r=>[`<b>${esc(r.st.name)}</b>`,LEVELS[r.st.level],esc(r.sv.school),String(r.diffs.length),[...new Set(r.diffs.map(x=>sn(x.k)))].map(esc).join('، ')])}},
   notes.length?{h:'ملاحظات الأساتذة',table:{head:['التلميذ','الأستاذ(ة)','الملاحظة'],rows:notes.map(r=>[esc(r.st.name),esc(r.sv.teacher),esc(r.st.note)])}}:null
  ]};
}

/* ---- إدراج التلاميذ المرصودين في «المتعلمون» ---- */
function svEnrollPlan(sv){
 const rows=sv.students.filter(s=>Object.values(s.diffs).some(a=>a.length));
 let nNew=0,nOld=0;rows.forEach(s=>{if(DB.students.some(x=>x.level===s.level&&nrm(x.name)===nrm(s.name)))nOld++;else nNew++});
 return{rows,nNew,nOld};
}
function svEnroll(sv){
 const {rows}=svEnrollPlan(sv);let ns=0,nd=0;
 for(const s of rows){
  let st=DB.students.find(x=>x.level===s.level&&nrm(x.name)===nrm(s.name));
  const subs=Object.keys(s.diffs).filter(k=>SUBJ[k]&&s.diffs[k].length);
  if(!st){st={id:uid(),name:s.name,level:s.level,group:sv.school||'',joinDate:today(),subjects:subs,info:'مصدر الرصد: استمارة الأستاذ(ة) '+sv.teacher,notes:s.note||'',reco:'',diag:{}};DB.students.push(st);ns++}
  else subs.forEach(k=>{if(!st.subjects.includes(k))st.subjects.push(k)});
  for(const k of subs)for(const name of s.diffs[k]){
   let d=DB.diffs.find(x=>x.subject===k&&nrm(x.name)===nrm(name));
   if(!d){d={id:uid(),subject:k,name};DB.diffs.push(d)}
   if(!DB.sdiffs.some(r=>r.sid===st.id&&r.diffId===d.id)){DB.sdiffs.push(newSDiff(st.id,d.id,'todo',today()));nd++}
  }
 }
 sv.enrolled=true;save();toast(`أُدرج ${ns} تلميذاً جديداً و${nd} صعوبة في ملفاتهم`);render();
}

/* ---- الصفحة ---- */
function pageSurveys(){
 const f=ui.sv,svs=DB.surveys;
 const lvs=[...new Set(svs.flatMap(s=>s.students.map(x=>x.level)))].sort();
 let analysis='';
 if(svs.length){const R=surveyReport(f);CUR_REPORT=R;CUR_STUDENT=null;analysis=`<div class="card mb noprint"><div class="filters"><select data-bind="sv.level" data-part="surveysAll"><option value="">كل المستويات</option>${lvs.map(l=>`<option value="${l}" ${f.level===String(l)?'selected':''}>${LEVELS[l]}</option>`).join('')}</select><select data-bind="sv.subject" data-part="surveysAll">${subjOpts(f.subject,'كل المواد')}</select><select data-bind="sv.teacher" data-part="surveysAll"><option value="">كل الأساتذة</option>${svs.map(s=>`<option value="${esc(s.id)}" ${f.teacher===s.id?'selected':''}>${esc(s.teacher)} — ${esc(s.school)}</option>`).join('')}</select></div></div>${R.blocks.length?renderReport(R):'<div class="empty">لا معطيات مطابقة للمرشحات.</div>'}`}
 return `<div class="ph noprint"><div><h1>استمارات الأساتذة</h1><p>رصد الصعوبات والتعثرات لدى التلاميذ بشكل جماعي، وتحليلها هنا</p></div><div class="row"><button class="btn primary" data-act="svForm">${ico('down')}تنزيل استمارة الأساتذة</button>${svs.length?`<button class="btn" data-act="print">${ico('print')}طباعة / PDF</button><button class="btn" data-act="rpExcel">${ico('down')}Excel</button>`:''}</div></div>
 <div class="grid g2 mb noprint">
  <div class="card"><h3>${ico('file')}كيف تعمل؟</h3><ol style="margin:0;padding-inline-start:20px"><li>نزّل ملف الاستمارة وأرسله إلى الأساتذة (واتساب، بريد…). يعمل عندهم دون إنترنت، على الهاتف أو الحاسوب.</li><li>يختار الأستاذ مستوياته، يكتب أسماء تلاميذه، ويضع علامة أمام صعوبات كل تلميذ.</li><li>يرسل لك ملف النتائج (أو رمزاً نصياً)، فتستورده هنا ويظهر التحليل فوراً.</li></ol><p class="mut sm" style="margin:8px 0 0">لا تمر البيانات عبر أي خادم: تنتقل فقط بالطريقة التي تختارها أنت والأستاذ.</p></div>
  <div class="card"><h3>${ico('up')}استيراد النتائج</h3><div class="row mb"><label class="btn primary">${ico('up')}اختيار ملفات النتائج<input type="file" accept=".json,.txt,application/json" multiple data-chg="svFiles" style="display:none"></label></div><label class="sm mut">أو ألصق الرمز النصي الذي أرسله الأستاذ:</label><textarea id="svCode" placeholder="MRJ1:..." style="min-height:64px;direction:ltr"></textarea><div style="margin-top:8px"><button class="btn" data-act="svPaste">استيراد من الرمز</button></div></div>
 </div>
 ${svs.length?`<div class="card mb noprint"><h3>${ico('users')}الاستمارات الواردة (${svs.length})</h3><div class="tw"><table class="tbl"><tr><th>الأستاذ(ة)</th><th>المؤسسة</th><th>المستويات</th><th>تلاميذ</th><th>لديهم صعوبة</th><th>أُنجزت</th><th></th></tr>${svs.map(s=>{const w=s.students.filter(x=>Object.values(x.diffs).some(a=>a.length)).length;return `<tr><td><b>${esc(s.teacher)}</b></td><td>${esc(s.school)}</td><td>${s.levels.map(l=>LEVELS[l]).join('، ')}</td><td>${s.students.length}</td><td>${w}</td><td>${s.created?fmt(s.created.slice(0,10)):'—'}</td><td><div class="row" style="flex-wrap:nowrap"><button class="btn sm ${s.enrolled?'':'green'}" data-act="svEnroll" data-id="${esc(s.id)}" title="إضافة التلاميذ المعنيين وصعوباتهم إلى المتعلمين">${s.enrolled?'أُدرجت ✔':'إدراج في المتعلمين'}</button><button class="btn sm danger" data-act="svDel" data-id="${esc(s.id)}">${ico('trash')}</button></div></td></tr>`}).join('')}</table></div></div>`:'<div class="card noprint"><div class="empty"><b>لا استمارات واردة بعد</b>نزّل الاستمارة وأرسلها إلى الأساتذة، ثم استورد نتائجهم هنا.</div></div>'}
 ${analysis}`;
}
const SURVEY_ACT={
 svForm(){downloadSurveyForm()},
 svPaste(){const t=$('#svCode').value;if(!t.trim())return toast('ألصق الرمز أولاً');svImport([t])},
 svDel(el){const s=DB.surveys.find(x=>x.id===el.dataset.id);confirmBox(`حذف استمارة «${esc(s.teacher)}» ونتائجها؟ (لا يُحذف التلاميذ الذين أُدرجوا سابقاً)`,()=>{DB.surveys=DB.surveys.filter(x=>x.id!==s.id);if(ui.sv.teacher===s.id)ui.sv.teacher='';save();render()})},
 svEnroll(el){
  const sv=DB.surveys.find(x=>x.id===el.dataset.id),p=svEnrollPlan(sv);
  if(!p.rows.length)return toast('لا تلاميذ لديهم صعوبات في هذه الاستمارة');
  modal('إدراج التلاميذ في «المتعلمون»',`<p>سيُضاف <b>${p.nNew}</b> تلميذاً جديداً${p.nOld?`، وسيُستكمل ملف <b>${p.nOld}</b> تلاميذ موجودين أصلاً (بالاسم والمستوى)`:''}، مع تسجيل صعوباتهم بحالة «لم تعالج بعد».</p><p class="mut sm">لا يُحذف أو يُعدَّل أي شيء موجود، ولا تُنشأ نسخ مكررة.</p>`,()=>{svEnroll(sv);return true},'إدراج');
 }
};
const SURVEY_CHG={
 svFiles(el){
  const files=[...el.files];if(!files.length)return;
  Promise.all(files.map(f=>new Promise(res=>{const r=new FileReader();r.onload=()=>res(String(r.result));r.onerror=()=>res('');r.readAsText(f)}))).then(t=>svImport(t));
  el.value='';
 }
};
