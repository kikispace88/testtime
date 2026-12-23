/* Test Time: Guided Problem Solving. Nothing here is saved to practice scores. */
let GS={};
function gsVal(s){s=String(s).trim().toLowerCase().replace(/[$,]/g,'').replace(/\s*(kg|km|cm|mm|ml|min|m|g|l|ℓ|h|s|%|units?)(²|³)?$/,'').trim();
 let m=s.match(/^(\d+)\s+(\d+)\/(\d+)$/);if(m)return +m[1]+m[2]/m[3];m=s.match(/^(\d+(?:\.\d+)?)\/(\d+)$/);if(m)return m[1]/m[2];
 return s!==''&&!isNaN(s)?Number(s):s.replace(/\s/g,'')}
const gsSame=(a,b)=>{const x=gsVal(a),y=gsVal(b);return typeof x==='number'&&typeof y==='number'?Math.abs(x-y)<1e-9:x===y};

async function gsList(){app.innerHTML=LOAD;const lv=S.kid.level||'P1',mine=TOP.filter(t=>t.level===lv&&t.subject==='Maths').map(t=>t.id);
 try{const[qs,g,tags]=await Promise.all([allRows('questions','id,prompt,topic_id,difficulty,explanation_text,explanation_image_path,explanation_svg,question_tags(tag_id),question_extra_topics(topic_id)'),
   sb.from('question_guides').select('*').eq('status','published'),allRows('tags','id,kind,name')]);if(g.error)throw g.error;
  const gm=new Map(g.data.map(x=>[x.question_id,x])),ps=(tags.find(t=>t.name==='Problem Sums')||{}).id;
  const list=qs.filter(q=>{q.guide=gm.get(q.id);const in1=t=>mine.includes(t);
   return(in1(q.topic_id)||q.question_extra_topics.some(x=>in1(x.topic_id)))&&(q.guide||q.question_tags.some(t=>t.tag_id===ps)&&(q.explanation_text||q.explanation_image_path||q.explanation_svg))});
  GS={list,mine,tags,f:{tp:'',me:'',df:''}};gsDraw()}
 catch(e){app.innerHTML='<p class="err" style="margin-top:20vh;text-align:center">Could not load. Check your internet.</p><button class="primary" onclick="home()">Back</button>'}}
function gsDraw(){const f=GS.f,shown=GS.list.filter(q=>(!f.tp||q.topic_id===f.tp||q.question_extra_topics.some(x=>x.topic_id===f.tp))&&(!f.me||q.question_tags.some(t=>t.tag_id===f.me))&&(!f.df||String(q.difficulty)===f.df));
 const sel=(k,any,o)=>`<p style="margin:8px 0"><select data-gf="${k}" aria-label="${any}" style="width:100%"><option value="">${any}</option>${o.map(([v,l])=>`<option value="${esc(v)}" ${f[k]===v?'selected':''}>${esc(l)}</option>`).join('')}</select></p>`;
 GS.shown=shown;app.innerHTML=`<div class="top"><button class="x" onclick="home()" aria-label="Back">←</button><span>${esc(S.kid.level||'P1')} Maths</span><span></span></div><h2>Guided Problem Solving</h2>
 ${sel('tp','All topics',GS.mine.map(t=>[t,tname(t)]))}${sel('me','Any method',GS.tags.filter(t=>t.kind==='method').map(t=>[t.id,t.name]))}${sel('df','Any difficulty',[['1','Easy'],['2','Needs More Thinking'],['3','Challenging']])}
 ${shown.length?shown.slice(0,50).map((q,i)=>`<button class="card" data-go="${i}"><b>${esc((q.prompt||'').slice(0,90))}</b><span>${q.guide?'Step by step available':'Worked solution'}</span></button>`).join(''):'<p>No guided questions here yet.</p>'}`;
 document.querySelectorAll('[data-gf]').forEach(s=>s.onchange=()=>{GS.f[s.dataset.gf]=s.value;gsDraw()});document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>gsOpen(+b.dataset.go))}

async function gsOpen(n){app.innerHTML=LOAD;const item=GS.shown[n],{data:q}=await sb.from('questions').select('*').eq('id',item.id).single();if(!q)return gsDraw();
 const urls={},paths=['image_path','passage_image_path','explanation_image_path'].map(k=>q[k]).filter(Boolean);
 if(paths.length){const{data}=await sb.storage.from('question-images').createSignedUrls(paths,3600);(data||[]).forEach(d=>{if(d.signedUrl)urls[d.path]=d.signedUrl})}
 const g=item.guide;Object.assign(GS,{n,q,g,urls,mode:g?'try':'read',st:{i:-1,hints:0,done:false,msg:'',val:''}});track('start_guided',{question_id:q.id});gsShow()}
function gsFull(){const{q,g,urls}=GS;return guideFull(q,g||{steps:[]},urls)+(!g&&q.explanation_text?`<h3>Guide</h3><p class="qtxt">${esc(q.explanation_text)}</p>`:'')}
function gsShow(){const{q,g,urls,st,mode,n}=GS;let body=gsFull();
 if(mode==='try'){const steps=g.steps||[],s=steps[st.i];body=guideFull({...q,explanation_svg:null,explanation_image_path:null},{},urls);
  if(st.i<0)body+=`<h3>Understand the question</h3><p>What do you know? What must you find? Think first, then check.</p>${st.done?guideFull({prompt:'Question 0'},{think:g.think,given:g.given,asked:g.asked},{}).replace('<h3>The question</h3>','')+'<p><b>What would you work out first?</b></p><button class="primary" data-a="next">Start step 1</button>':'<button class="primary" data-a="check">Check my thinking</button>'}`;
  else if(s){body+=steps.slice(0,st.i).map((x,i)=>`<p><b>Step ${i+1}: ${gdText(x.prompt)}</b><br>${gdText(x.working)}</p>`).join('')+`<h3>Step ${st.i+1} of ${steps.length}</h3><p><b>${gdText(s.prompt)}</b></p>`+(s.hints||[]).slice(0,st.hints).map(h=>`<p>💡 ${gdText(h)}</p>`).join('');
   body+=st.done?`<p>${st.msg}</p><p>${gdText(s.working)}</p><button class="primary" data-a="next">${st.i+1<steps.length?'Next step':'See full solution'}</button>`
    :(s.answer?`<p><input id="gsin" aria-label="Your answer" placeholder="Your answer" value="${esc(st.val)}" autocomplete="off"></p><button class="primary" data-a="answer">Check</button><p role="status">${st.msg}</p>`:'<p>Try it on paper, then check the working.</p>')
     +(st.hints<(s.hints||[]).length?'<button class="mini" data-a="hint">Give me a hint</button>':'')+`<button class="mini" data-a="reveal">Show the working</button>`}
  else body=`<h3>Well done for working through it!</h3>`+gsFull()}
 app.innerHTML=`<div class="top"><button class="x" data-a="back" aria-label="Back">←</button><span>Question ${n+1} of ${GS.shown.length}</span><span></span></div>
 ${g?`<p><button class="mini" data-a="read" aria-pressed="${mode==='read'}">${mode==='read'?'● ':''}Full worked solution</button> <button class="mini" data-a="try" aria-pressed="${mode==='try'}">${mode==='try'?'● ':''}Step by step</button></p>`:''}<div id="gsbody">${body}</div>
 ${n+1<GS.shown.length?'<button class="mini" data-a="skip">Next question →</button>':''}`;
 app.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>gsAct(b.dataset.a));const inp=$('#gsin');if(inp){inp.oninput=()=>st.val=inp.value;inp.onkeydown=e=>{if(e.key==='Enter')gsAct('answer')}}window.scrollTo(0,mode==='try'&&st.i>=0?document.body.scrollHeight:0)}
function gsAct(a){const st=GS.st;if(a==='back')return gsDraw();if(a==='skip')return gsOpen(GS.n+1);
 if(a==='read'||a==='try')GS.mode=a;else if(a==='check')st.done=true;else if(a==='hint')st.hints++;
 else if(a==='next')Object.assign(st,{i:st.i+1,hints:0,done:false,msg:'',val:''});
 else if(a==='reveal'){st.done=true;st.msg='Here is how to do it.'}
 else if(a==='answer'){const s=GS.g.steps[st.i];if(!st.val.trim())return;if(gsSame(st.val,s.answer)){st.done=true;st.msg='✅ Correct!'}else st.msg='Not yet. Check your working and try again, or take a hint.'}
 gsShow()}
const gsHome0=home;
home=async function(){await gsHome0();const pp=$('#pp');if(!pp||S.sub!=='Maths')return;pp.insertAdjacentHTML('beforebegin','<button class="card" id="gsb"><b>🧩 Guided Problem Solving</b><span>Worked solutions and step-by-step help</span></button>');$('#gsb').onclick=gsList};
