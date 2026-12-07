import {client} from '/auth.js';
const status=document.querySelector('#status');
const screen=document.querySelector('#screen');
const match=location.pathname.match(/^\/watch\/(movie|tv)\/(tt\d{7,10})(?:\/(\d{1,4})\/(\d{1,4}))?\/?$/);
let generation=0;
async function start(){
  const current=++generation;
  screen.replaceChildren();
  try{
    if(!match)throw Error('Endereço de reprodução inválido.');
    const [,type,id,season='1',episode='1']=match;
    const {data:{user}}=await client.auth.getUser();
    if(!user){location.replace('/login.html');return;}
    document.querySelector('#back').href='/catalogo.html?titulo='+id;
    status.textContent='Carregando player…';
    const response=await fetch('/api/media?'+new URLSearchParams({type,id,season,episode}));
    if(!response.ok)throw Error('Falha ao consultar o player.');
    const media=await response.json();
    if(current!==generation)return;
    if(!media.player)throw Error('O provedor não disponibilizou um player para este título.');
    const title=media.name||'Assistir';
    document.querySelector('h1').textContent=title;
    document.title=title+' — Candy';
    status.textContent=type==='tv'?'Temporada '+season+' · Episódio '+episode:'';
    const frame=document.createElement('iframe');
    frame.title='Player de '+title; frame.allowFullscreen=true; frame.referrerPolicy='strict-origin';
    frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation allow-popups');
    frame.src=media.player;screen.replaceChildren(frame);
  }catch(error){if(current===generation)status.textContent=error.message;}
}
client.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT') location.replace('/login.html');});
document.querySelector('#retry').onclick=start;
start();