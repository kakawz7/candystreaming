import {client,loginUrl} from './auth.js';
async function loadPosters(){
  const response=await fetch('/api/colecoes');
  if(!response.ok)return;
  const {weekly=[],series=[],rated=[]}=await response.json();
  const seen=new Set(),wall=document.querySelector('#posters');
  const items=weekly.flatMap((item,i)=>[item,series[i]]).concat(series,rated);
  for(const item of items){
    if(!item?.poster||seen.has(item.poster))continue;
    seen.add(item.poster);
    const tile=document.createElement('div');tile.className='poster';
    const image=new Image();image.alt='';image.decoding='async';
    image.onerror=()=>{tile.textContent=item.name;};
    image.src=item.poster;tile.append(image);wall.append(tile);
    if(seen.size===24)break;
  }
}
loadPosters().catch(()=>{});
const feedback = document.querySelector('#feedback');
const password = document.querySelector('#password');
const show = document.querySelector('#show');
show.onclick = () => {
  const visible = password.type === 'password';
  password.type = visible ? 'text' : 'password';
  show.setAttribute('aria-label', visible ? 'Ocultar senha' : 'Mostrar senha');
  show.setAttribute('aria-pressed', String(visible));
};

const form=document.querySelector('#loginForm'), email=form.querySelector('#email'), submit=form.querySelector('.primary');
const signup=document.querySelector('[data-action="O cadastro"]'), forgot=document.querySelector('[data-action="A recuperação de senha"]');
const confirmation=document.querySelector('#confirm-password');
let mode='login';
function setMode(next) {
  mode=next;
  confirmation.parentElement.hidden=next!=='signup';
  confirmation.disabled=next!=='signup';
  confirmation.required=next==='signup';
  confirmation.value='';
  forgot.hidden=next!=='login';
  const labels={login:'Entrar',signup:'Criar conta',reset:'Enviar link',update:'Salvar nova senha'};
  document.querySelector('#title').textContent=submit.textContent=labels[next];
  email.required=next!=='update'; email.disabled=next==='update';
  password.disabled=next==='reset'; password.required=!password.disabled;
  password.autocomplete=next==='login'?'current-password':'new-password';
  password.minLength=['signup','update'].includes(next)?8:1;
  signup.textContent=next==='login'?'Criar conta':'Voltar ao login';
  feedback.textContent='';
}
signup.onclick=()=>setMode(mode==='login'?'signup':'login');
forgot.onclick=()=>setMode('reset');
client.auth.onAuthStateChange(event=>{if(event==='PASSWORD_RECOVERY')setMode('update');});
if(new URLSearchParams(location.hash.slice(1)).get('type')==='recovery')setMode('update');
form.onsubmit=async e=>{
  e.preventDefault();
  if(mode==='signup' && confirmation.value!==password.value){
    feedback.textContent='As senhas precisam ser iguais.';
    confirmation.focus();
    return;
  }
  submit.disabled=true;
  const credentials={email:email.value.trim(),password:password.value};
  try {
    let result;
    if(mode==='reset') result=await client.auth.resetPasswordForEmail(credentials.email,{redirectTo:loginUrl});
    else if(mode==='signup') result=await client.auth.signUp({...credentials,options:{emailRedirectTo:loginUrl}});
    else if(mode==='update') result=await client.auth.updateUser({password:password.value});
    else result=await client.auth.signInWithPassword(credentials);
    if(result.error) throw result.error;
    if(mode==='reset') feedback.textContent='Se o e-mail estiver cadastrado, você receberá um link.';
    else if(mode==='signup'&&!result.data.session) feedback.textContent='Confira seu e-mail para confirmar o cadastro.';
    else location.replace('catalogo.html');
    password.value='';
  } catch(error) { feedback.textContent=error.code==='invalid_credentials'?'E-mail ou senha incorretos.':error.message; }
  finally {submit.disabled=false;}
};