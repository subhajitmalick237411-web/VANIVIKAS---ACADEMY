const $=s=>document.querySelector(s),v=i=>$('#'+i).value,e=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const MO=['January','February','March','April','May','June','July','August','September','October','November','December'];
const CL=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','Other'];
let db,S=[],P=[],page='dash',cur=null,FY=new Date().getFullYear();
const tx=(n,m)=>db.transaction(n,m).objectStore(n),rq=r=>new Promise(o=>r.onsuccess=()=>o(r.result));
const all=n=>rq(tx(n,'readonly').getAll()),put=(n,o)=>rq(tx(n,'readwrite').put(o)),rm=(n,k)=>rq(tx(n,'readwrite').delete(k)),get=(n,k)=>rq(tx(n,'readonly').get(k));
const inr=n=>'₹'+(+n||0).toLocaleString('en-IN'),today=()=>new Date().toISOString().slice(0,10),sn=id=>(S.find(s=>s.id==id)||{name:'(deleted)'}).name;
const sum=a=>a.reduce((x,y)=>x+ +y,0);
const paid=(sid,y,m)=>sum(P.filter(p=>p.sid==sid&&p.y==y&&p.m==m).map(p=>p.amt));
const stat=(f,p)=>p>=f&&f>0?'PAID':p>0?'PARTIALLY':'UNPAID';
const stLabel=s=>s=='PARTIALLY'?'PARTIALLY PAID':s;
const dueM=(s,y)=>{const a=new Date(s.adm||'2000-01-01'),n=new Date(),r=[];for(let m=0;m<12;m++){const d=new Date(y,m,1);if((y>a.getFullYear()||(y==a.getFullYear()&&m>=a.getMonth()))&&d<=n)r.push(m)}return r};
const pend=(s,y)=>sum(dueM(s,y).map(m=>Math.max(0,s.fee-paid(s.id,y,m))));
const pendAll=s=>{let t=0;for(let y=new Date(s.adm||'2000-01-01').getFullYear();y<=new Date().getFullYear();y++)t+=pend(s,y);return t};
const totPaid=id=>sum(P.filter(p=>p.sid==id).map(p=>p.amt));
const opt=(a,sel)=>a.map(x=>`<option ${x==sel?'selected':''}>${e(x)}</option>`).join('');
const sopt=sel=>S.map(s=>`<option value="${e(s.id)}" ${s.id==sel?'selected':''}>${e(s.name)} (${e(s.id)})</option>`).join('');
const yrs=()=>{const n=new Date().getFullYear(),a=[];for(let y=n-6;y<=n+1;y++)a.push(y);return a};
async function load(){S=await all('students');P=await all('payments');S.sort((a,b)=>a.id.localeCompare(b.id));P.sort((a,b)=>a.date.localeCompare(b.date)||a.rc.localeCompare(b.rc))}
function openDB(){return new Promise(r=>{const q=indexedDB.open('vanivikas',1);q.onupgradeneeded=ev=>{const d=ev.target.result;d.createObjectStore('students',{keyPath:'id'});d.createObjectStore('payments',{keyPath:'id'});d.createObjectStore('attendance',{keyPath:'id'});d.createObjectStore('settings',{keyPath:'k'})};q.onsuccess=()=>{db=q.result;r()}})}
const hash=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('va:'+t)))].map(b=>b.toString(16).padStart(2,'0')).join('');
const NAV=[['dash','Dashboard'],['add','Add New Student'],['students','All Students'],['fees','Monthly Fees'],['collect','Payment Collection'],['receipts','Payment Receipts'],['att','Attendance'],['rem','Academic Remarks'],['reports','Financial Reports'],['backup','Backup & Restore'],['settings','Settings'],['about','About VANIVIKAS ACADEMY']];
function go(p,x){page=p;cur=x;render()}
async function render(){await load();$('#nv').innerHTML=NAV.map(n=>`<a class="${n[0]==page?'on':''}" onclick="go('${n[0]}')">${n[1]}</a>`).join('')+'<a onclick="sessionStorage.clear();location.reload()">Log out</a>';
$('#nv').classList.remove('o');$('#main').innerHTML=await V[page]();window.scrollTo(0,0)}
function dl(name,data,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click()}
function csv(name,h,r){dl(name,'\ufeff'+[h,...r].map(x=>x.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(',')).join('\n'),'text/csv')}
const tbl=(h,r)=>`<div class="w"><table><tr>${h.map(x=>`<th>${e(x)}</th>`).join('')}</tr>${r.map(x=>`<tr>${x.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')||`<tr><td colspan=${h.length}>No records yet.</td></tr>`}</table></div>`;
const V={};
V.dash=async()=>{const act=S.filter(s=>s.active!==false),n=new Date(),y=n.getFullYear(),st=await get('settings','lastBackup'),
mi=MO.map((_,i)=>sum(P.filter(p=>p.date.slice(0,4)==y&&+p.date.slice(5,7)==i+1).map(p=>p.amt))),mx=Math.max(1,...mi),
bars=mi.map((a,i)=>`<rect x="${i*30+6}" y="${110-a/mx*100}" width="22" height="${a/mx*100}" fill="#c9a227"/><text x="${i*30+17}" y="124" font-size="9" text-anchor="middle">${MO[i].slice(0,3)}</text>`).join('');
const old=!st||(Date.now()-st.t)>7*864e5;
return`<h1>VANIVIKAS ACADEMY</h1><p>Student & Tuition Fee Management System<br><i>LEARN NOT JUST FOR MARKS BUT FOR LIFE.</i></p>
${old?'<div class="card" style="border-color:var(--g)">Backup reminder: download a backup of your records. <button class="g s" onclick="go(\'backup\')">Back up now</button></div>':''}
<div class="grid"><div class="st">Total Students<b>${S.length}</b></div><div class="st">Active<b>${act.length}</b></div><div class="st">Inactive<b>${S.length-act.length}</b></div>
<div class="st">Monthly Expected<b>${inr(sum(act.map(s=>s.fee)))}</b></div><div class="st">Collected<b>${inr(sum(P.map(p=>p.amt)))}</b></div><div class="st">Pending<b>${inr(sum(act.map(pendAll)))}</b></div><div class="st">Today's Collection<b>${inr(sum(P.filter(p=>p.date==today()).map(p=>p.amt)))}</b></div></div>
<div class="card"><h3>Monthly income ${y}</h3><svg viewBox="0 0 365 130" width="100%">${bars}</svg></div>
<div class="card"><h3>Recent payments</h3>${tbl(['Date','Student','For','Amount'],P.slice(-8).reverse().map(p=>[p.date,e(sn(p.sid)),MO[p.m]+' '+p.y,inr(p.amt)]))}</div>`};
V.add=async()=>{const s=cur?S.find(x=>x.id==cur):{};return`<h2>${cur?'Edit Student '+e(s.id):'Add New Student'}</h2><div class="card f">
<div><label>Full name *</label><input id="n" value="${e(s.name)}"></div><div><label>Father's name</label><input id="fa" value="${e(s.father)}"></div><div><label>Mother's name</label><input id="mo" value="${e(s.mother)}"></div>
<div><label>Gender (optional)</label><select id="ge"><option></option>${opt(['Male','Female','Other'],s.gender)}</select></div><div><label>Mobile number</label><input id="ph" type="tel" value="${e(s.phone)}"></div>
<div><label>Class</label><select id="cl">${opt(CL,s.cls)}</select></div><div><label>Subjects enrolled</label><input id="su" value="${e(s.subj)}"></div>
<div><label>Admission date</label><input id="ad" type="date" value="${e(s.adm||today())}"></div><div><label>Monthly tuition fee (₹) *</label><input id="fe" type="number" min="0" value="${e(s.fee)}"></div></div>
<button class="g" onclick="saveS()">Save student</button>`};
async function saveS(){if(!v('n').trim()||!(+v('fe')>=0)||v('fe')==='')return alert('Enter the student name and monthly fee.');
let s=cur?S.find(x=>x.id==cur):{id:'VA'+String(Math.max(0,...S.map(x=>+x.id.slice(2)))+1).padStart(4,'0'),active:true,notes:''};
Object.assign(s,{name:v('n').trim(),father:v('fa'),mother:v('mo'),gender:v('ge'),phone:v('ph'),cls:v('cl'),subj:v('su'),adm:v('ad'),fee:+v('fe')});await put('students',s);alert('Saved '+s.id);go('students')}
V.students=async()=>{window.fl=window.fl||{q:'',f:'all',c:'all'};const{q,f,c}=window.fl,n=new Date();
const list=S.filter(s=>(!q||(s.name+s.id+s.phone).toLowerCase().includes(q.toLowerCase()))&&(c=='all'||s.cls==c)&&(f=='all'||(f=='active'?s.active!==false:f=='inactive'?s.active===false:stat(s.fee,paid(s.id,n.getFullYear(),n.getMonth()))==f)));
return`<h2>All Students</h2><div class="card f"><div><label>Search name, ID or phone</label><input id="q" value="${e(q)}" oninput="fl.q=this.value;fl.k=1;rs()"></div>
<div><label>Filter</label><select id="f" onchange="fl.f=this.value;rs()"><option value="all">All</option>${['active','inactive','PAID','UNPAID','PARTIALLY'].map(x=>`<option value="${x}" ${f==x?'selected':''}>${x=='PARTIALLY'?'Partially paid (this month)':x[0].toUpperCase()+x.slice(1).toLowerCase()+(x==x.toUpperCase()?' (this month)':'')}</option>`).join('')}</select></div>
<div><label>Class</label><select id="c" onchange="fl.c=this.value;rs()"><option value="all">All classes</option>${opt(CL,c)}</select></div></div><div class="card">${tbl(['ID','Name','Class','Phone','Fee','Pending','Actions'],list.map(s=>[s.id,e(s.name)+(s.active===false?' <i>(inactive)</i>':''),e(s.cls),e(s.phone),inr(s.fee),inr(pendAll(s)),`<button class="s" onclick="go('prof','${s.id}')">View</button><button class="s" onclick="go('add','${s.id}')">Edit</button><button class="s g" onclick="tog('${s.id}')">${s.active===false?'Activate':'Deactivate'}</button><button class="s r" onclick="delS('${s.id}')">Delete</button>`]))}</div>`};
async function rs(){const k=document.activeElement.id,p=document.activeElement.selectionStart;$('#main').innerHTML=await V.students();if(k&&$('#'+k)){$('#'+k).focus();try{$('#'+k).setSelectionRange(p,p)}catch(_){}}}
async function tog(id){const s=S.find(x=>x.id==id);s.active=s.active===false;await put('students',s);render()}
async function delS(id){if(!confirm('Delete '+sn(id)+' and ALL their payment records? This cannot be undone. Take a backup first.'))return;if(!confirm('Really delete permanently?'))return;for(const p of P.filter(p=>p.sid==id))await rm('payments',p.id);await rm('students',id);render()}
V.prof=async()=>{const s=S.find(x=>x.id==cur);if(!s)return'<p>Not found.</p>';const ps=P.filter(p=>p.sid==s.id);
return`<h2>${e(s.name)} <small>(${s.id})</small></h2><div class="card"><p><b>Father:</b> ${e(s.father)} &nbsp; <b>Mother:</b> ${e(s.mother)} &nbsp; <b>Gender:</b> ${e(s.gender)}<br><b>Phone:</b> ${e(s.phone)} &nbsp; <b>Class:</b> ${e(s.cls)} &nbsp; <b>Subjects:</b> ${e(s.subj)}<br><b>Admission:</b> ${e(s.adm)} &nbsp; <b>Monthly fee:</b> ${inr(s.fee)} &nbsp; <b>Status:</b> ${s.active===false?'Inactive':'Active'}</p>
<p><b>Total paid:</b> ${inr(totPaid(s.id))} &nbsp; <b>Outstanding:</b> ${inr(pendAll(s))}</p><button onclick="go('fees','${s.id}')">Fee register</button><button class="g" onclick="go('collect',{sid:'${s.id}'})">Collect fee</button></div>
<div class="card"><h3>Teacher's remarks & personal notes</h3><textarea id="nt" rows="4">${e(s.notes)}</textarea><button class="g" onclick="saveN('${s.id}')">Save notes</button></div>
<div class="card"><h3>Payment history</h3>${tbl(['Receipt','Date','For','Amount','Method'],ps.map(p=>[`<a href="#" onclick="go('receipt','${p.id}');return false">${p.rc}</a>`,p.date,MO[p.m]+' '+p.y,inr(p.amt),e(p.method)]))}</div>`};
async function saveN(id){const s=S.find(x=>x.id==id);s.notes=v('nt');await put('students',s);alert('Notes saved')}
V.fees=async()=>{const sid=cur||window.fsid||(S[0]||{}).id;window.fsid=sid;cur=null;const s=S.find(x=>x.id==sid);if(!s)return'<h2>Monthly Fees</h2><p>Add a student first.</p>';
const rows=MO.map((m,i)=>{const pd=paid(sid,FY,i),st=stat(s.fee,pd),ps=P.filter(p=>p.sid==sid&&p.y==FY&&p.m==i),l=ps[ps.length-1]||{};return[m,inr(s.fee),inr(pd),inr(Math.max(0,s.fee-pd)),`<span class="${st}">${stLabel(st)}</span>`,l.date||'',e(l.method||''),e(ps.map(p=>p.rem).filter(Boolean).join('; ')),`<button class="s g" onclick="go('collect',{sid:'${sid}',y:${FY},m:${i}})">Pay</button>`]});
return`<h2>Monthly Fee Register</h2><div class="card f"><div><label>Student</label><select id="fs" onchange="fsid=this.value;render()">${sopt(sid)}</select></div><div><label>Year</label><select id="fy" onchange="FY=+this.value;render()">${yrs().map(y=>`<option ${y==FY?'selected':''}>${y}</option>`).join('')}</select></div></div>
<div class="card">${tbl(['Month','Fee','Paid','Balance','Status','Last paid','Method','Remarks',''],rows)}<p><b>Annual fees:</b> ${inr(s.fee*12)} &nbsp; <b>Received:</b> ${inr(sum(MO.map((_,i)=>paid(sid,FY,i))))} &nbsp; <b>Pending (due months):</b> ${inr(pend(s,FY))}</p></div>`};
V.collect=async()=>{if(!S.length)return'<h2>Payment Collection</h2><p>Add a student first.</p>';const c=cur||{},sid=c.sid||S[0].id,y=c.y||new Date().getFullYear(),m=c.m??new Date().getMonth(),s=S.find(x=>x.id==sid),bal=Math.max(0,s.fee-paid(sid,y,m));
return`<h2>Payment Collection</h2><div class="card f"><div><label>Student</label><select id="cs" onchange="go('collect',{sid:this.value})">${sopt(sid)}</select></div>
<div><label>Year</label><select id="cy" onchange="go('collect',{sid:v('cs'),y:+this.value,m:+v('cm')})">${yrs().map(x=>`<option ${x==y?'selected':''}>${x}</option>`).join('')}</select></div>
<div><label>Month</label><select id="cm" onchange="go('collect',{sid:v('cs'),y:+v('cy'),m:+this.value})">${MO.map((n,i)=>`<option value="${i}" ${i==m?'selected':''}>${n}</option>`).join('')}</select></div>
<div><label>Amount received (₹) — balance due ${inr(bal)}</label><input id="am" type="number" min="1" value="${bal||''}"></div><div><label>Payment date</label><input id="pd" type="date" value="${today()}"></div>
<div><label>Method</label><select id="pm">${opt(['Cash','UPI','Bank Transfer','Cheque','Other'])}</select></div><div><label>Remarks</label><input id="pr"></div></div><button class="g" onclick="pay()">Save payment & make receipt</button>`};
async function pay(){const sid=v('cs'),y=+v('cy'),m=+v('cm'),a=+v('am'),s=S.find(x=>x.id==sid);if(!(a>0))return alert('Enter an amount above zero.');
const prior=paid(sid,y,m);if(prior+a>s.fee&&!confirm('This is more than the monthly fee. Save anyway?'))return;
const n=Math.max(0,...P.map(p=>+p.rc.slice(3)))+1,p={id:'P'+Date.now(),rc:'RC-'+String(n).padStart(6,'0'),sid,y,m,amt:a,date:v('pd')||today(),method:v('pm'),rem:v('pr'),bal:Math.max(0,s.fee-prior-a)};await put('payments',p);go('receipt',p.id)}
const rcTxt=p=>{const s=S.find(x=>x.id==p.sid)||{};return`VANIVIKAS ACADEMY\nReceipt ${p.rc}\nStudent: ${s.name} (${p.sid})\nFor: ${MO[p.m]} ${p.y}\nReceived: Rs ${p.amt}\nBalance: Rs ${p.bal}\nDate: ${p.date} (${p.method})\nLEARN NOT JUST FOR MARKS BUT FOR LIFE.`};
V.receipt=async()=>{const p=P.find(x=>x.id==cur);if(!p)return'<p>Receipt not found.</p>';const s=S.find(x=>x.id==p.sid)||{},ph=(s.phone||'').replace(/\D/g,''),w='https://wa.me/'+(ph.length==10?'91'+ph:ph)+'?text='+encodeURIComponent(rcTxt(p));
const r=(a,b)=>`<tr><td><b>${a}</b></td><td>${b}</td></tr>`;
return`<div id="rc"><h2>VANIVIKAS ACADEMY</h2><p>Student & Tuition Fee Management System</p><p><i>LEARN NOT JUST FOR MARKS BUT FOR LIFE.</i></p><hr><table>${r('Receipt No.',p.rc)}${r('Student ID',p.sid)}${r('Student',e(s.name))}${r("Father's name",e(s.father))}${r('Class',e(s.cls))}${r('Payment month',MO[p.m]+' '+p.y)}${r('Amount received',inr(p.amt))}${r('Remaining balance',inr(p.bal))}${r('Payment date',p.date)}${r('Method',e(p.method))}</table><br><br><p style="text-align:right">______________________<br>Administrator's signature</p></div>
<p class="np" style="text-align:center"><button onclick="print()">Print / Save as PDF</button><button onclick="dlR()">Download</button><a href="${w}" target="_blank"><button class="g">Share on WhatsApp</button></a></p>`};
function dlR(){dl('Receipt-'+$('#rc td:nth-child(2)').textContent+'.html','<meta charset=utf-8><body style="font-family:sans-serif">'+$('#rc').outerHTML,'text/html')}
V.receipts=async()=>`<h2>Payment Receipts</h2><div class="card">${tbl(['Receipt','Date','Student','For','Amount',''],P.slice().reverse().map(p=>[p.rc,p.date,e(sn(p.sid)),MO[p.m]+' '+p.y,inr(p.amt),`<button class="s" onclick="go('receipt','${p.id}')">Open</button>`]))}</div>`;
V.att=async()=>{window.ad=window.ad||today();const A=await all('attendance'),act=S.filter(s=>s.active!==false);
return`<h2>Attendance</h2><div class="card"><label>Date</label><input id="ad" type="date" value="${ad}" onchange="ad=this.value;render()">${tbl(['Student','Present'],act.map(s=>[e(s.name),`<input type="checkbox" style="width:auto" ${A.some(a=>a.id==s.id+'|'+ad)?'checked':''} onchange="mark('${s.id}',this.checked)">`]))}</div>`};
async function mark(id,on){const k=id+'|'+ad;on?await put('attendance',{id:k,sid:id,date:ad}):await rm('attendance',k)}
V.rem=async()=>{const sid=window.rsid||(S[0]||{}).id,s=S.find(x=>x.id==sid);if(!s)return'<h2>Academic Remarks</h2><p>Add a student first.</p>';
return`<h2>Academic Remarks</h2><div class="card"><label>Student</label><select onchange="rsid=this.value;render()">${sopt(sid)}</select><textarea id="nt" rows="8">${e(s.notes)}</textarea><button class="g" onclick="saveN('${sid}')">Save remarks</button></div>`};
V.reports=async()=>{window.rt=window.rt||'daily';return`<h2>Financial Reports</h2><div class="card f"><div><label>Report</label><select id="rt" onchange="rt=this.value">${[['daily','Daily collection'],['monthly','Monthly collection'],['annual','Annual collection'],['student','Student-wise fees'],['outstanding','Outstanding fees'],['history','Payment history'],['class','Class-wise collection']].map(x=>`<option value="${x[0]}" ${rt==x[0]?'selected':''}>${x[1]}</option>`).join('')}</select></div>
<div><label>Date (daily)</label><input id="rd" type="date" value="${today()}"></div><div><label>Month (monthly)</label><select id="rm">${MO.map((n,i)=>`<option value="${i}" ${i==new Date().getMonth()?'selected':''}>${n}</option>`).join('')}</select></div><div><label>Year</label><select id="ry">${yrs().map(y=>`<option ${y==new Date().getFullYear()?'selected':''}>${y}</option>`).join('')}</select></div></div>
<button class="g" onclick="rep()">Show report</button><div id="ro"></div>`};
window.RP=null;function rep(){const t=v('rt'),y=+v('ry'),m=+v('rm'),d=v('rd'),PH=['Receipt','Date','Student','For','Amount','Method'],pr=p=>[p.rc,p.date,sn(p.sid),MO[p.m]+' '+p.y,p.amt,p.method];let h,r;
if(t=='daily'){h=PH;r=P.filter(p=>p.date==d).map(pr)}else if(t=='monthly'){h=PH;r=P.filter(p=>p.date.slice(0,7)==y+'-'+String(m+1).padStart(2,'0')).map(pr)}
else if(t=='annual'){h=['Month','Collected'];r=MO.map((n,i)=>[n,sum(P.filter(p=>p.date.slice(0,4)==y&&+p.date.slice(5,7)==i+1).map(p=>p.amt))])}
else if(t=='student'){h=['ID','Name','Class','Monthly fee','Total paid','Outstanding'];r=S.map(s=>[s.id,s.name,s.cls,s.fee,totPaid(s.id),pendAll(s)])}
else if(t=='outstanding'){h=['ID','Name','Class','Phone','Outstanding'];r=S.filter(s=>pendAll(s)>0).map(s=>[s.id,s.name,s.cls,s.phone,pendAll(s)])}
else if(t=='history'){h=PH;r=P.map(pr)}else{h=['Class','Students','Collected'];r=CL.map(c=>[c,S.filter(s=>s.cls==c).length,sum(P.filter(p=>(S.find(s=>s.id==p.sid)||{}).cls==c).map(p=>p.amt))]).filter(x=>x[1]||x[2])}
RP={t,h,r};$('#ro').innerHTML='<div class="card">'+tbl(h,r.map(x=>x.map(e)))+`</div><p class="np"><button onclick="csv('report-'+RP.t+'.csv',RP.h,RP.r)">Export CSV / Excel</button><button onclick="print()">Print / Save as PDF</button></p>`}
V.backup=async()=>{const st=await get('settings','lastBackup');return`<h2>Backup & Restore</h2><div class="card"><p>Records save automatically on this device. Download a backup regularly and keep it safe (e.g. Google Drive or WhatsApp to yourself). Last backup: <b>${st?new Date(st.t).toLocaleString():'never'}</b></p><button class="g" onclick="bk()">Download full backup</button></div>
<div class="card"><h3>Restore or move to a new device</h3><p>Restoring replaces all current records.</p><input type="file" id="rf" accept=".json"><button class="r" onclick="rst()">Restore from backup</button></div>`};
async function bk(){const o={app:'vanivikas',ver:1,students:S,payments:P,attendance:await all('attendance'),settings:(await all('settings')).filter(x=>x.k!='pw')};dl('vanivikas-backup-'+today()+'.json',JSON.stringify(o),'application/json');await put('settings',{k:'lastBackup',t:Date.now()});render()}
async function rst(){const f=$('#rf').files[0];if(!f)return alert('Choose a backup file first.');let o;try{o=JSON.parse(await f.text());if(o.app!='vanivikas')throw 0}catch(_){return alert('This is not a valid VANIVIKAS backup file.')}
if(!confirm('Replace ALL current records with this backup?'))return;for(const n of['students','payments','attendance'])for(const x of await all(n))await rm(n,x.id);
for(const n of['students','payments','attendance'])for(const x of o[n]||[])await put(n,x);for(const x of o.settings||[])await put('settings',x);alert('Restored.');go('dash')}
V.settings=async()=>`<h2>Settings</h2><div class="card"><h3>Change password</h3><label>New password (min 4 characters)</label><input id="np" type="password"><button class="g" onclick="chpw()">Change password</button></div><div class="card"><p>All data stays on this device. Nothing is sent to any server.</p></div>`;
async function chpw(){if(v('np').length<4)return alert('Use at least 4 characters.');await put('settings',{k:'pw',h:await hash(v('np'))});alert('Password changed.')}
V.about=async()=>`<h2>About VANIVIKAS ACADEMY</h2><div class="card"><p>Student & Tuition Fee Management System — an offline-first app that keeps students, fees, receipts and attendance on your own device.</p><p><i>LEARN NOT JUST FOR MARKS BUT FOR LIFE.</i></p></div>`;
async function boot(){await openDB();if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
if(sessionStorage.ok)return render();const pw=await get('settings','pw');
$('#main').innerHTML=`<div id="lg" class="card"><h2>${pw?'Administrator login':'Create administrator password'}</h2><input id="lp" type="password" placeholder="Password" onkeydown="event.key=='Enter'&&lgn()"><button class="g" onclick="lgn()">${pw?'Log in':'Save password & start'}</button></div>`;$('#nv').innerHTML='';
window.lgn=async()=>{const h=await hash(v('lp'));if(!pw){if(v('lp').length<4)return alert('Use at least 4 characters.');await put('settings',{k:'pw',h})}else if(pw.h!=h)return alert('Wrong password.');sessionStorage.ok=1;render()}}
boot();
