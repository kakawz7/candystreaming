export default async function handler(req,res){
  if(req.method!=='GET')return res.status(405).end();
  const token=(process.env.TMDB_READ_TOKEN||'').trim().replace(/^Bearer\s+/i,'');
  async function collection(path,kind="movie"){
    const response=await fetch('https://api.themoviedb.org/3/'+path+'?language=pt-BR',{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(6500)});
    if(!response.ok)throw Error();
    const data=await response.json();
    return data.results.filter(m=>!m.adult&&m.poster_path).slice(0,12).map(m=>({key:m.id,kind,name:m.title||m.name,year:(m.release_date||m.first_air_date||'').slice(0,4),poster:'https://image.tmdb.org/t/p/w342'+m.poster_path,score:m.vote_average||0}));
  }
  try{
    const [weekly,rated,series]=await Promise.all([collection('trending/movie/week'),collection('movie/top_rated'),collection('trending/tv/week','tv')]);
    res.setHeader('Cache-Control','public,s-maxage=3600,stale-while-revalidate=86400');
    res.json({weekly,rated,series});
  }catch{res.status(503).json({error:'Seleções temporariamente indisponíveis.'});}
}