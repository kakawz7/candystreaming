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
function pending(feature) {
  feedback.textContent = feature + ' estará disponível em breve.';
}
document.querySelector('#google').onclick = () => pending('O acesso com Google');
document.querySelectorAll('[data-action]').forEach(button => {
  button.onclick = () => pending(button.dataset.action);
});
document.querySelector('#loginForm').onsubmit = event => {
  event.preventDefault();
  try {
    sessionStorage.setItem('candy.demo', '1');
  } catch {
    feedback.textContent = 'Permita o armazenamento da sessão nesta aba para continuar.';
    return;
  }
  event.currentTarget.reset();
  location.replace('catalogo.html' + location.hash);
};
const password = document.querySelector('#password');
const show = document.querySelector('#show');
show.onclick = () => {
  const visible = password.type === 'password';
  password.type = visible ? 'text' : 'password';
  show.setAttribute('aria-label', visible ? 'Ocultar senha' : 'Mostrar senha');
  show.setAttribute('aria-pressed', String(visible));
};
