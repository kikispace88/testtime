/* Test Time admin: write guided solutions */
const gLines=s=>s.split('\n').map(x=>x.trim()).filter(Boolean);
const gArea=(k,label,v,rows)=>`<label>${label}<textarea data-g="${k}" rows="${rows||2}">${esc(v||'')}</textarea></label>`;
const gStep=(s={})=>`<div class="pt gstep"><b>Step</b>${gArea('prompt','What should the student work out?',s.prompt)}<label>Answer to this step (leave blank if the student checks it themselves)<input data-g="answer" value="${esc(s.answer||'')}"></label>${gArea('hints','Hints, one per line, gentlest first',(s.hints||[]).join('\n'))}${gArea('working','Working and explanation',s.working,3)}<button class="ghost" data-gdel>Remove step</button></div>`;
const gVal=(el,k)=>el.querySelector(`[data-g="${k}"]`).value.trim();
function gRead(box){return{think:gVal(box,'think')||null,given:gLines(gVal(box,'given')),asked:gVal(box,'asked')||null,final_answer:gVal(box,'final')||null,status:gVal(box,'status'),
 steps:[...box.querySelectorAll('.gstep')].map(s=>({prompt:gVal(s,'prompt'),answer:gVal(s,'answer'),hints:gLines(gVal(s,'hints')),working:gVal(s,'working')})).filter(s=>s.prompt||s.answer||s.working||s.hints.length)}}
const gCheck=g=>g.status!=='published'?'':!g.steps.length?'Add at least one step before publishing.':g.steps.some(s=>!s.prompt||!s.working)?'Every step needs a question and working before publishing.':!g.final_answer?'Add the final answer before publishing.':'';

async function openGuide(id){const slot=$(`[data-slot="${id}"]`);if(slot.querySelector('.guide')){slot.innerHTML='';return}slot.innerHTML='<p class="hint">Loading…</p>';
 const[a,b]=await Promise.all([sb.from('questions').select('*').eq('id',id).single(),sb.from('question_guides').select('*').eq('question_id',id).maybeSingle()]);
 if(a.error||b.error){slot.innerHTML='';return alert('Could not load the guide: '+(a.error||b.error).message)}
 const q=a.data,g=b.data||{},urls={},paths=['image_path','passage_image_path','explanation_image_path'].map(k=>q[k]).filter(Boolean);
 if(paths.length){const{data}=await sb.storage.from('question-images').createSignedUrls(paths,3600);(data||[]).forEach(d=>{if(d.signedUrl)urls[d.path]=d.signedUrl})}
 slot.innerHTML=`<div class="guide pt">${gdPic(urls[q.passage_image_path])}${gdSvg(q.diagram_svg)}${gdPic(urls[q.image_path])}<p>${gdText(q.prompt)}</p>
 ${gArea('think','Think and understand',g.think)}${gArea('given','Important information, one per line',(g.given||[]).join('\n'),3)}${gArea('asked','What the question is asking',g.asked)}
 <div class="gsteps">${((g.steps||[]).length?g.steps:[{}]).map(gStep).join('')}</div><button class="ghost" data-gadd>+ Add step</button>
 <label>Final answer<input data-g="final" value="${esc(g.final_answer||'')}"></label>
 <label>Status<select data-g="status"><option value="draft">Draft (only you)</option><option value="published" ${g.status==='published'?'selected':''}>Published</option></select></label>
 <div class="bar"><button class="alt" data-gsave>Save steps</button><button class="ghost" data-gprev>Preview</button></div><div class="box gprev" style="display:none"></div></div>`;
 const box=slot.firstElementChild;box.onclick=async e=>{const d=e.target.dataset;
  if('gadd' in d)box.querySelector('.gsteps').insertAdjacentHTML('beforeend',gStep());
  else if('gdel' in d){if(confirm('Remove this step?'))e.target.closest('.gstep').remove()}
  else if('gprev' in d){const p=box.querySelector('.gprev');p.style.display='';p.innerHTML=guideFull(q,gRead(box),urls)}
  else if('gsave' in d){const v=gRead(box),bad=gCheck(v);if(bad)return alert(bad);e.target.disabled=true;
   const{error}=await sb.from('question_guides').upsert({question_id:id,...v,updated_at:new Date().toISOString()});e.target.disabled=false;
   if(error)return alert('Could not save: '+error.message);toast('Saved ✓ steps');const btn=$(`[data-guide="${id}"]`);if(btn)btn.textContent=v.status==='published'?'Steps ✓':'Steps (draft)'}}}

const drawQs0=drawQs;
drawQs=function(){drawQs0();const ids=[];document.querySelectorAll('#qlist [data-open]').forEach(b=>{ids.push(b.dataset.open);b.insertAdjacentHTML('beforebegin',`<button class="ghost" data-guide="${b.dataset.open}">Interactive steps</button>`)});
 if(ids.length)sb.from('question_guides').select('question_id,status').in('question_id',ids).then(({data})=>(data||[]).forEach(r=>{const b=$(`[data-guide="${r.question_id}"]`);if(b)b.textContent=r.status==='published'?'Steps ✓':'Steps (draft)'}))};
$('#v-qs').addEventListener('click',e=>{const id=e.target.dataset.guide;if(id)openGuide(id)});
