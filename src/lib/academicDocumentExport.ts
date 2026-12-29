import html2canvas from 'html2canvas'
import { downloadSinglePng } from './downloadSinglePng'

export type AcademicDocumentKind = 'plan'|'calendar'|'agenda'|'meetingRegister'
export type AcademicDocumentRecord = Record<string,string> & { id?:string }

const esc=(value:string)=>String(value||'').replace(/[&<>"]/g,c=>c==='&'?'&amp;':c==='<'?'&lt;':c==='>'?'&gt;':'&quot;')
const lines=(value:string)=>String(value||'').split(/\n+/).map(x=>x.trim()).filter(Boolean)
const section=(title:string,value:string,guide:string)=>'<section class="doc-section"><h2>'+title+'</h2>'+(value?'<p>'+esc(value).replace(/\n/g,'<br>')+'</p>':'<p class="placeholder">'+guide+'</p>')+'</section>'
const list=(title:string,value:string,guide:string)=>{const items=lines(value);return '<section class="doc-section"><h2>'+title+'</h2>'+(items.length?'<ol>'+items.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol>':'<p class="placeholder">'+guide+'</p>')+'</section>'}

function markup(kind:AcademicDocumentKind,r:AcademicDocumentRecord){
 const u25=localStorage.getItem('adeverse-u25-logo')||'',abu=localStorage.getItem('adeverse-abu-logo')||'',signature=localStorage.getItem('adeverse-letter-signature')||''
 const heading=kind==='plan'?'ACADEMIC PLAN / PROGRAMME PROPOSAL':kind==='calendar'?'ACADEMIC CALENDAR':kind==='meetingRegister'?'OFFICIAL MEETING REGISTER & MINUTES':'MEETING AGENDA'
 const title=r.title||r.activity||r.meetingTitle||heading
 let body=''
 if(kind==='plan'){
  body=section('01 · Background & justification',r.background,'Explain the academic need, context and reason for proposing this programme.')
   +section('02 · Aim and objectives',r.objectives,'State the overall aim and list clear, measurable objectives.')
   +section('03 · Target participants & scope',r.audience,'Identify the intended participants, level, department and scope.')
   +list('04 · Proposed activities & implementation',r.activities,'List the activities in the order they will be delivered. Include responsible persons where possible.')
   +section('05 · Timeline & milestones',r.timeline,'Provide the implementation period, key dates and milestones.')
   +section('06 · Resources & budget',r.resources,'List personnel, materials, facilities, funding and estimated costs.')
   +section('07 · Coordination & responsibilities',r.coordinator,'Name the coordinator and describe the roles of supporting officers or teams.')
   +section('08 · Expected outcomes & success indicators',r.outcomes,'Describe the expected results and measurable indicators of success.')
   +section('09 · Monitoring, evaluation & reporting',r.monitoring,'Explain how progress will be monitored, evaluated and reported.')
   +section('10 · Risks & mitigation measures',r.risks,'Identify foreseeable risks, mitigation actions and contingency measures.')
   +section('11 · Sustainability / continuation',r.sustainability,'Explain how successful activities or benefits will be sustained.')
   +section('12 · Approval authority & review notes',r.approvals,'Record the reviewing officers, approval authority, comments and sign-off.')
   +section('13 · Approval & implementation status',r.status,'Record the approval status, approving authority and date.')
 }else if(kind==='calendar'){
  body='<section class="doc-section"><h2>Academic period</h2><div class="meta-grid"><div><b>Session</b><span>'+esc(r.session||r.academicYear||'To be confirmed')+'</span></div><div><b>Semester / term</b><span>'+esc(r.semester||'To be confirmed')+'</span></div><div><b>Opening date</b><span>'+esc(r.startDate||'To be confirmed')+'</span></div><div><b>Closing date</b><span>'+esc(r.endDate||'To be confirmed')+'</span></div></div></section>'
   +'<section class="doc-section"><h2>Academic schedule & key activities</h2><table><thead><tr><th>Date</th><th>Activity</th><th>Category</th><th>Responsible lead</th><th>Venue</th></tr></thead><tbody>'+(lines(r.schedule).length?lines(r.schedule).map(row=>{const cells=row.split('|').map(x=>x.trim());return '<tr>'+[0,1,2,3,4].map(i=>'<td>'+esc(cells[i]||'—')+'</td>').join('')+'</tr>'}).join(''):'<tr><td>'+esc(r.date||'To be scheduled')+'</td><td>'+esc(r.title||'Academic activity')+'</td><td>'+esc(r.category||'—')+'</td><td>'+esc(r.lead||'—')+'</td><td>'+esc([r.time,r.venue].filter(Boolean).join(' · ')||'—')+'</td></tr>')+'</tbody></table></section>'
   +section('Description & expected outcome',r.details,'Describe the purpose, preparation requirements and expected outcome.')
   +section('Calendar notes',r.notes,'Add any important scheduling notes, dependencies or reminders.')
 }else if(kind==='meetingRegister'){
  const attendance=lines(r.attendees).map(row=>{const c=row.split('|').map(x=>x.trim());return '<tr>'+[c[0]||'—',c[1]||'—',c[2]||'Not recorded'].map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>'}).join('')
  const actions=lines(r.actionPoints).map(row=>{const c=row.split('|').map(x=>x.trim());return '<tr>'+[c[0]||'—',c[1]||'—',c[2]||'—',c[3]||'Pending'].map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>'}).join('')
  body='<section class="doc-section"><h2>01 · Meeting particulars</h2><div class="meta-grid">'+[['Meeting date',r.date],['Time', [r.startTime,r.endTime].filter(Boolean).join(' – ')],['Venue / platform',r.venue],['Meeting type',r.meetingType],['Chairperson',r.chair],['Recording secretary',r.secretary]].map(([k,v])=>'<div><b>'+k+'</b><span>'+esc(v||'To be confirmed')+'</span></div>').join('')+'</div></section>'
   +'<section class="doc-section"><h2>02 · Attendance register</h2><table><thead><tr><th>Participant</th><th>Role / office</th><th>Attendance status</th></tr></thead><tbody>'+(attendance||'<tr><td colspan="3">Attendance has not yet been recorded.</td></tr>')+'</tbody></table><p class="placeholder">Apologies / invited guests: '+esc(r.apologies||'Not recorded')+'</p></section>'
   +list('03 · Agenda considered',r.agendaItems,'No agenda items recorded.')
   +section('04 · Minutes and deliberations',r.minutes,'Record a factual summary of discussions and contributions.')
   +section('05 · Resolutions and decisions',r.resolutions,'Record only decisions actually adopted by the meeting.')
   +'<section class="doc-section"><h2>06 · Action points & follow-up tracker</h2><table><thead><tr><th>Action</th><th>Responsible person</th><th>Deadline</th><th>Status</th></tr></thead><tbody>'+(actions||'<tr><td colspan="4">No action points recorded.</td></tr>')+'</tbody></table></section>'
   +section('07 · Next meeting / follow-up',r.nextMeeting,'To be scheduled.')
   +'<section class="doc-section"><h2>08 · Record confirmation</h2><div class="meta-grid"><div><b>Prepared by</b><span>'+esc(r.preparedBy||'To be confirmed')+'</span></div><div><b>Reviewed / confirmed by</b><span>'+esc(r.reviewedBy||'Pending')+'</span></div><div><b>Minutes status</b><span>'+esc(r.approvalStatus||'Draft')+'</span></div></div></section>'
   +section('Additional notes',r.notes,'No additional notes.')
 }else{
  body='<section class="doc-section"><h2>Meeting details</h2><div class="meta-grid"><div><b>Date</b><span>'+esc(r.date||'To be confirmed')+'</span></div><div><b>Time</b><span>'+esc(r.time||'To be confirmed')+'</span></div><div><b>Venue / platform</b><span>'+esc(r.venue||'To be confirmed')+'</span></div><div><b>Meeting type</b><span>'+esc(r.meetingType||'General meeting')+'</span></div><div><b>Chairperson</b><span>'+esc(r.chair||'To be confirmed')+'</span></div><div><b>Secretary</b><span>'+esc(r.secretary||'To be confirmed')+'</span></div></div></section>'
   +section('Purpose & expected outcomes',r.objectives,'State why the meeting is being held and what it should accomplish.')
   +list('Proposed agenda',r.agendaItems||r.items,'1. Opening and welcome\n2. Adoption of agenda\n3. Matters arising\n4. Main discussions\n5. Resolutions and action points\n6. Any other business\n7. Closing')
   +section('Matters arising / documents for consideration',r.matters,'List previous action points and documents that members should review.')
   +section('Attendance / invitees',r.attendees,'List expected participants, invitees and apologies.')
   +section('Preparation notes',r.notes,'Add pre-reading, reports or materials participants should bring.')
 }
 const logo=(src:string,label:string)=>src?'<img src="'+src+'" alt="'+label+'">':'<span class="logo-fallback">'+label+'</span>'
 return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><style>*{box-sizing:border-box}body{margin:0;background:#eef3ef;color:#21372d;font:15px/1.5 Georgia,serif}.sheet{width:794px;min-height:1123px;margin:0 auto;background:#fff;padding:40px 40px 36px;border-radius:16px;position:relative;overflow:visible}.head{display:grid;grid-template-columns:95px 1fr 95px;gap:14px;align-items:center;border-bottom:3px solid #d8ae3d;padding-bottom:18px}.head img{width:84px;height:78px;object-fit:contain}.logo-fallback{display:grid;place-items:center;width:84px;height:70px;border:1px solid #cbd9cf;color:#075b43;font:bold 13px Arial}.brand{text-align:center;color:#075b43}.brand strong{display:block;font:bold 20px Georgia;letter-spacing:.5px}.brand span{display:block;font:11px Arial;letter-spacing:1px;margin-top:5px}.brand b{display:block;font:bold 12px Arial;letter-spacing:1.4px;margin-top:9px}.gold-rule{height:5px;background:linear-gradient(90deg,#d8ae3d 0 28%,#075b43 28% 100%);margin-top:5px}.doc-kicker{text-align:center;color:#8b6a1c;font:bold 10px Arial;letter-spacing:2px;margin:28px 0 8px}.title{text-align:center;color:#075b43;font:bold 24px/1.2 Georgia;margin:0 0 8px}.subtitle{text-align:center;color:#6c7d72;font:11px Arial;margin:0 0 24px}.meta-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0 20px}.meta-grid>div{border:1px solid #dce7df;border-left:3px solid #d8ae3d;border-radius:12px;padding:10px 12px;min-height:56px}.meta-grid b,.meta-grid span{display:block}.meta-grid b{font:bold 9px Arial;letter-spacing:1px;text-transform:uppercase;color:#728276}.meta-grid span{margin-top:4px;font-size:12px}.doc-section{margin:18px 0;break-inside:avoid}.doc-section h2{font:bold 13px Arial;color:#075b43;border-bottom:1px solid #d9e4dc;padding:0 0 7px;margin:0 0 9px;border-radius:12px}.doc-section p{margin:0;color:#34483c;white-space:normal}.doc-section .placeholder{color:#88968c;font-style:italic}.doc-section ol{margin:0;padding-left:23px}.doc-section li{padding:3px 0 3px 4px}.doc-section table{width:100%;border-collapse:collapse;font:11px Arial}.doc-section th{background:#075b43;color:#fff;text-align:left;padding:9px 7px}.doc-section td{border:1px solid #dce7df;padding:8px 7px;vertical-align:top}.signature-grid{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:38px}.sign-block{display:flex;flex-direction:column;align-items:flex-start;gap:8px;min-width:0}.sign-block img.signature-mark{width:190px;height:58px;object-fit:contain;object-position:left bottom}.signature-placeholder{height:58px;width:190px}.sign-line{width:100%;border-top:1px solid #6f7d73;padding-top:7px;font:10px Arial;color:#607066}.footer{position:relative;margin-top:40px;border-top:4px solid #d8ae3d;background:#075b43;color:white;padding:15px 18px;display:flex;justify-content:space-between;align-items:center;font:10px Arial;letter-spacing:.4px}.footer b{font-size:11px}.footer small{display:block;margin-top:5px;color:#e6eee8}.ref{font:9px Arial;color:#87948a;margin-top:18px;text-align:right}@media print{body{background:#fff}.sheet{margin:0;width:210mm;min-height:297mm;padding:13mm 15mm 12mm;box-shadow:none}.doc-section{break-inside:avoid}table{break-inside:auto}tr{break-inside:avoid;break-after:auto}.footer{break-inside:avoid}}@media(max-width:600px){.sheet{width:100%;padding:28px 22px}.head{grid-template-columns:65px 1fr 65px}.head img,.logo-fallback{width:60px;height:58px}.brand strong{font-size:15px}.title{font-size:21px}}</style></head><body><main class="sheet"><header class="head">'+logo(u25,'U25')+'<div class="brand"><strong>AHMADU BELLO UNIVERSITY</strong><span>ZARIA · NIGERIA</span><b>U25 MICROBIOLOGY · ACADEMIC TEAM</b></div>'+logo(abu,'ABU')+'</header><div class="gold-rule"></div><div class="doc-kicker">'+heading+'</div><h1 class="title">'+esc(title)+'</h1><p class="subtitle">'+esc(r.category||r.meetingType||'ACADEMIC TEAM · OFFICIAL DOCUMENT')+' · '+esc(r.date||new Date().toLocaleDateString('en-GB'))+'</p>'+body+'<div class="signature-grid"><div class="sign-block">'+(signature?'<img class="signature-mark" src="'+signature+'" alt="Authorised handwritten signature">':'<div class="signature-placeholder"></div>')+'<div class="sign-line">Prepared by / Coordinator</div></div><div class="sign-block"><div class="signature-placeholder"></div><div class="sign-line">Reviewed / Approved by</div></div></div>'+'<div class="ref">DOCUMENT REF: '+esc(r.id||'U25-ACADEMIC-DRAFT')+'</div><footer class="footer"><div><b>U25 MICROBIOLOGY | ACADEMIC TEAM</b><small>LEARN · COLLABORATE · INNOVATE · EXCEL</small></div><div>AHMADU BELLO UNIVERSITY, ZARIA</div></footer></main></body></html>'
}

export async function exportAcademicDocument(kind:AcademicDocumentKind,record:AcademicDocumentRecord,format:'pdf'|'png'){
 const html=markup(kind,record)
 if(format==='pdf'){
  const popup=window.open('','_blank')
  if(!popup)throw new Error('Allow pop-ups for ADEVERSE to export this document.')
  popup.document.open();popup.document.write(html.replace('</head>','<style>@page{size:A4;margin:0}</style></head>'));popup.document.close()
  await new Promise(resolve=>window.setTimeout(resolve,500))
  try{await popup.document.fonts.ready}catch{}
  popup.focus();popup.print();return
 }
 const host=document.createElement('div')
 host.style.cssText='position:fixed;left:-12000px;top:0;width:794px;z-index:-1;background:#fff'
 const frame=document.createElement('iframe')
 frame.style.cssText='width:794px;height:1200px;border:0;background:#fff'
 host.appendChild(frame);document.body.appendChild(host)
 const doc=frame.contentDocument
 if(!doc){host.remove();throw new Error('Could not prepare the PNG document.')}
 doc.open();doc.write(html);doc.close()
 await new Promise(resolve=>window.setTimeout(resolve,400))
 try{await doc.fonts.ready}catch{}
 const sheet=doc.querySelector('.sheet') as HTMLElement|null
 if(!sheet){host.remove();throw new Error('Document template did not render.')}
 const fullHeight=Math.max(sheet.scrollHeight,sheet.getBoundingClientRect().height);const documentCanvas=await html2canvas(sheet,{scale:2,backgroundColor:'#ffffff',useCORS:true,windowWidth:794,windowHeight:fullHeight,height:fullHeight,scrollX:0,scrollY:0})
 host.remove()
 const filename='U25-'+kind+'-'+(record.title||record.activity||record.meetingTitle||'document').replace(/[^a-z0-9]+/gi,'-').toLowerCase()+'-android-screen.png'
 await downloadSinglePng(documentCanvas,filename)
}
