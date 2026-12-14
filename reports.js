'use strict';
/* ====================================================================
   reports.js — الرسوم البيانية، التقارير، التصدير والاستيراد (Excel/CSV)
   ==================================================================== */

/* ============ الرسوم البيانية (SVG بدون مكتبات) ============ */
function lineChart(keys,series,o={}){
 const W=o.w||680,H=o.h||250,pl=34,pr=16,pt=14,pb=34,iw=W-pl-pr,ih=H-pt-pb;
 const n=keys.length;const x=i=>pl+(n===1?iw/2:i*iw/(n-1));const y=v=>pt+ih-(v-1)/3*ih;
 let g='';
 for(let v=1;v<=4;v++)g+=`<line x1="${pl}" x2="${W-pr}" y1="${y(v)}" y2="${y(v)}" stroke="#e3ebf0"/><text x="${pl-8}" y="${y(v)+4}" text-anchor="end" font-size="11" fill="#5b6e7a">${v}</text>`;
 const step=Math.ceil(n/8);
 keys.forEach((k,i)=>{if(i%step===0||i===n-1)g+=`<text x="${x(i)}" y="${H-12}" text-anchor="${n>1&&i===n-1?'end':n>1&&i===0?'start':'middle'}" font-size="10.5" fill="#5b6e7a">${esc(k.label)}</text>`});
 series.forEach(s=>{
  const pts=s.pts.map((v,i)=>v==null?null:[x(i),y(v),v,keys[i].label]).filter(Boolean);
  if(pts.length>1)g+=`<polyline fill="none" stroke="${s.color}" stroke-width="2.5" stroke-linejoin="round" points="${pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')}"/>`;
  pts.forEach(p=>g+=`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4.5" fill="#fff" stroke="${s.color}" stroke-width="2.5"><title>${esc(s.name)} — ${esc(p[3])}: <bdi dir="ltr">${n1(p[2])} / 4</bdi></title></circle>`);
 });
 return `<svg class="chart" dir="ltr" viewBox="0 0 ${W} ${H}" role="img" aria-label="تطور مستوى الاكتساب">${g}</svg>`;
}
function legend(series,note=true){return `<div class="legend">${series.map(s=>`<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}${note?'<span class="mut">المحور العمودي: متوسط درجات الاكتساب (1 إلى 4)</span>':''}</div>`}
/* أعمدة مجمَّعة: cats=[{label}], series=[{name,color,vals}] */
function barChart(cats,series,o={}){
 const W=o.w||680,H=o.h||230,pl=36,pr=10,pt=18,pb=34,iw=W-pl-pr,ih=H-pt-pb,max=o.max||20;
 const y=v=>pt+ih-v/max*ih;let g='';
 for(let i=0;i<=4;i++){const v=max/4*i;g+=`<line x1="${pl}" x2="${W-pr}" y1="${y(v)}" y2="${y(v)}" stroke="#e3ebf0"/><text x="${pl-6}" y="${y(v)+4}" text-anchor="end" font-size="11" fill="#5b6e7a">${Math.round(v*10)/10}</text>`}
 const gw=iw/cats.length,bw=Math.min(38,gw*.75/series.length);
 cats.forEach((c,i)=>{
  const cx=pl+gw*i+gw/2;g+=`<text x="${cx}" y="${H-12}" text-anchor="middle" font-size="11" fill="#5b6e7a">${esc(c.label)}</text>`;
  series.forEach((s,j)=>{const v=s.vals[i];if(v==null)return;const bx=cx-bw*series.length/2+bw*j,h=v/max*ih;
   g+=`<rect x="${bx.toFixed(1)}" y="${(pt+ih-h).toFixed(1)}" width="${(bw-3).toFixed(1)}" height="${h.toFixed(1)}" rx="4" fill="${s.color}"><title>${esc(s.name)} — ${esc(c.label)}: ${n1(v)}</title></rect><text x="${(bx+bw/2-1.5).toFixed(1)}" y="${(pt+ih-h-4).toFixed(1)}" text-anchor="middle" font-size="10.5" fill="#1a2b36">${n1(v)}</text>`});
 });
 return `<svg class="chart" dir="ltr" viewBox="0 0 ${W} ${H}" role="img">${g}</svg>`;
}
/* مقارنة نتائج التقويمات (على 20) بين المراحل الأربع، لكل مادة */
function stageChart(sid,from,to){
 const as=DB.assessments.filter(a=>a.sid===sid&&(!from||a.date>=from)&&(!to||a.date<=to));
 const series=SK.map(k=>({name:SUBJ[k].short,color:SUBJ[k].color,vals:ATYPES.map(t=>{const a=as.filter(x=>x.subject===k&&x.type===t).map(x=>x.score);return a.length?avg(a):null})})).filter(s=>s.vals.some(v=>v!=null));
 if(!series.length)return '';
 return barChart(ATYPES.map(t=>({label:t})),series)+legend(series,false)+'<div class="mut sm">النقطة على 20 — مستقلة تماماً عن سلم اكتساب المهارات (1 إلى 4).</div>';
}

/* ============ مساعدات التقارير ============ */
const txt=h=>{const d=document.createElement('div');d.innerHTML=h;return d.textContent.trim()};
const tableHTML=t=>`<div class="tw"><table class="tbl"><tr>${t.head.map(h=>`<th>${h}</th>`).join('')}</tr>${t.rows.length?t.rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${t.head.length}" class="mut">لا معطيات في هذه الفترة.</td></tr>`}</table></div>`;
function allRes(from,to){const o=[];for(const s of DB.sessions){if(from&&s.date<from)continue;if(to&&s.date>to)continue;for(const p of s.parts)if(p.score>=1&&stu(p.sid))o.push({sid:p.sid,date:s.date,ts:s.ts,subject:s.subject,skillId:s.skillId,diffId:s.diffId,score:p.score,sess:s.id,note:p.note||''})}return o}
function seriesBy(res,bucket,groups){ // groups:[{name,color,fn}]
 const keys=[...new Set(res.map(r=>bKey(r.date,bucket)))].sort().map(k=>({k,label:bLabel(k,bucket)}));
 const series=groups.map(g=>({name:g.name,color:g.color,pts:keys.map(k=>{const a=res.filter(r=>bKey(r.date,bucket)===k.k&&g.fn(r)).map(r=>r.score);return a.length?avg(a):null})})).filter(s=>s.pts.some(v=>v!=null));
 return{keys,series};
}
const subjGroups=()=>SK.map(k=>({name:SUBJ[k].short,color:SUBJ[k].color,fn:r=>r.subject===k}));
const overallGroup=[{name:'المتوسط العام',color:'#1d6fa5',fn:()=>true}];
const chartBlock=(h,res,bucket,groups)=>{const {keys,series}=seriesBy(res,bucket,groups);return series.length&&keys.length?{h,html:lineChart(keys,series)+legend(series)}:null};
const sName=id=>(stu(id)||{name:'(محذوف)'}).name;
const stRow=(s,from,to,subject)=>{const pr=progress(s.id,{from,to,subject});const st=skillStates(s.id,subject);const l=[...st.acq,...st.prog,...st.none];return{s,pr,level:avg(l.map(r=>r.score)),open:openDiffs(s.id).filter(r=>!subject||(diffBy(r.diffId)||{}).subject===subject).length}};
const idxTxt=pr=>pr.idx==null?'—':sgp(pr.idx);
const kpiHTML=k=>`<div class="kpis">${k.map(x=>`<div class="kpi"><span>${x.l}</span><b>${x.v}</b></div>`).join('')}</div>`;
const logoImg=()=>`<img src="${DB.settings.logo||'icon.svg'}" alt="" class="rlogo">`;
function rptHead(title,sub){
 const s=DB.settings;
 return `<div class="rh"><div class="t" style="display:flex;align-items:center;gap:10px">${logoImg()}<div><b>مراجعة</b><span class="mut">${esc(title)}</span></div></div><div style="text-align:end" class="sm mut">${s.school?esc(s.school)+'<br>':''}${s.teacher?'الأستاذ(ة): '+esc(s.teacher)+'<br>':''}${s.year?'الموسم الدراسي: '+esc(s.year)+'<br>':''}صدر في ${fmt(today())}</div></div>${sub?`<p class="mut" style="margin:8px 0 0">${sub}</p>`:''}`;
}
function rptFoot(){const s=DB.settings.report;return `${s.footer?`<p class="sm mut" style="margin-top:14px">${esc(s.footer)}</p>`:''}${s.sign?'<div class="sig"><span>توقيع الأستاذ(ة): ..........................</span><span>مراجعة — نتتبع التعثر، نواكب التعلم، ونقيس التقدم</span></div>':''}`}
function renderReport(R){
 const showCh=DB.settings.report.chart!==false;
 return `<div class="report" id="report">${rptHead(R.title,R.sub)}${R.kpis?kpiHTML(R.kpis):''}${R.blocks.filter(Boolean).map(b=>`<div class="sect"><h2>${b.h}</h2>${b.html?(showCh||!/<svg/.test(b.html)?b.html:''):''}${b.table?tableHTML(b.table):''}${b.note?`<p class="sm mut" style="margin:6px 0 0">${b.note}</p>`:''}</div>`).join('')}${rptFoot()}</div>`;
}

/* ============ بناة التقارير ============ */
function periodReport(from,to,title,bucket,detail){
 const ses=DB.sessions.filter(s=>s.date>=from&&s.date<=to).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.ts-b.ts);
 const res=allRes(from,to),abs=DB.absences.filter(a=>a.date>=from&&a.date<=to&&stu(a.sid));
 const sids=[...new Set(ses.flatMap(s=>s.parts.map(p=>p.sid)))].filter(stu);
 const rows=sids.map(id=>{const s=stu(id);const r=res.filter(x=>x.sid===id);const pr=progress(id,{from,to});return[`<b>${esc(s.name)}</b>`,lvl(s.level),String(new Set(r.map(x=>x.sess)).size||ses.filter(x=>x.parts.some(p=>p.sid===id)).length),r.length?n1(avg(r.map(x=>x.score))):'—',String(abs.filter(a=>a.sid===id).length),idxTxt(pr),pBadge(pr.status)]});
 const blocks=[
  {h:'ملخص حسب المادة',table:{head:['المادة','حصص','متعلمون مستفيدون','متوسط النتائج (1–4)'],rows:SK.map(k=>{const ss=ses.filter(s=>s.subject===k);const r=res.filter(x=>x.subject===k);return[subjBadge(k)+' '+SUBJ[k].name,String(ss.length),String(new Set(ss.flatMap(s=>s.parts.map(p=>p.sid))).size),r.length?n1(avg(r.map(x=>x.score))):'—']})}},
  {h:'الحصص المنجزة',table:{head:['التاريخ','المادة','المهارة المستهدفة','الصعوبة','النشاط','المدة','المشاركون','المتوسط'],rows:ses.map(s=>{const sc=s.parts.filter(p=>p.score).map(p=>p.score);return[fmt(s.date),subjBadge(s.subject),esc((skillBy(s.skillId)||{}).name||'—'),esc((diffBy(s.diffId)||{}).name||'—'),esc(s.activity||'—'),(s.duration||'—')+' د',String(s.parts.length),sc.length?n1(avg(sc)):'—']})}},
  chartBlock('تطور متوسط النتائج',res,bucket,[...overallGroup,...subjGroups()]),
  {h:'المتعلمون خلال الفترة',table:{head:['المتعلم','المستوى','حصص','متوسط النتائج','غيابات','مؤشر التطور','الحكم'],rows},note:'مؤشر التطور يُحسب من المهارات المقيَّمة مرتين فأكثر داخل الفترة أو مقارنة بآخر تقييم قبلها.'}
 ];
 if(detail)blocks.splice(2,0,{h:'النتائج الفردية',table:{head:['المتعلم','المادة','المهارة','النتيجة','ملاحظة'],rows:res.sort((a,b)=>sName(a.sid).localeCompare(sName(b.sid),'ar')).map(r=>[esc(sName(r.sid)),subjBadge(r.subject),esc((skillBy(r.skillId)||{}).name||'—'),scBadge(r.score)+' <span class="mut sm">'+SCALE[r.score]+'</span>',esc(r.note)])}});
 blocks.push({h:'الغياب عن حصص الدعم',table:{head:['التاريخ','المتعلم','المادة','المبرر','ملاحظات'],rows:abs.map(a=>[fmt(a.date),esc(sName(a.sid)),a.subject?subjBadge(a.subject):'—',esc(a.reason||'—'),esc(a.note||'')])}});
 return{title,sub:`الفترة: ${fmt(from)} ← ${fmt(to)}`,kpis:[{l:'حصص منجزة',v:ses.length},{l:'متعلمون مشاركون',v:sids.length},{l:'متوسط النتائج',v:res.length?n1(avg(res.map(r=>r.score)))+' / 4':'—'},{l:'غيابات',v:abs.length}],blocks};
}
function subjectReport(k,from,to){
 const res=allRes(from,to).filter(r=>r.subject===k),ses=DB.sessions.filter(s=>s.subject===k&&s.date>=from&&s.date<=to);
 const sks=DB.skills.filter(s=>s.subject===k);
 const skRows=sks.map(sk=>{const r=res.filter(x=>x.skillId===sk.id);if(!r.length)return null;const last={};r.forEach(x=>last[x.sid]=x);const L=Object.values(last);return[esc(sk.name),String(r.length),String(new Set(r.map(x=>x.sid)).size),n1(avg(r.map(x=>x.score))),String(L.filter(x=>x.score===4).length),String(L.filter(x=>x.score<=2).length)]}).filter(Boolean);
 const stRows=DB.students.filter(s=>s.subjects.includes(k)||res.some(r=>r.sid===s.id)).map(s=>{const o=stRow(s,from,to,k);return[`<b>${esc(s.name)}</b>`,lvl(s.level),o.level?'<bdi dir="ltr">'+n1(o.level)+' / 4</bdi>':'—',idxTxt(o.pr),pBadge(o.pr.status),String(o.open)]});
 const dfRows=DB.diffs.filter(d=>d.subject===k).map(d=>{const r=DB.sdiffs.filter(x=>x.diffId===d.id&&stu(x.sid));if(!r.length)return null;return[esc(d.name),String(r.filter(x=>x.status==='todo').length),String(r.filter(x=>x.status==='doing').length),String(r.filter(x=>x.status==='done').length)]}).filter(Boolean);
 const pr=DB.students.map(s=>progress(s.id,{from,to,subject:k}).status);
 return{title:'تقرير حسب المادة: '+SUBJ[k].name,sub:`الفترة: ${fmt(from)} ← ${fmt(to)}`,
  kpis:[{l:'حصص',v:ses.length},{l:'متعلمون مستفيدون',v:new Set(res.map(r=>r.sid)).size},{l:'متوسط النتائج',v:res.length?n1(avg(res.map(r=>r.score)))+' / 4':'—'},{l:'متحسنون',v:pr.filter(x=>x==='up').length+' / '+pr.filter(x=>x!=='na').length}],
  blocks:[chartBlock('تطور المتوسط الأسبوعي',res,'week',[{name:SUBJ[k].short,color:SUBJ[k].color,fn:()=>true}]),
   {h:'المهارات',table:{head:['المهارة','تقييمات','متعلمون','المتوسط','متمكنون (آخر تقييم)','متعثرون (≤2)'],rows:skRows}},
   {h:'المتعلمون',table:{head:['المتعلم','المستوى','المستوى الحالي','مؤشر التطور','الحكم','صعوبات مفتوحة'],rows:stRows}},
   {h:'الصعوبات',table:{head:['الصعوبة','لم تعالج','قيد المعالجة','تم تجاوزها'],rows:dfRows}}]};
}
function skillReport(id,from,to){
 const sk=skillBy(id);if(!sk)return{title:'تقرير حسب المهارة',blocks:[]};
 const res=allRes(from,to).filter(r=>r.skillId===id);
 const rows=[...new Set(res.map(r=>r.sid))].map(sid=>{const p=progress(sid,{from,to,subject:sk.subject}).rows.find(r=>r.skillId===id);return{sid,p}}).filter(x=>x.p);
 const dist=[1,2,3,4].map(n=>rows.filter(x=>x.p.last===n).length);
 return{title:'تقرير حسب المهارة: '+sk.name,sub:`${subjName(sk.subject)} — الفترة: ${fmt(from)} ← ${fmt(to)}`,
  kpis:[{l:'تقييمات',v:res.length},{l:'متعلمون',v:rows.length},{l:'المتوسط',v:res.length?n1(avg(res.map(r=>r.score)))+' / 4':'—'},{l:'تحسنوا',v:rows.filter(x=>x.p.delta>0).length}],
  blocks:[chartBlock('تطور المتوسط الأسبوعي',res,'week',[{name:sk.name,color:(SUBJ[sk.subject]||{color:'#1d6fa5'}).color,fn:()=>true}]),
   {h:'توزيع المتعلمين حسب آخر مستوى',html:barChart([1,2,3,4].map(n=>({label:n+' — '+SCALE[n]})),[{name:'عدد المتعلمين',color:'#1d6fa5',vals:dist}],{max:Math.max(4,...dist)})},
   {h:'المتعلمون',table:{head:['المتعلم','المرجعية','الحالية','الفرق','تقييمات'],rows:rows.map(x=>[`<b>${esc(sName(x.sid))}</b>`,scBadge(x.p.first),scBadge(x.p.last),x.p.comparable?`<bdi dir="ltr">${x.p.delta>0?'+':''}${x.p.delta}</bdi>`:'<span class="mut">تقييم واحد</span>',String(x.p.n)])}}]};
}
function diffReport(id,from,to){
 const d=diffBy(id);if(!d)return{title:'تقرير حسب الصعوبة',blocks:[]};
 const recs=DB.sdiffs.filter(r=>r.diffId===id&&stu(r.sid)),res=allRes(from,to).filter(r=>r.diffId===id);
 const ses=DB.sessions.filter(s=>s.diffId===id&&s.date>=from&&s.date<=to);
 const acts=actsForDiff(id);
 return{title:'تقرير حسب الصعوبة: '+d.name,sub:`${subjName(d.subject)} — الفترة: ${fmt(from)} ← ${fmt(to)}`,
  kpis:[{l:'متعلمون',v:recs.length},{l:'لم تعالج',v:recs.filter(r=>r.status==='todo').length},{l:'قيد المعالجة',v:recs.filter(r=>r.status==='doing').length},{l:'تم تجاوزها',v:recs.filter(r=>r.status==='done').length},{l:'حصص مخصصة لها',v:ses.length}],
  blocks:[{h:'المتعلمون المعنيون',table:{head:['المتعلم','الحالة','تاريخ الرصد','تاريخ التجاوز','سجل التغييرات'],rows:recs.map(r=>[`<b>${esc(sName(r.sid))}</b>`,`<span class="badge ${r.status==='done'?'b-up':r.status==='doing'?'b-flat':'b-down'}">${DST[r.status]}</span>`,fmt(r.since),r.status==='done'?fmt(r.resolved):'—',(r.hist||[]).map(h=>`${fmtS(h.date)}: ${DST[h.status]}`).join(' ← ')])}},
   chartBlock('متوسط نتائج الحصص المخصصة لهذه الصعوبة',res,'week',overallGroup),
   {h:'أنشطة علاجية مرتبطة في البنك',table:{head:['النشاط','المستوى','الوسائل'],rows:acts.map(a=>[esc(a.name),a.level?lvl(a.level):'—',esc(a.materials||'—')])},note:acts.length?'':'لا نشاط مرتبط بهذه الصعوبة؛ أضف نشاطاً من بنك الأنشطة.'}]};
}
function groupReport(id,from,to){
 const g=grpBy(id);if(!g)return{title:'تقرير حسب المجموعة',blocks:[]};
 const mem=g.memberIds.map(stu).filter(Boolean),res=allRes(from,to).filter(r=>g.memberIds.includes(r.sid));
 const rows=mem.map(s=>({s,o:stRow(s,from,to,g.subject||'')}));
 const cd={};mem.forEach(s=>openDiffs(s.id).forEach(r=>{cd[r.diffId]=(cd[r.diffId]||0)+1}));
 return{title:'تقرير مجموعة الدعم: '+g.name,sub:`${g.subject?subjName(g.subject)+' — ':''}الفترة: ${fmt(from)} ← ${fmt(to)}`,
  kpis:[{l:'أعضاء المجموعة',v:mem.length},{l:'متوسط المستوى',v:n1(avg(rows.map(r=>r.o.level).filter(v=>v!=null)))+' / 4'},{l:'متحسنون',v:rows.filter(r=>r.o.pr.status==='up').length+' / '+rows.filter(r=>r.o.pr.status!=='na').length},{l:'تقييمات في الفترة',v:res.length}],
  blocks:[chartBlock('تطور متوسط نتائج الأعضاء',res,'week',overallGroup),
   {h:'الأعضاء',table:{head:['المتعلم','المستوى','المستوى الحالي','مؤشر التطور','الحكم','صعوبات مفتوحة'],rows:rows.map(r=>[`<b>${esc(r.s.name)}</b>`,lvl(r.s.level),r.o.level?'<bdi dir="ltr">'+n1(r.o.level)+' / 4</bdi>':'—',idxTxt(r.o.pr),pBadge(r.o.pr.status),String(r.o.open)])}},
   {h:'الصعوبات المشتركة بين الأعضاء',table:{head:['الصعوبة','عدد الأعضاء'],rows:Object.entries(cd).sort((a,b)=>b[1]-a[1]).map(([i,n])=>[esc((diffBy(i)||{}).name||'—'),String(n)])}}]};
}
function classReport(from,to){
 const all=DB.students.map(s=>({s,o:stRow(s,from,to)}));const res=allRes(from,to);
 const cnt={up:0,flat:0,down:0,na:0};all.forEach(a=>cnt[a.o.pr.status]++);
 const ses=DB.sessions.filter(s=>s.date>=from&&s.date<=to);
 const levels=[...new Set(DB.students.map(s=>s.level))].sort();
 const inc=insights();
 return{title:'تقرير شامل للقسم',sub:`الفترة: ${fmt(from)} ← ${fmt(to)}`,
  kpis:[{l:'متعلمون',v:DB.students.length},{l:'حصص',v:ses.length},{l:'متوسط النتائج',v:res.length?n1(avg(res.map(r=>r.score)))+' / 4':'—'},{l:'متحسنون',v:cnt.up},{l:'متراجعون',v:cnt.down},{l:'غيابات',v:DB.absences.filter(a=>a.date>=from&&a.date<=to).length}],
  blocks:[chartBlock('تطور المتوسط العام حسب المادة (أسبوعياً)',res,'week',[...overallGroup,...subjGroups()]),
   {h:'توزيع المتعلمين حسب الحكم',html:barChart(Object.keys(PST).map(k=>({label:PST[k][0]})),[{name:'عدد المتعلمين',color:'#2a9d6f',vals:Object.keys(PST).map(k=>cnt[k])}],{max:Math.max(4,...Object.values(cnt))})},
   {h:'حسب المستوى الدراسي',table:{head:['المستوى','متعلمون','متوسط المستوى الحالي','متحسنون','متراجعون'],rows:levels.map(l=>{const a=all.filter(x=>x.s.level===l);return[lvl(l),String(a.length),n1(avg(a.map(x=>x.o.level).filter(v=>v!=null)))+' / 4',String(a.filter(x=>x.o.pr.status==='up').length),String(a.filter(x=>x.o.pr.status==='down').length)]})}},
   {h:'حسب المادة',table:{head:['المادة','حصص','متعلمون','متوسط النتائج'],rows:SK.map(k=>{const r=res.filter(x=>x.subject===k);return[subjBadge(k)+' '+SUBJ[k].name,String(ses.filter(s=>s.subject===k).length),String(new Set(r.map(x=>x.sid)).size),r.length?n1(avg(r.map(x=>x.score))):'—']})}},
   {h:'الصعوبات الأكثر انتشاراً',table:{head:['الصعوبة','المادة','متعلمون'],rows:inc.common.slice(0,8).map(c=>[esc(c.diff.name),subjBadge(c.diff.subject),String(c.n)])}},
   {h:'المتعلمون',table:{head:['المتعلم','المستوى','القسم','المستوى الحالي','مؤشر التطور','الحكم','صعوبات مفتوحة'],rows:all.map(a=>[`<b>${esc(a.s.name)}</b>`,lvl(a.s.level),esc(a.s.group||'—'),a.o.level?'<bdi dir="ltr">'+n1(a.o.level)+' / 4</bdi>':'—',idxTxt(a.o.pr),pBadge(a.o.pr.status),String(a.o.open)])}},
   {h:'مجموعات الدعم',table:{head:['المجموعة','المادة','الأعضاء'],rows:DB.groups.map(g=>[esc(g.name),g.subject?subjBadge(g.subject):'—',String(g.memberIds.filter(stu).length)])}}]};
}

/* ============ مركز التقارير ============ */
let CUR_REPORT=null,CUR_STUDENT=null;
const RTYPES={class:'تقرير شامل للقسم',day:'تقرير يومي لحصص الدعم',week:'تقرير أسبوعي',month:'تقرير شهري',subject:'تقرير حسب المادة',skill:'تقرير حسب المهارة',diff:'تقرير حسب الصعوبة',group:'تقرير حسب مجموعة الدعم',student:'تقرير فردي لمتعلم'};
function rpInit(){
 const t=today(),r=ui.rp;
 if(!r.date)r.date=t;if(!r.month)r.month=t.slice(0,7);if(!r.to)r.to=t;
 if(!r.from){const f=DB.sessions.map(s=>s.date).sort()[0];r.from=f||addDays(t,-90)}
 if(!r.subject)r.subject=SK[0]||'';
 if(!r.skillId||!skillBy(r.skillId))r.skillId=(DB.skills[0]||{}).id||'';
 if(!r.diffId||!diffBy(r.diffId))r.diffId=(DB.diffs[0]||{}).id||'';
 if(!r.groupId||!grpBy(r.groupId))r.groupId=(DB.groups[0]||{}).id||'';
 if(!r.sid||!stu(r.sid))r.sid=(DB.students[0]||{}).id||'';
}
function rpControls(){
 const r=ui.rp,ty=r.type,rng=`<label class="sm">من <input type="date" value="${r.from}" data-bind="rp.from" data-part="reports"></label><label class="sm">إلى <input type="date" value="${r.to}" data-bind="rp.to" data-part="reports"></label>`;
 let c='';
 if(ty==='day'||ty==='week')c=`<label class="sm">${ty==='day'?'اليوم':'أي يوم من الأسبوع'} <input type="date" value="${r.date}" data-bind="rp.date" data-part="reports"></label>`;
 else if(ty==='month')c=`<label class="sm">الشهر <input type="month" value="${r.month}" data-bind="rp.month" data-part="reports"></label>`;
 else if(ty==='subject')c=`<select data-bind="rp.subject" data-part="reports">${subjOpts(r.subject)}</select>${rng}`;
 else if(ty==='skill')c=`<select data-bind="rp.skillId" data-part="reports">${DB.skills.map(k=>`<option value="${k.id}" ${r.skillId===k.id?'selected':''}>${esc(SUBJ[k.subject]?SUBJ[k.subject].short:'')} — ${esc(k.name)}</option>`).join('')}</select>${rng}`;
 else if(ty==='diff')c=`<select data-bind="rp.diffId" data-part="reports">${DB.diffs.map(k=>`<option value="${k.id}" ${r.diffId===k.id?'selected':''}>${esc(SUBJ[k.subject]?SUBJ[k.subject].short:'')} — ${esc(k.name)}</option>`).join('')}</select>${rng}`;
 else if(ty==='group')c=`<select data-bind="rp.groupId" data-part="reports">${DB.groups.map(k=>`<option value="${k.id}" ${r.groupId===k.id?'selected':''}>${esc(k.name)}</option>`).join('')||'<option value="">لا مجموعات</option>'}</select>${rng}`;
 else if(ty==='student')c=`<select data-bind="rp.sid" data-part="reports">${DB.students.map(k=>`<option value="${k.id}" ${r.sid===k.id?'selected':''}>${esc(k.name)}</option>`).join('')}</select>${rng}`;
 else c=rng;
 return c;
}
function buildReportHTML(){
 const r=ui.rp,t=r.type;CUR_REPORT=null;CUR_STUDENT=null;
 try{
  let R;
  if(t==='student'){if(!r.sid)return '<div class="empty">لا يوجد متعلمون.</div>';CUR_STUDENT={id:r.sid,from:r.from,to:r.to};return studentReportHTML(r.sid,r.from,r.to)}
  if(t==='day')R=periodReport(r.date,r.date,'تقرير يومي لحصص الدعم — '+fmt(r.date),'day',true);
  else if(t==='week'){const a=weekStart(r.date),b=addDays(a,6);R=periodReport(a,b,'تقرير أسبوعي لحصص الدعم','day',true)}
  else if(t==='month'){const a=r.month+'-01',d=parseD(a);d.setMonth(d.getMonth()+1);const b=addDays(iso(d),-1);R=periodReport(a,b,'تقرير شهري — '+MONTHS[+r.month.slice(5)-1]+' '+r.month.slice(0,4),'week',false)}
  else if(t==='subject')R=subjectReport(r.subject,r.from,r.to);
  else if(t==='skill')R=skillReport(r.skillId,r.from,r.to);
  else if(t==='diff')R=diffReport(r.diffId,r.from,r.to);
  else if(t==='group'){if(!r.groupId)return '<div class="empty"><b>لا توجد مجموعات دعم</b>أنشئ مجموعة من صفحة «مجموعات الدعم».</div>';R=groupReport(r.groupId,r.from,r.to)}
  else R=classReport(r.from,r.to);
  CUR_REPORT=R;return renderReport(R);
 }catch(e){console.error(e);return '<div class="card"><b>تعذر إنشاء التقرير.</b><pre>'+esc(e.message)+'</pre></div>'}
}
function pageReports(){
 rpInit();
 return `<div class="ph noprint"><div><h1>التقارير والإحصائيات</h1><p>جداول ورسوم ومؤشرات، قابلة للطباعة والتصدير إلى PDF وExcel</p></div><div class="row"><button class="btn primary" data-act="print">${ico('print')}طباعة / حفظ PDF</button><button class="btn" data-act="rpExcel">${ico('down')}تصدير Excel</button></div></div>
 <div class="card mb noprint"><div class="filters"><select data-bind="rp.type" data-part="reportsAll">${opts(RTYPES,ui.rp.type)}</select><div id="rpCtl" class="row" style="flex:3 1 400px">${rpControls()}</div></div></div>
 <div id="rpBody">${buildReportHTML()}</div>`;
}

/* ============ التقرير الفردي ============ */
function studentReportHTML(id,from,to){
 const s=stu(id);if(!s)return '<div class="empty"><b>المتعلم غير موجود</b></div>';
 const res=resultsFor(id);
 const pr=progress(id,{from,to});
 const inR=res.filter(r=>r.date>=from&&r.date<=to);
 const ses=DB.sessions.filter(x=>x.date>=from&&x.date<=to&&x.parts.some(p=>p.sid===id));
 const subs=SK.filter(k=>s.subjects.includes(k)||pr.rows.some(r=>r.subject===k));
 const {keys,series}=seriesBy(inR,'week',subs.map(k=>({name:SUBJ[k].short,color:SUBJ[k].color,fn:r=>r.subject===k})));
 const acqN=pr.rows.filter(r=>r.last===4).length,needN=pr.rows.filter(r=>r.last<4).length;
 const ds=diffSummary(id,from,to);
 const abs=DB.absences.filter(a=>a.sid===id&&a.date>=from&&a.date<=to);
 const summary=`استفاد المتعلم(ة) ${esc(s.name)} من ${ses.length} حصة دعم خلال الفترة من ${fmt(from)} إلى ${fmt(to)}، وقُيِّم(ت) في ${pr.rows.length} مهارة. `+(pr.idx==null?'لا تتوفر بعد تقييمات قابلة للمقارنة لنفس المهارة، لذلك لا يمكن الحكم على التطور بشكل موثوق.':`بلغ مؤشر التطور ${sgp(pr.idx)} (${PST[pr.status][0]}): تحسّن المستوى في ${pr.up} مهارة وتراجع في ${pr.down} من أصل ${pr.comp.length} مهارة قابلة للمقارنة. `)+`تمكّن(ت) من ${acqN} مهارة وما زالت ${needN} مهارة تحتاج إلى معالجة.`+(abs.length?` سُجّلت ${abs.length} غيابات عن حصص الدعم.`:'');
 const auto=recos(id,pr);
 const showCh=DB.settings.report.chart!==false;
 const sub=k=>{
  const rows=pr.rows.filter(r=>r.subject===k);const dd=DB.sdiffs.filter(r=>r.sid===id&&(diffBy(r.diffId)||{}).subject===k);
  const as=DB.assessments.filter(a=>a.sid===id&&a.subject===k&&a.date>=from&&a.date<=to).sort((a,b)=>a.date<b.date?-1:1);
  if(!rows.length&&!dd.length&&!as.length)return '';
  return `<div class="sect"><h2>${SUBJ[k].name}</h2>
  ${dd.length?`<b class="sm">الصعوبات المسجلة:</b><ul class="list">${dd.map(r=>`<li><span>${esc((diffBy(r.diffId)||{}).name)}</span><span class="badge ${r.status==='done'?'b-up':r.status==='doing'?'b-flat':'b-down'}">${DST[r.status]}</span></li>`).join('')}</ul>`:''}
  ${rows.length?`<div class="tw"><table class="tbl" style="margin-top:6px"><tr><th>المهارة</th><th>النتيجة السابقة</th><th>النتيجة الحالية</th><th>التطور</th></tr>${rows.map(r=>`<tr><td>${esc((skillBy(r.skillId)||{}).name)}${r.last===4?' <span class="badge b-up">مكتسبة</span>':''}</td><td>${scBadge(r.first)} <span class="sm mut">${SCALE[r.first]}</span></td><td>${scBadge(r.last)} <span class="sm mut">${SCALE[r.last]}</span></td><td>${!r.comparable?'<span class="mut sm">تقييم واحد</span>':r.delta>0?'<span style="color:var(--green-d)"><b>▲ <bdi dir="ltr">+'+r.delta+'</bdi></b></span>':r.delta<0?'<span style="color:var(--red)"><b>▼ <bdi dir="ltr">'+r.delta+'</bdi></b></span>':'<span class="mut">= استقرار</span>'}</td></tr>`).join('')}</table></div>`:''}
  ${as.length?`<p class="sm" style="margin:8px 0 0"><b>التقويمات المنقَّطة (على 20، مستقلة عن سلم المهارات):</b> ${as.map(a=>`${esc(a.type)} (${fmtS(a.date)}): <b>${a.score}</b>`).join(' ← ')}</p>`:''}</div>`};
 return `<div class="report" id="report">${rptHead('تقرير تربوي فردي — الدعم والمعالجة التربوية')}
 <div class="kv sect"><div><span>اسم المتعلم</span><b>${esc(s.name)}</b></div><div><span>المستوى الدراسي</span><b>${lvl(s.level)}${s.group?' — '+esc(s.group):''}</b></div><div><span>الفترة التي يغطيها التقرير</span><b>${fmt(from)} ← ${fmt(to)}</b></div><div><span>مواد الدعم</span><b>${s.subjects.map(subjName).join('، ')||'—'}</b></div></div>
 <div class="sect"><h2>ملخص الوضعية التعليمية</h2><p style="margin:0">${summary}</p><p style="margin:8px 0 0">${pBadge(pr.status)}</p></div>
 ${subs.map(sub).join('')}
 <div class="sect"><h2>المهارات: المكتسبة وما تزال تحتاج إلى معالجة</h2><div class="cols3" style="grid-template-columns:1fr 1fr"><div><span class="badge b-up">اكتُسبت (${acqN})</span><ul class="list">${pr.rows.filter(r=>r.last===4).map(r=>`<li>${esc((skillBy(r.skillId)||{}).name)} ${subjBadge(r.subject)}</li>`).join('')||'<li class="mut">—</li>'}</ul></div><div><span class="badge b-down">تحتاج إلى معالجة (${needN})</span><ul class="list">${pr.rows.filter(r=>r.last<4).map(r=>`<li>${esc((skillBy(r.skillId)||{}).name)} ${subjBadge(r.subject)} ${scBadge(r.last)}</li>`).join('')||'<li class="mut">—</li>'}</ul></div></div></div>
 <div class="sect"><h2>مؤشر التطور وطريقة احتسابه</h2><div class="row" style="gap:24px"><div><span class="mut sm">المستوى المرجعي</span><br><b style="font-size:20px">${n1(pr.avgFirst)}</b>/4</div><div><span class="mut sm">المستوى الحالي</span><br><b style="font-size:20px">${n1(pr.avgLast)}</b>/4</div><div><span class="mut sm">مؤشر التطور</span><br><b style="font-size:20px">${pr.idx==null?'—':sgp(pr.idx)}</b></div><div><span class="mut sm">صعوبات: تجاوز / مستمرة / جديدة</span><br><b style="font-size:20px">${ds.done.length} / ${ds.persist.length} / ${ds.fresh.length}</b></div></div>
 <p class="sm mut" style="margin:8px 0 0">طريقة الاحتساب: لكل مهارة قُيِّمت مرتين فأكثر نحسب الفرق بين درجتها الحالية (آخر تقييم داخل الفترة) ودرجتها المرجعية (آخر تقييم قبل الفترة، وإلا أول تقييم داخلها) على سلم من 1 إلى 4. مؤشر التطور = متوسط هذه الفروق ÷ 3 (أقصى تحسن ممكن) × 100. لا تدخل المهارات المقيَّمة مرة واحدة في الاحتساب، ولا تُعدّ المشاركة في الحصص وحدها تحسناً.</p></div>
 ${series.length&&showCh?`<div class="sect"><h2>تطور مستوى الاكتساب (أسبوعياً)</h2>${lineChart(keys,series,{h:230})}${legend(series)}</div>`:''}
 ${showCh&&stageChart(id,from,to)?`<div class="sect"><h2>مقارنة التقويمات المنقَّطة بين المراحل</h2>${stageChart(id,from,to)}</div>`:''}
 <div class="sect"><h2>ملاحظات الأستاذ</h2><p style="white-space:pre-wrap;margin:0">${esc(s.notes)||'<span class="mut">—</span>'}</p></div>
 <div class="sect"><h2>توصيات تربوية</h2><ul style="margin:0;padding-inline-start:20px">${[...auto,...(s.reco?s.reco.split('\n').filter(Boolean):[])].map(r=>`<li>${esc(r)}</li>`).join('')||'<li class="mut">لا توصيات بعد.</li>'}</ul></div>
 ${rptFoot()}</div>`;
}
function pageReport(id){
 const s=stu(id);if(!s)return '<div class="empty"><b>المتعلم غير موجود</b></div>';
 if(!ui.rep||ui.rep.sid!==id){const res=resultsFor(id);const f=[s.joinDate,res[0]&&res[0].date].filter(Boolean).sort()[0];ui.rep={sid:id,from:f||today(),to:today()}}
 CUR_REPORT=null;CUR_STUDENT={id,from:ui.rep.from,to:ui.rep.to};
 return `<div class="noprint ph"><div><a href="#student-${id}" class="mut sm">→ ملف ${esc(s.name)}</a><h1>تقرير تربوي فردي</h1></div><div class="row"><label class="sm">من <input type="date" value="${ui.rep.from}" data-bind="rep.from" data-part="report" style="width:auto"></label><label class="sm">إلى <input type="date" value="${ui.rep.to}" data-bind="rep.to" data-part="report" style="width:auto"></label><button class="btn" data-act="rpExcel">${ico('down')}Excel</button><button class="btn primary" data-act="print">${ico('print')}طباعة / حفظ PDF</button></div></div>${studentReportHTML(id,ui.rep.from,ui.rep.to)}`;
}

/* ============ تصدير Excel ============ */
let _xl=null;
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=()=>res();s.onerror=()=>rej(new Error(src));document.head.appendChild(s)})}
/* تحميل مكتبة Excel عند الحاجة: المحلية أولاً ثم CDN كاحتياط */
function needXLSX(){
 if(typeof XLSX!=='undefined')return Promise.resolve(true);
 if(!_xl)_xl=loadScript('vendor/xlsx.full.min.js').catch(()=>loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js')).then(()=>true).catch(()=>false);
 return _xl.then(ok=>{if(!ok||typeof XLSX==='undefined'){_xl=null;toast('تعذّر تحميل مكتبة Excel. تأكد من استخراج ملف ZIP كاملاً وأن مجلد vendor بجانب index.html (أو استعمل CSV)');return false}return true});
}
/* قارئ CSV مستقل (لا يحتاج أي مكتبة): يدعم الفواصل , ; والتبويب والاقتباس */
function parseCSV(t){
 t=t.replace(/^\uFEFF/,'');
 const first=t.split(/\r?\n/)[0]||'';const d=[[';',(first.match(/;/g)||[]).length],[',',(first.match(/,/g)||[]).length],['\t',(first.match(/\t/g)||[]).length],['،',(first.match(/،/g)||[]).length]].sort((a,b)=>b[1]-a[1])[0][0];
 const rows=[];let row=[],cur='',q=false;
 for(let i=0;i<t.length;i++){const c=t[i];
  if(q){if(c==='"'){if(t[i+1]==='"'){cur+='"';i++}else q=false}else cur+=c}
  else if(c==='"')q=true;else if(c===d){row.push(cur);cur=''}
  else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;row.push(cur);rows.push(row);row=[];cur=''}
  else cur+=c}
 if(cur!==''||row.length){row.push(cur);rows.push(row)}
 return rows;
}
function sheetFrom(aoa){const ws=XLSX.utils.aoa_to_sheet(aoa);ws['!views']=[{RTL:true}];ws['!cols']=(aoa[0]||[]).map((_,i)=>({wch:Math.min(46,Math.max(10,...aoa.slice(0,60).map(r=>String(r[i]??'').length+2)))}));return ws}
function saveWB(wb,name){try{XLSX.writeFile(wb,name);toast('تم تنزيل الملف')}catch(e){console.error(e);toast('تعذر إنشاء الملف')}}
function sheetName(n,used){let b=String(n).replace(/[\\\/?*\[\]:]/g,' ').slice(0,28)||'ورقة',x=b,i=2;while(used.has(x)){x=b.slice(0,26)+' '+i++}used.add(x);return x}
function exportReportXLSX(R){
 const wb=XLSX.utils.book_new(),used=new Set();
 const head=[[R.title],[R.sub?txt(R.sub):''],[]];(R.kpis||[]).forEach(k=>head.push([txt(String(k.l)),txt(String(k.v))]));
 XLSX.utils.book_append_sheet(wb,sheetFrom(head),sheetName('ملخص',used));
 R.blocks.filter(b=>b&&b.table).forEach(b=>XLSX.utils.book_append_sheet(wb,sheetFrom([b.table.head.map(txt),...b.table.rows.map(r=>r.map(txt))]),sheetName(txt(b.h),used)));
 saveWB(wb,'muraja3a-report-'+today()+'.xlsx');
}
function exportStudentXLSX(id,from,to){
 const s=stu(id),pr=progress(id,{from,to}),wb=XLSX.utils.book_new(),used=new Set();
 XLSX.utils.book_append_sheet(wb,sheetFrom([['المتعلم',s.name],['المستوى',lvl(s.level)],['القسم',s.group||''],['الفترة',fmt(from)+' ← '+fmt(to)],['مؤشر التطور %',pr.idx==null?'غير محتسب':Math.round(pr.idx)],['الحكم',PST[pr.status][0]],['المستوى المرجعي',n1(pr.avgFirst)],['المستوى الحالي',n1(pr.avgLast)]]),sheetName('ملخص',used));
 XLSX.utils.book_append_sheet(wb,sheetFrom([['المادة','المهارة','المرجعية','الحالية','الفرق','تقييمات'],...pr.rows.map(r=>[subjName(r.subject),(skillBy(r.skillId)||{}).name||'',r.first,r.last,r.comparable?r.delta:'تقييم واحد',r.n])]),sheetName('المهارات',used));
 XLSX.utils.book_append_sheet(wb,sheetFrom([['المادة','الصعوبة','الحالة','تاريخ الرصد','تاريخ التجاوز','السجل'],...DB.sdiffs.filter(r=>r.sid===id).map(r=>{const d=diffBy(r.diffId)||{};return[subjName(d.subject),d.name||'',DST[r.status],r.since,r.resolved||'',(r.hist||[]).map(h=>h.date+': '+DST[h.status]).join(' | ')]})]),sheetName('الصعوبات',used));
 XLSX.utils.book_append_sheet(wb,sheetFrom([['التاريخ','المادة','المهارة','الصعوبة','النتيجة (1-4)','ملاحظة'],...resultsFor(id).filter(r=>r.date>=from&&r.date<=to).map(r=>[r.date,subjName(r.subject),(skillBy(r.skillId)||{}).name||'',(diffBy(r.diffId)||{}).name||'',r.score,r.note])]),sheetName('نتائج الحصص',used));
 XLSX.utils.book_append_sheet(wb,sheetFrom([['التاريخ','المادة','النوع','العنوان','النقطة /20'],...DB.assessments.filter(a=>a.sid===id).map(a=>[a.date,subjName(a.subject),a.type,a.title||'',a.score])]),sheetName('التقويمات (20)',used));
 saveWB(wb,'muraja3a-'+nrm(s.name).replace(/\s/g,'_')+'-'+today()+'.xlsx');
}
function exportStudentsXLSX(){
 const wb=XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(wb,sheetFrom([['الاسم الكامل','المستوى','القسم/المجموعة','تاريخ الالتحاق','مواد الدعم','معلومات تربوية','ملاحظات','الحكم','المستوى الحالي','صعوبات مفتوحة'],...DB.students.map(s=>{const x=studentStats(s);return[s.name,lvl(s.level),s.group||'',s.joinDate||'',s.subjects.map(subjName).join('، '),s.info||'',s.notes||'',PST[x.pr.status][0],x.level?+n1(x.level):'',x.od.length]})]),'المتعلمون');
 saveWB(wb,'muraja3a-students-'+today()+'.xlsx');
}
function exportResultsXLSX(){
 const wb=XLSX.utils.book_new(),rows=[];
 for(const s of DB.sessions)for(const p of s.parts){const st=stu(p.sid);if(!st)continue;rows.push([s.date,st.name,lvl(st.level),subjName(s.subject),(skillBy(s.skillId)||{}).name||'',(diffBy(s.diffId)||{}).name||'',s.activity||'',s.duration||'',p.score||'',p.note||''])}
 rows.sort((a,b)=>a[0]<b[0]?-1:1);
 XLSX.utils.book_append_sheet(wb,sheetFrom([['التاريخ','المتعلم','المستوى','المادة','المهارة','الصعوبة','النشاط','المدة (د)','النتيجة (1-4)','ملاحظة'],...rows]),'نتائج التتبع');
 XLSX.utils.book_append_sheet(wb,sheetFrom([['التاريخ','المتعلم','المادة','النوع','العنوان','المهارة','النقطة /20'],...DB.assessments.filter(a=>stu(a.sid)).map(a=>[a.date,sName(a.sid),subjName(a.subject),a.type,a.title||'',(skillBy(a.skillId)||{}).name||'',a.score])]),'التقويمات (20)');
 XLSX.utils.book_append_sheet(wb,sheetFrom([['المتعلم','المادة','الصعوبة','الحالة','تاريخ الرصد','تاريخ التجاوز'],...DB.sdiffs.filter(r=>stu(r.sid)).map(r=>{const d=diffBy(r.diffId)||{};return[sName(r.sid),subjName(d.subject),d.name||'',DST[r.status],r.since,r.resolved||'']})]),'الصعوبات');
 saveWB(wb,'muraja3a-tracking-'+today()+'.xlsx');
}
function templateXLSX(){
 const wb=XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(wb,sheetFrom([['الاسم الكامل','المستوى','القسم/المجموعة','تاريخ الالتحاق','مواد الدعم','معلومات تربوية','ملاحظات'],['مثال: أمين الحسني','الرابع','أ',today(),'العربية، الرياضيات','يحتاج إلى دعم في القراءة','']]),'المتعلمون');
 XLSX.utils.book_append_sheet(wb,sheetFrom([['تعليمات'],['1) املأ ورقة «المتعلمون» وامسح سطر المثال.'],['2) المستوى: رقم من 1 إلى 6 أو الاسم (الثالث، الرابع…).'],['3) مواد الدعم: العربية، الفرنسية، الرياضيات (يفصل بينها بفاصلة).'],['4) التاريخ بصيغة 2026-09-15 أو 15/09/2026.'],['5) لن تُحذف أي بيانات سابقة عند الاستيراد.']]),'تعليمات');
 saveWB(wb,'muraja3a-students-template.xlsx');
}

/* ============ استيراد المتعلمين (XLSX / CSV) ============ */
const digits=s=>String(s).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
function parseLevel(v){
 const t=nrm(digits(v));if(!t)return null;
 const m=t.match(/[1-6]/);if(m)return +m[0];
 const w=[['اول',1],['ثاني',2],['ثالث',3],['رابع',4],['خامس',5],['سادس',6]];
 for(const [k,n] of w)if(t.includes(k))return n;return null;
}
function parseDateCell(v){
 if(v instanceof Date&&!isNaN(v)){const d=new Date(v.getTime()+12*36e5);return d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate())}
 const t=digits(v).trim();if(!t)return '';
 let m=t.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/);if(m)return m[1]+'-'+pad(+m[2])+'-'+pad(+m[3]);
 m=t.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/);if(m)return m[3]+'-'+pad(+m[2])+'-'+pad(+m[1]);
 return null;
}
function parseSubjects(v){
 const t=nrm(v),out=[];if(!t)return out;
 if(/عرب|\bar\b|arabe/.test(t))out.push('ar');if(/فرنس|\bfr\b|franc/.test(t))out.push('fr');if(/رياض|حساب|math/.test(t))out.push('math');
 for(const k of Object.keys(SUBJ))if(!DEF_SUBJ[k]&&(t.includes(nrm(SUBJ[k].name))||t.includes(nrm(SUBJ[k].short||''))))out.push(k);
 return out.filter(k=>SUBJ[k]);
}
function mapImport(aoa){
 const rows=aoa.filter(r=>r.some(c=>String(c).trim()!==''));if(!rows.length)return[];
 const H=rows[0].map(c=>nrm(c)),col=(re)=>H.findIndex(h=>re.test(h));
 const c={name:col(/اسم|nom|name/),level:col(/مستوي|level|niveau/),group:col(/قسم|مجموع|groupe|classe/),join:col(/التحاق|تاريخ|date/),subj:col(/مواد|ماده|subject|matiere/),info:col(/معلومات|info/),notes:col(/ملاحظ|notes?/)};
 let data=rows;
 if(c.name>=0)data=rows.slice(1);else{c.name=0;c.level=1;c.group=2;c.join=3;c.subj=4;c.info=5;c.notes=6}
 const seen=new Set(DB.students.map(s=>nrm(s.name)));
 return data.map((r,i)=>{
  const g=k=>c[k]>=0?r[c[k]]:'';
  const o={n:i+1,name:String(g('name')).trim().replace(/\s+/g,' '),group:String(g('group')).trim(),info:String(g('info')).trim(),notes:String(g('notes')).trim(),errors:[],warns:[]};
  if(/^مثال/.test(o.name))o.errors.push('سطر مثال من النموذج');
  if(!o.name)o.errors.push('الاسم مفقود');
  const lv=g('level');o.level=parseLevel(lv);if(o.level==null)o.errors.push('مستوى غير صالح'+(String(lv).trim()?' («'+esc(String(lv))+'»)':' (فارغ)'));
  const jd=parseDateCell(g('join'));if(jd===null){o.warns.push('تاريخ غير مفهوم — سيُستعمل تاريخ اليوم');o.joinDate=today()}else o.joinDate=jd||today();
  o.subjects=parseSubjects(g('subj'));if(String(g('subj')).trim()&&!o.subjects.length)o.warns.push('مواد غير معروفة');
  const key=nrm(o.name);o.dup=!!key&&seen.has(key);if(key)seen.add(key);
  if(o.dup)o.warns.push('اسم مكرر (موجود في التطبيق أو مكرر في الملف)');
  o.include=!o.errors.length&&!o.dup;
  return o;
 });
}
function pageData(){
 const imp=ui.imp;
 let prev='';
 if(imp){
  const ok=imp.rows.filter(r=>!r.errors.length).length,err=imp.rows.filter(r=>r.errors.length).length,dup=imp.rows.filter(r=>r.dup).length,sel=imp.rows.filter(r=>r.include).length;
  prev=`<div class="card mb"><h3>${ico('file')}معاينة الاستيراد — ${esc(imp.file)}</h3>
  <div class="row mb"><span class="badge b-up">${ok} صالحاً</span><span class="badge b-down">${err} بأخطاء</span><span class="badge b-flat">${dup} مكرراً</span><span class="badge b-gen">${sel} محدداً للاستيراد</span></div>
  <div class="hint mb">لن يُحذف أي متعلم موجود. المكررات والأخطاء غير محددة افتراضياً، ويمكنك تحديد المكرر يدوياً إن كان متعلماً مختلفاً بنفس الاسم.</div>
  <div class="tw"><table class="tbl"><tr><th>✔</th><th>#</th><th>الاسم</th><th>المستوى</th><th>القسم</th><th>الالتحاق</th><th>المواد</th><th>ملاحظات التحقق</th></tr>${imp.rows.map((r,i)=>`<tr style="${r.errors.length?'background:var(--red-l)':r.dup?'background:var(--amber-l)':''}"><td><input type="checkbox" data-chg="impRow" data-i="${i}" ${r.include?'checked':''} ${r.errors.length?'disabled':''}></td><td>${r.n}</td><td>${esc(r.name)||'—'}</td><td>${r.level?LEVELS[r.level]:'—'}</td><td>${esc(r.group)}</td><td>${fmt(r.joinDate)}</td><td>${r.subjects.map(subjBadge).join(' ')||'—'}</td><td class="sm">${[...r.errors.map(e=>'<span style="color:var(--red)">✖ '+e+'</span>'),...r.warns.map(w=>'⚠ '+w)].join('<br>')||'✔'}</td></tr>`).join('')}</table></div>
  <div class="row" style="margin-top:12px"><button class="btn primary" data-act="impRun" ${sel?'':'disabled'}>${ico('check')}استيراد المحدد (${sel})</button><button class="btn" data-act="impCancel">إلغاء</button></div></div>`;
 }
 return `<div class="ph"><div><h1>استيراد وتصدير البيانات</h1><p>Excel (XLSX) وCSV — بياناتك لا تغادر جهازك</p></div></div>
 <div class="grid g2 mb"><div class="card"><h3>${ico('up')}استيراد لائحة المتعلمين</h3><p class="mut">يدعم XLSX وXLS وCSV (بترميز UTF-8؛ ملفات CSV تُقرأ دون الحاجة إلى مكتبة). تظهر معاينة قبل الاستيراد مع كشف المكررات والأخطاء.</p><div class="row"><label class="btn primary">${ico('up')}اختيار ملف<input type="file" accept=".xlsx,.xls,.csv,text/csv" data-chg="impFile" style="display:none"></label><button class="btn" data-act="impTemplate">${ico('down')}تحميل نموذج Excel جاهز</button></div></div>
 <div class="card"><h3>${ico('down')}تصدير</h3><div class="row"><button class="btn" data-act="expStudents">لائحة المتعلمين (Excel)</button><button class="btn" data-act="expResults">نتائج التتبع والتقويمات (Excel)</button></div><p class="mut sm" style="margin-bottom:0">تصدير التقارير يتم من صفحة «التقارير» (PDF وExcel)، والنسخة الاحتياطية الكاملة (JSON) من «الإعدادات».</p></div></div>${prev}`;
}
const REPORT_ACT={
 async rpExcel(){if(!await needXLSX())return;if(CUR_REPORT)exportReportXLSX(CUR_REPORT);else if(CUR_STUDENT)exportStudentXLSX(CUR_STUDENT.id,CUR_STUDENT.from,CUR_STUDENT.to);else toast('لا يوجد تقرير لتصديره')},
 async impTemplate(){if(await needXLSX())templateXLSX()},
 async expStudents(){if(await needXLSX())exportStudentsXLSX()},
 async expResults(){if(await needXLSX())exportResultsXLSX()},
 impCancel(){ui.imp=null;render()},
 impRun(){
  const rows=ui.imp.rows.filter(r=>r.include&&!r.errors.length);
  rows.forEach(r=>DB.students.push({id:uid(),name:r.name,level:r.level,group:r.group,joinDate:r.joinDate,subjects:r.subjects,info:r.info,notes:r.notes,reco:'',diag:{ar:'',fr:'',math:''}}));
  save();ui.imp=null;toast(`تم استيراد ${rows.length} متعلماً`);render();
 }
};
const REPORT_CHG={
 impRow(el){ui.imp.rows[+el.dataset.i].include=el.checked;render()},
 async impFile(el){
  const f=el.files[0];if(!f)return;
  const fin=aoa=>{try{const rows=mapImport(aoa);if(!rows.length){toast('الملف فارغ أو بلا بيانات');return}ui.imp={file:f.name,rows};render()}catch(e){console.error(e);toast('تعذر قراءة الملف')}};
  const r=new FileReader();
  if(/\.csv$|\.txt$/i.test(f.name)){r.onload=()=>fin(parseCSV(String(r.result)));r.readAsText(f,'UTF-8')}
  else{
   if(!await needXLSX()){el.value='';return}
   r.onload=()=>{try{const wb=XLSX.read(r.result,{type:'array',cellDates:true});fin(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,defval:''}))}catch(e){toast('ملف Excel غير صالح')}};r.readAsArrayBuffer(f);
  }
  el.value='';
 }
};
