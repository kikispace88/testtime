/* Test Time: practise with combined filters */
let PR={qs:[]},PF={};
async function allRows(table,cols){const out=[];for(let f=0;;f+=1000){const{data,error}=await sb.from(table).select(cols).order('id').range(f,f+999);if(error)throw error;out.push(...data);if(data.length<1000)return out}}
const PK={tp:'All topics',qt:'All questions',df:'Any difficulty'};
const prKind=(q,ps)=>q.question_tags.some(t=>t.tag_id===ps)?'ps':q.qtype==='mcq'?'mcq':'short';
function prMatch(q,f){return(!f.tp||q.topic_id===f.tp||q.question_extra_topics.some(x=>x.topic_id===f.tp))&&(!f.qt||q.kind===f.qt)&&(!f.df||String(q.difficulty)===f.df)}
async function practiceScreen(){app.innerHTML=LOAD;const lv=S.kid.level||'P1',mine=new Set(TOP.filter(t=>t.level===lv&&t.subject===S.sub).map(t=>t.id));
 try{const[qs,tags]=await Promise.all([allRows('questions','id,qtype,topic_id,difficulty,question_tags(tag_id),question_extra_topics(topic_id)'),allRows('tags','id,name')]);
  const ps=(tags.find(t=>t.name==='Problem Sums')||{}).id;qs.forEach(q=>q.kind=prKind(q,ps));
  PR={qs:qs.filter(q=>mine.has(q.topic_id)||q.question_extra_topics.some(x=>mine.has(x.topic_id))),topics:[...mine]}}
 catch(e){app.innerHTML='<p class="err" style="margin-top:20vh;text-align:center">Could not load questions. Check your internet.</p><button class="primary" onclick="home()">Back</button>';return}
 PF={};prDraw()}
function prOptions(k){if(k==='tp')return PR.topics.map(t=>[t,tname(t)]);
 if(k==='qt')return[['mcq','MCQ'],['short','Short Questions'],['ps','Problem Sum']];
 return[['1','Easy'],['2','Needs More Thinking'],['3','Challenging']]}
function prDraw(){const n=PR.qs.filter(q=>prMatch(q,PF)).length;
 app.innerHTML=`<div class="top"><button class="x" onclick="home()" aria-label="Back">←</button><span>${esc(S.kid.level||'P1')} ${esc(S.sub)}</span><span></span></div><h2>Choose what to practise</h2>
 ${Object.entries(PK).map(([k,any])=>{const o=prOptions(k);return o.length?`<p style="margin:8px 0"><select data-f="${k}" aria-label="${any}" style="width:100%"><option value="">${any}</option>${o.map(([v,l])=>`<option value="${esc(v)}" ${PF[k]===v?'selected':''}>${esc(l)} (${PR.qs.filter(q=>prMatch(q,{...PF,[k]:v})).length})</option>`).join('')}</select></p>`:''}).join('')}
 <p id="prn"><b>${n}</b> question${n===1?'':'s'} match</p><button class="primary" id="prgo" ${n?'':'disabled'}>Start practice${n>10?' (10 questions)':''}</button><button class="mini" id="prx">Clear filters</button>`;
 document.querySelectorAll('[data-f]').forEach(s=>s.onchange=()=>{PF[s.dataset.f]=s.value;prDraw()});$('#prx').onclick=()=>{PF={};prDraw()};$('#prgo').onclick=prStart}
async function prStart(){const ids=sh(PR.qs.filter(q=>prMatch(q,PF))).slice(0,10).map(q=>q.id);app.innerHTML=LOAD;track('start_practice',{filters:PF});
 const{data}=await sb.from('questions').select('*').in('id',ids);const qs=sh(data||[]).map(q=>({src:'paper',q}));if(!qs.length)return noQ();
 await sign(qs);S.run={label:'My practice',qs,i:0,score:0,saves:[],again:prStart};ask()}
const home0=home;
home=async function(){await home0();const pp=$('#pp');if(!pp)return;pp.insertAdjacentHTML('beforebegin','<button class="card" id="pr"><b>🎯 Choose what to practise</b><span>Topic, question type and difficulty</span></button>');$('#pr').onclick=practiceScreen};
