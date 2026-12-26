/* Test Time: progress report for parents (reads saved answers only) */
let RP={days:0};
const rpKinds={mcq:'MCQ',short:'Short Questions',ps:'Problem Sum'};
async function rpData(){const at=[];for(let f=0;;f+=1000){const{data,error}=await sb.from('attempts').select('id,question_id,topic_id,correct,created_at').eq('child_id',S.kid.id).order('created_at',{ascending:false}).order('id').range(f,f+999);if(error)throw error;at.push(...data);if(data.length<1000)break}
 const ids=[...new Set(at.map(a=>a.question_id).filter(Boolean))],kind={};
 const tg=await sb.from('tags').select('id').eq('name','Problem Sums');if(tg.error)throw tg.error;const ps=(tg.data[0]||{}).id;
 for(let i=0;i<ids.length;i+=100){const{data,error}=await sb.from('questions').select('id,qtype,question_tags(tag_id)').in('id',ids.slice(i,i+100));if(error)throw error;data.forEach(q=>kind[q.id]=prKind(q,ps))}
 return{at,kind}}
function rpGroup(rows,keys){const m={};rows.forEach(a=>keys(a).forEach(k=>{m[k]=m[k]||{name:k,n:0,c:0};m[k].n++;if(a.correct)m[k].c++}));return Object.values(m).map(x=>({...x,p:Math.round(x.c/x.n*100)})).sort((a,b)=>a.p-b.p)}
const rpLevel=x=>x.n<3?'Not enough answers yet':x.p<70?'Needs practice':x.p>=80?'Strong':'Getting there';
const rpTopic=id=>TOP.find(t=>t.id===id)||{};
function rpBuild(d,days,lv,now){const rows=d.at.filter(a=>(!days||now-new Date(a.created_at)<days*864e5)&&(!lv||rpTopic(a.topic_id).level===lv));
 return{rows,n:rows.length,c:rows.filter(a=>a.correct).length,
  sections:[['Topics',rpGroup(rows,a=>a.topic_id?[(lv?'':(rpTopic(a.topic_id).level||'')+' ')+tname(a.topic_id)]:[])],
   ['Question type',rpGroup(rows,a=>[rpKinds[d.kind[a.question_id]]||(a.question_id?'No longer available':'Practice games')])]]}}
function rpCsv(r){const q=v=>{v=String(v);if(/^[=+\-@]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
 return[['Section','Name','Answered','Correct','Score %','Result'],['Overall','All answers',r.n,r.c,r.n?Math.round(r.c/r.n*100):0,''],...r.sections.flatMap(([s,l])=>l.map(x=>[s,x.name,x.n,x.c,x.p,rpLevel(x)]))].map(l=>l.map(q).join(',')).join('\r\n')}
function rpDraw(){const r=rpBuild(RP.data,RP.days,RP.lv,Date.now()),own=S.kid.level||'P1',others=[...new Set(RP.data.at.map(a=>rpTopic(a.topic_id).level).filter(l=>l&&l!==own))].sort(),bar=x=>`<div class="pg"><div><span>${esc(x.name)}</span><span>${x.p}% (${x.c}/${x.n})</span></div><div class="pb"><i class="${x.n>=3&&x.p<70?'w':''}" style="width:${x.p}%"></i></div></div>`;
 const topics=r.sections[0][1],pick=l=>topics.filter(x=>rpLevel(x)===l).map(x=>esc(x.name)).join(', ')||'None yet';
 app.innerHTML=`<div class="top"><button class="x" onclick="home()" aria-label="Back">←</button><span>${esc(S.kid.name)}’s progress</span><span></span></div>
 <p><select id="rpl" aria-label="Level" style="width:100%">${[[own,own],...others.map(l=>[l,l]),['','All levels']].map(([v,l])=>`<option value="${esc(v)}" ${RP.lv===v?'selected':''}>${esc(l)}</option>`).join('')}</select></p>
 <p><select id="rpd" aria-label="Period" style="width:100%">${[[0,'All time'],[30,'Last 30 days'],[7,'Last 7 days']].map(([v,l])=>`<option value="${v}" ${RP.days===v?'selected':''}>${l}</option>`).join('')}</select></p>
 ${r.n?`<h2>${Math.round(r.c/r.n*100)}% correct (${r.c} of ${r.n})</h2><p><b>Strong topics:</b> ${pick('Strong')}</p><p><b>Needs practice:</b> ${pick('Needs practice')}</p>
 ${r.sections.map(([s,l])=>l.length?`<h3>${s}</h3>${l.map(bar).join('')}`:'').join('')}
 <button class="primary" id="rpx">Download (Excel / CSV)</button><button class="mini" id="rpp">Print or save as PDF</button>
 <p style="opacity:.7;font-size:.9rem">Lowest first. Needs practice is below 70% and Strong is 80% or more, after at least 3 answers. Guided Problem Solving is not counted.</p>`:`<p>No ${esc(RP.lv)} answers in this period.</p>`}`;
 $('#rpl').onchange=e=>{RP.lv=e.target.value;rpDraw()};$('#rpd').onchange=e=>{RP.days=+e.target.value;rpDraw()};if(!r.n)return;$('#rpp').onclick=()=>window.print();
 $('#rpx').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rpCsv(r)],{type:'text/csv'}));a.download=`${S.kid.name}-${RP.lv||'all-levels'}-progress.csv`;document.body.appendChild(a);a.click();a.remove()}}
progress=async function(){app.innerHTML=LOAD;try{RP={days:0,lv:S.kid.level||'P1',data:await rpData()};rpDraw()}catch(e){app.innerHTML='<p class="err" style="margin-top:20vh;text-align:center">Could not load progress. Check your internet.</p><button class="primary" onclick="home()">Back</button>'}};
document.head.insertAdjacentHTML('beforeend','<style>@media print{.x,.primary,.mini,#rpd{display:none!important}#rpl{border:0}.pb,.pb i{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style>');
