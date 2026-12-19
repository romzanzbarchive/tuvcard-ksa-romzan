const $=id=>document.getElementById(id);
const ids=['org','cardTitle','cardNo','role','person','idno','employee','company','issue','expiry','project','examiner','subtitle','backText','footer','verify','accent','ink','paper','fontSize','photoPosition','cardStatus','approvedBy','approvalRef'];
const out={org:'vOrg',cardTitle:'vTitle',cardNo:'vCardNo',role:'vRole',person:'vPerson',idno:'vId',employee:'vEmployee',company:'vCompany',project:'vProject',examiner:'vExaminer',subtitle:'vSubtitle',backText:'vBackText',footer:'vFooter'};
let side='front', photoData='',logoData='',sealData='',sigData='',strokes=[],currentStroke=null;
function fmt(v){if(!v)return '—';let [y,m,d]=v.split('-');return `${d}-${m}-${y}`}
function update(){
 ids.forEach(k=>{if(out[k])$(out[k]).textContent=$(k).value||'—'});
 $('vIssue').textContent=fmt($('issue').value);$('vExpiry').textContent=fmt($('expiry').value);
 const card=$('card');card.style.setProperty('--accent',$('accent').value);card.style.setProperty('--ink',$('ink').value);card.style.setProperty('--paper',$('paper').value);card.style.fontSize=$('fontSize').value+'px';
 card.className='card '+$('template').value+($('photoPosition').value==='left'?' photo-left':'');
 const t=$('template').value;
 $('sideLabel').textContent=(t==='mint'?'Template 1 · Inspectify · 1224 × 768 ratio':t==='navy'?'Template 2 · UV Gulf · 1226 × 768 ratio':'Template 3 · TÜV SÜD style · 1224 × 768 ratio')+' · '+(side==='front'?'Front':'Back');
 $('vPhoto').src=photoData;$('photoPlaceholder').classList.toggle('hidden',!!photoData);
 $('vLogo').src=logoData;$('vLogo').classList.toggle('hidden',!logoData);
 $('vSeal').src=sealData;$('vSeal').classList.toggle('hidden',!sealData);
 $('vSignature').src=sigData;$('vSigMini').src=sigData;
 const url=$('verify').value.trim(), expired=$('expiry').value && new Date($('expiry').value+'T23:59:59')<new Date();
 const status=$('cardStatus').value;
 const approved=status==='approved' && !!$('approvedBy').value.trim() && !!$('approvalRef').value.trim() && !!url && !expired;
 let label=expired?'EXPIRED · CONTACT ISSUER':status==='revoked'?'REVOKED · CONTACT ISSUER':approved?'ISSUER APPROVED':status==='pending'?'PENDING REVIEW':'DRAFT · NOT ISSUED';
 $('validity').textContent=label;
 $('watermark').textContent=label;
 $('watermark').classList.toggle('hidden',approved);
 $('vVerify').textContent=url||'QR verification unavailable until issuer URL is entered.';
 if(status==='approved' && !approved) $('validity').textContent='APPROVAL DETAILS INCOMPLETE';
 $('qrcode').innerHTML='';if(url && window.QRCode){new QRCode($('qrcode'),{text:url,width:52,height:52,correctLevel:QRCode.CorrectLevel.M})}else{$('qrcode').textContent='QR';$('qrcode').style.cssText='font-size:11px;display:grid;place-items:center;height:52px'}
}
ids.forEach(k=>$(k).addEventListener('input',update));
function fileInput(id,cb){$(id).addEventListener('change',e=>{let f=e.target.files[0];if(!f)return;let r=new FileReader();r.onload=()=>{cb(r.result);update()};r.readAsDataURL(f)})}
fileInput('photo',v=>photoData=v);fileInput('logo',v=>logoData=v);fileInput('seal',v=>sealData=v);
document.querySelectorAll('[data-side]').forEach(b=>b.onclick=()=>{side=b.dataset.side;document.querySelectorAll('[data-side]').forEach(x=>x.classList.toggle('active',x===b));$('frontContent').classList.toggle('hidden',side!=='front');$('backContent').classList.toggle('hidden',side!=='back');$('sideLabel').textContent=(side==='front'?'Front':'Back')+' side · Landscape ID'});
function redraw(){let c=$('signaturePad'),ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);ctx.strokeStyle='#14283c';ctx.lineWidth=3;ctx.lineCap='round';for(let s of strokes){ctx.beginPath();s.forEach((p,i)=>{i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)});ctx.stroke()}sigData=c.toDataURL('image/png');update()}
const pad=$('signaturePad');function point(e){let r=pad.getBoundingClientRect();return{x:(e.clientX-r.left)*pad.width/r.width,y:(e.clientY-r.top)*pad.height/r.height}}
pad.addEventListener('pointerdown',e=>{pad.setPointerCapture(e.pointerId);currentStroke=[point(e)];strokes.push(currentStroke)});
pad.addEventListener('pointermove',e=>{if(!currentStroke)return;currentStroke.push(point(e));redraw()});
pad.addEventListener('pointerup',()=>{currentStroke=null;redraw()});pad.addEventListener('pointercancel',()=>{currentStroke=null});
$('clearSig').onclick=()=>{strokes=[];redraw()};$('undoSig').onclick=()=>{strokes.pop();redraw()};
function project(){return {values:Object.fromEntries(ids.map(k=>[k,$(k).value])),photoData,logoData,sealData,sigData,strokes,template:$('template').value}}
$('saveProject').onclick=()=>{let blob=new Blob([JSON.stringify(project())],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='safety-card-project.json';a.click();URL.revokeObjectURL(a.href)};
$('loadProject').onclick=()=>{let i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.onchange=()=>{let f=i.files[0];if(!f)return;let r=new FileReader();r.onload=()=>{try{let p=JSON.parse(r.result);ids.forEach(k=>{if(p.values&&p.values[k]!==undefined)$(k).value=p.values[k]});photoData=p.photoData||'';logoData=p.logoData||'';sealData=p.sealData||'';sigData=p.sigData||'';strokes=p.strokes||[];$('template').value=p.template||'mint';redraw();update()}catch(e){alert('Project file could not be read.')}};r.readAsText(f)};i.click()};
$('exportPdf').onclick=()=>window.print();
$('exportPng').onclick=async()=>{if(!window.html2canvas){alert('PNG export library unavailable. Use Print / PDF for now.');return}let c=await html2canvas($('card'),{scale:3,backgroundColor:null});let a=document.createElement('a');a.href=c.toDataURL('image/png');a.download='safety-card.png';a.click()};
$('reset').onclick=()=>{if(confirm('Reset all editor fields?'))location.reload()};
$('issue').value=new Date().toISOString().slice(0,10);let exp=new Date();exp.setFullYear(exp.getFullYear()+1);$('expiry').value=exp.toISOString().slice(0,10);

// Local database controls: records stay in this browser/device.
function currentCardRecord(){
 const v=Object.fromEntries(ids.map(k=>[k,$(k).value]));
 return {
  card_number:v.cardNo, holder_name:v.person, holder_id:v.idno, course_name:v.role,
  company_name:v.company, issue_date:v.issue, expiry_date:v.expiry,
  status:v.cardStatus||'draft', approval_reference:v.approvalRef||null,
  approved_by_name:v.approvedBy||null, verification_url:v.verify||'',
  values:v, photoData,logoData,sealData,sigData,template:$('template').value,
  created_at:new Date().toISOString()
 };
}
async function refreshSavedCards(){
 const el=$('savedCards'); if(!el||!window.LocalCardDB)return;
 try{
  const cards=await LocalCardDB.getAll();
  $('localDbStatus').textContent=`Local database ready · ${cards.length} saved card(s) on this device`;
  el.innerHTML='';
  cards.sort((a,b)=>(b.updated_at||'').localeCompare(a.updated_at||'')).forEach(c=>{
   const row=document.createElement('div');row.className='saved-item';
   const info=document.createElement('div');const title=document.createElement('b');title.textContent=c.card_number||'No number';
   const sub=document.createElement('span');sub.textContent=`${c.holder_name||''} · ${String(c.status||'draft').toUpperCase()}`;
   info.append(title,sub);
   const actions=document.createElement('div');
   const load=document.createElement('button');load.textContent='Load';load.onclick=()=>loadCardRecord(c);
   const del=document.createElement('button');del.textContent='Delete';del.className='muted';del.onclick=async()=>{if(confirm('Delete this local card record?')){await LocalCardDB.remove(c.card_number);refreshSavedCards()}};
   actions.append(load,del);row.append(info,actions);el.append(row);
  });
 }catch(e){$('localDbStatus').textContent='Local database error: '+e.message}
}
function loadCardRecord(c){
 const v=c.values||{};
 ids.forEach(k=>{if(v[k]!==undefined)$(k).value=v[k]});
 photoData=c.photoData||'';logoData=c.logoData||'';sealData=c.sealData||'';sigData=c.sigData||'';
 $('template').value=c.template||'mint';strokes=[];
 update();
}
$('saveCardRecord')?.addEventListener('click',async()=>{
 const c=currentCardRecord();
 if(!c.card_number){alert('Enter a card number before saving.');return}
 if(c.status==='approved' && (!c.approved_by_name||!c.approval_reference||!c.verification_url)){alert('For local approval, enter approver name, approval reference and verification URL.');return}
 try{
  await LocalCardDB.put(c); await refreshSavedCards();
  const adminKey=prompt('Enter your Vercel CARD_ADMIN_API_KEY to publish this card for QR verification. Leave blank to save locally only:');
  if(adminKey){
    const r=await fetch('/api/cards',{method:'POST',headers:{'Content-Type':'application/json','x-admin-key':adminKey},body:JSON.stringify(c)});
    const data=await r.json();
    if(!r.ok) throw new Error(data.error||'Cloud save failed');
    $('verify').value=data.verification_url; update();
    alert('Saved locally and published online. QR verification link is ready.');
  } else alert('Saved locally only. To verify from other phones, publish it online using your Vercel admin key.');
}catch(e){alert('Save issue: '+e.message)}
});
$('newCardRecord')?.addEventListener('click',()=>{if(confirm('Start a new blank card? Current unsaved edits will be lost.'))location.reload()});
$('exportDb')?.addEventListener('click',async()=>{
 const cards=await LocalCardDB.getAll(),blob=new Blob([JSON.stringify({format:'SafetyCardStudioBackup',version:1,cards},null,2)],{type:'application/json'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='safety-card-local-backup.json';a.click();URL.revokeObjectURL(a.href);
});
$('importDb')?.addEventListener('click',()=>{
 const i=document.createElement('input');i.type='file';i.accept='application/json';
 i.onchange=()=>{const f=i.files[0];if(!f)return;const r=new FileReader();r.onload=async()=>{try{const data=JSON.parse(r.result);if(data.format!=='SafetyCardStudioBackup'||!Array.isArray(data.cards))throw Error('Invalid backup');await LocalCardDB.replaceAll(data.cards);await refreshSavedCards();alert('Backup restored on this device.')}catch(e){alert('Restore failed: '+e.message)}};r.readAsText(f)};i.click();
});
refreshSavedCards();

update();