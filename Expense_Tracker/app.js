"use strict";
const KEY = "codewithprit-expense-tracker-v1";
const CURRENCIES = {USD:"US Dollar",EUR:"Euro",GBP:"British Pound",INR:"Indian Rupee",JPY:"Japanese Yen",CNY:"Chinese Yuan",AUD:"Australian Dollar",CAD:"Canadian Dollar",CHF:"Swiss Franc",SGD:"Singapore Dollar",AED:"UAE Dirham",SAR:"Saudi Riyal",NZD:"New Zealand Dollar",ZAR:"South African Rand",BRL:"Brazilian Real",MXN:"Mexican Peso",KRW:"South Korean Won",RUB:"Russian Ruble",TRY:"Turkish Lira",SEK:"Swedish Krona",NOK:"Norwegian Krone",DKK:"Danish Krone",PLN:"Polish Zloty",THB:"Thai Baht",IDR:"Indonesian Rupiah",MYR:"Malaysian Ringgit",PHP:"Philippine Peso",PKR:"Pakistani Rupee",BDT:"Bangladeshi Taka",LKR:"Sri Lankan Rupee",NPR:"Nepalese Rupee",EGP:"Egyptian Pound",NGN:"Nigerian Naira",KES:"Kenyan Shilling",HKD:"Hong Kong Dollar",ILS:"Israeli Shekel",VND:"Vietnamese Dong"};
const DEFAULT_CATS = [["Food","#3df08b"],["Groceries","#22c55e"],["Transport","#38bdf8"],["Bills","#f5b84d"],["Shopping","#a78bfa"],["Health","#ff8fa3"],["Entertainment","#ff6b6b"],["Travel","#14b8a6"],["Other","#94a3b8"]];
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const now = new Date();

/* ---------- state ---------- */
function fresh(){return {currency:guessCurrency(),budget:1000,cats:DEFAULT_CATS.map(([name,color])=>({name,color,limit:0})),expenses:[]}}
function guessCurrency(){
  try{const r=(navigator.language||"").split("-")[1]||"";const m={US:"USD",GB:"GBP",IN:"INR",JP:"JPY",CN:"CNY",AU:"AUD",CA:"CAD",CH:"CHF",SG:"SGD",AE:"AED",SA:"SAR",NZ:"NZD",ZA:"ZAR",BR:"BRL",MX:"MXN",KR:"KRW",TR:"TRY",SE:"SEK",NO:"NOK",DK:"DKK",PL:"PLN",TH:"THB",ID:"IDR",MY:"MYR",PH:"PHP",PK:"PKR",BD:"BDT",LK:"LKR",NP:"NPR",EG:"EGP",NG:"NGN",KE:"KES",HK:"HKD",IL:"ILS",VN:"VND",DE:"EUR",FR:"EUR",ES:"EUR",IT:"EUR",NL:"EUR",IE:"EUR"};return m[r]||"USD"}catch(e){return "USD"}
}
function load(){
  try{const raw=localStorage.getItem(KEY);if(raw){const d=JSON.parse(raw);return Object.assign(fresh(),d)}}catch(e){}
  return fresh();
}
let S = load();
let storageOK = true;
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));storageOK=true}catch(e){storageOK=false;toast("Could not save — browser storage is blocked or full.")}}
const V = {view:"overview",y:now.getFullYear(),m:now.getMonth(),range:"month",q:"",cat:"All",edit:null};

/* ---------- helpers ---------- */
function fmt(n){try{return new Intl.NumberFormat(undefined,{style:"currency",currency:S.currency}).format(n)}catch(e){return S.currency+" "+n.toFixed(2)}}
function sym(){try{return new Intl.NumberFormat(undefined,{style:"currency",currency:S.currency,currencyDisplay:"narrowSymbol"}).formatToParts(0).find(p=>p.type==="currency").value}catch(e){return S.currency}}
function short(v){return sym()+new Intl.NumberFormat(undefined,{notation:"compact",maximumFractionDigits:1}).format(v)}
const sum = a => a.reduce((t,e)=>t+e.amt,0);
const mk = (y=V.y,m=V.m) => `${y}-${String(m+1).padStart(2,"0")}`;
const dim = (y,m) => new Date(y,m+1,0).getDate();
const catColor = n => (S.cats.find(c=>c.name===n)||{}).color||"#94a3b8";
const monthEx = (y=V.y,m=V.m) => S.expenses.filter(e=>e.date.startsWith(mk(y,m)));
const byDate = (a,b) => b.date.localeCompare(a.date) || b.id-a.id;
function prettyDate(d){const [y,m,dd]=d.split("-");return `${MONTHS[+m-1]} ${+dd}, ${y}`}
function catTotals(list){const t={};list.forEach(e=>t[e.cat]=(t[e.cat]||0)+e.amt);return Object.entries(t).sort((a,b)=>b[1]-a[1])}
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove("show"),2400)}
function niceMax(x){if(x<=0)return 100;const p=10**Math.floor(Math.log10(x)),n=x/p;return (n<=1?1:n<=2?2:n<=5?5:10)*p}

/* ---------- charts (inline SVG) ---------- */
function bars(items){
  const W=700,H=230,L=48,B=26,T=10,R=6,top=niceMax(Math.max(0,...items.map(i=>i.v))),bw=(W-L-R)/items.length,step=Math.ceil(items.length/7);
  let s=`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Spending chart">`;
  for(let i=0;i<=4;i++){const y=T+(H-T-B)*(1-i/4);s+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" stroke="#1a261f"/><text x="${L-8}" y="${y+4}" text-anchor="end">${short(top*i/4)}</text>`}
  items.forEach((it,i)=>{const h=(H-T-B)*it.v/top,x=L+i*bw+bw*.2,w=Math.max(2,bw*.6);
    s+=`<rect x="${x}" y="${H-B-h}" width="${w}" height="${Math.max(h,it.v>0?2:0)}" rx="3" fill="${it.hi?"#7dffb4":"#3df08b"}" opacity="${it.v?1:.15}"><title>${esc(it.t)}: ${fmt(it.v)}</title></rect>`;
    if(i%step===0)s+=`<text x="${x+w/2}" y="${H-8}" text-anchor="middle">${esc(it.l)}</text>`});
  return s+"</svg>";
}
function donut(totals,total){
  const r=70,c=2*Math.PI*r;let off=0,s=`<svg viewBox="0 0 190 190" width="190" height="190" role="img" aria-label="Spending by category"><circle cx="95" cy="95" r="${r}" fill="none" stroke="#16211b" stroke-width="22"/>`;
  totals.forEach(([n,v])=>{const len=c*v/total;s+=`<circle cx="95" cy="95" r="${r}" fill="none" stroke="${catColor(n)}" stroke-width="22" stroke-dasharray="${len} ${c-len}" stroke-dashoffset="${-off}" transform="rotate(-90 95 95)"><title>${esc(n)}: ${fmt(v)}</title></circle>`;off+=len});
  return s+`<text x="95" y="96" text-anchor="middle" style="fill:#eaf6ee;font-size:${fmt(total).length>11?13:17}px;font-weight:700">${esc(fmt(total))}</text><text x="95" y="114" text-anchor="middle">TOTAL SPENT</text></svg>`;
}
function chartData(){
  if(V.range==="week"){const a=[];for(let i=6;i>=0;i--){const d=new Date(now);d.setDate(d.getDate()-i);const k=iso(d);a.push({l:MONTHS[d.getMonth()]+" "+d.getDate(),t:prettyDate(k),v:sum(S.expenses.filter(e=>e.date===k)),hi:i===0})}return {a,sub:"Last 7 days"}}
  if(V.range==="year"){const a=MONTHS.map((n,m)=>({l:n,t:n+" "+V.y,v:sum(monthEx(V.y,m)),hi:V.y===now.getFullYear()&&m===now.getMonth()}));return {a,sub:"Monthly totals in "+V.y}}
  const n=dim(V.y,V.m),a=[];for(let d=1;d<=n;d++){const k=mk()+"-"+String(d).padStart(2,"0");a.push({l:MONTHS[V.m]+" "+d,t:prettyDate(k),v:sum(S.expenses.filter(e=>e.date===k)),hi:k===iso(now)})}
  return {a,sub:"Daily expenses across "+new Date(V.y,V.m).toLocaleString(undefined,{month:"long"})};
}

/* ---------- views ---------- */
function head(title,sub,picker){
  return `<div class="head"><div><h1>${title}</h1><div class="sub">${sub}</div></div><div class="tools">${picker?`<div class="mp"><button data-a="prev" aria-label="Previous month">‹</button><span>${MONTHS[V.m]} ${V.y}</span><button data-a="next" aria-label="Next month">›</button></div>`:""}<button class="btn pri" data-a="add">+ Add expense</button></div></div>`;
}
function rowsTable(list,actions){
  if(!list.length)return `<div class="empty"><b>No expenses to show</b>Add your first expense to get started.</div>`;
  return `<div class="tw"><table><thead><tr><th>Expense</th><th>Category</th><th>Date</th><th class="a">Amount</th>${actions?"<th></th>":""}</tr></thead><tbody>${list.map(e=>`<tr><td>${esc(e.note)}</td><td><span class="dot" style="background:${catColor(e.cat)}"></span>${esc(e.cat)}</td><td>${prettyDate(e.date)}</td><td class="a">−${fmt(e.amt)}</td>${actions?`<td class="a"><button class="ib" data-a="edit" data-id="${e.id}">Edit</button> <button class="ib" data-a="del" data-id="${e.id}">Delete</button></td>`:""}</tr>`).join("")}</tbody></table></div>`;
}
function overview(){
  const ex=monthEx(),total=sum(ex),pm=new Date(V.y,V.m-1),prev=sum(monthEx(pm.getFullYear(),pm.getMonth()));
  const isCur=V.y===now.getFullYear()&&V.m===now.getMonth(),future=new Date(V.y,V.m,1)>now;
  const days=isCur?now.getDate():future?1:dim(V.y,V.m),avg=total/days;
  const left=S.budget-total,pct=S.budget>0?Math.min(100,total/S.budget*100):0,over=S.budget>0&&total>S.budget;
  const delta=prev>0?(total-prev)/prev*100:null,totals=catTotals(ex);
  const chip=delta===null?"":`<span class="chip ${delta>0?"bad":""}">${delta>0?"↗":"↘"} ${Math.abs(delta).toFixed(1)}%</span> vs last month`;
  const cd=chartData(),withLimit=S.cats.filter(c=>c.limit>0),catSpent=Object.fromEntries(totals);
  const anyOver=withLimit.some(c=>(catSpent[c.name]||0)>c.limit);
  const recent=[...S.expenses].sort(byDate).slice(0,6);
  const empty=!S.expenses.length;
  return head("Overview",`${new Date(V.y,V.m).toLocaleString(undefined,{month:"long"})} ${V.y}`,true)+
  (empty?`<div class="card" style="margin-bottom:16px"><div class="empty"><b>Welcome — your expenses stay in this browser</b>Nothing is uploaded anywhere. Pick your currency in Settings, then add your first expense.<br><button class="btn pri" data-a="add">+ Add expense</button><button class="btn" data-a="sample">Load sample data</button></div></div>`:"")+
  `<div class="grid kpis">
    <div class="card kpi"><div class="l">Total spent</div><div class="v">${fmt(total)}</div><div class="sub" style="margin:0">${chip||"This month"}</div></div>
    <div class="card kpi"><div class="l">Monthly budget</div><div class="v">${fmt(S.budget)}</div><div class="bar"><i style="width:${pct}%;${over?"background:var(--red)":""}"></i></div><div class="sub" style="margin:0;display:flex;justify-content:space-between"><span>${S.budget>0?(over?fmt(-left)+" over":fmt(left)+" remaining"):"No budget set"}</span><span>${pct.toFixed(0)}%</span></div></div>
    <div class="card kpi"><div class="l">Transactions</div><div class="v">${ex.length}</div><div class="sub" style="margin:0">this month</div></div>
    <div class="card kpi"><div class="l">Avg. per day</div><div class="v">${fmt(avg)}</div><div class="sub" style="margin:0">over ${days} day${days>1?"s":""}</div></div>
  </div>
  <div class="grid two">
    <div class="card"><div class="ch"><div><h3>Spending overview</h3><div class="sub">${cd.sub}</div></div><div class="seg">${["week","month","year"].map(r=>`<button data-a="range" data-r="${r}" class="${V.range===r?"on":""}">${r[0].toUpperCase()+r.slice(1)}</button>`).join("")}</div></div>${bars(cd.a)}</div>
    <div class="card"><h3>By category</h3><div class="sub">Where your money went</div>${totals.length?`<div class="donut">${donut(totals,total)}<div class="leg">${totals.slice(0,6).map(([n,v])=>`<div><i style="background:${catColor(n)}"></i>${esc(n)}<span>${fmt(v)} · ${(v/total*100).toFixed(0)}%</span></div>`).join("")}</div></div>`:`<div class="empty">No spending this month</div>`}</div>
  </div>
  <div class="grid two" style="grid-template-columns:3fr 2fr">
    <div class="card"><div class="ch"><div><h3>Recent transactions</h3><div class="sub">Your latest activity</div></div><button class="ib" data-v="expenses">View all →</button></div>${rowsTable(recent,false)}</div>
    <div class="card"><div class="ch"><div><h3>Category budgets</h3><div class="sub">Limits for ${MONTHS[V.m]} ${V.y}</div></div>${withLimit.length?`<span class="chip ${anyOver?"bad":""}">${anyOver?"Over limit":"On track"}</span>`:""}</div>
    ${withLimit.length?`<div class="cb">${withLimit.map(c=>{const sp=catSpent[c.name]||0,p=Math.min(100,sp/c.limit*100);return `<div class="r"><span><span class="dot" style="background:${c.color}"></span>${esc(c.name)}</span><div class="bar"><i style="width:${p}%;background:${sp>c.limit?"var(--red)":c.color}"></i></div><small>${fmt(sp)} / ${fmt(c.limit)}</small></div>`}).join("")}</div>`:`<div class="empty">No category limits yet<br><button class="btn" data-v="categories">Set limits</button></div>`}
    ${delta!==null?`<div class="note">You're spending <b>${Math.abs(delta).toFixed(0)}% ${delta>0?"more":"less"}</b> than last month.</div>`:""}</div>
  </div>`;
}
function expensesView(){
  return head("Expenses","Every expense you've saved in this browser",false)+
  `<div class="card" style="margin-bottom:14px"><div class="frow"><label style="flex:3">Search<input id="q" type="search" placeholder="Search notes or categories…" value="${esc(V.q)}"></label><label>Category<select id="cf"><option>All</option>${S.cats.map(c=>`<option ${V.cat===c.name?"selected":""}>${esc(c.name)}</option>`).join("")}</select></label><button class="btn" data-a="csv">Export CSV</button></div></div>
  <div class="sub" id="cnt" style="margin:0 4px 8px"></div><div class="card" id="rows"></div>`;
}
function fillRows(){
  const q=V.q.trim().toLowerCase(),list=S.expenses.filter(e=>(V.cat==="All"||e.cat===V.cat)&&(!q||e.note.toLowerCase().includes(q)||e.cat.toLowerCase().includes(q))).sort(byDate);
  $("#rows").innerHTML=rowsTable(list,true);
  $("#cnt").textContent=`${list.length} transaction${list.length!==1?"s":""} · ${fmt(sum(list))}`;
}
function analytics(){
  const ex=S.expenses.filter(e=>e.date.startsWith(String(V.y))),total=sum(ex),totals=catTotals(ex),big=[...ex].sort((a,b)=>b.amt-a.amt)[0];
  const months=MONTHS.map((n,m)=>({l:n,t:n+" "+V.y,v:sum(monthEx(V.y,m)),hi:V.y===now.getFullYear()&&m===now.getMonth()})),active=months.filter(x=>x.v>0).length;
  return head("Analytics",`Your spending in ${V.y}`,false).replace('<div class="tools">',`<div class="tools"><div class="mp"><button data-a="py" aria-label="Previous year">‹</button><span>${V.y}</span><button data-a="ny" aria-label="Next year">›</button></div>`)+
  `<div class="grid kpis"><div class="card kpi"><div class="l">Spent in ${V.y}</div><div class="v">${fmt(total)}</div></div><div class="card kpi"><div class="l">Avg. per active month</div><div class="v">${fmt(active?total/active:0)}</div></div><div class="card kpi"><div class="l">Largest expense</div><div class="v">${big?fmt(big.amt):"—"}</div><div class="sub" style="margin:0">${big?esc(big.note):"Nothing yet"}</div></div><div class="card kpi"><div class="l">Top category</div><div class="v">${totals[0]?esc(totals[0][0]):"—"}</div><div class="sub" style="margin:0">${totals[0]?fmt(totals[0][1]):""}</div></div></div>
  <div class="card" style="margin-bottom:16px"><h3>Month by month</h3><div class="sub">Totals for ${V.y}</div>${bars(months)}</div>
  <div class="card"><h3>Categories in ${V.y}</h3><div class="sub">Share of total spending</div>${totals.length?`<div class="cb">${totals.map(([n,v])=>`<div class="r"><span><span class="dot" style="background:${catColor(n)}"></span>${esc(n)}</span><div class="bar"><i style="width:${v/total*100}%;background:${catColor(n)}"></i></div><small>${fmt(v)} · ${(v/total*100).toFixed(0)}%</small></div>`).join("")}</div>`:`<div class="empty">No expenses in ${V.y}</div>`}</div>`;
}
function categoriesView(){
  const t=Object.fromEntries(catTotals(monthEx()));
  return head("Categories","Set a monthly limit for each category (0 means no limit)",true)+
  `<div class="card" style="margin-bottom:16px"><div class="tw"><table><thead><tr><th>Category</th><th class="a">Spent this month</th><th style="width:170px">Monthly limit</th><th></th></tr></thead><tbody>${S.cats.map((c,i)=>`<tr><td><span class="dot" style="background:${c.color}"></span>${esc(c.name)}</td><td class="a">${fmt(t[c.name]||0)}</td><td><input type="number" min="0" step="1" value="${c.limit}" data-lim="${i}" aria-label="Limit for ${esc(c.name)}"></td><td class="a"><button class="ib" data-a="delcat" data-i="${i}">Remove</button></td></tr>`).join("")}</tbody></table></div></div>
  <div class="card"><h3>Add a category</h3><div class="sub">For things like Rent, Pets or Gifts</div><form id="catForm" class="frow"><label style="flex:3">Name<input id="cName" maxlength="24" required></label><label style="flex:0 0 auto">Colour<input id="cColor" type="color" value="#3df08b"></label><button class="btn pri" style="flex:0 0 auto">Add category</button></form></div>`;
}
function settingsView(){
  return head("Settings","Everything is saved in this browser only",false)+
  `<div class="set"><div class="card"><h3>Currency</h3><div class="sub" style="margin:0">Changes how amounts are shown. Existing amounts are not converted.</div><label>Currency<select id="cur">${Object.entries(CURRENCIES).map(([c,n])=>`<option value="${c}" ${S.currency===c?"selected":""}>${c} — ${n}</option>`).join("")}</select></label></div>
  <div class="card"><h3>Monthly budget</h3><label>Budget per month (${esc(S.currency)})<input id="bud" type="number" min="0" step="1" value="${S.budget}"></label></div>
  <div class="card"><h3>Your data</h3><div class="sub" style="margin:0">${S.expenses.length} expenses saved here. Clearing your browser data erases them, so export a backup now and then.</div><div class="bt"><button class="btn" data-a="csv">Export CSV</button><button class="btn" data-a="json">Download backup</button><button class="btn" data-a="import">Restore backup</button><input type="file" id="imp" accept="application/json" hidden></div><div class="bt"><button class="btn" data-a="sample">Load sample data</button><button class="btn dng" data-a="wipe">Delete all data</button></div>${storageOK?"":`<div class="err">Browser storage is unavailable, so changes won't be kept.</div>`}</div></div>`;
}
const VIEWS = {overview,expenses:expensesView,analytics,categories:categoriesView,settings:settingsView};

function render(){
  document.querySelectorAll(".nav button").forEach(b=>b.classList.toggle("on",b.dataset.v===V.view));
  $("#main").innerHTML=VIEWS[V.view]();
  if(V.view==="expenses")fillRows();
  const total=sum(monthEx(now.getFullYear(),now.getMonth())),left=S.budget-total,p=S.budget>0?Math.min(100,total/S.budget*100):0;
  $("#sidefoot").innerHTML=`<div>Budget left <b>${fmt(left)}</b></div><div class="bar"><i style="width:${p}%;${left<0?"background:var(--red)":""}"></i></div><div>${p.toFixed(0)}% of ${fmt(S.budget)} used</div>`;
}

/* ---------- dialog ---------- */
const dlg=$("#dlg");
function openForm(id){
  const e=S.expenses.find(x=>x.id===id);V.edit=e?e.id:null;
  $("#dtitle").textContent=e?"Edit expense":"Add expense";
  $("#fCat").innerHTML=S.cats.map(c=>`<option>${esc(c.name)}</option>`).join("");
  $("#fNote").value=e?e.note:"";$("#fAmt").value=e?e.amt:"";$("#fDate").value=e?e.date:iso(now);
  if(e&&!S.cats.some(c=>c.name===e.cat))$("#fCat").insertAdjacentHTML("beforeend",`<option>${esc(e.cat)}</option>`);
  $("#fCat").value=e?e.cat:S.cats[0].name;$("#ferr").textContent="";
  dlg.showModal();$("#fNote").focus();
}
$("#fCancel").onclick=()=>dlg.close();
$("#form").addEventListener("submit",ev=>{
  ev.preventDefault();
  const note=$("#fNote").value.trim(),amt=Math.round(parseFloat($("#fAmt").value)*100)/100,date=$("#fDate").value,cat=$("#fCat").value;
  const err=!note?"Give the expense a short name.":!(amt>0)?"Enter an amount greater than 0.":!date?"Choose a date.":"";
  if(err){$("#ferr").textContent=err;return}
  if(V.edit){Object.assign(S.expenses.find(x=>x.id===V.edit),{note,amt,date,cat});toast("Expense updated")}
  else{S.expenses.push({id:Date.now()+Math.floor(Math.random()*1000),note,amt,date,cat});toast("Expense added")}
  const d=new Date(date+"T00:00");V.y=d.getFullYear();V.m=d.getMonth();
  save();dlg.close();render();
});

/* ---------- export / import ---------- */
function download(name,text,type){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function csv(){
  const q=s=>`"${String(s).replace(/"/g,'""')}"`;
  const safe=s=>/^[=+\-@]/.test(s)?"'"+s:s;
  download("expenses.csv","\ufeffdate,note,category,amount,currency\n"+[...S.expenses].sort(byDate).map(e=>[e.date,q(safe(e.note)),q(e.cat),e.amt.toFixed(2),S.currency].join(",")).join("\n"),"text/csv");
  toast("Exported expenses.csv");
}
function sample(){
  if(S.expenses.length&&!confirm("Add sample expenses to your existing data?"))return;
  const rows=[[0,"Coffee & snacks","Food",12.6],[1,"Grocery run","Groceries",86.4],[2,"Netflix","Entertainment",15.99],[3,"Uber to office","Transport",18.75],[5,"Amazon order","Shopping",129.99],[6,"Electricity bill","Bills",74.2],[8,"Dinner out","Food",58],[10,"Pharmacy","Health",23.5],[12,"Fuel","Transport",45],[14,"Internet bill","Bills",39.99],[17,"Weekly groceries","Groceries",102.3],[21,"Gym","Health",35]];
  rows.forEach(([d,note,cat,amt],i)=>{const dt=new Date(now);dt.setDate(dt.getDate()-d);S.expenses.push({id:Date.now()+i,note,cat,amt,date:iso(dt)})});
  save();render();toast("Sample data added");
}

/* ---------- events ---------- */
document.addEventListener("click",e=>{
  const nav=e.target.closest("[data-v]");if(nav){V.view=nav.dataset.v;render();window.scrollTo(0,0);return}
  const b=e.target.closest("[data-a]");if(!b)return;const a=b.dataset.a,id=+b.dataset.id;
  if(a==="add")openForm();
  else if(a==="edit")openForm(id);
  else if(a==="del"){if(confirm("Delete this expense?")){S.expenses=S.expenses.filter(x=>x.id!==id);save();render();toast("Expense deleted")}}
  else if(a==="prev"||a==="next"){const d=new Date(V.y,V.m+(a==="next"?1:-1));V.y=d.getFullYear();V.m=d.getMonth();render()}
  else if(a==="py"||a==="ny"){V.y+=a==="ny"?1:-1;render()}
  else if(a==="range"){V.range=b.dataset.r;render()}
  else if(a==="csv")csv();
  else if(a==="json")download("expense-backup.json",JSON.stringify(S,null,2),"application/json");
  else if(a==="import")$("#imp").click();
  else if(a==="sample")sample();
  else if(a==="delcat"){const c=S.cats[+b.dataset.i];if(S.cats.length>1&&confirm(`Remove "${c.name}"? Existing expenses keep their label.`)){S.cats.splice(+b.dataset.i,1);save();render()}}
  else if(a==="wipe"){if(confirm("Delete ALL expenses and reset settings? This cannot be undone.")){S=fresh();save();render();toast("All data deleted")}}
});
document.addEventListener("input",e=>{
  if(e.target.id==="q"){V.q=e.target.value;fillRows()}
});
document.addEventListener("change",e=>{
  const t=e.target;
  if(t.id==="cf"){V.cat=t.value;fillRows()}
  else if(t.id==="cur"){S.currency=t.value;save();render();toast("Currency set to "+t.value)}
  else if(t.id==="bud"){S.budget=Math.max(0,parseFloat(t.value)||0);save();render();toast("Budget saved")}
  else if(t.dataset.lim!==undefined){S.cats[+t.dataset.lim].limit=Math.max(0,parseFloat(t.value)||0);save();toast("Limit saved")}
  else if(t.id==="imp"&&t.files[0]){
    const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!Array.isArray(d.expenses))throw 0;
      S=Object.assign(fresh(),d);S.expenses=S.expenses.filter(x=>x&&x.date&&x.amt>0).map(x=>({id:+x.id||Date.now()+Math.random(),note:String(x.note||""),cat:String(x.cat||"Other"),amt:+x.amt,date:String(x.date)}));
      save();render();toast("Backup restored")}catch(err){toast("That file isn't a valid backup.")}};r.readAsText(t.files[0]);
  }
});
document.addEventListener("submit",e=>{
  if(e.target.id==="catForm"){e.preventDefault();const n=$("#cName").value.trim();
    if(!n)return;if(S.cats.some(c=>c.name.toLowerCase()===n.toLowerCase())){toast("That category already exists.");return}
    S.cats.push({name:n,color:$("#cColor").value,limit:0});save();render();toast("Category added")}
});
window.addEventListener("storage",e=>{if(e.key===KEY){S=load();render()}});
render();
