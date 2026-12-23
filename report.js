/* Test Time: progress report for parents (reads saved answers only) */
let RP={days:0};
async function rpData(){const at=[];for(let f=0;;f+=1000){const{data,error}=await sb.from('attempts').select('id,question_id,topic_id,correct,created_at').eq('child_id',S.kid.id).order('created_at',{ascending:false}).order('id').range(f,f+999);if(error)throw error;at.push(...data);if(data.length<1000)break}
 const ids=[...new Set(at.map(a=>a.question_id).filter(Boolean))],links={},text={};
 const tg=await sb.from('tags').select('id,name');if(tg.error)throw tg.error;const name=new Map(tg.data.map(t=>[t.id,t.name]));
 for(let i=0;i<ids.length;i+=100){const part=ids.slice(i,i+100),[a,b]=await Promise.all([sb.from('question_tags').select('question_id,tag_id,kind').in('question_id',part),sb.from('questions').select('id,prompt').in('id',part)]);
  if(a.error||b.error)throw a.error||b.error;a.data.forEach(x=>(links[x.question_id]=links[x.question_id]||[]).push({kind:x.kind,name:name.get(x.tag_id)}));b.data.forEach(q=>text[q.id]=q.prompt)}
 return{at,links,text}}
function rpGroup(rows,keys){const m={};rows.forEach(a=>keys(a).forEach(k=>{m[k]=m[k]||{name:k,n:0,c:0};m[k].n++;if(a.correct)m[k].c++}));return Object.values(m).map(x=>({...x,p:Math.round(x.c/x.n*100)})).sort((a,b)=>a.p-b.p)}
const rpLevel=x=>x.n<3?'Not enough answers yet':x.p<70?'Needs practice':x.p>=80?'Strong':'Getting there';
function rpBuild(d,days,now){const rows=d.at.filter(a=>!days||now-new Date(a.created_at)<days*864e5),tags=(a,k)=>(d.links[a.question_id]||[]).filter(l=>l.kind===k).map(l=>l.name);
 return{rows,n:rows.length,c:rows.filter(a=>a.correct).length,
  sections:[['Topics',rpGroup(rows,a=>a.topic_id?[tname(a.topic_id)]:[])],['Question type',rpGroup(rows,a=>[tags(a,'category')[0]||'Not categorised'])],['Solving method',rpGroup(rows,a=>tags(a,'method'))]],
  missed:[...new Set(rows.filter(a=>!a.correct&&d.text[a.question_id]).map(a=>d.text[a.question_id]))].slice(0,10)}}
function rpCsv(r){const q=v=>{v=String(v);if(/^[=+\-@]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
 return[['Section','Name','Answered','Correct','Score %','Result'],['Overall','All answers',r.n,r.c,r.n?Math.round(r.c/r.n*100):0,''],...r.sections.flatMap(([s,l])=>l.map(x=>[s,x.name,x.n,x.c,x.p,rpLevel(x)]))].map(l=>l.map(q).join(',')).join('\r\n')}
function rpDraw(){const r=rpBuild(RP.data,RP.days,Date.now()),bar=x=>`<div class="pg"><div><span>${esc(x.name)}</span><span>${x.p}% (${x.c}/${x.n})</span></div><div class="pb"><i class="${x.n>=3&&x.p<70?'w':''}" style="width:${x.p}%"></i></div></div>`;
 const topics=r.sections[0][1],pick=l=>topics.filter(x=>rpLevel(x)===l).map(x=>esc(x.name)).join(', ')||'None yet';
 app.innerHTML=`<div class="top"><button class="x" onclick="home()" aria-label="Back">←</button><span>${esc(S.kid.name)}’s progress</span><span></span></div>
 <p><select id="rpd" aria-label="Period" style="width:100%">${[[0,'All time'],[30,'Last 30 days'],[7,'Last 7 days']].map(([v,l])=>`<option value="${v}" ${RP.days===v?'selected':''}>${l}</option>`).join('')}</select></p>
 ${r.n?`<h2>${Math.round(r.c/r.n*100)}% correct (${r.c} of ${r.n})</h2><p><b>Strong topics:</b> ${pick('Strong')}</p><p><b>Needs practice:</b> ${pick('Needs practice')}</p>
 ${r.sections.map(([s,l])=>l.length?`<h3>${s}</h3>${l.map(bar).join('')}`:'').join('')}
 ${r.missed.length?`<h3>Recently missed</h3><ul>${r.missed.map(t=>`<li>${esc(t.slice(0,140))}</li>`).join('')}</ul>`:''}
 <button class="primary" id="rpx">Download (Excel / CSV)</button><button class="mini" id="rpp">Print or save as PDF</button>
 <p style="opacity:.7;font-size:.9rem">Lowest first. Needs practice is below 70% and Strong is 80% or more, after at least 3 answers. Guided Problem Solving is not counted.</p>`:'<p>No answers in this period.</p>'}`;
 $('#rpd').onchange=e=>{RP.days=+e.target.value;rpDraw()};if(!r.n)return;$('#rpp').onclick=()=>window.print();
 $('#rpx').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rpCsv(r)],{type:'text/csv'}));a.download=`${S.kid.name}-progress.csv`;document.body.appendChild(a);a.click();a.remove()}}
progress=async function(){app.innerHTML=LOAD;try{RP={days:0,data:await rpData()};rpDraw()}catch(e){app.innerHTML='<p class="err" style="margin-top:20vh;text-align:center">Could not load progress. Check your internet.</p><button class="primary" onclick="home()">Back</button>'}};
document.head.insertAdjacentHTML('beforeend','<style>@media print{.x,.primary,.mini,#rpd{display:none!important}.pb,.pb i{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style>');
