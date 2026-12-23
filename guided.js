/* Test Time: full worked solution view (shared by admin preview and, next, the student app) */
function gdText(s){return String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/\n/g,'<br>')}
function gdPic(src){return src?`<img class="qimg pimg" alt="" src="${src}">`:''}
function gdSvg(s){return s?gdPic('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s)):''}
function guideFull(q,g,urls){const sec=(h,b)=>b?`<h3>${h}</h3>${b}`:'',p=s=>s?`<p>${gdText(s)}</p>`:'';
 return sec('The question',(/^Question \S+$/.test(q.prompt||'')?'':p(q.prompt))+gdPic(urls[q.passage_image_path])+gdSvg(q.diagram_svg)+gdPic(urls[q.image_path])+(q.options?'<ol>'+q.options.map(o=>`<li>${gdText(o)}</li>`).join('')+'</ol>':''))
  +sec('Think and understand',p(g.think))
  +sec('Important information',(g.given||[]).length?'<ul>'+g.given.map(x=>`<li>${gdText(x)}</li>`).join('')+'</ul>':'')
  +sec('What the question is asking',p(g.asked))
  +sec('Step-by-step solution',(g.steps||[]).map((s,i)=>`<p><b>Step ${i+1}: ${gdText(s.prompt)}</b><br>${gdText(s.working)}</p>`).join('')+gdSvg(q.explanation_svg)+gdPic(urls[q.explanation_image_path]))
  +sec('Final answer',p(g.final_answer))}
