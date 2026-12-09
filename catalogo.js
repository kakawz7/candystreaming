import {client} from './auth.js';
const {data:{user}}=await client.auth.getUser();
if(!user){location.replace('login.html');throw new Error('Sessão necessária');}
client.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'||(session&&session.user.id!==user.id))location.replace('login.html');});
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
document.documentElement.classList.add('authenticated');
import { titles } from './catalogo-dados.js?v=2';

const sections = document.querySelector('#collections');
const hero = document.querySelector('.hero');
const featureSave = document.querySelector('#feature-save');
const dialog = document.querySelector('#details');
const detailSave = document.querySelector('#detail-save');
const routes = { inicio: 'Início', filmes: 'Filmes', series: 'Séries', lista: 'Minha lista' };
let selected;
const initial=await client.from('watchlist').select('title_id').eq('user_id',user.id);
const saved=new Set((initial.data||[]).map(row=>row.title_id));
if(initial.error) alert('Não foi possível carregar Minha lista. Atualize para tentar novamente.');

function saveLabel(button, item) {
  const added = saved.has(item.id);
  button.textContent = added ? '✓  Na minha lista' : '+  Minha lista';
  button.setAttribute('aria-pressed', String(added));
}
async function toggle(item) {
  if(featureSave.disabled) return;
  featureSave.disabled=detailSave.disabled=true;
  try {
    const remove=saved.has(item.id);
    const table=client.from('watchlist');
    const {error}=remove?await table.delete().eq('user_id',user.id).eq('title_id',item.id):await table.insert({user_id:user.id,title_id:item.id});
    if(error){alert('Não foi possível atualizar Minha lista.');return;}
    if(remove)saved.delete(item.id);else saved.add(item.id);
  } finally {featureSave.disabled=detailSave.disabled=false;}
  saveLabel(featureSave, titles[0]);
  if (dialog.open) saveLabel(detailSave, item);
}
let releaseGlass;
async function showGlass() {
  if (!navigator.gpu || document.documentElement.classList.contains('quiet') ||
      matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try {
    const { mountGlass } = await import('./assets/candy-glass.mjs');
    if (dialog.open && !releaseGlass) {
      releaseGlass = mountGlass(dialog.querySelector('#glass-surface'));
    }
  } catch {
    // The static title panel also works without the GPU renderer.
  }
}
dialog.addEventListener('close', () => {
  releaseGlass?.();
  releaseGlass = undefined;
});

function details(item) {
  const url=new URL('catalogo.html',location.href);
  url.searchParams.set('titulo',item.id);
  location.assign(url);
}
function showTitle(item) {
  document.body.classList.add('title-page');
  if(item.backdrop)document.body.style.setProperty('--scene','url('+item.backdrop+')');
  document.title=item.name+' — Candy';
  document.querySelector('#imdb-link').href='https://www.imdb.com/title/'+item.id+'/';
  selected = item;
  posterImage(dialog.querySelector('#detail-art'),item.poster);
  dialog.querySelector('#detail-meta').textContent = [item.type, item.year, item.genre].join('  ·  ');
  dialog.querySelector('#detail-title').textContent = item.name;
  dialog.querySelector('#detail-copy').textContent = item.description;
  saveLabel(detailSave, item);
  dialog.show();
  showGlass();
  prepareMedia(item);
}
dialog.setAttribute('aria-labelledby','detail-title');
dialog.querySelector('.close').onclick = () => { if(document.referrer.startsWith(location.origin+'/catalogo.html') && history.length>1)history.back();else location.assign('catalogo.html'); };
dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
dialog.addEventListener('close', () => {
  if (location.hash === '#lista') {
    const touched = selected.id;
    render();
    const focusTarget = sections.querySelector('[data-id="'+touched+'"]') || sections.querySelector('button, a');
    focusTarget?.focus();
  }
});
detailSave.onclick = () => toggle(selected);
featureSave.onclick = () => toggle(titles[0]);

function posterImage(img,url){
  img.onerror=()=>{img.onerror=null;img.src='assets/capa-indisponivel.svg';};
  img.src=url||'assets/capa-indisponivel.svg';
}
let collectionMessage='Carregando catálogo…';
let collectionsData;
function shelf(label, items, route, home) {
  const section = document.createElement('section');
  section.className = 'shelf';
  const heading = document.createElement('div');
  heading.className = 'shelf-heading';
  const title = document.createElement(home ? 'h2' : 'h1');
  title.textContent = label;
  heading.append(title);
  const ranked=items.some(item=>item.key&&!item.id);
  if(ranked && home){
    section.classList.add('discovery');
    const controls=document.createElement('div');controls.className='rail-controls';
    for(const [direction,text] of [[-1,'‹'],[1,'›']]){
      const arrow=document.createElement('button');arrow.type='button';arrow.textContent=text;
      arrow.setAttribute('aria-label',(direction<0?'Anteriores':'Próximos')+' em '+label);
      arrow.onclick=()=>grid.scrollBy({left:direction*grid.clientWidth*.85,behavior:document.documentElement.classList.contains('quiet')||matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
      controls.append(arrow);
    }
    heading.append(controls);
  }else if (home) {
    const link = document.createElement('a');
    link.href = '#' + route;
    link.textContent = 'Ver ' + label.toLowerCase();
    heading.append(link);
  }
  section.append(heading);
  const grid = document.createElement('div');
  grid.className = home ? 'posters strip' : 'posters';
  for (const item of items) {
    const card = document.createElement('button');
    card.className = 'card';
    card.dataset.id = item.id;
    card.setAttribute('aria-label','Ver detalhes de ' + item.name);
    const img = new Image();
    img.loading = 'lazy';
    posterImage(img,item.poster);
    img.alt = '';
    const name = document.createElement('strong');
    name.textContent = item.name;
    const meta = document.createElement('span');
    meta.textContent = ranked ? [item.year,item.score?'★ '+item.score.toFixed(1).replace('.',',')+' TMDB':''].filter(Boolean).join('   ·   ') : item.year + ' · ' + item.genre;
    card.append(img, name, meta);
    card.onclick = async () => {
      if(!ranked)return details(item);
      card.disabled=true;
      try{
        const {id}=await query({kind:item.kind,id:item.key});
        if(!id)throw Error();
        details({...item,id});
      }catch{meta.textContent='Ficha indisponível. Tente novamente.';}
      finally{card.disabled=false;}
    };
    grid.append(card);
  }
  section.append(grid);
  if (!items.length) {
    const empty = document.createElement('p');
    empty.textContent = 'Os títulos que você salvar aparecem aqui.';
    const browse = document.createElement('a');
    browse.href = '#inicio';
    browse.textContent = 'Explorar catálogo';
    section.append(empty, browse);
  }
  sections.append(section);
  for (const card of grid.children) reveal.observe(card);
}
const nav = document.querySelector('nav');
const reveal = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('arrived');
    reveal.unobserve(entry.target);
  }
}, {threshold:0.08});
function positionBubble() {
  const active = nav.querySelector('[aria-current]');
  if (!active) return;
  nav.style.setProperty('--bubble-x', active.offsetLeft + 'px');
  nav.style.setProperty('--bubble-width', active.offsetWidth + 'px');
}
function render() {
  const hash = location.hash.slice(1);
  const route = Object.hasOwn(routes, hash) ? hash : 'inicio';
  const home = route === 'inicio';
  hero.hidden = !home;
  document.body.classList.toggle('catalog-view', !home);
  document.title = routes[route] + ' — Candy';
  for (const a of document.querySelectorAll('nav a')) {
    if (a.hash === '#' + route) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  saveLabel(featureSave, titles[0]);
  positionBubble();
  reveal.disconnect();
  sections.replaceChildren();
  if(home && collectionsData){
    shelf('Filmes em alta na semana',collectionsData.weekly,null,true);
    shelf('Mais bem avaliados',collectionsData.rated,null,true);
  }
  if(collectionsData && route==='filmes')shelf('Filmes',Array.from(new Map([...collectionsData.weekly,...collectionsData.rated].map(t=>[t.key,t])).values()),'filmes',false);
  if(collectionsData && (home||route==='series'))shelf('Séries',collectionsData.series,'series',home);
  if(!collectionsData && route!=='lista')sections.textContent=collectionMessage;
  if (route === 'lista') shelf('Minha lista', titles.filter(t => saved.has(t.id)), 'lista', false);
}
addEventListener('hashchange', () => { if (dialog.open) dialog.close(); render(); window.scrollTo(0,0); });
render();
new ResizeObserver(positionBubble).observe(nav);
document.fonts.ready.then(positionBubble);
document.querySelector('#feature-info').onclick = () => details(titles[0]);

// Ease discrete wheel steps. Fine trackpad deltas and touch keep native scrolling.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let scrollFrame = 0;
let scrollTarget = 0;
let lastFrame = 0;
let scrollPosition = 0;
function stopWheel() {
  cancelAnimationFrame(scrollFrame);
  scrollFrame = 0;
}
function advanceWheel(now) {
  const elapsed = Math.min(now - lastFrame, 48);
  lastFrame = now;
  scrollPosition += (scrollTarget - scrollPosition) * (1 - Math.exp(-elapsed / 92));
  const done = Math.abs(scrollTarget - scrollPosition) < 0.8;
  window.scrollTo({top: done ? scrollTarget : scrollPosition, behavior:'instant'});
  scrollFrame = done ? 0 : requestAnimationFrame(advanceWheel);
}
window.addEventListener('wheel', event => {
  const stepped = event.deltaMode === 1 || (event.deltaMode === 0 && Number.isInteger(event.deltaY) && Math.abs(event.deltaY) >= 90);
  if (!stepped || event.ctrlKey || event.shiftKey || event.deltaX || dialog.open || settings.open || document.documentElement.classList.contains('quiet') || reducedMotion.matches || !event.cancelable || event.defaultPrevented) {
    stopWheel();
    return;
  }
  const limit = document.documentElement.scrollHeight - innerHeight;
  const distance = event.deltaY * (event.deltaMode === 1 ? 16 : 1);
  const origin = scrollFrame ? scrollTarget : scrollY;
  const next = Math.max(0, Math.min(limit, origin + distance));
  if (next === origin && !scrollFrame) return;
  event.preventDefault();
  scrollTarget = next;
  if (scrollFrame) return;
  scrollPosition = scrollY;
  lastFrame = performance.now();
  scrollFrame = requestAnimationFrame(advanceWheel);
}, {passive:false});
for (const event of ['pointerdown','keydown','hashchange']) window.addEventListener(event, stopWheel);
reducedMotion.addEventListener('change', stopWheel);

document.querySelector('.exit-preview').addEventListener('click', async event => {
  event.preventDefault();
  const {error}=await client.auth.signOut({scope:'local'});
  if(error){alert('Não foi possível sair. Tente novamente.');return;}
  location.replace('login.html');
});

const settings = document.querySelector('#settings');
const quiet = document.querySelector('#quiet');
const summaries = document.querySelector('#summary-toggle');
try {
  quiet.checked = localStorage.getItem('candy.quiet') === 'true';
  summaries.checked = localStorage.getItem('candy.summaries') !== 'false';
} catch { summaries.checked = true; }
function applySettings() {
  document.documentElement.classList.toggle('quiet', quiet.checked);
  document.querySelector('.synopsis').hidden = !summaries.checked;
  stopWheel();
}
applySettings();
settings.onchange = () => {
  applySettings();
  try {
    localStorage.setItem('candy.quiet', String(quiet.checked));
    localStorage.setItem('candy.summaries', String(summaries.checked));
  } catch {}
};
const confirmDelete = document.querySelector('#confirm-delete');
const deleteButton = document.querySelector('#delete-profile');
document.querySelector('.settings-trigger').onclick = () => settings.showModal();
settings.querySelector('.close').onclick = () => settings.close();
settings.onclose = () => { confirmDelete.hidden = true; deleteButton.hidden = false; };
deleteButton.onclick = () => {
  deleteButton.hidden = true;
  confirmDelete.hidden = false;
  document.querySelector('#cancel-delete').focus();
};
document.querySelector('#cancel-delete').onclick = () => {
  confirmDelete.hidden = true;
  deleteButton.hidden = false;
  deleteButton.focus();
};
document.querySelector('#erase').onclick = () => {
  for (const key of ['candy.quiet', 'candy.summaries']) localStorage.removeItem(key);
  location.reload();
};

const watch=document.querySelector('#watch'), player=document.querySelector('#player');
const episodes=document.querySelector('#episode-fields'), rating=document.querySelector('#rating');
let mediaRequest=0;
async function prepareMedia(item){
  const request=++mediaRequest;
  player.replaceChildren(); watch.hidden=true; rating.textContent='';
  const series=item.type==='Série';
  episodes.hidden=!series;
  const [season,episode]=episodes.querySelectorAll('input');
  if(!season.checkValidity()||!episode.checkValidity())return;
  try {
    const params=new URLSearchParams({id:item.id,type:series?'tv':'movie',season:season.value||'1',episode:episode.value||'1'});
    const response=await fetch('/api/media?'+params);
    if(!response.ok)throw Error();
    const media=await response.json();
    if(request!==mediaRequest||!dialog.open)return;
    if(media.backdrop)document.body.style.setProperty('--scene','url('+media.backdrop+')');
    if(media.description)document.querySelector('#detail-copy').textContent=media.description;
    if(media.rating)rating.textContent='IMDb · '+media.rating+'/10';
    watch.hidden=!(media.video||media.player);
    if(!(media.video||media.player))rating.textContent+=' · Reprodução indisponível';
    watch.onclick=()=>{
      const route='/watch/'+(series?'tv':'movie')+'/'+item.id;
      location.assign(series?route+'/'+params.get('season')+'/'+params.get('episode'):route);
    };
  }catch{if(request===mediaRequest)rating.textContent='Não foi possível carregar o player.';}
}
episodes.onchange=()=>prepareMedia(selected);
dialog.addEventListener('close',()=>{mediaRequest++;player.replaceChildren();for(const field of episodes.querySelectorAll('input'))field.value='1';});

const search=document.querySelector('#search'),results=document.querySelector('#results');
const grid=results.querySelector('.posters'),status=results.querySelector('[role=status]');
let timer,revision=0;
async function query(params){
  const response=await fetch('/api/search?'+new URLSearchParams(params));
  if(!response.ok)throw Error();
  return response.json();
}
function updateSearch(){
  const current=++revision,q=search.value.trim();
  clearTimeout(timer);grid.replaceChildren();results.hidden=q.length<2;
  document.body.classList.toggle('searching',!results.hidden);
  if(results.hidden)return;
  status.textContent='Pesquisando…';
  timer=setTimeout(async()=>{
    try{
      const rows=await query({q});
      if(current!==revision)return;
      status.textContent=rows.length?'':'Nenhum título encontrado.';
      for(const item of rows){
        const card=document.createElement('button');card.className='card';
        const img=new Image();img.alt='';posterImage(img,item.poster);
        const name=document.createElement('strong');name.textContent=item.name;
        const meta=document.createElement('span');meta.textContent=[item.type,item.year].filter(Boolean).join(' · ');
        card.append(img,name,meta);grid.append(card);
        card.onclick=async()=>{
          card.disabled=true;
          try{
            const {id}=await query({kind:item.kind,id:item.key});
            if(current!==revision)return;
            if(!id){status.textContent='Este título ainda não tem ficha de reprodução.';return;}
            item.id=id;
            if(!titles.some(t=>t.id===id))titles.push(item);
            details(item);
          }catch{status.textContent='Não foi possível abrir a ficha.';}finally{card.disabled=false;}
        };
      }
    }catch{if(current===revision)status.textContent='Busca indisponível. Tente novamente.';}
  },260);
}
search.oninput=updateSearch;
document.querySelector('nav').addEventListener('click',()=>{search.value='';updateSearch();});
async function restoreSaved(){
  const missing=[...saved].filter(id=>!titles.some(t=>t.id===id));
  for(let i=0;i<missing.length;i+=4){
    await Promise.allSettled(missing.slice(i,i+4).map(async id=>{
      const [item]=await query({id});
      if(item&&!titles.some(t=>t.id===id))titles.push({...item,id});
    }));
  }
  if(missing.length&&location.hash==='#lista')render();
}
restoreSaved();
const titleId=new URLSearchParams(location.search).get('titulo');
if(titleId){
  let item=titles.find(row=>row.id===titleId);
  try{
    if(!item && /^tt\d{7,10}$/.test(titleId)){
      const [match]=await query({id:titleId});
      if(match)item={...match,id:titleId};
    }
    if(item)showTitle(item);
    else location.replace('catalogo.html');
  }catch{location.replace('catalogo.html');}
}
if(titleId && selected){for(const a of document.querySelectorAll('header a[href^="#"]'))a.href='catalogo.html'+a.hash;}
if(!titleId){
  fetch('/api/colecoes').then(response=>response.ok?response.json():null).then(data=>{
    if(!data?.series?.length)throw Error();
    collectionsData=data;
    render();
  }).catch(()=>{collectionMessage='Não foi possível carregar o catálogo agora.';render();});
}
const findBox=document.querySelector('.find-box');
const findToggle=document.querySelector('#find-toggle');
function setFindOpen(open){
  findBox.classList.toggle('open',open);
  findToggle.setAttribute('aria-expanded',String(open));
  search.disabled=!open;
  if(open)search.focus({preventScroll:true});
  else {search.value='';updateSearch();}
}
findToggle.onclick=()=>setFindOpen(search.disabled);
findBox.addEventListener('keydown',event=>{
  if(event.key==='Escape'){event.preventDefault();setFindOpen(false);findToggle.focus();}
});
findBox.addEventListener('focusout',event=>{
  if(!findBox.contains(event.relatedTarget)&&!search.value)setFindOpen(false);
});
