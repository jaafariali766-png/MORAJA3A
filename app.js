'use strict';
/* ====================================================================
   app.js — الواجهة: الصفحات، المسارات، الأحداث، الإقلاع
   ==================================================================== */
const ui={stuQ:'',stuLevel:'',stuSubj:'',stuStatus:'',stuSort:'name',tab:'info',trk:{sid:'',subject:'',bucket:'week',from:'',to:''},bank:{subj:'',kind:'diff'},sesSubj:'',sesQ:'',actSubj:'',absTab:'abs',absSid:'',rep:null,rp:{type:'class'},sv:{level:'',subject:'',teacher:''},imp:null,sf:null,preStudent:null,preGroup:null};
function toast(m){const t=document.createElement('div');t.className='toast';t.textContent=m;document.body.appendChild(t);setTimeout(()=>t.remove(),2800)}
let modalCb=null;
function modal(title,body,onSave,saveLabel='حفظ'){
 modalCb=onSave;
 $('#modalRoot').innerHTML=`<div class="overlay"><div class="modal" role="dialog" aria-modal="true"><div class="mh"><b>${title}</b><button class="btn ghost sm" data-act="closeModal" aria-label="إغلاق">${ico('x')}</button></div><form id="mf" onsubmit="return false">${body}</form><div class="mf">${onSave?`<button class="btn primary" data-act="modalSave">${saveLabel}</button>`:''}<button class="btn" data-act="closeModal">${onSave?'إلغاء':'إغلاق'}</button></div></div></div>`;
 const f=$('#mf input[type=text],#mf select,#mf textarea');if(f)f.focus();
}
function closeModal(){$('#modalRoot').innerHTML='';modalCb=null}
function confirmBox(msg,cb,label='تأكيد الحذف'){modal('تأكيد',`<p>${msg}</p>`,()=>{cb();return true},label)}
function askText(title,label,val,cb){modal(title,`<div class="field"><label>${label}</label><input type="text" name="v" value="${esc(val||'')}" required></div>`,f=>{const v=new FormData(f).get('v').trim();if(!v){toast('أدخل نصاً');return false}cb(v);return true})}
const opts=(o,sel)=>Object.entries(o).map(([k,v])=>`<option value="${k}" ${String(sel)===k?'selected':''}>${esc(v)}</option>`).join('');
const subjOpts=(sel,all)=>(all?`<option value="">${all}</option>`:'')+SK.map(k=>`<option value="${k}" ${sel===k?'selected':''}>${esc(SUBJ[k].name)}</option>`).join('');
const lvlOpts=(sel,all)=>{const l=lvList();if(sel&&!l.includes(+sel)&&LEVELS[sel])l.push(+sel);return (all?`<option value="">${all}</option>`:'')+l.sort().map(k=>`<option value="${k}" ${String(sel)===String(k)?'selected':''}>${LEVELS[k]}</option>`).join('')};
const skillOpts=(sub,sel,none)=>(none?`<option value="">${none}</option>`:'')+DB.skills.filter(k=>!sub||k.subject===sub).map(k=>`<option value="${k.id}" ${sel===k.id?'selected':''}>${esc(k.name)}</option>`).join('');
const diffOpts=(sub,sel,none)=>(none?`<option value="">${none}</option>`:'')+DB.diffs.filter(k=>!sub||k.subject===sub).map(k=>`<option value="${k.id}" ${sel===k.id?'selected':''}>${esc(k.name)}</option>`).join('');
const chipList=(a,f)=>a.length?a.map(f).join(' '):'<span class="mut">—</span>';

/* ============ لوحة القيادة ============ */
function pageDashboard(){
 const demo=DB.students.some(s=>s.demo);
 const demoBar=demo?`<div class="hint mb">أنت تتصفح <b>بيانات توضيحية</b> للتجربة، وليست نتائج حقيقية. <button class="btn sm" data-act="rmDemo">حذف البيانات التوضيحية</button></div>`:'';
 if(!DB.students.length)return `<div class="ph"><div><h1>مرحباً بك في «مراجعة»</h1><p>نتتبع التعثر، نواكب التعلم، ونقيس التقدم.</p></div></div>
 <div class="card"><div class="empty"><b>ابدأ بإضافة متعلميك</b>سجّل متعلمي الدعم، ثم دوّن حصصك ونتائجها، وسيبني التطبيق ملفاً تربوياً لكل متعلم تلقائياً.<div class="row" style="justify-content:center;margin-top:14px"><button class="btn primary" data-act="addStudent">${ico('plus')}إضافة متعلم</button><a class="btn" href="#data">${ico('up')}استيراد من Excel</a><button class="btn" data-act="seedDemo">تجربة ببيانات توضيحية</button></div></div></div>`;
 const all=DB.students.map(studentStats);
 const improved=all.filter(a=>a.pr.status==='up').length,evaluable=all.filter(a=>a.pr.status!=='na').length;
 const struggling=all.filter(a=>a.struggle).length;
 const acq=all.reduce((n,a)=>n+a.st.acq.length,0),inprog=all.reduce((n,a)=>n+a.st.prog.length+a.st.none.length,0);
 const rate=evaluable?Math.round(improved/evaluable*100):null;
 const card=(c,i,v,l,t)=>`<div class="card stat" ${t?`title="${t}"`:''}><div class="ic ${c}">${ico(i)}</div><div><b>${v}</b><span>${l}</span></div></div>`;
 const subjCards=SK.map(k=>{
  const ses=DB.sessions.filter(s=>s.subject===k);
  const parts=new Set();ses.forEach(s=>s.parts.forEach(p=>parts.add(p.sid)));
  const lv=[],imp=[];let acqK=0;
  DB.students.forEach(s=>{const stt=skillStates(s.id,k);const l=[...stt.acq,...stt.prog,...stt.none];if(l.length)lv.push(avg(l.map(r=>r.score)));acqK+=stt.acq.length;const p=progress(s.id,{subject:k});if(p.status!=='na')imp.push(p.status)});
  const m=avg(lv);
  return `<div class="card"><h3>${subjBadge(k)} ${esc(SUBJ[k].name)}</h3>
   <div class="row" style="justify-content:space-between"><span class="mut sm">متوسط مستوى الاكتساب</span><b><bdi dir="ltr">${n1(m)} / 4</bdi></b></div>
   <div class="bar" style="margin:5px 0 12px"><i style="width:${m?m/4*100:0}%;background:${SUBJ[k].color}"></i></div>
   <div class="row sm" style="justify-content:space-between"><span>حصص منجزة</span><b>${ses.length}</b></div>
   <div class="row sm" style="justify-content:space-between"><span>متعلمون مستفيدون</span><b>${parts.size}</b></div>
   <div class="row sm" style="justify-content:space-between"><span>متحسنون / قابلون للحكم</span><b>${imp.filter(x=>x==='up').length} / ${imp.length}</b></div>
   <div class="row sm" style="justify-content:space-between"><span>مهارات متمكَّن منها</span><b>${acqK}</b></div></div>`}).join('');
 const recent=[...DB.sessions].sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:b.ts-a.ts).slice(0,6);
 const follow=all.filter(a=>a.struggle&&a.pr.status!=='up').sort((a,b)=>(b.st.none.length*2+b.od.length)-(a.st.none.length*2+a.od.length)).slice(0,7);
 const al=buildAlerts();
 const bd=+DB.settings.backupDays||0,lb=DB.settings.lastBackup;
 const needBk=bd&&(!lb||diffDays(lb,today())>=bd);
 return `<div class="ph"><div><h1>لوحة القيادة</h1><p>${fmt(today())}${DB.settings.year?' — الموسم '+esc(DB.settings.year):''}</p></div><div class="row"><button class="btn" data-act="addStudent">${ico('plus')}متعلم جديد</button><button class="btn green" data-act="newSession">${ico('plus')}تسجيل حصة</button></div></div>
 ${demoBar}${needBk?`<div class="alert">${ico('warn')}<div>${lb?'مرّت '+diffDays(lb,today())+' يوماً على آخر نسخة احتياطية.':'لم تأخذ أي نسخة احتياطية بعد.'} <button class="btn sm" data-act="exportDB">تنزيل نسخة احتياطية الآن</button></div></div>`:''}
 <div class="grid g4 mb">
  ${card('b','users',DB.students.length,'متعلمون مسجلون')}
  ${card('g','book',DB.sessions.length,'حصص دعم منجزة')}
  ${card('g','trend',improved,'متعلمون تحسن مستواهم','متحسن = متوسط الفروق بين الدرجة المرجعية والأخيرة لنفس المهارة موجب')}
  ${card('r','warn',struggling,'ما زالوا يعانون من صعوبات','لديهم صعوبة غير متجاوزة أو مهارة في مستوى 1 أو 2')}
  ${card('g','check',acq,'مهارات مكتسبة','آخر تقييم للمهارة = 4 (مجموع المتعلمين)')}
  ${card('a','target',inprog,'مهارات قيد المعالجة','آخر تقييم للمهارة بين 1 و3')}
  ${card('b','star',rate==null?'—':rate+'%','نسبة التحسن العامة','نسبة المتحسنين من بين المتعلمين الذين تتوفر لهم تقييمات قابلة للمقارنة ('+evaluable+')')}
 </div>
 <div class="grid g3 mb">${subjCards}</div>
 <div class="grid g2 mb">
  <div class="card"><h3>${ico('users')}متعلمون يحتاجون إلى متابعة إضافية</h3>${follow.length?`<ul class="list">${follow.map(a=>`<li><div><a href="#student-${a.s.id}"><b>${esc(a.s.name)}</b></a> <span class="mut sm">${lvl(a.s.level)}</span><br><span class="sm mut">${a.od.length} صعوبة مفتوحة · ${a.st.none.length} مهارة غير مكتسبة</span></div><div>${pBadge(a.pr.status)}</div></li>`).join('')}</ul>`:'<div class="empty">لا يوجد متعلمون في هذه الفئة حالياً</div>'}</div>
  <div class="card"><h3>${ico('bell')}تنبيهات (آخر ${DB.settings.alertDays} يوماً)</h3>${al.length?al.slice(0,8).map(a=>`<div class="alert ${a.k}">${ico('warn')}<div><a href="#student-${a.sid}"><b>${esc((stu(a.sid)||{}).name)}</b></a> — ${a.t}</div></div>`).join('')+(al.length>8?`<div class="mut sm">و${al.length-8} تنبيهات أخرى — <a href="#insights">التحليل الذكي</a></div>`:''):'<div class="empty">لا توجد تنبيهات.</div>'}</div>
 </div>
 <div class="card"><h3>${ico('book')}آخر الحصص المسجلة</h3>${recent.length?`<div class="tw"><table class="tbl"><tr><th>التاريخ</th><th>المادة</th><th>المهارة المستهدفة</th><th>المشاركون</th><th>متوسط النتائج</th><th></th></tr>${recent.map(s=>{const sc=s.parts.filter(p=>p.score).map(p=>p.score);return `<tr><td>${fmt(s.date)}</td><td>${subjBadge(s.subject)}</td><td>${esc((skillBy(s.skillId)||{}).name||'—')}</td><td>${s.parts.length}</td><td>${sc.length?scBadge(Math.round(avg(sc)))+' <span class="mut sm">'+n1(avg(sc))+'</span>':'—'}</td><td><a class="btn sm" href="#session-${s.id}">${ico('edit')}</a></td></tr>`}).join('')}</table></div>`:'<div class="empty">لم تُسجَّل أي حصة بعد.</div>'}</div>`;
}

/* ============ المتعلمون ============ */
function pageStudents(){
 return `<div class="ph"><div><h1>المتعلمون</h1><p>${DB.students.length} متعلماً مسجلاً</p></div><div class="row"><a class="btn" href="#data">${ico('up')}استيراد Excel</a><button class="btn primary" data-act="addStudent">${ico('plus')}إضافة متعلم</button></div></div>
 <div class="card"><div class="filters noprint">
  <div class="grow"><input type="search" placeholder="بحث بالاسم…" value="${esc(ui.stuQ)}" data-bind="stuQ" data-part="students"></div>
  <select data-bind="stuLevel" data-part="students">${lvlOpts(ui.stuLevel,'كل المستويات')}</select>
  <select data-bind="stuSubj" data-part="students">${subjOpts(ui.stuSubj,'كل المواد')}</select>
  <select data-bind="stuStatus" data-part="students"><option value="">كل الحالات</option>${Object.entries(PST).map(([k,v])=>`<option value="${k}" ${ui.stuStatus===k?'selected':''}>${v[0]}</option>`).join('')}<option value="struggle" ${ui.stuStatus==='struggle'?'selected':''}>يعاني من صعوبات</option></select>
  <select data-bind="stuSort" data-part="students">${opts({name:'ترتيب: الاسم',level:'ترتيب: المستوى',prog:'ترتيب: التطور (الأعلى)',recent:'ترتيب: آخر حصة'},ui.stuSort)}</select>
 </div><div id="stuList">${studentRows()}</div></div>`;
}
function studentRows(){
 let a=DB.students.map(studentStats);
 const q=nrm(ui.stuQ);
 if(q)a=a.filter(x=>nrm(x.s.name).includes(q));
 if(ui.stuLevel)a=a.filter(x=>String(x.s.level)===ui.stuLevel);
 if(ui.stuSubj)a=a.filter(x=>x.s.subjects.includes(ui.stuSubj));
 if(ui.stuStatus)a=a.filter(x=>ui.stuStatus==='struggle'?x.struggle:x.pr.status===ui.stuStatus);
 const lastD=x=>{const r=resultsFor(x.s.id);return r.length?r[r.length-1].date:''};
 const so=ui.stuSort;
 a.sort(so==='level'?(x,y)=>x.s.level-y.s.level||x.s.name.localeCompare(y.s.name,'ar'):so==='prog'?(x,y)=>(y.pr.idx??-999)-(x.pr.idx??-999):so==='recent'?(x,y)=>lastD(y).localeCompare(lastD(x)):(x,y)=>x.s.name.localeCompare(y.s.name,'ar'));
 if(!DB.students.length)return '<div class="empty"><b>لا يوجد متعلمون بعد</b>أضف أول متعلم أو استورد لائحة من Excel.</div>';
 if(!a.length)return '<div class="empty">لا توجد نتائج مطابقة.</div>';
 return `<div class="tw"><table class="tbl"><tr><th>المتعلم</th><th>المستوى</th><th>القسم/المجموعة</th><th>مواد الدعم</th><th>المستوى الحالي</th><th>الحالة</th><th>الحصص</th><th></th></tr>${a.map(x=>`<tr>
  <td><a href="#student-${x.s.id}"><b>${esc(x.s.name)}</b></a>${x.s.demo?' <span class="badge b-gen">تجريبي</span>':''}</td><td>${lvl(x.s.level)}</td><td>${esc(x.s.group||'—')}</td>
  <td>${x.s.subjects.map(subjBadge).join(' ')||'—'}</td>
  <td>${x.level?`<span style="color:${sColor(x.level)};font-weight:800">${n1(x.level)}</span><span class="mut sm"> / 4</span>`:'—'}</td>
  <td>${pBadge(x.pr.status)}${x.struggle?' <span class="badge b-down" title="لديه صعوبات غير متجاوزة">صعوبات</span>':''}</td><td>${x.sessions}</td>
  <td><div class="row" style="flex-wrap:nowrap"><a class="btn sm" href="#student-${x.s.id}">${ico('user')}عرض الملف</a><a class="btn sm primary" href="#report-${x.s.id}">${ico('file')}عرض التقرير</a><button class="btn sm wa" data-act="parentMsg" data-id="${x.s.id}" title="إرسال ملخص إلى ولي الأمر عبر واتساب">${ico('wa')}</button><button class="btn sm" data-act="editStudent" data-id="${x.s.id}" title="تعديل">${ico('edit')}</button><button class="btn sm danger" data-act="delStudent" data-id="${x.s.id}" title="حذف">${ico('trash')}</button></div></td></tr>`).join('')}</table></div>`;
}
function studentForm(id){
 const s=id?stu(id):{name:'',level:lvList()[1]||4,group:'',joinDate:today(),subjects:[],info:'',diag:{},notes:''};
 modal(id?'تعديل المتعلم':'إضافة متعلم',`
 <div class="field"><label>الاسم الكامل *</label><input type="text" name="name" value="${esc(s.name)}" required></div>
 <div class="fr3"><div class="field"><label>المستوى الدراسي *</label><select name="level">${lvlOpts(s.level)}</select></div>
 <div class="field"><label>القسم أو المجموعة</label><input type="text" name="group" value="${esc(s.group)}"></div>
 <div class="field"><label>تاريخ الالتحاق بالدعم</label><input type="date" name="joinDate" value="${s.joinDate}"></div></div>
 <div class="field"><label>المواد التي يستفيد فيها من الدعم</label><div class="chips">${SK.map(k=>`<label class="chk"><input type="checkbox" name="subjects" value="${k}" ${s.subjects.includes(k)?'checked':''}>${esc(SUBJ[k].name)}</label>`).join('')}</div></div>
 <div class="fr2"><div class="field"><label>اسم ولي الأمر</label><input type="text" name="pname" value="${esc(s.parentName||'')}"></div><div class="field"><label>هاتف ولي الأمر (واتساب)</label><input type="tel" name="pphone" dir="ltr" placeholder="06XXXXXXXX" value="${esc(s.parentPhone||'')}"></div></div>
 <div class="field"><label>معلومات تربوية أولية</label><textarea name="info">${esc(s.info)}</textarea></div>
 ${SK.map(k=>`<div class="field"><label>التشخيص الأولي — ${esc(SUBJ[k].name)}</label><textarea name="d_${k}">${esc((s.diag||{})[k]||'')}</textarea></div>`).join('')}
 <div class="field"><label>ملاحظات الأستاذ</label><textarea name="notes">${esc(s.notes||'')}</textarea></div>`,f=>{
  const fd=new FormData(f),name=fd.get('name').trim();
  if(!name){toast('الاسم الكامل مطلوب');return false}
  const dup=DB.students.find(x=>x.id!==id&&nrm(x.name)===nrm(name));
  if(dup&&!f.dataset.okdup){f.dataset.okdup='1';toast('تنبيه: يوجد متعلم بنفس الاسم. اضغط «حفظ» مرة أخرى للتأكيد');return false}
  const diag={};SK.forEach(k=>diag[k]=fd.get('d_'+k)||'');
  const o={name,level:+fd.get('level'),group:fd.get('group').trim(),joinDate:fd.get('joinDate')||today(),subjects:fd.getAll('subjects'),info:fd.get('info'),notes:fd.get('notes'),parentName:(fd.get('pname')||'').trim(),parentPhone:(fd.get('pphone')||'').trim(),diag:Object.assign({},id?stu(id).diag:{},diag)};
  if(id)Object.assign(stu(id),o);else DB.students.push({id:uid(),reco:'',...o});
  save();toast('تم الحفظ');render();return true});
}
function delStudentCascade(id){
 DB.students=DB.students.filter(x=>x.id!==id);
 DB.sessions.forEach(x=>x.parts=x.parts.filter(p=>p.sid!==id));DB.sessions=DB.sessions.filter(x=>x.parts.length);
 DB.sdiffs=DB.sdiffs.filter(x=>x.sid!==id);DB.assessments=DB.assessments.filter(x=>x.sid!==id);
 DB.absences=DB.absences.filter(x=>x.sid!==id);DB.notes=DB.notes.filter(x=>x.sid!==id);
 DB.groups.forEach(g=>g.memberIds=g.memberIds.filter(i=>i!==id));DB.activities.forEach(a=>a.sids=(a.sids||[]).filter(i=>i!==id));
}

/* ============ الملف التربوي ============ */
function pageProfile(id){
 const s=stu(id);if(!s)return '<div class="empty"><b>المتعلم غير موجود</b><a href="#students">العودة إلى اللائحة</a></div>';
 const x=studentStats(s);
 const tabs={info:'المعلومات والتشخيص',diff:'الصعوبات',skills:'المهارات',sess:'الحصص والأنشطة',assess:'التقويمات (على 20)',prog:'التطور عبر الزمن',abs:'الغياب والملاحظات'};
 let body='';
 if(ui.tab==='info')body=profInfo(s);
 else if(ui.tab==='diff')body=profDiff(s);
 else if(ui.tab==='skills')body=profSkills(s);
 else if(ui.tab==='sess')body=profSess(s);
 else if(ui.tab==='assess')body=profAssess(s);
 else if(ui.tab==='abs')body=profAbs(s);
 else{ui.trk.sid=id;body=`<div class="card" id="trkCard">${trkControls(false)}<div id="trkBody">${trackingBlock(id,ui.trk)}</div></div>`}
 return `<div class="ph"><div><a href="#students" class="mut sm">→ المتعلمون</a><h1>${esc(s.name)}</h1><p>${lvl(s.level)}${s.group?' · '+esc(s.group):''} · ملتحق منذ ${fmt(s.joinDate)}</p><div class="row" style="margin-top:6px">${s.subjects.map(subjBadge).join('')}${pBadge(x.pr.status)}${x.pr.idx!=null?`<span class="badge b-gen">مؤشر التطور ${sgp(x.pr.idx)}</span>`:''}</div></div>
 <div class="row"><button class="btn green" data-act="sessionFor" data-id="${id}">${ico('plus')}حصة لهذا المتعلم</button><a class="btn primary" href="#report-${id}">${ico('file')}عرض التقرير</a><button class="btn wa" data-act="parentMsg" data-id="${id}" title="إرسال ملخص إلى ولي الأمر عبر واتساب">${ico('wa')}إرسال إلى ولي الأمر</button><button class="btn" data-act="editStudent" data-id="${id}">${ico('edit')}تعديل</button></div></div>
 <div class="tabs">${Object.entries(tabs).map(([k,v])=>`<button class="${ui.tab===k?'on':''}" data-act="tab" data-v="${k}">${v}</button>`).join('')}</div>${body}`;
}
function profInfo(s){
 const x=studentStats(s);
 const auto=recos(s.id,x.pr);
 const gs=DB.groups.filter(g=>g.memberIds.includes(s.id));
 const ac=DB.activities.filter(a=>(a.sids||[]).includes(s.id)||(a.gids||[]).some(g=>gs.some(q=>q.id===g)));
 return `<div class="grid g2 mb">
 <div class="card"><h3>${ico('user')}المعلومات الشخصية والدراسية</h3><ul class="list"><li><span class="mut">الاسم</span><b>${esc(s.name)}</b></li><li><span class="mut">المستوى</span><b>${lvl(s.level)}</b></li><li><span class="mut">القسم / المجموعة</span><b>${esc(s.group||'—')}</b></li><li><span class="mut">تاريخ الالتحاق</span><b>${fmt(s.joinDate)}</b></li><li><span class="mut">مواد الدعم</span><span>${s.subjects.map(subjBadge).join(' ')||'—'}</span></li><li><span class="mut">مجموعات الدعم</span><span>${chipList(gs,g=>`<span class="badge b-gen">${esc(g.name)}</span>`)}</span></li></ul>
  <div style="margin-top:10px"><b class="sm">معلومات تربوية أولية</b><p style="white-space:pre-wrap;margin:4px 0 0">${esc(s.info)||'<span class="mut">—</span>'}</p></div></div>
 <div class="card"><h3>${ico('target')}التشخيص الأولي</h3>${SK.map(k=>`<div style="margin-bottom:8px">${subjBadge(k)}<p style="white-space:pre-wrap;margin:3px 0 0">${esc((s.diag||{})[k])||'<span class="mut">لم يُدوَّن تشخيص</span>'}</p></div>`).join('')}</div></div>
 <div class="grid g2 mb">
 <div class="card"><h3>${ico('edit')}ملاحظات الأستاذ</h3><textarea id="fNotes" placeholder="ملاحظات حول المتعلم…">${esc(s.notes)}</textarea><div style="margin-top:8px"><button class="btn sm primary" data-act="saveNote" data-f="notes" data-id="${s.id}">حفظ الملاحظات</button></div></div>
 <div class="card"><h3>${ico('check')}التوصيات والخطوات المقبلة</h3>${auto.length?`<div class="hint mb"><b>اقتراحات آلية بناءً على النتائج المسجلة:</b><ul style="margin:6px 0 0;padding-inline-start:20px">${auto.map(r=>`<li>${esc(r)}</li>`).join('')}</ul></div>`:'<div class="mut sm mb">ستظهر الاقتراحات الآلية بعد تسجيل التقييمات.</div>'}<textarea id="fReco" placeholder="توصياتك الخاصة…">${esc(s.reco)}</textarea><div style="margin-top:8px"><button class="btn sm primary" data-act="saveNote" data-f="reco" data-id="${s.id}">حفظ التوصيات</button></div></div></div>
 ${ac.length?`<div class="card"><h3>${ico('layers')}أنشطة من البنك مرتبطة بهذا المتعلم</h3><ul class="list">${ac.map(a=>`<li><span><b>${esc(a.name)}</b> ${subjBadge(a.subject)}</span><span class="mut sm">${esc((diffBy(a.diffId)||{}).name||'')}</span></li>`).join('')}</ul></div>`:''}`;
}
function profDiff(s){
 const recs=DB.sdiffs.filter(r=>r.sid===s.id).sort((a,b)=>(diffBy(a.diffId)||{}).subject>(diffBy(b.diffId)||{}).subject?1:-1);
 return `<div class="card"><div class="ph" style="margin-bottom:8px"><h3 style="margin:0">${ico('warn')}الصعوبات المسجلة</h3><button class="btn sm primary" data-act="addSDiff" data-id="${s.id}">${ico('plus')}تسجيل صعوبة</button></div>
 ${recs.length?`<div class="tw"><table class="tbl"><tr><th>المادة</th><th>الصعوبة</th><th>تاريخ الرصد</th><th>الحالة</th><th>آخر تغيير</th><th>سجل التغييرات</th><th></th></tr>${recs.map(r=>{const d=diffBy(r.diffId)||{name:'(محذوفة)',subject:''};const h=r.hist||[];return `<tr><td>${subjBadge(d.subject)}</td><td>${esc(d.name)}</td><td>${fmt(r.since)}</td><td><select data-chg="sdStatus" data-id="${r.id}" style="min-height:34px;padding:3px 8px">${opts(DST,r.status)}</select></td><td>${h.length?fmt(h[h.length-1].date):'—'}</td><td class="sm">${h.map(x=>`${fmtS(x.date)}: ${DST[x.status]}`).join('<br>')}</td><td><button class="btn sm danger" data-act="delSDiff" data-id="${r.id}">${ico('trash')}</button></td></tr>`}).join('')}</table></div>`:'<div class="empty">لم تُسجَّل صعوبات لهذا المتعلم. أضفها من بنك الصعوبات، أو اختر صعوبة عند تسجيل الحصص فتُضاف تلقائياً.</div>'}</div>`;
}
function profSkills(s){
 const st=skillStates(s.id);
 const col=(t,c,arr)=>`<div class="card"><h3><span class="badge ${c}">${t}</span> <span class="mut sm">${arr.length}</span></h3>${arr.length?arr.sort((a,b)=>a.subject>b.subject?1:-1).map(r=>`<div class="sk"><div>${subjBadge(r.subject)} ${esc((skillBy(r.skillId)||{}).name||'—')}<div class="mut sm">آخر تقييم: ${fmt(r.date)}</div></div>${scBadge(r.score)}</div>`).join(''):'<div class="mut sm">لا شيء بعد.</div>'}</div>`;
 return `<div class="scale">${[1,2,3,4].map(n=>`<span>${scBadge(n)} ${SCALE[n]}</span>`).join('')}</div><div class="cols3">${col('لم يكتسبها بعد','b-down',st.none)}${col('في طور الاكتساب','b-flat',st.prog)}${col('تمكن منها','b-up',st.acq)}</div>`;
}
function profSess(s){
 const ses=DB.sessions.filter(x=>x.parts.some(p=>p.sid===s.id)).sort((a,b)=>a.date<b.date?1:-1);
 const acts={};ses.forEach(x=>{if(x.activity){const k=x.activity.trim();acts[k]=(acts[k]||0)+1}});
 return `<div class="card mb"><h3>${ico('book')}سجل حصص الدعم (${ses.length})</h3>${ses.length?`<div class="tw"><table class="tbl"><tr><th>التاريخ</th><th>المادة</th><th>المهارة</th><th>الصعوبة المعالَجة</th><th>النشاط</th><th>المدة</th><th>النتيجة</th><th>ملاحظة</th><th></th></tr>${ses.map(x=>{const p=x.parts.find(q=>q.sid===s.id);return `<tr><td>${fmt(x.date)}</td><td>${subjBadge(x.subject)}</td><td>${esc((skillBy(x.skillId)||{}).name||'—')}</td><td>${esc((diffBy(x.diffId)||{}).name||'—')}</td><td>${esc(x.activity||'—')}</td><td>${x.duration||'—'} د</td><td>${scBadge(p.score)}</td><td class="sm">${esc(p.note||'')}</td><td><a class="btn sm" href="#session-${x.id}">${ico('edit')}</a></td></tr>`}).join('')}</table></div>`:'<div class="empty">لم يشارك في أي حصة بعد.</div>'}</div>
 <div class="card"><h3>${ico('layers')}الأنشطة العلاجية التي استفاد منها</h3>${Object.keys(acts).length?`<ul class="list">${Object.entries(acts).map(([k,v])=>`<li><span>${esc(k)}</span><span class="badge b-gen">${v} ×</span></li>`).join('')}</ul>`:'<div class="mut">ستظهر هنا الأنشطة المدوَّنة في الحصص.</div>'}</div>`;
}
function profAssess(s){
 const as=DB.assessments.filter(a=>a.sid===s.id).sort((a,b)=>a.date<b.date?1:-1);
 const ch=stageChart(s.id);
 return `<div class="hint mb">التنقيط على 20 مستقل عن سلم اكتساب المهارات (1 إلى 4): لا يدخل في احتساب مؤشر التطور، ويُستعمل لمقارنة المراحل: التشخيصي الأولي ← القبلي ← المرحلي ← البعدي.</div>
 ${ch?`<div class="card mb"><h3>${ico('trend')}مقارنة النتائج بين المراحل</h3>${ch}</div>`:''}
 <div class="card"><div class="ph" style="margin-bottom:8px"><h3 style="margin:0">${ico('file')}نتائج التقويمات</h3><button class="btn sm primary" data-act="addAssess" data-id="${s.id}">${ico('plus')}إضافة نتيجة</button></div>
 ${as.length?`<div class="tw"><table class="tbl"><tr><th>التاريخ</th><th>المادة</th><th>المرحلة</th><th>المهارة</th><th>العنوان</th><th>النقطة / 20</th><th></th></tr>${as.map(a=>`<tr><td>${fmt(a.date)}</td><td>${subjBadge(a.subject)}</td><td>${esc(a.type)}</td><td>${esc((skillBy(a.skillId)||{}).name||'—')}</td><td>${esc(a.title||'—')}</td><td><b>${a.score}</b></td><td><button class="btn sm danger" data-act="delAssess" data-id="${a.id}">${ico('trash')}</button></td></tr>`).join('')}</table></div>`:'<div class="empty">لا توجد نتائج تقويم مسجلة.</div>'}</div>`;
}
function profAbs(s){
 const ab=DB.absences.filter(a=>a.sid===s.id).sort((a,b)=>a.date<b.date?1:-1),nt=DB.notes.filter(a=>a.sid===s.id).sort((a,b)=>a.date<b.date?1:-1);
 return `<div class="grid g2"><div class="card"><div class="ph" style="margin-bottom:8px"><h3 style="margin:0">${ico('bell')}الغياب (${ab.length})</h3><button class="btn sm primary" data-act="addAbs" data-sid="${s.id}">${ico('plus')}تسجيل غياب</button></div>${ab.length?`<ul class="list">${ab.map(a=>`<li><span>${fmt(a.date)} ${a.subject?subjBadge(a.subject):''}<br><span class="sm mut">${esc(a.reason||'بدون مبرر')}${a.note?' — '+esc(a.note):''}</span></span><button class="btn sm danger" data-act="delAbs" data-id="${a.id}">${ico('trash')}</button></li>`).join('')}</ul>`:'<div class="empty">لا غيابات مسجلة.</div>'}</div>
 <div class="card"><div class="ph" style="margin-bottom:8px"><h3 style="margin:0">${ico('edit')}ملاحظات المواظبة والمشاركة (${nt.length})</h3><button class="btn sm primary" data-act="addNote" data-sid="${s.id}">${ico('plus')}ملاحظة</button></div><div class="hint mb sm">منفصلة عن تقييم اكتساب المهارات ولا تدخل في مؤشر التطور.</div>${nt.length?`<ul class="list">${nt.map(a=>`<li><span><span class="badge b-gen">${esc(a.kind)}</span> ${fmt(a.date)}<br>${esc(a.text)}</span><button class="btn sm danger" data-act="delNote" data-id="${a.id}">${ico('trash')}</button></li>`).join('')}</ul>`:'<div class="empty">لا ملاحظات.</div>'}</div></div>`;
}

/* ============ التتبع ============ */
function trkControls(withStudent){
 const t=ui.trk;
 return `<div class="filters noprint">${withStudent?`<div class="grow"><select data-bind="trk.sid" data-part="trk"><option value="">— اختر المتعلم —</option>${DB.students.map(s=>`<option value="${s.id}" ${t.sid===s.id?'selected':''}>${esc(s.name)} (${lvl(s.level)})</option>`).join('')}</select></div>`:''}
 <select data-bind="trk.subject" data-part="trk">${subjOpts(t.subject,'كل المواد')}</select>
 <select data-bind="trk.bucket" data-part="trk">${opts({day:'تتبع يومي',week:'تتبع أسبوعي',month:'تتبع شهري'},t.bucket)}</select>
 <div><input type="date" title="من" value="${t.from}" data-bind="trk.from" data-part="trk"></div>
 <div><input type="date" title="إلى" value="${t.to}" data-bind="trk.to" data-part="trk"></div></div>`;
}
function trackingBlock(sid,o){
 const st=stu(sid);if(!st)return '<div class="empty"><b>اختر متعلماً لعرض تطوره</b></div>';
 const from=o.from||'',to=o.to||today();
 const subs=o.subject?[o.subject]:SK;
 const pr=progress(sid,{from,to,subject:o.subject});
 const res=resultsFor(sid).filter(r=>(!o.subject||r.subject===o.subject)&&(!from||r.date>=from)&&r.date<=to);
 if(!res.length)return '<div class="empty"><b>لا توجد تقييمات في هذه الفترة</b>سجّل حصصاً بنتائج فردية ليظهر التتبع.</div>';
 const keys=[...new Set(res.map(r=>bKey(r.date,o.bucket)))].sort().map(k=>({k,label:bLabel(k,o.bucket)}));
 const series=subs.map(s=>({name:SUBJ[s].short,color:SUBJ[s].color,pts:keys.map(k=>{const a=res.filter(r=>r.subject===s&&bKey(r.date,o.bucket)===k.k).map(r=>r.score);return a.length?avg(a):null})})).filter(s=>s.pts.some(v=>v!=null));
 const ds=diffSummary(sid,from,to,o.subject);
 const dn=r=>(diffBy(r.diffId)||{name:'—'}).name;
 const dl=(a,e)=>a.length?`<ul class="list">${a.map(r=>`<li><span>${esc(dn(r))}</span><span class="mut sm">${fmtS(r.status==='done'&&r.resolved?r.resolved:r.since)}</span></li>`).join('')}</ul>`:`<div class="mut sm">${e}</div>`;
 const verdict=r=>!r.comparable?'<span class="mut sm">تقييم واحد — لا مقارنة</span>':r.delta>0?'<span class="badge b-up">تحسن ▲ <bdi dir="ltr">+'+r.delta+'</bdi></span>':r.delta<0?'<span class="badge b-down">تراجع ▼ <bdi dir="ltr">'+r.delta+'</bdi></span>':'<span class="badge b-flat">استقرار</span>';
 return `<div class="grid g4 mb">
  <div class="card"><span class="mut sm">مستوى المتعلم عند بداية المعالجة</span><br><b style="font-size:24px;color:${sColor(pr.avgFirst)}">${n1(pr.avgFirst)}</b><span class="mut"> / 4</span></div>
  <div class="card"><span class="mut sm">آخر مستوى مسجل</span><br><b style="font-size:24px;color:${sColor(pr.avgLast)}">${n1(pr.avgLast)}</b><span class="mut"> / 4</span></div>
  <div class="card"><span class="mut sm">مؤشر التطور</span><br><b style="font-size:24px">${pr.idx==null?'—':sgp(pr.idx)}</b></div>
  <div class="card"><span class="mut sm">الحكم</span><br>${pBadge(pr.status)}<div class="mut sm" style="margin-top:4px">${pr.comp.length} مهارة قابلة للمقارنة</div></div></div>
 <div class="card mb"><h3>${ico('trend')}متوسط درجات الاكتساب حسب ${o.bucket==='day'?'اليوم':o.bucket==='month'?'الشهر':'الأسبوع'}</h3>${lineChart(keys,series)}${legend(series)}
  <div class="tw"><table class="tbl"><tr><th>الفترة</th>${series.map(s=>`<th>${esc(s.name)}</th>`).join('')}</tr>${keys.map((k,i)=>`<tr><td>${k.label}</td>${series.map(s=>`<td>${s.pts[i]==null?'<span class="mut">—</span>':`<b style="color:${sColor(s.pts[i])}">${n1(s.pts[i])}</b>`}</td>`).join('')}</tr>`).join('')}</table></div></div>
 <div class="card mb"><h3>${ico('target')}التتبع حسب المهارة</h3><div class="tw"><table class="tbl"><tr><th>المادة</th><th>المهارة</th><th>المرجعية</th><th>الحالية</th><th>الحكم</th><th>تقييمات</th></tr>${[...pr.rows].sort((a,b)=>a.subject>b.subject?1:-1).map(r=>`<tr><td>${subjBadge(r.subject)}</td><td>${esc((skillBy(r.skillId)||{}).name||'—')}</td><td>${scBadge(r.first)}</td><td>${scBadge(r.last)}</td><td>${verdict(r)}</td><td>${r.n}</td></tr>`).join('')}</table></div>
 <p class="mut sm" style="margin:8px 0 0">الحكم يستند فقط إلى تقييمات فعلية لنفس المهارة؛ مجرد المشاركة في الحصص لا يُعدّ تحسناً.</p></div>
 <div class="card"><h3>${ico('warn')}التتبع حسب الصعوبة</h3><div class="cols3"><div><span class="badge b-up">تجاوزها (${ds.done.length})</span>${dl(ds.done,'لا شيء')}</div><div><span class="badge b-flat">ما زالت مستمرة (${ds.persist.length})</span>${dl(ds.persist,'لا شيء')}</div><div><span class="badge b-down">ظهرت حديثاً (${ds.fresh.length})</span>${dl(ds.fresh,'لا شيء')}<div class="mut sm" style="margin-top:4px">ظهرت بعد انطلاق أول حصة.</div></div></div></div>`;
}
function pageTracking(){
 return `<div class="ph"><div><h1>التتبع والتطور</h1><p>تتبع يومي وأسبوعي وشهري، حسب المادة والمهارة والصعوبة</p></div></div><div class="card"><div id="trkCard">${trkControls(true)}<div id="trkBody">${trackingBlock(ui.trk.sid,ui.trk)}</div></div></div>`;
}

/* ============ الحصص ============ */
function pageSessions(){
 return `<div class="ph"><div><h1>حصص الدعم التربوي</h1><p>${DB.sessions.length} حصة مسجلة</p></div><button class="btn green" data-act="newSession">${ico('plus')}تسجيل حصة</button></div>
 <div class="card"><div class="filters"><div class="grow"><input type="search" placeholder="بحث في المهارة أو النشاط…" value="${esc(ui.sesQ)}" data-bind="sesQ" data-part="sessions"></div><select data-bind="sesSubj" data-part="sessions">${subjOpts(ui.sesSubj,'كل المواد')}</select></div><div id="sesList">${sessionRows()}</div></div>`;
}
function sessionRows(){
 let a=[...DB.sessions].sort((x,y)=>x.date<y.date?1:x.date>y.date?-1:y.ts-x.ts);
 if(ui.sesSubj)a=a.filter(s=>s.subject===ui.sesSubj);
 const q=ui.sesQ.trim();if(q)a=a.filter(s=>((skillBy(s.skillId)||{}).name||'').includes(q)||(s.activity||'').includes(q));
 if(!a.length)return '<div class="empty">'+(DB.sessions.length?'لا توجد نتائج مطابقة.':'<b>لم تُسجَّل أي حصة بعد</b>اضغط «تسجيل حصة» للبدء.')+'</div>';
 return `<div class="tw"><table class="tbl"><tr><th>التاريخ</th><th>المادة</th><th>المستوى</th><th>المهارة</th><th>الصعوبة</th><th>النشاط</th><th>المدة</th><th>المشاركون</th><th>المتوسط</th><th></th></tr>${a.map(s=>{const sc=s.parts.filter(p=>p.score).map(p=>p.score);return `<tr><td>${fmt(s.date)}</td><td>${subjBadge(s.subject)}</td><td>${s.level==='mix'||!s.level?'مختلط':LEVELS[s.level]}</td><td>${esc((skillBy(s.skillId)||{}).name||'—')}</td><td>${esc((diffBy(s.diffId)||{}).name||'—')}</td><td>${esc(s.activity||'—')}</td><td>${s.duration||'—'} د</td><td>${s.parts.length}</td><td>${sc.length?n1(avg(sc)):'—'}</td><td><div class="row" style="flex-wrap:nowrap"><a class="btn sm" href="#session-${s.id}">${ico('edit')}</a><button class="btn sm danger" data-act="delSession" data-id="${s.id}">${ico('trash')}</button></div></td></tr>`}).join('')}</table></div>`;
}
function pageSession(arg){
 let sf=ui.sf;
 if(!sf||sf.key!==arg){
  const ex=arg!=='new'?DB.sessions.find(x=>x.id===arg):null;
  if(arg!=='new'&&!ex)return '<div class="empty"><b>الحصة غير موجودة</b></div>';
  sf=ui.sf=ex?{key:arg,id:ex.id,ts:ex.ts,demo:ex.demo,date:ex.date,subject:ex.subject,level:String(ex.level||'mix'),skillId:ex.skillId,diffId:ex.diffId||'',activityId:ex.activityId||'',activity:ex.activity||'',duration:ex.duration||30,notes:ex.notes||'',parts:Object.fromEntries(ex.parts.map(p=>[p.sid,{score:p.score,note:p.note||''}]))}
   :{key:'new',id:null,date:today(),subject:SK[0]||'',level:'mix',skillId:'',diffId:'',activityId:'',activity:'',duration:30,notes:'',parts:{}};
  if(arg==='new'&&ui.preStudent){const st=stu(ui.preStudent);if(st){sf.parts[st.id]={score:null,note:''};sf.level=String(st.level);const sb=st.subjects.find(k=>SUBJ[k]&&SUBJ[k].on!==false);if(sb)sf.subject=sb}ui.preStudent=null}
  if(arg==='new'&&ui.preGroup){const g=grpBy(ui.preGroup);if(g){g.memberIds.filter(stu).forEach(i=>sf.parts[i]={score:null,note:''});if(g.subject&&SUBJ[g.subject])sf.subject=g.subject;sf.diffId=g.diffId||''}ui.preGroup=null}
 }
 const rows=DB.students.slice().sort((a,b)=>a.level-b.level||a.name.localeCompare(b.name,'ar')).map(s=>{
  const p=sf.parts[s.id];const cur=p?p.score:null;
  return `<div class="prow ${p?'sel':''}" data-sid="${s.id}" data-name="${esc(nrm(s.name))}" data-level="${s.level}"><label class="pchk"><input type="checkbox" data-chg="togPart" ${p?'checked':''}><b>${esc(s.name)}</b><span class="mut sm">${lvl(s.level)}${s.group?' · '+esc(s.group):''}</span></label>
  <div class="pctl"><div class="row" style="gap:5px">${[1,2,3,4].map(n=>`<button type="button" class="sbtn s${n} ${cur===n?'on':''}" data-act="setScore" data-v="${n}" title="${SCALE[n]}">${n}</button>`).join('')}<button type="button" class="sbtn x ${p&&!cur?'on':''}" data-act="setScore" data-v="0" title="بدون تقييم">–</button></div><input type="text" class="pnote" placeholder="ملاحظة" value="${esc(p?p.note:'')}" data-inp="pnote"></div></div>`}).join('');
 return `<div class="ph"><div><a href="#sessions" class="mut sm">→ حصص الدعم</a><h1>${sf.id?'تعديل حصة':'تسجيل حصة دعم'}</h1></div></div>
 <form id="sform" onsubmit="return false"><div class="card mb">
 <div class="fr3"><div class="field"><label>تاريخ الحصة</label><input type="date" id="sDate" value="${sf.date}"></div><div class="field"><label>المادة الدراسية</label><select id="sSubj" data-chg="sesSubject">${subjOpts(sf.subject)}</select></div><div class="field"><label>المستوى الدراسي</label><select id="sLevel" data-chg="sesLevel">${lvlOpts(sf.level==='mix'?'':sf.level)}<option value="mix" ${sf.level==='mix'?'selected':''}>مستويات مختلطة</option></select></div></div>
 <div class="fr2"><div class="field"><label>المهارة المستهدفة *</label><div class="row" style="flex-wrap:nowrap"><select id="sSkill" data-chg="sesSkill"></select><button type="button" class="btn sm" data-act="quickSkill" title="مهارة جديدة">${ico('plus')}</button></div></div><div class="field"><label>الصعوبة المراد معالجتها</label><div class="row" style="flex-wrap:nowrap"><select id="sDiff" data-chg="sesDiff"></select><button type="button" class="btn sm" data-act="quickDiff" title="صعوبة جديدة">${ico('plus')}</button></div></div></div>
 <div class="fr2"><div class="field"><label>النشاط أو التمرين المنجز</label><div class="row" style="flex-wrap:nowrap"><input type="text" id="sAct" value="${esc(sf.activity)}"><select id="sActSel" data-chg="sesAct" style="max-width:190px" title="من بنك الأنشطة"></select></div></div><div class="field"><label>مدة الحصة (دقيقة)</label><input type="number" id="sDur" min="5" step="5" value="${sf.duration}"></div></div></div>
 <div class="card mb"><h3>${ico('users')}المتعلمون المشاركون ونتيجة كل واحد</h3>
 <div class="scale">${[1,2,3,4].map(n=>`<span>${scBadge(n)} ${SCALE[n]}</span>`).join('')}<span>${scBadge(0)} بدون تقييم</span></div>
 <div class="filters"><div class="grow"><input type="search" id="pq" placeholder="بحث عن متعلم…" data-inp="pfilter"></div><select id="sGroup" data-chg="sesGroup" title="اختيار أعضاء مجموعة دعم"><option value="">+ مجموعة دعم…</option>${DB.groups.map(g=>`<option value="${g.id}">${esc(g.name)} (${g.memberIds.filter(stu).length})</option>`).join('')}</select><button type="button" class="btn" data-act="selAll">تحديد المعروضين</button><button type="button" class="btn" data-act="selNone">إلغاء التحديد</button></div>
 <div class="row mb sm"><span class="mut">ضبط نتيجة للجميع:</span>${[1,2,3,4].map(n=>`<button type="button" class="sbtn s${n} on" data-act="allScore" data-v="${n}" style="width:30px;height:30px">${n}</button>`).join('')}</div>
 <div id="plist">${rows||'<div class="empty">أضف متعلمين أولاً.</div>'}</div></div>
 <div class="card mb"><div class="field" style="margin:0"><label>ملاحظات الأستاذ</label><textarea id="sNotes">${esc(sf.notes)}</textarea></div></div>
 <div class="row"><button type="button" class="btn primary" data-act="saveSession">${ico('check')}حفظ الحصة</button><a class="btn" href="#sessions">إلغاء</a><span class="mut sm">تُضاف النتائج تلقائياً إلى الملف التربوي لكل متعلم مشارك.</span></div></form>`;
}
function fillSessionSelects(){
 const sf=ui.sf;if(!sf)return;
 const sub=$('#sSubj').value;
 $('#sSkill').innerHTML=skillOpts(sub,sf.skillId,'— اختر المهارة —');
 $('#sDiff').innerHTML=diffOpts(sub,sf.diffId,'— بدون —');
 $('#sActSel').innerHTML='<option value="">من بنك الأنشطة…</option>'+DB.activities.filter(a=>a.subject===sub).map(a=>`<option value="${a.id}" ${sf.activityId===a.id?'selected':''}>${esc(a.name)}</option>`).join('');
}
function filterParts(){
 const q=nrm(($('#pq')||{value:''}).value),lv=$('#sLevel').value;
 $$('#plist .prow').forEach(r=>{const sel=r.classList.contains('sel');r.hidden=!sel&&!((!q||r.dataset.name.includes(q))&&(lv==='mix'||lv===''||r.dataset.level===lv))});
}
function selectRow(sid,on){const r=$(`#plist .prow[data-sid="${sid}"]`);if(!r)return;if(on){ui.sf.parts[sid]=ui.sf.parts[sid]||{score:null,note:''};r.classList.add('sel')}else{delete ui.sf.parts[sid];r.classList.remove('sel');$$('.sbtn',r).forEach(b=>b.classList.remove('on'))}r.querySelector('input[type=checkbox]').checked=on}
function saveSession(){
 const sf=ui.sf;
 const o={date:$('#sDate').value,subject:$('#sSubj').value,level:$('#sLevel').value,skillId:$('#sSkill').value,diffId:$('#sDiff').value,activityId:$('#sActSel').value,activity:$('#sAct').value.trim(),duration:+$('#sDur').value||0,notes:$('#sNotes').value.trim()};
 const parts=Object.entries(sf.parts).map(([sid,p])=>({sid,score:p.score||null,note:p.note||''}));
 if(!o.date)return toast('اختر تاريخ الحصة');
 if(!o.skillId)return toast('اختر المهارة المستهدفة');
 if(!parts.length)return toast('اختر متعلماً مشاركاً على الأقل');
 const s={id:sf.id||uid(),ts:sf.ts||Date.now(),...o,parts};if(sf.demo)s.demo=true;
 if(sf.id){const i=DB.sessions.findIndex(x=>x.id===sf.id);DB.sessions[i]=s}else DB.sessions.push(s);
 if(s.diffId)for(const p of parts){const r=DB.sdiffs.find(x=>x.sid===p.sid&&x.diffId===s.diffId);if(!r)DB.sdiffs.push(newSDiff(p.sid,s.diffId,'doing',s.date));else if(r.status==='todo')setDiffStatus(r,'doing',s.date)}
 save();ui.sf=null;toast('تم حفظ الحصة وإضافة نتائجها إلى ملفات المتعلمين');location.hash='sessions';
}

/* ============ بنك الصعوبات والمهارات ============ */
function pageBank(){
 const b=ui.bank;if(!b.subj||!SUBJ[b.subj])b.subj=SK[0]||'';
 const list=(b.kind==='diff'?DB.diffs:DB.skills).filter(x=>x.subject===b.subj);
 const used=x=>b.kind==='diff'?DB.sdiffs.filter(r=>r.diffId===x.id).length+DB.sessions.filter(s=>s.diffId===x.id).length:DB.sessions.filter(s=>s.skillId===x.id).length;
 return `<div class="ph"><div><h1>بنك الصعوبات والمهارات</h1><p>أضف وعدّل واحذف حسب حاجة قسمك</p></div><button class="btn primary" data-act="addBank">${ico('plus')}إضافة ${b.kind==='diff'?'صعوبة':'مهارة'}</button></div>
 <div class="card"><div class="tabs">${SK.map(k=>`<button class="${b.subj===k?'on':''}" data-act="bankSubj" data-v="${k}">${esc(SUBJ[k].name)}</button>`).join('')}</div>
 <div class="row mb"><label class="chk"><input type="radio" name="bk" ${b.kind==='diff'?'checked':''} data-act="bankKind" data-v="diff">الصعوبات</label><label class="chk"><input type="radio" name="bk" ${b.kind==='skill'?'checked':''} data-act="bankKind" data-v="skill">المهارات</label></div>
 ${b.kind==='diff'?'<div class="hint mb">لكل صعوبة ثلاث حالات عند المتعلم: «لم تعالج بعد» ← «قيد المعالجة» ← «تم تجاوزها». تنتقل تلقائياً إلى «قيد المعالجة» عند اختيارها في حصة، وتُحفظ بتاريخ كل تغيير.</div>':''}
 <ul class="list">${list.map(x=>`<li><span>${esc(x.name)} ${used(x)?`<span class="badge b-gen">مستعملة ${used(x)}</span>`:''}</span><span class="row"><button class="btn sm" data-act="editBank" data-id="${x.id}">${ico('edit')}</button><button class="btn sm danger" data-act="delBank" data-id="${x.id}">${ico('trash')}</button></span></li>`).join('')||'<li class="mut">لا عناصر.</li>'}</ul></div>`;
}

/* ============ بنك الأنشطة العلاجية ============ */
function pageActivities(){
 const a=DB.activities.filter(x=>!ui.actSubj||x.subject===ui.actSubj);
 return `<div class="ph"><div><h1>بنك الأنشطة العلاجية</h1><p>${DB.activities.length} نشاطاً — اربط كل نشاط بمهارة وصعوبة ومتعلمين أو مجموعات</p></div><button class="btn primary" data-act="addActivity">${ico('plus')}نشاط جديد</button></div>
 <div class="card"><div class="filters"><select data-bind="actSubj" data-part="activitiesAll">${subjOpts(ui.actSubj,'كل المواد')}</select></div>
 ${a.length?a.map(x=>`<div class="card mb" style="box-shadow:none"><div class="ph" style="margin-bottom:6px"><div><b style="font-size:16px">${esc(x.name)}</b> ${subjBadge(x.subject)} ${x.level?`<span class="badge b-gen">${LEVELS[x.level]}</span>`:''}</div><div class="row"><button class="btn sm" data-act="editActivity" data-id="${x.id}">${ico('edit')}</button><button class="btn sm danger" data-act="delActivity" data-id="${x.id}">${ico('trash')}</button></div></div>
  <div class="sm"><span class="mut">المهارة:</span> ${esc((skillBy(x.skillId)||{}).name||'—')} &nbsp; <span class="mut">الصعوبة:</span> ${esc((diffBy(x.diffId)||{}).name||'—')}</div>
  ${x.desc?`<p style="margin:6px 0"><b class="sm">الوصف:</b> ${esc(x.desc)}</p>`:''}${x.method?`<p style="margin:6px 0"><b class="sm">طريقة الإنجاز:</b> ${esc(x.method)}</p>`:''}${x.materials?`<p style="margin:6px 0"><b class="sm">الوسائل:</b> ${esc(x.materials)}</p>`:''}${x.notes?`<p style="margin:6px 0"><b class="sm">ملاحظات حول النتائج:</b> ${esc(x.notes)}</p>`:''}
  <div class="sm">${(x.sids||[]).filter(stu).length?'<span class="mut">متعلمون:</span> '+x.sids.filter(stu).map(i=>`<span class="badge b-gen">${esc(sName(i))}</span>`).join(' '):''} ${(x.gids||[]).filter(grpBy).length?'<span class="mut">مجموعات:</span> '+x.gids.filter(grpBy).map(i=>`<span class="badge b-gen">${esc(grpBy(i).name)}</span>`).join(' '):''}</div></div>`).join(''):'<div class="empty"><b>لا أنشطة بعد</b>أضف أنشطتك العلاجية لتقترحها التطبيق تلقائياً عند معالجة صعوبة مرتبطة بها.</div>'}</div>`;
}
function activityForm(id){
 const a=id?actBy(id):{name:'',subject:SK[0]||'',level:'',skillId:'',diffId:'',desc:'',method:'',materials:'',notes:'',sids:[],gids:[]};
 modal(id?'تعديل النشاط':'نشاط علاجي جديد',`
 <div class="field"><label>اسم النشاط *</label><input type="text" name="name" value="${esc(a.name)}" required></div>
 <div class="fr2"><div class="field"><label>المادة</label><select name="subject" id="afS">${subjOpts(a.subject)}</select></div><div class="field"><label>المستوى</label><select name="level">${lvlOpts(a.level,'كل المستويات')}</select></div></div>
 <div class="fr2"><div class="field"><label>المهارة المستهدفة</label><select name="skillId" id="afK"></select></div><div class="field"><label>الصعوبة المرتبطة</label><select name="diffId" id="afD"></select></div></div>
 <div class="field"><label>وصف النشاط</label><textarea name="desc">${esc(a.desc)}</textarea></div>
 <div class="field"><label>طريقة الإنجاز</label><textarea name="method">${esc(a.method)}</textarea></div>
 <div class="field"><label>الوسائل التعليمية المطلوبة</label><input type="text" name="materials" value="${esc(a.materials)}"></div>
 <div class="field"><label>ملاحظات حول النتائج</label><textarea name="notes">${esc(a.notes)}</textarea></div>
 <div class="field"><label>ربط بمتعلمين</label><div class="chips" style="max-height:140px;overflow:auto">${DB.students.map(s=>`<label class="chk"><input type="checkbox" name="sids" value="${s.id}" ${(a.sids||[]).includes(s.id)?'checked':''}>${esc(s.name)}</label>`).join('')||'<span class="mut">لا متعلمون</span>'}</div></div>
 <div class="field"><label>ربط بمجموعات دعم</label><div class="chips">${DB.groups.map(g=>`<label class="chk"><input type="checkbox" name="gids" value="${g.id}" ${(a.gids||[]).includes(g.id)?'checked':''}>${esc(g.name)}</label>`).join('')||'<span class="mut">لا مجموعات</span>'}</div></div>`,f=>{
  const fd=new FormData(f),name=fd.get('name').trim();if(!name){toast('اسم النشاط مطلوب');return false}
  const o={name,subject:fd.get('subject'),level:fd.get('level'),skillId:fd.get('skillId'),diffId:fd.get('diffId'),desc:fd.get('desc'),method:fd.get('method'),materials:fd.get('materials'),notes:fd.get('notes'),sids:fd.getAll('sids'),gids:fd.getAll('gids')};
  if(id)Object.assign(actBy(id),o);else DB.activities.push({id:uid(),...o});save();render();return true});
 const fill=()=>{const s=$('#afS').value;$('#afK').innerHTML=skillOpts(s,a.skillId,'— بدون —');$('#afD').innerHTML=diffOpts(s,a.diffId,'— بدون —')};fill();$('#afS').onchange=()=>{a.skillId='';a.diffId='';fill()};
}

/* ============ مجموعات الدعم ============ */
function pageGroups(){
 const sug=insights().common.filter(c=>c.n>=2&&!DB.groups.some(g=>g.diffId===c.diff.id));
 return `<div class="ph"><div><h1>مجموعات الدعم</h1><p>شكّل مجموعات حسب الصعوبات المشتركة — يمكن للمتعلم الانتماء إلى أكثر من مجموعة</p></div><div class="row">${DB.groups.length?'':`<button class="btn" data-act="defGroups">إضافة المجموعات المقترحة</button>`}<button class="btn primary" data-act="addGroup">${ico('plus')}مجموعة جديدة</button></div></div>
 ${sug.length?`<div class="card mb"><h3>${ico('star')}مجموعات مقترحة من الصعوبات المشتركة</h3><div class="mut sm mb">القاعدة: صعوبات غير متجاوزة يشترك فيها متعلمان أو أكثر.</div><ul class="list">${sug.slice(0,6).map(c=>`<li><span>${subjBadge(c.diff.subject)} ${esc(c.diff.name)} — <b>${c.n}</b> متعلمين: <span class="mut sm">${c.sids.map(i=>esc(sName(i))).join('، ')}</span></span><button class="btn sm primary" data-act="mkGroup" data-id="${c.diff.id}">إنشاء مجموعة</button></li>`).join('')}</ul></div>`:''}
 <div class="grid g2">${DB.groups.map(g=>{const mem=g.memberIds.map(stu).filter(Boolean);return `<div class="card"><div class="ph" style="margin-bottom:6px"><div><b style="font-size:16px">${esc(g.name)}</b> ${g.subject?subjBadge(g.subject):''}<div class="sm mut">${g.diffId?'الصعوبة المشتركة: '+esc((diffBy(g.diffId)||{}).name||''):''}</div></div><div class="row"><button class="btn sm" data-act="editGroup" data-id="${g.id}">${ico('edit')}</button><button class="btn sm danger" data-act="delGroup" data-id="${g.id}">${ico('trash')}</button></div></div>
  <div class="chips mb">${mem.map(s=>`<a class="badge b-gen" href="#student-${s.id}">${esc(s.name)}</a>`).join('')||'<span class="mut sm">لا أعضاء بعد</span>'}</div>
  <div class="row"><button class="btn sm green" data-act="sessionForGroup" data-id="${g.id}">${ico('plus')}حصة لهذه المجموعة</button></div></div>`}).join('')||'<div class="card"><div class="empty"><b>لا مجموعات بعد</b>أنشئ مجموعة أو أضف المجموعات المقترحة.</div></div>'}</div>`;
}
function groupForm(id,preset){
 const g=id?grpBy(id):Object.assign({name:'',subject:'',diffId:'',memberIds:[],notes:''},preset||{});
 modal(id?'تعديل المجموعة':'مجموعة دعم جديدة',`<div class="field"><label>اسم المجموعة *</label><input type="text" name="name" value="${esc(g.name)}" required></div>
 <div class="fr2"><div class="field"><label>المادة</label><select name="subject" id="gfS">${subjOpts(g.subject,'— غير محددة —')}</select></div><div class="field"><label>الصعوبة المشتركة</label><select name="diffId" id="gfD"></select></div></div>
 <div class="field"><label>الأعضاء</label><div class="chips" style="max-height:220px;overflow:auto">${DB.students.map(s=>`<label class="chk"><input type="checkbox" name="m" value="${s.id}" ${g.memberIds.includes(s.id)?'checked':''}>${esc(s.name)} <span class="mut sm">${lvl(s.level)}</span></label>`).join('')||'<span class="mut">لا متعلمون</span>'}</div></div>`,f=>{
  const fd=new FormData(f),name=fd.get('name').trim();if(!name){toast('اسم المجموعة مطلوب');return false}
  const o={name,subject:fd.get('subject'),diffId:fd.get('diffId'),memberIds:fd.getAll('m')};
  if(id)Object.assign(grpBy(id),o);else DB.groups.push({id:uid(),notes:'',...o});save();render();return true});
 const fill=()=>{$('#gfD').innerHTML=diffOpts($('#gfS').value,g.diffId,'— بدون —')};fill();$('#gfS').onchange=()=>{g.diffId='';fill()};
}

/* ============ التحليل الذكي (مساعد محلي بقواعد صريحة) ============ */
function pageInsights(){
 const I=insights();
 const nodata=!DB.sessions.length;
 const sec=(ic,t,rule,body)=>`<div class="card mb"><h3>${ico(ic)}${t}</h3><div class="mut sm mb">القاعدة: ${rule}</div>${body}</div>`;
 const none='<div class="mut">لا حالات مطابقة حالياً.</div>';
 return `<div class="ph"><div><h1>التحليل الذكي والتنبيهات التربوية</h1><p>مساعد تربوي محلي يعتمد على قواعد واضحة ونتائج التقييمات المسجلة — لا يُرسل أي بيانات إلى خدمة خارجية</p></div></div>
 ${nodata?'<div class="hint mb">لا توجد حصص مسجلة بعد؛ ستظهر التحليلات بمجرد تسجيل نتائج فعلية. لا يقدّم المساعد استنتاجات غير مدعومة بالبيانات.</div>':''}
 ${sec('warn','الصعوبات الأكثر انتشاراً','عدد المتعلمين الذين لديهم الصعوبة بحالة «لم تعالج بعد» أو «قيد المعالجة».',I.common.length?`<ul class="list">${I.common.slice(0,8).map(c=>`<li><span>${subjBadge(c.diff.subject)} ${esc(c.diff.name)}</span><span><b>${c.n}</b> متعلمين ${c.n>=2?`<button class="btn sm" data-act="mkGroup" data-id="${c.diff.id}">مجموعة</button>`:''}</span></li>`).join('')}</ul>`:none)}
 ${sec('layers','أنشطة علاجية مقترحة لأكثر الصعوبات انتشاراً','أنشطة من بنك الأنشطة مرتبطة (من طرفك) بنفس الصعوبة.',I.common.slice(0,5).map(c=>{const a=actsForDiff(c.diff.id);return `<div class="sk"><div>${esc(c.diff.name)}</div><div>${a.length?a.map(x=>`<span class="badge b-up">${esc(x.name)}</span>`).join(' '):'<span class="mut sm">لا نشاط مرتبط — <a href="#activities">أضف نشاطاً</a></span>'}</div></div>`}).join('')||none)}
 ${sec('users','متعلمون لم يحققوا تقدماً','ثلاث حصص على الأقل، ومهارات قابلة للمقارنة، ومؤشر التطور ≤ 0.',I.noProg.length?`<ul class="list">${I.noProg.map(x=>`<li><span><a href="#student-${x.s.id}"><b>${esc(x.s.name)}</b></a> <span class="mut sm">${x.sesN} حصص، ${x.comp} مهارات مقارَنة</span></span>${sgp(x.idx)}</li>`).join('')}</ul>`:none)}
 ${sec('target','مهارات تتكرر فيها حالات التعثر','مهارة قُيِّمت مرتين فأكثر لمتعلم وبقي آخر تقييم ≤ 2 دون تحسن عن أول تقييم.',I.stuck.length?`<ul class="list">${I.stuck.slice(0,8).map(x=>`<li><span>${subjBadge(x.skill.subject)} ${esc(x.skill.name)}<br><span class="mut sm">${x.sids.map(i=>esc(sName(i))).join('، ')}</span></span><b>${x.n}</b></li>`).join('')}</ul>`:none)}
 ${sec('bell','متعلمون يحتاجون إلى تقويم جديد','لا تقويم منقَّط منذ 30 يوماً أو أكثر، أو ثلاث مهارات فأكثر قُيِّمت مرة واحدة فقط.',I.reeval.length?`<ul class="list">${I.reeval.map(x=>`<li><span><a href="#student-${x.s.id}"><b>${esc(x.s.name)}</b></a><br><span class="mut sm">${x.why.join(' · ')}</span></span><button class="btn sm" data-act="goAssess" data-id="${x.s.id}">إضافة تقويم</button></li>`).join('')}</ul>`:none)}
 ${sec('check','صعوبات ومهارات تم تجاوزها (آخر 30 يوماً)','صعوبات حالتها «تم تجاوزها» بتاريخ حديث، ومهارات بلغت المستوى 4 بعد أن كانت أدنى.',(I.overcomeDiff.length||I.overcomeSk.length)?`<ul class="list">${I.overcomeDiff.map(r=>`<li><span>${esc(sName(r.sid))} — ${esc((diffBy(r.diffId)||{}).name)}</span><span class="badge b-up">تجاوز ${fmtS(r.resolved)}</span></li>`).join('')}${I.overcomeSk.map(r=>`<li><span>${esc(r.s.name)} — ${esc((skillBy(r.skillId)||{}).name)}</span><span class="badge b-up">تمكّن ${fmtS(r.date)}</span></li>`).join('')}</ul>`:none)}`;
}

/* ============ الغياب والملاحظات ============ */
function pageAbsences(){
 const t=ui.absTab;
 const ab=DB.absences.filter(a=>stu(a.sid)&&(!ui.absSid||a.sid===ui.absSid)).sort((a,b)=>a.date<b.date?1:-1),nt=DB.notes.filter(a=>stu(a.sid)&&(!ui.absSid||a.sid===ui.absSid)).sort((a,b)=>a.date<b.date?1:-1);
 return `<div class="ph"><div><h1>الغياب والملاحظات</h1><p>سجل غياب المتعلمين عن حصص الدعم وملاحظات المواظبة والمشاركة والانضباط — منفصلة عن تقييم المهارات</p></div><button class="btn primary" data-act="${t==='abs'?'addAbs':'addNote'}">${ico('plus')}${t==='abs'?'تسجيل غياب':'ملاحظة جديدة'}</button></div>
 <div class="card"><div class="tabs"><button class="${t==='abs'?'on':''}" data-act="absTab" data-v="abs">الغياب (${DB.absences.length})</button><button class="${t==='note'?'on':''}" data-act="absTab" data-v="note">الملاحظات التربوية (${DB.notes.length})</button></div>
 <div class="filters"><select data-bind="absSid" data-part="absAll"><option value="">كل المتعلمين</option>${DB.students.map(s=>`<option value="${s.id}" ${ui.absSid===s.id?'selected':''}>${esc(s.name)}</option>`).join('')}</select></div>
 ${t==='abs'?(ab.length?`<div class="tw"><table class="tbl"><tr><th>التاريخ</th><th>المتعلم</th><th>المادة / الحصة</th><th>المبرر</th><th>ملاحظات</th><th></th></tr>${ab.map(a=>`<tr><td>${fmt(a.date)}</td><td><a href="#student-${a.sid}">${esc(sName(a.sid))}</a></td><td>${a.subject?subjBadge(a.subject):'—'}</td><td>${esc(a.reason||'بدون مبرر')}</td><td>${esc(a.note||'')}</td><td><button class="btn sm danger" data-act="delAbs" data-id="${a.id}">${ico('trash')}</button></td></tr>`).join('')}</table></div>`:'<div class="empty">لا غيابات مسجلة.</div>'):(nt.length?`<div class="tw"><table class="tbl"><tr><th>التاريخ</th><th>المتعلم</th><th>النوع</th><th>الملاحظة</th><th></th></tr>${nt.map(a=>`<tr><td>${fmt(a.date)}</td><td><a href="#student-${a.sid}">${esc(sName(a.sid))}</a></td><td><span class="badge b-gen">${esc(a.kind)}</span></td><td>${esc(a.text)}</td><td><button class="btn sm danger" data-act="delNote" data-id="${a.id}">${ico('trash')}</button></td></tr>`).join('')}</table></div>`:'<div class="empty">لا ملاحظات.</div>')}</div>`;
}
function absForm(sid){
 if(!DB.students.length)return toast('أضف متعلمين أولاً');
 modal('تسجيل غياب',`<div class="field"><label>المتعلم</label><select name="sid">${DB.students.map(s=>`<option value="${s.id}" ${s.id===sid?'selected':''}>${esc(s.name)}</option>`).join('')}</select></div><div class="fr2"><div class="field"><label>تاريخ الغياب</label><input type="date" name="date" value="${today()}"></div><div class="field"><label>المادة / الحصة</label><select name="subject">${subjOpts('','— غير محددة —')}</select></div></div><div class="field"><label>المبرر (إن وجد)</label><input type="text" name="reason"></div><div class="field"><label>ملاحظات الأستاذ</label><textarea name="note"></textarea></div>`,f=>{const fd=new FormData(f);DB.absences.push({id:uid(),sid:fd.get('sid'),date:fd.get('date'),subject:fd.get('subject'),reason:fd.get('reason').trim(),note:fd.get('note').trim()});save();render();return true});
}
function noteForm(sid){
 if(!DB.students.length)return toast('أضف متعلمين أولاً');
 modal('ملاحظة تربوية',`<div class="field"><label>المتعلم</label><select name="sid">${DB.students.map(s=>`<option value="${s.id}" ${s.id===sid?'selected':''}>${esc(s.name)}</option>`).join('')}</select></div><div class="fr2"><div class="field"><label>التاريخ</label><input type="date" name="date" value="${today()}"></div><div class="field"><label>النوع</label><select name="kind">${BKINDS.map(k=>`<option>${k}</option>`).join('')}</select></div></div><div class="field"><label>الملاحظة *</label><textarea name="text"></textarea></div>`,f=>{const fd=new FormData(f);if(!fd.get('text').trim()){toast('اكتب الملاحظة');return false}DB.notes.push({id:uid(),sid:fd.get('sid'),date:fd.get('date'),kind:fd.get('kind'),text:fd.get('text').trim()});save();render();return true});
}

/* ============ الإعدادات ============ */
function pageSettings(){
 const s=DB.settings,r=s.report;
 const used=k=>DB.skills.some(x=>x.subject===k)||DB.diffs.some(x=>x.subject===k)||DB.sessions.some(x=>x.subject===k)||DB.students.some(x=>x.subjects.includes(k))||DB.activities.some(x=>x.subject===k)||DB.assessments.some(x=>x.subject===k);
 return `<div class="ph"><div><h1>الإعدادات</h1></div><a class="btn" href="#help">${ico('book')}دليل الاستخدام</a></div><div class="grid g2">
 <div class="card"><h3>${ico('set')}معلومات الأستاذ والمؤسسة</h3><div class="field"><label>اسم الأستاذ(ة) — يظهر في التقارير</label><input type="text" id="setT" value="${esc(s.teacher)}"></div><div class="field"><label>اسم المؤسسة / المجموعة المدرسية</label><input type="text" id="setS" value="${esc(s.school)}"></div><div class="fr2"><div class="field"><label>الموسم الدراسي</label><input type="text" id="setY" value="${esc(s.year)}"></div><div class="field"><label>التنبيه بعد (أيام)</label><input type="number" id="setA" min="3" max="90" value="${s.alertDays}"></div></div>
  <div class="field"><label>المستويات الدراسية المعتمدة</label><div class="chips">${Object.entries(LEVELS).map(([k,v])=>`<label class="chk"><input type="checkbox" name="lv" value="${k}" ${s.levels.includes(+k)?'checked':''}>${v}</label>`).join('')}</div></div><button class="btn primary" data-act="saveSettings">حفظ</button></div>
 <div class="card"><h3>${ico('file')}إعدادات التقارير والشعار</h3><div class="chips mb"><label class="chk"><input type="checkbox" id="rpChart" ${r.chart!==false?'checked':''}>إظهار الرسوم البيانية</label><label class="chk"><input type="checkbox" id="rpSign" ${r.sign?'checked':''}>إظهار خانة التوقيع</label></div><div class="field"><label>نص تذييل التقارير</label><input type="text" id="rpFoot" value="${esc(r.footer)}"></div>
  <div class="field"><label>شعار مخصص (يظهر في الواجهة والتقارير)</label><div class="row">${s.logo?`<img src="${s.logo}" class="rlogo" alt="">`:''}<label class="btn sm">${ico('up')}اختيار صورة<input type="file" accept="image/*" data-chg="logoFile" style="display:none"></label>${s.logo?`<button class="btn sm danger" data-act="rmLogo">إزالة الشعار</button>`:''}</div></div><button class="btn primary" data-act="saveSettings">حفظ</button></div>
 <div class="card" style="grid-column:1/-1"><h3>${ico('layers')}المواد الدراسية</h3><ul class="list">${Object.entries(SUBJ).map(([k,v])=>`<li><span>${subjBadge(k)} ${esc(v.name)} ${v.on===false?'<span class="badge b-na">معطّلة</span>':''}</span><span class="row"><button class="btn sm" data-act="editSubj" data-id="${k}">${ico('edit')}</button>${DEF_SUBJ[k]||used(k)?'':`<button class="btn sm danger" data-act="delSubj" data-id="${k}">${ico('trash')}</button>`}</span></li>`).join('')}</ul><button class="btn sm primary" data-act="addSubj">${ico('plus')}إضافة مادة</button><p class="mut sm" style="margin-bottom:0">المواد المعطّلة تختفي من القوائم وتبقى بياناتها محفوظة. المادة المستعملة لا تُحذف.</p></div>
 <div class="card"><h3>${ico('down')}النسخ الاحتياطي واستعادة البيانات</h3><p class="mut">البيانات مخزنة في قاعدة IndexedDB داخل هذا المتصفح فقط (${STORE_MODE==='idb'?'IndexedDB':'وضع الطوارئ localStorage'}). آخر نسخة: <b>${s.lastBackup?fmt(s.lastBackup):'لا توجد'}</b></p><div class="row mb"><button class="btn primary" data-act="exportDB">${ico('down')}تنزيل نسخة (JSON)</button><label class="btn">${ico('up')}استعادة نسخة<input type="file" accept="application/json,.json" data-chg="importDB" style="display:none"></label></div><div class="field" style="margin:0"><label>تذكير بالنسخة الاحتياطية كل (أيام) — 0 للإيقاف</label><input type="number" id="setB" min="0" max="365" value="${s.backupDays}"></div><div style="margin-top:8px"><button class="btn sm primary" data-act="saveSettings">حفظ</button></div></div>
 <div class="card"><h3>${ico('target')}بيانات توضيحية وإعادة الضبط</h3><p class="mut">البيانات التوضيحية موسومة «تجريبي» وتُحذف وحدها دون المساس ببياناتك الحقيقية.</p><div class="row"><button class="btn" data-act="seedDemo">إضافة بيانات توضيحية</button><button class="btn" data-act="rmDemo">حذف البيانات التوضيحية</button><button class="btn danger" data-act="resetDB">حذف كل البيانات</button></div></div></div>`;
}
function pageHelp(){
 const st=(t,b)=>`<div class="card mb"><h3>${t}</h3>${b}</div>`;
 return `<div class="ph"><div><h1>دليل الاستخدام</h1><p>خطوات البدء السريع</p></div></div>
 ${st('1) ابدأ بالمتعلمين','<p>من «المتعلمون» أضف متعلميك يدوياً، أو استوردهم دفعة واحدة من Excel/CSV في «استيراد وتصدير» (حمّل النموذج الجاهز أولاً).</p>')}
 ${st('2) سجّل حصة الدعم','<p>اضغط «تسجيل حصة دعم»: اختر المادة والمهارة المستهدفة والصعوبة، ثم حدّد المتعلمين (أو مجموعة دعم) وأعطِ كل متعلم درجة من 1 إلى 4. تُضاف النتائج تلقائياً إلى الملف الفردي.</p><p class="mut">1 = لم يكتسب · 2 = بداية الاكتساب · 3 = طور التحكم · 4 = متمكن.</p>')}
 ${st('3) تابع التطور','<p>في ملف المتعلم تبويب «التطور عبر الزمن»، وفي «التتبع والتطور» مقارنة يومية وأسبوعية وشهرية. لا يُعدّ المتعلم متحسناً إلا إذا تحسنت درجاته في <b>نفس المهارة</b> بين تقييمين فعليين.</p>')}
 ${st('4) الصعوبات','<p>سجّل صعوبات كل متعلم في تبويب «الصعوبات». تتحول حالتها تلقائياً إلى «قيد المعالجة» عند اختيارها في حصة، وغيّرها إلى «تم تجاوزها» بنفسك؛ تُحفظ تواريخ كل تغيير.</p>')}
 ${st('5) التقويمات المنقَّطة','<p>للتقويمات التشخيصي الأولي والقبلي والمرحلي والبعدي سجّل نقطة على 20 في تبويب «التقويمات». هذه النقاط مستقلة عن سلم 1–4 ولا تدخل في مؤشر التطور.</p>')}
 ${st('6) التقارير','<p>زر «عرض التقرير» بجانب كل متعلم، أو صفحة «التقارير» للتقارير اليومية والأسبوعية والشهرية وحسب المادة والمهارة والصعوبة والمجموعة والقسم. اضغط «طباعة / حفظ PDF» واختر «حفظ بصيغة PDF» في نافذة الطباعة.</p>')}
 ${st('7) احمِ بياناتك','<p>البيانات محفوظة على جهازك فقط. نزّل نسخة احتياطية من «الإعدادات» بانتظام، واستعملها للانتقال إلى جهاز آخر. لا تُمسح البيانات عند إغلاق المتصفح، لكن مسح بيانات الموقع من إعدادات المتصفح يمحوها.</p>')}`;
}

/* ============ بيانات توضيحية ============ */
function seedDemo(){
 const t=today();let seed=11;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 const S3=['ar','fr','math'].filter(k=>SUBJ[k]);
 const base=[['سلمى بنعلي',3,['ar','math'],1.2,.28],['يوسف الإدريسي',4,['fr','math'],1.6,.18],['هاجر أيت لحسن',4,['ar','fr'],1.3,.04],['أنس المرابط',5,['ar','math'],2,.2],['مريم العلوي',5,['fr','math'],1.4,-.04],['إلياس الحداد',6,['ar','fr','math'],1.8,.12],['خديجة أوعلي',3,['ar','fr'],1.1,.3],['عمر الصنهاجي',6,['ar','math'],2.2,.1]];
 const ids=base.map(([n,l,sb],i)=>{const id=uid()+i;DB.students.push({id,demo:true,name:n,level:l,group:i%2?'المجموعة ب':'المجموعة أ',joinDate:addDays(t,-72),subjects:sb.filter(k=>SUBJ[k]),info:'متعلم تجريبي — بيانات توضيحية.',notes:'',reco:'',diag:{ar:sb.includes('ar')?'تعثر في القراءة والإملاء':'',fr:sb.includes('fr')?'ضعف في الرصيد المعجمي':'',math:sb.includes('math')?'صعوبة في الجمع والطرح وحل المسائل':''}});return id});
 for(let w=0;w<10;w++)S3.forEach((k,si)=>{
  const part=[];base.forEach((b,i)=>{if(!b[2].includes(k))return;part.push({sid:ids[i],score:Math.max(1,Math.min(4,Math.round(b[3]+b[4]*w+(rnd()-.5)*.9))),note:''})});
  if(!part.length)return;
  const sk=DB.skills.filter(x=>x.subject===k)[w%3],df=DB.diffs.filter(x=>x.subject===k)[w%3];const d=addDays(t,-70+w*7+si*2);if(d>t)return;
  DB.sessions.push({id:uid()+w+si,demo:true,ts:Date.now()+w*10+si,date:d,subject:k,level:'mix',skillId:sk.id,diffId:df.id,activityId:'',activity:['بطاقات الحروف','ألعاب الأعداد','قراءة نص قصير','تمارين الإملاء'][(w+si)%4],duration:45,notes:'',parts:part});
 });
 base.forEach((b,i)=>b[2].forEach(k=>{
  const df=DB.diffs.filter(x=>x.subject===k);
  [0,1].forEach(j=>{const done=b[4]>.15&&j===0;const r=newSDiff(ids[i],df[j].id,'todo',addDays(t,-70));r.demo=true;r.status=done?'done':'doing';r.hist.push({date:addDays(t,-63),status:'doing'});if(done){r.hist.push({date:addDays(t,-12),status:'done'});r.resolved=addDays(t,-12)}DB.sdiffs.push(r)});
  [['تشخيصي أولي',-70,4+b[3]*2],['مرحلي',-35,4+b[3]*2+b[4]*14],['بعدي',-5,4+b[3]*2+b[4]*30]].forEach(([ty,off,sc],q)=>DB.assessments.push({id:uid()+i+k+q,demo:true,sid:ids[i],subject:k,skillId:'',date:addDays(t,off),type:ty,title:ty,score:Math.max(2,Math.min(19,Math.round(sc)))}));
 }));
 const ar=DB.diffs.find(x=>x.subject==='ar');
 DB.groups.push({id:uid(),demo:true,name:'مجموعة دعم القراءة (تجريبية)',subject:'ar',diffId:ar?ar.id:'',memberIds:[ids[0],ids[2],ids[6]],notes:''});
 DB.activities.push({id:uid(),demo:true,name:'بطاقات الحروف المتشابهة (تجريبي)',subject:'ar',level:'3',skillId:'k_ar0',diffId:'d_ar0',desc:'مطابقة الحروف المتشابهة ببطاقات مصورة.',method:'عمل ثنائي ثم فردي مع تغذية راجعة.',materials:'بطاقات، سبورة صغيرة',notes:'',sids:[ids[0]],gids:[]});
 DB.absences.push({id:uid(),demo:true,sid:ids[1],date:addDays(t,-9),subject:'math',reason:'مرض',note:''},{id:uid(),demo:true,sid:ids[4],date:addDays(t,-3),subject:'fr',reason:'',note:''});
 DB.notes.push({id:uid(),demo:true,sid:ids[3],date:addDays(t,-6),kind:'المشاركة',text:'مشاركة نشطة وتحسن في الانضباط.'});
 save();toast('أُضيفت بيانات توضيحية موسومة «تجريبي»');render();
}
function removeDemo(){
 const ids=new Set(DB.students.filter(s=>s.demo).map(s=>s.id));
 for(const c of COLS)DB[c]=DB[c].filter(r=>!r.demo&&!(r.sid&&ids.has(r.sid)));
 DB.sessions.forEach(s=>s.parts=s.parts.filter(p=>!ids.has(p.sid)));DB.sessions=DB.sessions.filter(s=>s.parts.length);
 save();toast('حُذفت البيانات التوضيحية');render();
}

/* ============ المسارات والرسم ============ */
const NAV=[['dashboard','لوحة القيادة','home'],['students','المتعلمون','users'],['sessions','حصص الدعم','book'],['tracking','التتبع والتطور','trend'],['activities','الأنشطة العلاجية','layers'],['groups','مجموعات الدعم','users'],['insights','التحليل الذكي','star'],['absences','الغياب والملاحظات','bell'],['surveys','استمارات الأساتذة','target'],['reports','التقارير','file'],['data','استيراد وتصدير','up'],['bank','الصعوبات والمهارات','target'],['settings','الإعدادات','set']];
const ROUTES={dashboard:pageDashboard,students:pageStudents,student:pageProfile,session:pageSession,sessions:pageSessions,tracking:pageTracking,bank:pageBank,settings:pageSettings,report:pageReport,reports:pageReports,activities:pageActivities,groups:pageGroups,surveys:pageSurveys,insights:pageInsights,absences:pageAbsences,data:pageData,help:pageHelp};
function render(){
 const h=location.hash.slice(1)||'dashboard';const i=h.indexOf('-');const p=i<0?h:h.slice(0,i),arg=i<0?'':h.slice(i+1);
 const f=ROUTES[p]||pageDashboard;
 const nav={student:'students',report:'reports',session:'sessions'}[p]||(ROUTES[p]?p:'dashboard');
 $('#nav').innerHTML=NAV.map(([k,l,ic])=>`<a href="#${k}" class="${k===nav?'on':''}">${ico(ic)}${l}</a>`).join('');
 $('#brandImg').src=DB.settings.logo||'icon.svg';
 try{$('#view').innerHTML=f(arg)}catch(e){console.error(e);$('#view').innerHTML='<div class="card"><b>حدث خطأ في عرض الصفحة.</b><pre>'+esc(e.message)+'</pre></div>'}
 if(p==='session'&&ui.sf){fillSessionSelects();filterParts()}
 closeNav();
}
const PART={
 students:()=>{$('#stuList').innerHTML=studentRows()},
 sessions:()=>{$('#sesList').innerHTML=sessionRows()},
 trk:()=>{$('#trkBody').innerHTML=trackingBlock(ui.trk.sid,ui.trk)},
 report:()=>render(),
 reports:()=>{$('#rpBody').innerHTML=buildReportHTML()},
 reportsAll:()=>render(),
 activitiesAll:()=>render(),
 absAll:()=>render(),
 surveysAll:()=>render()
};
function openNav(){$('#side').classList.add('open');$('#ov').classList.add('open')}
function closeNav(){$('#side').classList.remove('open');$('#ov').classList.remove('open')}
function setPath(o,p,v){const k=p.split('.');let c=o;while(k.length>1)c=c[k.shift()];c[k[0]]=v}
function dlBlob(txt,name,type){const b=new Blob([txt],{type});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}

/* ============ الأحداث ============ */
const ACT={
 openNav,closeNav,closeModal,
 modalSave(){if(modalCb){const r=modalCb($('#mf'));if(r!==false)closeModal()}},
 newSession(){ui.sf=null;ui.preStudent=null;ui.preGroup=null;if(location.hash==='#session-new')render();else location.hash='session-new'},
 sessionFor(el){ui.sf=null;ui.preStudent=el.dataset.id;ui.preGroup=null;if(location.hash==='#session-new')render();else location.hash='session-new'},
 sessionForGroup(el){ui.sf=null;ui.preGroup=el.dataset.id;ui.preStudent=null;if(location.hash==='#session-new')render();else location.hash='session-new'},
 addStudent(){studentForm()},
 editStudent(el){studentForm(el.dataset.id)},
 delStudent(el){const s=stu(el.dataset.id);confirmBox(`حذف المتعلم «${esc(s.name)}» نهائياً مع كل نتائجه وتقييماته وصعوباته وغياباته؟`,()=>{delStudentCascade(s.id);save();toast('تم الحذف');if(location.hash.startsWith('#student'))location.hash='students';else render()})},
 tab(el){ui.tab=el.dataset.v;render()},
 goAssess(el){ui.tab='assess';location.hash='student-'+el.dataset.id},
 saveNote(el){const s=stu(el.dataset.id);s[el.dataset.f]=$(el.dataset.f==='notes'?'#fNotes':'#fReco').value;save();toast('تم الحفظ')},
 addSDiff(el){
  const sid=el.dataset.id;const have=new Set(DB.sdiffs.filter(r=>r.sid===sid).map(r=>r.diffId));
  modal('تسجيل صعوبة',`<div class="field"><label>المادة</label><select id="mdS">${subjOpts(SK[0])}</select></div><div class="field"><label>الصعوبة</label><select name="d" id="mdD"></select></div><div class="fr2"><div class="field"><label>الحالة</label><select name="st">${opts(DST,'todo')}</select></div><div class="field"><label>تاريخ الرصد</label><input type="date" name="since" value="${today()}"></div></div>`,f=>{
   const fd=new FormData(f);if(!fd.get('d')){toast('اختر صعوبة');return false}
   DB.sdiffs.push(newSDiff(sid,fd.get('d'),fd.get('st'),fd.get('since')));save();render();return true});
  const fill=()=>{$('#mdD').innerHTML=DB.diffs.filter(d=>d.subject===$('#mdS').value&&!have.has(d.id)).map(d=>`<option value="${d.id}">${esc(d.name)}</option>`).join('')};fill();$('#mdS').onchange=fill;
 },
 delSDiff(el){DB.sdiffs=DB.sdiffs.filter(x=>x.id!==el.dataset.id);save();render()},
 addAssess(el){
  const sid=el.dataset.id;
  modal('إضافة نتيجة تقويم (على 20)',`<div class="fr2"><div class="field"><label>المادة</label><select name="subject" id="asS">${subjOpts(SK[0])}</select></div><div class="field"><label>التاريخ</label><input type="date" name="date" value="${today()}"></div></div><div class="fr2"><div class="field"><label>المرحلة</label><select name="type">${ATYPES.map(x=>`<option>${x}</option>`).join('')}</select></div><div class="field"><label>النقطة / 20</label><input type="number" name="score" min="0" max="20" step="0.25" required></div></div><div class="field"><label>المهارة (اختياري)</label><select name="skillId" id="asK"></select></div><div class="field"><label>العنوان (اختياري)</label><input type="text" name="title"></div>`,f=>{
   const fd=new FormData(f),sc=parseFloat(fd.get('score'));if(isNaN(sc)||sc<0||sc>20){toast('أدخل نقطة بين 0 و20');return false}
   DB.assessments.push({id:uid(),sid,subject:fd.get('subject'),skillId:fd.get('skillId'),date:fd.get('date'),type:fd.get('type'),title:fd.get('title').trim(),score:sc});save();render();return true});
  const fill=()=>{$('#asK').innerHTML=skillOpts($('#asS').value,'','— غير محددة —')};fill();$('#asS').onchange=fill;
 },
 delAssess(el){DB.assessments=DB.assessments.filter(x=>x.id!==el.dataset.id);save();render()},
 delSession(el){confirmBox('حذف هذه الحصة ونتائجها من ملفات المتعلمين؟',()=>{DB.sessions=DB.sessions.filter(x=>x.id!==el.dataset.id);save();render()})},
 saveSession,
 setScore(el){
  const row=el.closest('.prow'),sid=row.dataset.sid;
  if(!ui.sf.parts[sid])selectRow(sid,true);
  const v=+el.dataset.v;ui.sf.parts[sid].score=v||null;
  $$('.sbtn',row).forEach(b=>b.classList.toggle('on',b===el));
 },
 selAll(){$$('#plist .prow').forEach(r=>{if(!r.hidden)selectRow(r.dataset.sid,true)})},
 selNone(){Object.keys(ui.sf.parts).forEach(i=>selectRow(i,false));filterParts()},
 allScore(el){const v=+el.dataset.v;$$('#plist .prow.sel').forEach(r=>{ui.sf.parts[r.dataset.sid].score=v;$$('.sbtn',r).forEach(b=>b.classList.toggle('on',+b.dataset.v===v))})},
 quickSkill(){askText('مهارة جديدة','اسم المهارة','',v=>{const id=uid();DB.skills.push({id,subject:$('#sSubj').value,name:v});ui.sf.skillId=id;save();fillSessionSelects()})},
 quickDiff(){askText('صعوبة جديدة','وصف الصعوبة','',v=>{const id=uid();DB.diffs.push({id,subject:$('#sSubj').value,name:v});ui.sf.diffId=id;save();fillSessionSelects()})},
 bankSubj(el){ui.bank.subj=el.dataset.v;render()},
 bankKind(el){ui.bank.kind=el.dataset.v;render()},
 addBank(){const k=ui.bank.kind;askText(k==='diff'?'إضافة صعوبة':'إضافة مهارة','الاسم','',v=>{(k==='diff'?DB.diffs:DB.skills).push({id:uid(),subject:ui.bank.subj,name:v});save();render()})},
 editBank(el){const k=ui.bank.kind,x=(k==='diff'?DB.diffs:DB.skills).find(i=>i.id===el.dataset.id);askText('تعديل','الاسم',x.name,v=>{x.name=v;save();render()})},
 delBank(el){
  const k=ui.bank.kind,id=el.dataset.id,x=(k==='diff'?DB.diffs:DB.skills).find(i=>i.id===id);
  const n=k==='diff'?DB.sdiffs.filter(r=>r.diffId===id).length+DB.sessions.filter(s=>s.diffId===id).length:DB.sessions.filter(s=>s.skillId===id).length;
  if(n){modal('لا يمكن الحذف',`<p>«${esc(x.name)}» مستعملة في ${n} سجل. لحماية سجلات المتعلمين لا تُحذف العناصر المستعملة؛ يمكنك تعديل اسمها بدلاً من ذلك.</p>`,null);return}
  confirmBox(`حذف «${esc(x.name)}» من البنك؟`,()=>{if(k==='diff')DB.diffs=DB.diffs.filter(i=>i.id!==id);else DB.skills=DB.skills.filter(i=>i.id!==id);save();render()});
 },
 addActivity(){activityForm()},editActivity(el){activityForm(el.dataset.id)},
 delActivity(el){confirmBox('حذف هذا النشاط من البنك؟',()=>{DB.activities=DB.activities.filter(x=>x.id!==el.dataset.id);save();render()})},
 addGroup(){groupForm()},editGroup(el){groupForm(el.dataset.id)},
 delGroup(el){confirmBox('حذف مجموعة الدعم؟ (لا يُحذف المتعلمون)',()=>{DB.groups=DB.groups.filter(x=>x.id!==el.dataset.id);DB.activities.forEach(a=>a.gids=(a.gids||[]).filter(i=>i!==el.dataset.id));save();render()})},
 defGroups(){DEF_GROUPS.forEach(([n,s])=>DB.groups.push({id:uid(),name:n,subject:SUBJ[s]?s:'',diffId:'',memberIds:[],notes:''}));save();render()},
 mkGroup(el){const d=diffBy(el.dataset.id);const c=insights().common.find(x=>x.diff.id===d.id);groupForm(null,{name:'دعم: '+d.name,subject:d.subject,diffId:d.id,memberIds:c?c.sids:[]})},
 absTab(el){ui.absTab=el.dataset.v;render()},
 addAbs(el){absForm(el&&el.dataset?el.dataset.sid:'')},addNote(el){noteForm(el&&el.dataset?el.dataset.sid:'')},
 delAbs(el){DB.absences=DB.absences.filter(x=>x.id!==el.dataset.id);save();render()},
 delNote(el){DB.notes=DB.notes.filter(x=>x.id!==el.dataset.id);save();render()},
 saveSettings(){
  const s=DB.settings,g=id=>$(id);
  if(g('#setT'))s.teacher=g('#setT').value.trim();if(g('#setS'))s.school=g('#setS').value.trim();if(g('#setY'))s.year=g('#setY').value.trim();if(g('#setA'))s.alertDays=Math.max(3,+g('#setA').value||14);
  const lv=$$('input[name=lv]:checked').map(i=>+i.value);if($$('input[name=lv]').length)s.levels=lv.length?lv:s.levels;
  if(g('#rpChart')){s.report.chart=g('#rpChart').checked;s.report.sign=g('#rpSign').checked;s.report.footer=g('#rpFoot').value.trim()}
  if(g('#setB'))s.backupDays=Math.max(0,+g('#setB').value||0);
  save();toast('تم الحفظ');render();
 },
 rmLogo(){DB.settings.logo='';save();render()},
 addSubj(){subjForm()},editSubj(el){subjForm(el.dataset.id)},
 delSubj(el){const k=el.dataset.id;confirmBox('حذف هذه المادة؟',()=>{delete DB.settings.subjects[k];syncSubjects();save();render()})},
 exportDB(){try{dlBlob(backupJSON(),'muraja3a-backup-'+today()+'.json','application/json');toast('تم تنزيل النسخة الاحتياطية');if(location.hash==='#settings'||location.hash==='#dashboard'||!location.hash)render()}catch(e){toast('تعذر التصدير')}},
 resetDB(){confirmBox('سيتم حذف كل البيانات نهائياً. هل أنت متأكد؟ (يُنصح بتصدير نسخة أولاً)',()=>{DB=fresh();syncSubjects();save();toast('تم الحذف');location.hash='dashboard';render()},'نعم، احذف كل شيء')},
 seedDemo,rmDemo(){confirmBox('حذف كل السجلات الموسومة «تجريبي» فقط؟',removeDemo,'حذف التجريبي')},
 print(){window.print()}
};
Object.assign(ACT,REPORT_ACT,SURVEY_ACT,PARENT_ACT);
function subjForm(k){
 const v=k?SUBJ[k]:{name:'',short:'',color:PALETTE[Object.keys(SUBJ).length%PALETTE.length],on:true};
 modal(k?'تعديل المادة':'مادة جديدة',`<div class="field"><label>الاسم الكامل *</label><input type="text" name="name" value="${esc(v.name)}" required></div><div class="fr2"><div class="field"><label>الاسم المختصر</label><input type="text" name="short" value="${esc(v.short)}"></div><div class="field"><label>اللون</label><input type="color" name="color" value="${v.color}" style="height:42px"></div></div><label class="chk"><input type="checkbox" name="on" ${v.on!==false?'checked':''}>مفعّلة</label>`,f=>{
  const fd=new FormData(f),name=fd.get('name').trim();if(!name){toast('الاسم مطلوب');return false}
  const o={name,short:fd.get('short').trim()||name,color:fd.get('color'),on:fd.get('on')==='on'};
  DB.settings.subjects[k||'s'+uid()]=o;syncSubjects();save();render();return true});
}
const CHG={
 sdStatus(el){const r=DB.sdiffs.find(x=>x.id===el.dataset.id);setDiffStatus(r,el.value,today());save();render()},
 togPart(el){selectRow(el.closest('.prow').dataset.sid,el.checked)},
 sesSubject(el){ui.sf.subject=el.value;ui.sf.skillId='';ui.sf.diffId='';ui.sf.activityId='';fillSessionSelects()},
 sesLevel(el){ui.sf.level=el.value;filterParts()},
 sesSkill(el){ui.sf.skillId=el.value},sesDiff(el){ui.sf.diffId=el.value},
 sesAct(el){const a=actBy(el.value);ui.sf.activityId=el.value;if(!a)return;$('#sAct').value=a.name;if(a.skillId&&!$('#sSkill').value){ui.sf.skillId=a.skillId;$('#sSkill').value=a.skillId}if(a.diffId&&!$('#sDiff').value){ui.sf.diffId=a.diffId;$('#sDiff').value=a.diffId}},
 sesGroup(el){const g=grpBy(el.value);if(!g)return;g.memberIds.filter(stu).forEach(i=>selectRow(i,true));if(g.subject&&SUBJ[g.subject]&&g.subject!==$('#sSubj').value){$('#sSubj').value=g.subject;CHG.sesSubject($('#sSubj'))}if(g.diffId&&!$('#sDiff').value){$('#sDiff').value=g.diffId;ui.sf.diffId=g.diffId}el.value='';filterParts()},
 logoFile(el){const f=el.files[0];if(!f)return;if(f.size>600*1024){toast('الصورة كبيرة (الحد 600 ك.ب)');return}const r=new FileReader();r.onload=()=>{DB.settings.logo=r.result;save();render()};r.readAsDataURL(f)},
 importDB(el){const f=el.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const o=JSON.parse(r.result);if(!Array.isArray(o.students)||!Array.isArray(o.sessions))throw 0;confirmBox(`استبدال كل البيانات الحالية بمحتوى النسخة المستوردة (${o.students.length} متعلماً، ${o.sessions.length} حصة)؟`,()=>{restoreJSON(r.result);toast('تمت استعادة البيانات');render()},'استعادة')}catch(e){toast('الملف غير صالح')}};r.readAsText(f);el.value=''}
};
Object.assign(CHG,REPORT_CHG,SURVEY_CHG);
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el)return;const f=ACT[el.dataset.act];if(f){if(el.tagName!=='INPUT')e.preventDefault();f(el,e)}});
function onBind(e){
 const t=e.target;
 if(t.dataset.bind){setPath(ui,t.dataset.bind,t.value);const p=PART[t.dataset.part];if(p)p();else render();return}
 if(t.dataset.inp==='pnote'){const sid=t.closest('.prow').dataset.sid;if(ui.sf.parts[sid])ui.sf.parts[sid].note=t.value;return}
 if(t.dataset.inp==='pfilter'){filterParts();return}
}
document.addEventListener('input',onBind);
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.chg&&CHG[t.dataset.chg])CHG[t.dataset.chg](t,e)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0)});

/* ============ الإقلاع ============ */
async function offlineStatus(){
 const el=document.getElementById('offStat');if(!el)return;
 if(location.protocol==='file:'){el.innerHTML='✔ يعمل مباشرة من الملف دون إنترنت';return}
 if(!('serviceWorker' in navigator)||!window.caches){el.textContent='';return}
 try{
  const ks=await caches.keys();const k=ks.find(x=>x.startsWith('muraja3a-'));
  const n=k?(await (await caches.open(k)).keys()).length:0;
  el.innerHTML=n>=15?'✔ جاهز للعمل دون إنترنت':'⏳ جارٍ تجهيز العمل دون إنترنت… ('+n+')';
  if(n<15)setTimeout(offlineStatus,2500);
 }catch(e){el.textContent=''}
}
(async function boot(){
 await dbInit();
 render();
 if(typeof XLSX==='undefined')setTimeout(()=>{loadScript('vendor/xlsx.full.min.js').catch(()=>{})},300);
 if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){navigator.serviceWorker.register('sw.js').then(()=>setTimeout(offlineStatus,1500)).catch(()=>{})}
 offlineStatus();
})();
