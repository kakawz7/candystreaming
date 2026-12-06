import {client,loginUrl} from './auth.js';
const posters = [
  ['Interstellar', 'tt0816692'],
  ['Stranger Things', 'tt4574334'],
  ['Jurassic Park', 'tt0107290'],
  ['The End of the F***ing World', 'assets/the-end.webp'],
  ['Spider-Man: Into the Spider-Verse', 'tt4633694'],
  ['The Mandalorian', 'tt8111088'],
  ['Wednesday', 'tt13443470'],
  ['Back to the Future', 'tt0088763'],
  ['The Dark Knight', 'tt0468569'],
  ['Avatar', 'tt0499549'],
  ['The Mentalist', 'tt1196946'],
  ['Spirited Away', 'tt0245429'],
  ['The Matrix', 'tt0133093'],
  ['Barbie', 'tt1517268'],
  ['Inception', 'tt1375666'],
  ['Dexter', 'assets/dexter.webp'],
  ['The Fellowship of the Ring', 'tt0120737'],
  ['Dune', 'tt1160419'],
  ['The Last of Us', 'tt3581920'],
  ['I Am Not Okay with This', 'assets/not-okay.webp'],
  ['Toy Story', 'tt0114709'],
  ['Harry Potter and the Sorcerer’s Stone', 'tt0241527'],
  ['The Truman Show', 'tt0120382'],
  ['Guardians of the Galaxy', 'tt2015381']
];
const wall = document.querySelector('#posters');
for (const [title, source] of posters) {
  const tile = document.createElement('div');
  tile.className = 'poster';
  const image = new Image();
  image.alt = '';
  image.decoding = 'async';
  image.addEventListener('error', () => {
    tile.textContent = title;
  }, { once: true });
  image.src = source.startsWith('assets/') ? source :
    'https://images.metahub.space/poster/small/' + source + '/img';
  tile.append(image);
  wall.append(tile);
}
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