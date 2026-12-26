/* Test Time admin: categories, methods, topic details, question browser */
let TAGS=[],QS=[],SHOW=false;
const byKind=k=>TAGS.filter(t=>t.kind===k);
const basic=()=>(TAGS.find(t=>t.kind==='category'&&t.name==='Basic Skills')||{}).id||'';
const opt=(v,l,s)=>`<option value="${esc(v)}" ${v===s?'selected':''}>${esc(l)}</option>`;
const fail=e=>alert(e.code==='23505'?'A tag with that name already exists.':e.code==='23503'?'This tag is used by questions. Untick Active to archive it instead.':e.message);
async function loadTags(){const{data,error}=await sb.from('tags').select('*').order('sort_order').order('name');if(error)return alert('Could not load tags: '+error.message);TAGS=data}

/* classification editor */
function clsHTML(c,lv,sj,main){const ck=(a,v,l,on)=>`<label style="display:flex;gap:5px;font-weight:400"><input type="checkbox" data-${a}="${esc(v)}" ${on?'checked':''} style="width:auto;margin:0">${esc(l)}</label>`;
 const show=(k,ids)=>byKind(k).filter(t=>t.active||ids.includes(t.id));
 const tp=topics.filter(t=>t.subject===sj&&t.id!==main).sort((a,b)=>(b.level===lv)-(a.level===lv));
 return `<div class="pt cls"><label>Category<select data-cat>${byKind('category').map(t=>opt(t.id,t.name,c.cat||basic())).join('')}</select></label>
 <details ${c.methods.length||c.extra.length?'open':''}><summary>Solving methods and extra topics (optional)</summary>
 <b>Solving methods</b><div class="bar">${show('method',c.methods).map(t=>ck('m',t.id,t.name,c.methods.includes(t.id))).join('')}</div>
 <b>Additional topics</b><div style="max-height:150px;overflow:auto">${tp.map(t=>ck('x',t.id,`${t.level}: ${t.topic}`,c.extra.includes(t.id))).join('')}</div></details></div>`}
const noCls=()=>({cat:'',methods:[],extra:[]});
const readCls=b=>({cat:b.querySelector('[data-cat]').value,methods:[...b.querySelectorAll('[data-m]:checked')].map(x=>x.dataset.m),extra:[...b.querySelectorAll('[data-x]:checked')].map(x=>x.dataset.x)});
const tagRows=(q,c)=>[...(c.cat||basic()?[{question_id:q,tag_id:c.cat||basic(),kind:'category'}]:[]),...c.methods.map(m=>({question_id:q,tag_id:m,kind:'method'}))];
async function setCls(q,c,main){const ok=r=>{if(r.error)throw r.error},x=c.extra.filter(t=>t!==main).map(t=>({question_id:q,topic_id:t}));
 ok(await sb.from('question_tags').delete().eq('question_id',q));const t=tagRows(q,c);if(t.length)ok(await sb.from('question_tags').insert(t));
 ok(await sb.from('question_extra_topics').delete().eq('question_id',q));if(x.length)ok(await sb.from('question_extra_topics').insert(x))}

/* new question cards (row i matches card i) */
const list0=list;
list=function(){list0();document.querySelectorAll('#list .qc2').forEach((el,i)=>{const c=crops[i];c.cls=c.cls||{...noCls(),cat:(byKind('category').find(t=>t.name===c.category)||{}).id||''};
 el.lastElementChild.insertAdjacentHTML('beforebegin',clsHTML(c.cls,$('#level').value,$('#subject').value,c.topic));
 const b=el.querySelector('.cls');b.onchange=()=>c.cls=readCls(b)})};
async function saveNewCls(rows){let bad=0;for(let i=0;i<rows.length;i++){const c=crops[i].cls;if(c)try{await setCls(rows[i].id,c,rows[i].topic_id)}catch(e){bad++}}
 if(bad)alert(`Questions saved, but tags failed for ${bad}. Add them under Questions.`)}

/* edit form */
const editQ0=editQ;
editQ=async function(id){await editQ0(id);const el=$('#eq-'+id),btn=el&&el.querySelector('[data-eqsave]');if(!btn||el.querySelector('.cls'))return;
 const[a,b]=await Promise.all([sb.from('question_tags').select('*').eq('question_id',id),sb.from('question_extra_topics').select('topic_id').eq('question_id',id)]);
 if(a.error||b.error)return alert('Could not load this question’s tags.');
 const t=topics.find(x=>x.id===EQ[id].q.topic_id)||{};
 btn.parentElement.insertAdjacentHTML('beforebegin',clsHTML({cat:(a.data.find(x=>x.kind==='category')||{}).tag_id||'',methods:a.data.filter(x=>x.kind==='method').map(x=>x.tag_id),extra:b.data.map(x=>x.topic_id)},t.level,t.subject,t.id))};
async function saveEditCls(id){const el=$('#eq-'+id),b=el&&el.querySelector('.cls');if(!b)return;
 await setCls(id,readCls(b),$('#e-top').value);if(el.closest('#v-qs'))setTimeout(loadQs,1500)}

/* tags screen */
async function tagScreen(){await loadTags();$('#tglist').innerHTML=['method'].map(k=>byKind(k).map(t=>`<div class="bar" data-id="${t.id}"><input value="${esc(t.name)}" aria-label="Name" style="width:200px"><input value="${esc(t.description||'')}" placeholder="Description" style="flex:1;min-width:160px"><label><input type="checkbox" ${t.active?'checked':''} style="width:auto"> Active</label><button data-a="save">Save</button><button class="ghost" data-a="del">Delete</button></div>`).join('')).join('')}
$('#tglist').onclick=async e=>{const a=e.target.dataset.a;if(!a)return;const r=e.target.parentElement,[n,d,on]=r.querySelectorAll('input'),q=sb.from('tags');
 if(a==='del'&&!confirm('Delete this tag?'))return;
 const{error}=await(a==='del'?q.delete():q.update({name:n.value.trim(),description:d.value.trim()||null,active:on.checked})).eq('id',r.dataset.id);
 if(error)return fail(error);toast('Done ✓');tagScreen()};
$('#tgadd').onclick=async()=>{const name=$('#tgname').value.trim(),kind=$('#tgkind').value;if(!name)return;
 const{error}=await sb.from('tags').insert({kind,name,sort_order:byKind(kind).length+1});if(error)return fail(error);$('#tgname').value='';toast('Added ✓');tagScreen()};

/* topic details */
let TD=[];
const tmLoad0=tmLoad;
tmLoad=async function(){await tmLoad0();const{data}=await sb.from('topics').select('*').eq('level',$('#tml').value).eq('subject',$('#tms').value).order('id');TD=data||[];
 const s=$('#tdsel'),cur=s.value;s.innerHTML=TD.map(t=>opt(t.id,t.topic,cur)).join('');tdShow()};
function tdShow(){const t=TD.find(x=>x.id===$('#tdsel').value)||{};$('#tdst').value=t.strand||'';$('#tdsub').value=t.substrand||'';$('#tdsk').value=Array.isArray(t.skills)?t.skills.join('\n'):''}
$('#tdsel').onchange=tdShow;
$('#tdsave').onclick=async()=>{const t=TD.find(x=>x.id===$('#tdsel').value);if(!t)return;const sk=$('#tdsk').value.split('\n').map(s=>s.trim()).filter(Boolean);
 const u={strand:$('#tdst').value.trim()||null,substrand:$('#tdsub').value.trim()||null};if(t.skills==null||Array.isArray(t.skills))u.skills=sk.length?sk:null;
 const{error}=await sb.from('topics').update(u).eq('id',t.id);if(error)return alert(error.message);Object.assign(t,u);toast('Saved ✓')};

/* question browser */
const F=['lv','sj','tp','cat','me','df','pp'],fv=k=>$('#f-'+k).value;
async function loadQs(){await loadTags();await mine();const out=[];for(let f=0;;f+=1000){const{data,error}=await sb.from('questions').select('id,number,prompt,qtype,difficulty,topic_id,paper_id,question_tags(tag_id),question_extra_topics(topic_id)').order('id').range(f,f+999);if(error)return alert(error.message);out.push(...data);if(data.length<1000)break}QS=out;
 const fill=(k,any,items)=>{const s=$('#f-'+k),c=s.value;s.innerHTML=opt('',any,c)+items.map(([v,l])=>opt(v,l,c)).join('')},u=a=>[...new Set(a)].map(x=>[x,x]);
 fill('lv','All levels',u(LEVELS));fill('sj','All subjects',u(topics.map(t=>t.subject)));
 fillTp();
 fill('cat','Any category',[['none','No category'],...byKind('category').map(t=>[t.id,t.name])]);fill('me','Any method',byKind('method').map(t=>[t.id,t.name]));
 fill('df','Any difficulty',[['1','Easy'],['2','Needs More Thinking'],['3','Challenging']]);fill('pp','Any paper',[['none','No paper'],...PAPERS.map(p=>[p.id,p.title])]);
 $('#bulk').innerHTML=TAGS.filter(t=>t.active).map(t=>opt(t.id,`${t.kind==='category'?'Category':'Method'}: ${t.name}`)).join('');drawQs()}
function fillTp(){const s=$('#f-tp'),c=s.value;s.innerHTML=opt('','All topics',c)+topics.filter(t=>(!fv('lv')||t.level===fv('lv'))&&(!fv('sj')||t.subject===fv('sj'))).map(t=>opt(t.id,`${t.level}: ${t.topic}`,c)).join('')}
function waitShow(){SHOW=false;$('#qlist').innerHTML='';$('#bulkbox').style.display='none';$('#qn').textContent='Choose your filters, then press Show questions.'}
function drawQs(){if(!SHOW)return waitShow();const cats=byKind('category').map(t=>t.id),r=QS.filter(q=>{const ids=q.question_tags.map(x=>x.tag_id),t=topics.find(x=>x.id===q.topic_id)||{};
  return(!fv('lv')||t.level===fv('lv'))&&(!fv('sj')||t.subject===fv('sj'))&&(!fv('tp')||q.topic_id===fv('tp')||q.question_extra_topics.some(x=>x.topic_id===fv('tp')))&&(!fv('cat')||(fv('cat')==='none'?!ids.some(i=>cats.includes(i)):ids.includes(fv('cat'))))&&(!fv('me')||ids.includes(fv('me')))&&(!fv('df')||String(q.difficulty)===fv('df'))&&(!fv('pp')||(q.paper_id||'none')===fv('pp'))});
 $('#qn').textContent=`${r.length} question(s)${r.length>100?', showing the first 100. Filter to narrow down.':''}`;
 $('#bulkbox').style.display=r.length?'':'none';
 $('#qlist').innerHTML=r.slice(0,100).map(q=>`<div class="qc2"><div class="bar"><input type="checkbox" data-q="${q.id}" style="width:auto"><span style="flex:1">Q${esc(q.number||'')} ${esc((q.prompt||'').slice(0,90))} <span class="hint">${esc(tname(q.topic_id))}${q.question_extra_topics.length?' (also: '+q.question_extra_topics.map(x=>esc(tname(x.topic_id))).join(', ')+')':''} · ${q.question_tags.map(x=>esc((TAGS.find(t=>t.id===x.tag_id)||{}).name||'')).join(', ')}</span></span><button class="ghost" data-open="${q.id}">Edit</button></div><div data-slot="${q.id}"></div></div>`).join('')}
const tname=id=>(topics.find(t=>t.id===id)||{}).topic||'';
F.forEach(k=>$('#f-'+k).onchange=()=>{if(k==='lv'||k==='sj')fillTp();waitShow()});
$('#qshow').onclick=async()=>{const b=$('#qshow');b.disabled=true;b.textContent='Loading…';SHOW=true;await loadQs();b.disabled=false;b.textContent='Show questions'};
$('#qall').onclick=()=>document.querySelectorAll('#qlist [data-q]').forEach(x=>x.checked=true);
async function bulk(add){const t=TAGS.find(x=>x.id===$('#bulk').value),ids=[...document.querySelectorAll('#qlist [data-q]:checked')].map(x=>x.dataset.q);
 if(!t||!ids.length)return alert('Tick some questions first.');if(!add&&t.kind==='category')return alert('Every question needs a category. Choose the other category and press Add to ticked.');if(!confirm(`${add?'Add':'Remove'} "${t.name}" for ${ids.length} question(s)?${add&&t.kind==='category'?' This replaces their current category.':''}`))return;
 let q=sb.from('question_tags');
 if(add&&t.kind==='method')q=q.upsert(ids.map(i=>({question_id:i,tag_id:t.id,kind:t.kind})),{onConflict:'question_id,tag_id',ignoreDuplicates:true});
 else{const d=q.delete().in('question_id',ids),r=await(add?d.eq('kind','category'):d.eq('tag_id',t.id));if(r.error)return fail(r.error);q=add?sb.from('question_tags').insert(ids.map(i=>({question_id:i,tag_id:t.id,kind:t.kind}))):null}
 if(q){const{error}=await q;if(error)return fail(error)}toast('Saved ✓');loadQs()}
$('#badd').onclick=()=>bulk(true);$('#brem').onclick=()=>bulk(false);
$('#v-qs').onclick=e=>{const d=e.target.dataset;
 if(d.open){document.querySelectorAll('[id="eq-'+d.open+'"]').forEach(x=>x.remove());const s=$(`[data-slot="${d.open}"]`);s.innerHTML=`<div id="eq-${d.open}"></div>`;editQ(d.open)}
 else if(d.eqsave)saveQ(d.eqsave);else if(d.eqx)$('#eq-'+d.eqx).innerHTML='';else if(d.eread)eRead(d.eread,e.target)};

Object.assign(VT,{qs:'Questions',tags:'Solving methods'});
const showView0=showView;
showView=function(v){showView0(v);if(v==='qs'){SHOW=false;loadQs()}if(v==='tags')tagScreen()};

/* Problem Sums prompt with a Think and Ask guide (the general AI prompt is unchanged) */
const PSUM=`You are writing ORIGINAL Problem Sums for Singapore school children ([LEVEL] [SUBJECT]). If I have not said which topic or how many questions, ask me first.

I may attach pages from a book as samples. Use them only to understand the skill, level and teaching style. Do not copy or lightly reword any sample: use a different story, different numbers and your own explanation wording.

Return ONLY valid JSON, with nothing before or after it, in exactly this format:
{"questions":[{"number":"1","category":"Problem Sums","type":"text","topic":"copy a name from the list","difficulty":"medium","text":"The full question","answer":"1/4","explanation":"Think and Ask: ...\\n\\nStep 1: ...\\nworking\\n\\nStep 2: ...\\nworking\\n\\nAnswer: ...","marks":2}]}

Rules:
- type "number": answer is a plain number without units. type "text": use for fractions and ratios, such as 3/4 or 2:5. In the question, say which unit and form to answer in (for fractions, simplest form).
- difficulty is easy, medium or hard.
- explanation is the child's guide. Think and Ask: two to four simple sentences on what is known, what is asked and which approach fits. Then numbered steps, each with one idea and its working on separate lines. End with the answer and unit. Use \\n for new lines and write fractions as 3/4.
- Use simple English and primary school methods only, no algebra unless the topic needs it.
- Solve each question again to check the answer and every step before replying.

Topic names you may use:
[TOPICS]
`;
const pb=document.createElement('button');pb.className='alt';pb.textContent='Copy prompt: Problem Sums with Guide';$('#impprompt').after(' ',pb);
pb.onclick=async()=>{const lv=$('#level').value,sj=$('#subject').value,names=topics.filter(t=>t.level===lv&&t.subject===sj).map(t=>`${t.level}: ${t.topic}`);
 const d=PROMPT.indexOf('DIAGRAMS'),txt=PSUM.replace('[LEVEL]',lv).replace('[SUBJECT]',sj).replace('[TOPICS]',()=>names.join('\n')||'(no topics yet)')+(d<0?'':'\n'+PROMPT.slice(d));
 try{await navigator.clipboard.writeText(txt);toast('Problem Sums prompt copied ✓')}catch(e){prompt('Copy this prompt:',txt)}};

/* brand name printed on test paper covers */
$('#v-topics').insertAdjacentHTML('afterbegin','<details class="box"><summary><b>Brand name</b> <span class="hint">shown on test paper covers</span></summary><input id="brand" placeholder="Your brand name" maxlength="80"><button class="alt" id="brandsave">Save brand name</button></details>');
const brandLoad=async()=>{const{data}=await sb.from('settings').select('value').eq('key','brand');if(data&&data[0])$('#brand').value=data[0].value};
const tmInit0=tmInit;tmInit=function(){brandLoad();return tmInit0.apply(this,arguments)};
$('#brandsave').onclick=async()=>{const{error}=await sb.from('settings').upsert({key:'brand',value:$('#brand').value.trim()});if(error)return alert('Could not save. Run 17-settings.sql first. '+error.message);toast('Saved ✓')};
