'use strict';
/* parentmsg.js — إرسال ملخص عن المتعلم إلى ولي الأمر عبر واتساب (رسالة نصية يراجعها الأستاذ قبل الإرسال) */
function waPhone(raw){
 let d=String(raw||'').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[^\d]/g,'');
 if(!d)return '';
 if(d.startsWith('00'))d=d.slice(2);
 else if(d.length===10&&d[0]==='0')d='212'+d.slice(1);
 else if(d.length===9&&/^[567]/.test(d))d='212'+d;
 return d.length>=9&&d.length<=15?d:'';
}
function parentMessage(s){
 const x=studentStats(s),t=today(),L=[];
 const pr=x.pr;
 L.push('السلام عليكم ورحمة الله،');
 L.push(`ولي أمر التلميذ(ة) *${s.name}* (${LEVELS[s.level]||''}${s.group?' — '+s.group:''}).`);
 L.push(`هذه نبذة عن متابعة التلميذ(ة) في برنامج الدعم «مراجعة» إلى حدود ${fmt(t)}:`);
 L.push('');
 if(!x.sessions&&!resultsFor(s.id).length){
  L.push('• لم تُسجَّل له بعدُ حصص أو تقييمات في الدعم، وسنوافيكم بالمستجدات لاحقاً.');
 }else{
  L.push(`• حصص الدعم المستفاد منها: ${x.sessions}`);
  const subs=(s.subjects||[]).filter(k=>SUBJ[k]);
  const lines=subs.map(k=>{
   const p=progress(s.id,{subject:k});
   const st=skillStates(s.id,k);
   const n=st.acq.length+st.prog.length+st.none.length;
   if(!n)return `   - ${SUBJ[k].name}: لا تقييمات بعد`;
   const tr=p.status==='up'?'في تحسّن':p.status==='down'?'تراجع يحتاج متابعة':p.status==='flat'?'مستقر':'لا يكفي للحكم على التطور بعد';
   return `   - ${SUBJ[k].name}: ${st.acq.length} مهارة مكتسبة من ${n} مقيَّمة (${tr})`;
  });
  if(lines.length){L.push('• المواد:');L.push(...lines)}
  const od=x.od.map(r=>diffBy(r.diffId)).filter(Boolean).slice(0,4);
  if(od.length){L.push('• أبرز الصعوبات الجارية معالجتها:');od.forEach(d=>L.push('   - '+d.name))}
  const done=DB.sdiffs.filter(r=>r.sid===s.id&&r.status==='done').length;
  if(done)L.push(`• صعوبات تم تجاوزها: ${done}`);
 }
 const ab=DB.absences.filter(a=>a.sid===s.id).length;
 if(ab)L.push(`• عدد مرات الغياب المسجلة: ${ab}`);
 if((s.reco||'').trim()){L.push('');L.push('توصية: '+s.reco.trim())}
 L.push('');
 L.push('نرجو منكم مواكبته وتشجيعه على الانتظام في حصص الدعم، ومرحباً بكم للتواصل معنا في أي وقت.');
 L.push('الأستاذ(ة) المكلف(ة) بالدعم');
 return L.join('\n');
}
function openParentMsg(id){
 const s=stu(id);if(!s)return;
 const msg=parentMessage(s);
 modal('إرسال ملخص إلى ولي الأمر',`
 <div class="hint mb">تُرسَل الرسالة عبر تطبيق واتساب بعد ضغطك على الزر، ولا تغادر أي بيانات جهازك قبل ذلك. راجع النص وعدّله إن شئت.</div>
 <div class="fr2"><div class="field"><label>اسم ولي الأمر (اختياري)</label><input type="text" name="pname" value="${esc(s.parentName||'')}"></div>
 <div class="field"><label>رقم هاتف ولي الأمر</label><input type="tel" name="phone" dir="ltr" placeholder="06XXXXXXXX" value="${esc(s.parentPhone||'')}"></div></div>
 <div class="field"><label>نص الرسالة</label><textarea name="msg" id="pmMsg" style="min-height:260px">${esc(msg)}</textarea></div>
 <div class="row"><button type="button" class="btn sm" data-act="copyParentMsg">نسخ النص</button></div>`,f=>{
  const fd=new FormData(f),raw=(fd.get('phone')||'').trim(),text=(fd.get('msg')||'').trim();
  if(!text){toast('نص الرسالة فارغ');return false}
  const num=waPhone(raw);
  if(raw&&!num){toast('رقم الهاتف غير صالح، تحقق منه أو اتركه فارغاً لاختيار جهة الاتصال داخل واتساب');return false}
  s.parentPhone=raw;s.parentName=(fd.get('pname')||'').trim();save();
  window.open(`https://wa.me/${num}?text=${encodeURIComponent(text)}`,'_blank','noopener');
  toast(num?'فُتح واتساب للإرسال':'فُتح واتساب: اختر جهة الاتصال');return true
 },'فتح واتساب');
}
const PARENT_ACT={
 parentMsg(el){openParentMsg(el.dataset.id)},
 copyParentMsg(){const t=$('#pmMsg');t.select();try{navigator.clipboard.writeText(t.value).then(()=>toast('تم نسخ النص'),()=>{document.execCommand('copy');toast('تم نسخ النص')})}catch(e){document.execCommand('copy');toast('تم نسخ النص')}}
};
