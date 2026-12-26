/* Test Time: left menu for the student screens (top bar on phones) */
const NAV=[['home','🏠 Home',()=>home()],['sub','📘 Change subject',()=>subjectScreen()],['pr','🎯 Practise',()=>practiceScreen()],['gs','🧩 Guided Problem Solving',()=>gsList()],['tp','📝 Practice paper',()=>testScreen()],['pp','📚 Past papers',()=>{S.pq='';papersScreen()}],['pg','📈 My progress',()=>progress()],['kid','👧 Switch child',()=>kidsScreen()],['out','🚪 Log out',()=>out()]];
document.head.insertAdjacentHTML('beforeend',`<style>#side{display:none;box-sizing:border-box;border-color:var(--ink)}body.hasnav #side{display:flex;gap:6px}
#side button{font:inherit;cursor:pointer;background:transparent;color:var(--ink);text-align:left;border:2px solid transparent;border-radius:10px;padding:10px 12px}
#side button.on{background:var(--sun);color:#1d2b53;border-color:#1d2b53}
body.hasnav #pp,body.hasnav #pr,body.hasnav #gsb,body.hasnav #pg,body.hasnav button.mini[onclick="kidsScreen()"],body.hasnav button.mini[onclick="out()"]{display:none!important}
@media(min-width:761px){#side{position:fixed;top:0;bottom:0;left:0;width:230px;flex-direction:column;padding:16px 10px;border-right:3px solid var(--ink);overflow:auto}body.hasnav{padding-left:230px}}
@media(max-width:760px){#side{flex-wrap:wrap;padding:max(8px,env(safe-area-inset-top)) 8px 8px;border-bottom:3px solid var(--ink)}#side button{font-size:.85rem;padding:7px 9px}}
@media print{body.hasnav #side{display:none}body.hasnav{padding-left:0}}</style>`);
app.insertAdjacentHTML('beforebegin',`<nav id="side" aria-label="Menu">${NAV.map(([k,l])=>`<button data-k="${k}">${l}</button>`).join('')}</nav>`);
let navAt='home',hasPapers=false;
/* Past papers shows only if this account can open at least one (the database decides) */
async function checkPapers(){const{data}=await sb.from('papers').select('id').limit(1);hasPapers=!!(data&&data.length);navSync()}
function navSync(){const h=app.textContent,quiz=app.querySelector('[aria-label="Quit"]'),show=!!S.kid&&!quiz&&!app.querySelector('#em')&&!h.includes('Who is practising?')&&!app.querySelector('#subs');
 document.body.classList.toggle('hasnav',show);if(app.querySelector('#hs'))navAt='home';
 document.querySelectorAll('#side button').forEach(b=>{b.classList.toggle('on',b.dataset.k===navAt);if(b.dataset.k==='gs')b.style.display=S.sub==='Maths'?'':'none';if(b.dataset.k==='pp')b.style.display=hasPapers?'':'none';if(b.dataset.k==='tp')b.style.display=S.sub==='Maths'?'':'none'})}
document.querySelectorAll('#side button').forEach(b=>b.onclick=()=>{const k=b.dataset.k;navAt=k;NAV.find(n=>n[0]===k)[2]();navSync()});
new MutationObserver(navSync).observe(app,{childList:true,subtree:true});

/* child, then subject, then practice selection */
function subjectScreen(){hasPapers=false;checkPapers();const k=S.kid,lv=k.level||'P1',subs=[...new Set(TOP.filter(t=>t.level===lv).map(t=>t.subject))];if(!subs.length)subs.push('Maths');
 app.innerHTML=`<header class="hero" id="subs"><div class="big">${esc(k.avatar||'🙂')}</div><h1>Hi ${esc(k.name)}!</h1><p>${esc(lv)} · What would you like to practise?</p></header>
 ${subs.sort().map(s=>`<button class="card" data-sub="${esc(s)}"><b>${esc(s)}</b></button>`).join('')}
 <button class="mini" onclick="kidsScreen()">Switch child</button><button class="mini" onclick="out()">Log out</button>`;
 app.querySelectorAll('[data-sub]').forEach(b=>b.onclick=()=>{S.sub=b.dataset.sub;navAt='pr';practiceScreen()})}
