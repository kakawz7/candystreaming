// Catálogo editorial de exemplo usado até a integração com o provedor.
export const titles = [
  ['tt0816692','Interestelar','Filme',2014,'Ficção científica','Uma equipe de exploradores atravessa um buraco de minhoca à procura de um planeta habitável.'],
  ['tt4633694','Homem-Aranha no Aranhaverso','Filme',2018,'Animação','Miles Morales encontra versões de outros universos do Homem-Aranha enquanto aprende a ser um herói.'],
  ['tt1160419','Duna','Filme',2021,'Ficção científica','Paul Atreides chega ao planeta desértico Arrakis, onde sua família assume o controle de um recurso disputado.'],
  ['tt1517268','Barbie','Filme',2023,'Comédia','Uma falha na rotina perfeita de Barbielândia leva Barbie e Ken ao mundo real.'],
  ['tt0107290','Jurassic Park','Filme',1993,'Aventura','Uma visita a um parque de dinossauros se transforma numa corrida pela sobrevivência.'],
  ['tt0245429','A Viagem de Chihiro','Filme',2001,'Animação','Para salvar os pais, Chihiro começa a trabalhar em uma casa de banhos frequentada por espíritos.'],
  ['tt4574334','Stranger Things','Série',2016,'Mistério','O desaparecimento de um garoto leva seus amigos a descobrir um laboratório secreto em Hawkins.'],
  ['tt13443470','Wandinha','Série',2022,'Mistério','Na escola Nunca Mais, Wandinha Addams investiga uma série de acontecimentos misteriosos.'],
  ['tt1196946','O Mentalista','Série',2008,'Policial','Patrick Jane usa sua habilidade de observação para ajudar a polícia da Califórnia.'],
  ['tt0773262','Dexter','Série',2006,'Suspense','Um perito da polícia de Miami tenta esconder uma vida dupla.','assets/dexter.webp'],
  ['tt6257970','The End of the F***ing World','Série',2017,'Drama','James e Alyssa deixam a rotina para trás numa viagem que foge do controle.','assets/the-end.webp'],
  ['tt9446688','I Am Not Okay With This','Série',2020,'Drama','Sydney precisa lidar com amizade, luto e poderes que começam a surgir.','assets/not-okay.webp']
].map(([id,name,type,year,genre,description,poster]) => ({
  id, name, type, year, genre, description,
  poster: poster || 'https://images.metahub.space/poster/small/' + id + '/img'
}));
