import {client} from '/auth.js';
const status=document.querySelector('#status');
const screen=document.querySelector('#screen');
const match=location.pathname.match(/^\/watch\/(movie|tv)\/(tt\d{7,10})(?:\/(\d{1,4})\/(\d{1,4}))?\/?$/);
const trailerButton=document.querySelector('#trailer');
let generation=0;
async function start(){
  const current=++generation;
  screen.replaceChildren();
  trailerButton.hidden=true;
  try{
    if(!match)throw Error('Endereço de reprodução inválido.');
    const [,type,id,season='1',episode='1']=match;
    const {data:{user}}=await client.auth.getUser();
    if(!user){location.replace('/login.html');return;}
    document.querySelector('#back').href='/catalogo.html?titulo='+id;
    status.textContent='Carregando player…';
    const response=await fetch('/api/media?'+new URLSearchParams({type,id,season,episode,trailer:'1'}));
    if(!response.ok)throw Error('Falha ao consultar o player.');
    const media=await response.json();
    if(current!==generation)return;

    const title=media.name||'Assistir';
    document.querySelector('h1').textContent=title;
    document.title=title+' — Candy';
    if(media.backdrop)document.body.style.setProperty('--scene','url('+media.backdrop+')');
    document.querySelector('#meta').textContent=[type==='tv'?'Temporada '+season+' · Episódio '+episode:'Filme',media.rating?'IMDb '+media.rating+'/10':''].filter(Boolean).join('  ·  ');
    if(type==='tv'){
      document.querySelector('#episodes').hidden=false;
      document.querySelector('#s').value=season;
      document.querySelector('#e').value=episode;
    }
    if(/^[\w-]{11}$/.test(media.trailer||'')){
      trailerButton.hidden=false;
      trailerButton.onclick=()=>{
        const preview=document.createElement('iframe');
        preview.title='Trailer de '+title;
        preview.referrerPolicy='strict-origin-when-cross-origin';
        preview.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
        preview.allowFullscreen=true;
        preview.src='https://www.youtube-nocookie.com/embed/'+media.trailer;
        screen.replaceChildren(preview);
        status.textContent='';
      };
    }
    if(media.video){
      const video=document.createElement('video');
      video.controls=true;
      video.playsInline=true;
      video.preload='metadata';
      video.setAttribute('aria-label','Vídeo de '+title);
      if(media.backdrop)video.poster=media.backdrop;
      video.addEventListener('error',()=>{
        if(current===generation&&video.isConnected)status.textContent='O arquivo de vídeo está indisponível. Tente recarregar o player.';
      });
      video.src=media.video;
      screen.replaceChildren(video);
      status.textContent='';
      return;
    }
    if(!media.player)throw Error('O provedor não disponibilizou um player para este título.');
    const playerUrl = new URL(media.player);
    if (playerUrl.protocol !== 'https:' || playerUrl.origin === location.origin) {
      throw Error('O endereço do player é inválido.');
    }
    status.textContent='';
    const frame=document.createElement('iframe');
    frame.title='Player de '+title; frame.allowFullscreen=true; frame.referrerPolicy='strict-origin';
    frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation allow-popups');
    frame.src=playerUrl.href;screen.replaceChildren(frame);
  }catch(error){if(current===generation)status.textContent=error.message;}
}
client.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT') location.replace('/login.html');});
document.querySelector('#retry').onclick=start;
start();
const theater=document.querySelector('#theater'),full=document.querySelector('#full');
full.hidden=!document.fullscreenEnabled;
full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await theater.requestFullscreen();}catch{full.hidden=true;}};
document.querySelector('#episodes').onsubmit=event=>{
  event.preventDefault();
  location.assign('/watch/tv/'+match[2]+'/'+document.querySelector('#s').value+'/'+document.querySelector('#e').value);
};