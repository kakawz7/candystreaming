import { titles } from './catalogo-dados.js?v=3';

const $ = selector => document.querySelector(selector);
const root = document.documentElement;
const hero = $('.hero');
const sections = $('#collections');
const nav = $('nav');
const settings = $('#settings');
const search = $('#search');
const results = $('#results');
const featureSave = $('#feature-save');
const detailSave = $('#detail-save');
const titleId = new URLSearchParams(location.search).get('titulo');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const routes = { inicio: 'Início', filmes: 'Filmes', series: 'Séries', lista: 'Minha lista' };
const listKey = 'candy.local-list.v1';
const titleURL = id => 'catalogo.html?titulo=' + encodeURIComponent(id);
const watchURL = (item,season=1,episode=1) => item.kind === 'tv'
  ? '/watch/tv/' + item.id + '/' + season + '/' + episode
  : '/watch/movie/' + item.id;
const motion = () => !reducedMotion.matches && !root.classList.contains('quiet');
const imdbId = id => /^tt\d{7,10}$/.test(id);

function el(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}
function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('aria-hidden','true');
  const use = document.createElementNS(ns,'use');
  use.setAttribute('href','#' + name);
  svg.append(use);
  return svg;
}
function posterImage(img,url) {
  const fallback = '/assets/capa-indisponivel.svg';
  img.onerror = () => { img.onerror = null; img.src = fallback; };
  img.src = url?.startsWith('https://image.tmdb.org/t/p/') ? url : fallback;
}
async function query(params,signal) {
  const response = await fetch('/api/search?' + new URLSearchParams(params),{signal});
  if (!response.ok) throw Error();
  return response.json();
}
let noticeTimer;
function notify(message) {
  const notice = $('#notice');
  clearTimeout(noticeTimer);
  notice.textContent = message;
  noticeTimer = setTimeout(() => notice.textContent = '',2400);
}

// Guest data stays in this browser. Never read another account's watchlist.
function loadList() {
  try {
    const rows = JSON.parse(localStorage.getItem(listKey) || '[]');
    return new Map(rows.filter(t => imdbId(t?.id) && typeof t.name === 'string').map(t => [t.id,t]));
  } catch { return new Map(); }
}
let saved = loadList();
let current = 0;
let selected;
function saveLabel(button,item) {
  const added = saved.has(item.id);
  const label = added ? 'Remover da minha lista' : 'Adicionar à minha lista';
  button.replaceChildren(icon(added ? 'check-icon' : 'plus-icon'));
  if (button === detailSave) button.append(added ? 'Na minha lista' : 'Minha lista');
  button.setAttribute('aria-label', label);
  button.setAttribute('aria-pressed',String(added));
  button.title = label;
}
function toggle(item) {
  const {id,name,year,poster,type,kind} = item;
  const remove = saved.has(id);
  if (remove) saved.delete(id);
  else saved.set(id,{id,name,year,poster,type,kind});
  saveLabel(selected ? detailSave : featureSave,item);
  try {
    localStorage.setItem(listKey,JSON.stringify([...saved.values()]));
    notify(remove ? 'Removido da minha lista' : 'Adicionado à minha lista');
  } catch { notify('Armazenamento indisponível. A alteração só vale nesta página.'); }
}
featureSave.onclick = () => toggle(titles[current]);
detailSave.onclick = () => toggle(selected);
function syncList() {
  saved = loadList();
  if (selected) saveLabel(detailSave,selected);
  else if (!titleId) {
    saveLabel(featureSave,titles[current]);
    if (location.hash === '#lista') render();
  }
}
addEventListener('storage',event => { if (!event.key || event.key === listKey) syncList(); });
addEventListener('pageshow',event => { if (event.persisted) syncList(); });

// Each feature uses its own lettering and image crop. Previews load at a smaller size.
const slides = [];
function changeFeature(index, initial = false) {
  current = (index + titles.length) % titles.length;
  const item = titles[current];
  const {scene} = slides[current];
  if (!scene.hasAttribute('src')) {
    scene.fetchPriority = 'high';
    scene.onerror = () => {
      scene.onerror = null;
      scene.src = item.backdrop.replace('w1280','w300');
    };
    scene.src = item.backdrop;
  }
  slides.forEach(({preview},i) => preview.setAttribute('aria-pressed',String(i === current)));
  const reveal = () => {
    if (slides[current].scene !== scene) return;
    slides.forEach(slide => slide.scene.classList.toggle('active',slide.scene === scene));
  };
  if (scene.complete || initial) reveal();
  else scene.addEventListener('load', reveal, {once:true});

  const feature = $('#feature');
  feature.className = 'lettering ' + item.art;
  feature.setAttribute('aria-label', item.name);
  if (['blade','duna'].includes(item.art)) {
    const logo = new Image();
    logo.alt = item.name;
    logo.src = '/assets/' + item.art + '.svg';
    feature.replaceChildren(logo);
  } else if (item.art === 'wall') {
    feature.replaceChildren('WALL',el('span',null,'·'),el('b',null,'E'));
  } else feature.textContent = item.name;
  const rating = el('strong', 'score');
  rating.append(icon('star-icon'), item.rating.replace('.',','), el('small',null,'IMDb'));
  $('.hero .meta').replaceChildren(rating,...[item.year,item.length,item.genre].map(text => el('span',null,text)));
  $('.synopsis').textContent = item.description;
  $('#feature-play').href = watchURL(item);
  $('#feature-info').href = titleURL(item.id);
  saveLabel(featureSave,item);
  if (!initial && motion()) {
    $('#feature-content').animate([{opacity:.3,transform:'translateY(8px)'},{opacity:1,transform:'none'}],
      {duration:410,easing:'cubic-bezier(.18,.8,.22,1)'});
  }
}
function initHero() {
  titles.forEach((item,i) => {
    const scene = new Image();
    scene.alt = '';
    scene.className = 'scene ' + item.art;
    $('.scenes').append(scene);
    const preview = el('button','preview');
    preview.setAttribute('aria-label','Destacar ' + item.name);
    preview.title = item.name;
    preview.onclick = () => { if (current !== i) changeFeature(i); };
    const img = new Image();
    img.alt = '';
    img.fetchPriority = 'low';
    img.onerror = () => { img.onerror = null; img.src = item.poster; };
    img.src = item.backdrop.replace('w1280','w300');
    preview.append(img);
    $('.thumbnails').append(preview);
    slides.push({scene,preview});
  });
  changeFeature(0,true);
  $('.selector .prev').onclick = () => changeFeature(current-1);
  $('.selector .next').onclick = () => changeFeature(current+1);
  hero.onkeydown = event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    changeFeature(current + (event.key === 'ArrowRight' ? 1 : -1));
    if (event.target.closest('.preview')) slides[current].preview.focus({preventScroll:true});
  };
  let start;
  hero.addEventListener('touchstart',e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
  },{passive:true});
  hero.addEventListener('touchend',e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)*1.6) changeFeature(current + (dx<0 ? 1 : -1));
    start = null;
  },{passive:true});
}

function cardFor(item) {
  const card = el('button','card');
  card.setAttribute('aria-label','Ver detalhes de ' + item.name);
  const cover = el('span','cover');
  const img = new Image();
  img.loading = 'lazy';
  img.alt = '';
  posterImage(img,item.poster);
  cover.append(img);
  const meta = el('span','caption');
  const label = item.type || (item.kind === 'tv' ? 'Série' : 'Filme');
  meta.append([item.year,label].filter(Boolean).join('  ·  '));
  if (item.score > 0) {
    const score = el('span','score');
    score.title = 'Avaliação no TMDB';
    score.append(icon('star-icon'),item.score.toFixed(1).replace('.',','));
    meta.append(score);
  }
  card.append(cover,el('strong',null,item.name),meta);
  card.onclick = async () => {
    if (card.getAttribute('aria-busy') === 'true') return;
    card.setAttribute('aria-busy','true');
    try {
      const record = item.id ? item : await query({kind:item.kind,id:item.key});
      if (!imdbId(record.id)) throw Error();
      if (card.isConnected) location.assign(titleURL(record.id));
    } catch { notify('Não foi possível abrir esta ficha. Tente de novo.'); }
    finally { card.removeAttribute('aria-busy'); }
  };
  return card;
}
function shelf(label, items, symbol) {
  const section = el('section','shelf');
  const heading = el('div','shelf-heading');
  const title = el(symbol ? 'h2' : 'h1');
  if (symbol) title.append(icon(symbol));
  title.append(label);
  heading.append(title);
  const grid = el('div',symbol ? 'posters strip' : 'posters');
  grid.append(...items.map(cardFor));
  if (symbol) {
    const controls = el('div','rail-controls');
    for (const direction of [-1,1]) {
      const arrow = el('button','round ' + (direction < 0 ? 'prev' : 'next'));
      arrow.append(icon('chevron'));
      arrow.setAttribute('aria-label',(direction < 0 ? 'Anteriores' : 'Próximos') + ' em ' + label);
      arrow.onclick = () => grid.scrollBy({left:direction*grid.clientWidth,behavior:motion() ? 'smooth' : 'instant'});
      controls.append(arrow);
    }
    grid.onscroll = () => {
      controls.firstChild.disabled = grid.scrollLeft < 2;
      controls.lastChild.disabled = grid.scrollLeft + grid.clientWidth >= grid.scrollWidth-2;
      controls.hidden = grid.scrollWidth <= grid.clientWidth;
    };
    railObserver.observe(grid);
    heading.append(controls);
  }
  section.append(heading,grid);
  if (!items.length) {
    const empty = el('div','empty');
    const browse = el('a','primary','Explorar catálogo');
    browse.href = '#inicio';
    empty.append(icon('bookmark-icon'),el('h2',null,'Sua lista está vazia'),
      el('p',null,'Use o botão + para guardar filmes e séries neste navegador.'),browse);
    section.append(empty);
  }
  sections.append(section);
}
const railObserver = new ResizeObserver(entries => {
  for (const entry of entries) entry.target.onscroll?.();
});
function positionIndicator() {
  const active = nav.querySelector('[aria-current]');
  if (!active) return;
  nav.style.setProperty('--center', (active.offsetLeft + active.offsetWidth / 2) + 'px');
}
function updateHeader() {
  $('.topbar').classList.toggle('scrolled',scrollY > 20);
}
addEventListener('scroll',updateHeader,{passive:true});
updateHeader();

let collections;
let fallback = false;
function render() {
  if (titleId) return;
  const hash = location.hash.slice(1);
  const route = Object.hasOwn(routes,hash) ? hash : 'inicio';
  document.body.classList.toggle('catalog-view',route !== 'inicio');
  hero.hidden = route !== 'inicio';
  document.title = routes[route] + ' — Candy';
  for (const a of nav.querySelectorAll('a')) {
    if (a.hash === '#' + route) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  positionIndicator();
  railObserver.disconnect();
  sections.replaceChildren();
  if (route === 'lista') return shelf('Minha lista',[...saved.values()].reverse());
  if (!collections) {
    const loading = el('div','loading');
    loading.setAttribute('role','status');
    loading.setAttribute('aria-label','Carregando catálogo');
    for (let i=0;i<6;i++) loading.append(el('div'));
    return sections.append(loading);
  }
  const {weekly,rated,series} = collections;
  if (route === 'inicio') {
    shelf(fallback ? 'Seleção Candy' : 'Filmes em alta',weekly,'trend-icon');
    if (rated.length) shelf('Mais bem avaliados',rated,'star-icon');
    shelf('Séries em alta',series,'screen-icon');
  } else if (route === 'filmes') {
    shelf('Filmes',[...new Map([...weekly,...rated].map(item => [item.key,item])).values()]);
  } else shelf('Séries',series);
  if (fallback) {
    const retry = el('button','secondary','Recarregar catálogo');
    retry.onclick = () => { retry.disabled = true; loadCollections(); };
    sections.append(retry);
  }
}
async function loadCollections() {
  try {
    const response = await fetch('/api/colecoes');
    if (!response.ok) throw Error();
    const data = await response.json();
    if (!data.weekly?.length || !data.series?.length || !Array.isArray(data.rated)) throw Error();
    collections = data;
    fallback = false;
  } catch {
    fallback = true;
    collections = {weekly:titles.filter(t => t.kind === 'movie'),rated:[],series:titles.filter(t => t.kind === 'tv')};
  }
  if (location.hash !== '#lista') render();
}

const findBox = $('.find-box');
const findToggle = $('#find-toggle');
let searchTimer, searchRequest;
function updateSearch() {
  const q = search.value.trim();
  clearTimeout(searchTimer);
  searchRequest?.abort();
  const grid = $('#results .posters');
  const status = $('#results [role=status]');
  grid.replaceChildren();
  results.hidden = q.length < 2;
  document.body.classList.toggle('searching',!results.hidden);
  if (results.hidden) return;
  window.scrollTo(0,0);
  status.textContent = 'Pesquisando…';
  searchTimer = setTimeout(async () => {
    const controller = new AbortController();
    searchRequest = controller;
    try {
      const rows = await query({q},controller.signal);
      if (controller.signal.aborted) return;
      status.textContent = rows.length ? '' : 'Nenhum título encontrado.';
      grid.append(...rows.map(cardFor));
    } catch {
      if (!controller.signal.aborted) status.textContent = 'Busca indisponível. Tente novamente.';
    }
  },260);
}
function setFindOpen(open) {
  findBox.classList.toggle('open',open);
  findToggle.setAttribute('aria-expanded', String(open));
  search.disabled = !open;
  if (open) search.focus({preventScroll:true});
  else { search.value = ''; updateSearch(); }
}
search.oninput = updateSearch;
findToggle.onclick = () => setFindOpen(search.disabled);
findBox.onkeydown = event => {
  if (event.key === 'Escape') { event.preventDefault(); setFindOpen(false); findToggle.focus(); }
};
findBox.onfocusout = event => {
  if (!findBox.contains(event.relatedTarget) && !search.value) setFindOpen(false);
};
document.querySelectorAll('header a').forEach(link => link.onclick = () => {
  setFindOpen(false);
  window.scrollTo({top:0,behavior:motion() ? 'smooth' : 'instant'});
});
addEventListener('hashchange', () => { setFindOpen(false); render(); window.scrollTo(0,0); });
new ResizeObserver(positionIndicator).observe(nav);

const quiet = $('#quiet');
const summaries = $('#summary-toggle');
try {
  quiet.checked = localStorage.getItem('candy.quiet') === 'true';
  summaries.checked = localStorage.getItem('candy.summaries') !== 'false';
} catch { summaries.checked = true; }
function applySettings() {
  root.classList.toggle('quiet', quiet.checked);
  $('.synopsis').hidden = !summaries.checked;
}
applySettings();
settings.onchange = () => {
  applySettings();
  try {
    localStorage.setItem('candy.quiet', String(quiet.checked));
    localStorage.setItem('candy.summaries', String(summaries.checked));
  } catch {}
};
const confirmDelete = $('#confirm-delete');
const deleteButton = $('#delete-profile');
$('.settings-trigger').onclick = () => settings.showModal();
$('#settings .close').onclick = () => settings.close();
settings.onclose = () => { confirmDelete.hidden = true; deleteButton.hidden = false; };
deleteButton.onclick = () => {
  deleteButton.hidden = true;
  confirmDelete.hidden = false;
  $('#cancel-delete').focus();
};
$('#cancel-delete').onclick = () => {
  confirmDelete.hidden = true;
  deleteButton.hidden = false;
  deleteButton.focus();
};
$('#erase').onclick = () => {
  try {
    for (const key of ['candy.quiet', 'candy.summaries']) localStorage.removeItem(key);
  } catch {}
  quiet.checked = false;
  summaries.checked = true;
  applySettings();
  settings.close();
};

const episodes = $('#episode-fields');
let mediaRequest;
async function prepareMedia(item) {
  mediaRequest?.abort();
  const controller = new AbortController();
  mediaRequest = controller;
  const watch = $('#watch'), rating = $('#rating');
  watch.hidden = true;
  const [season,episode] = episodes.querySelectorAll('input');
  if (!season.checkValidity() || !episode.checkValidity()) {
    rating.textContent = 'Confira os números da temporada e do episódio.';
    return;
  }
  rating.textContent = 'Carregando informações…';
  try {
    const params = new URLSearchParams({id:item.id,type:item.kind,season:season.value,episode:episode.value});
    const response = await fetch('/api/media?'+params,{signal:controller.signal});
    if (!response.ok) throw Error();
    const media = await response.json();
    if (controller.signal.aborted) return;
    if (media.backdrop) document.body.style.setProperty('--scene','url('+media.backdrop+')');
    if (media.description) $('#detail-copy').textContent = media.description;
    watch.hidden = !(media.video || media.player);
    watch.href = watchURL(item,season.value,episode.value);
    rating.textContent = [media.rating && '★  ' + media.rating.replace('.',',') + '  IMDb',watch.hidden && 'Reprodução indisponível'].filter(Boolean).join('  ·  ');
  } catch { if (!controller.signal.aborted) rating.textContent = 'Não foi possível carregar o player.'; }
}
async function openDetails() {
  if (!imdbId(titleId)) return location.replace('catalogo.html');
  for (const a of document.querySelectorAll('header a')) a.href = 'catalogo.html' + a.hash;
  if (document.referrer && new URL(document.referrer).origin === location.origin &&
      new URL(document.referrer).pathname === '/catalogo.html' && history.length > 1) {
    $('.back').onclick = event => { event.preventDefault(); history.back(); };
  }
  try {
    selected = titles.find(t => t.id === titleId);
    if (!selected) {
      const [match] = await query({id:titleId});
      if (!match) throw Error();
      selected = {...match,id:titleId};
    }
    document.title = selected.name + ' — Candy';
    if (selected.backdrop) document.body.style.setProperty('--scene','url('+selected.backdrop+')');
    posterImage($('#detail-art'),selected.poster);
    $('#detail-title').textContent = selected.name;
    $('#detail-copy').textContent = selected.description;
    $('#detail-meta').textContent = [selected.type,selected.year,selected.genre].filter(Boolean).join('  ·  ');
    $('#imdb-link').href = 'https://www.imdb.com/title/' + selected.id + '/';
    episodes.hidden = selected.kind !== 'tv';
    episodes.oninput = () => { $('#watch').hidden = true; mediaRequest?.abort(); };
    episodes.onchange = () => prepareMedia(selected);
    saveLabel(detailSave,selected);
    $('#details').hidden = false;
    $('.detail-loading').hidden = true;
    prepareMedia(selected);
  } catch {
    const back = el('a','secondary','Voltar ao catálogo');
    back.href = 'catalogo.html';
    $('.detail-loading').replaceChildren('Não foi possível abrir esta ficha. ', back);
  }
}
if (titleId !== null) openDetails();
else {
  initHero();
  render();
  loadCollections();
}
