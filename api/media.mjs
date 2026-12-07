const imdb=/^tt\d{7,10}$/;
function directVideo(key) {
  try {
    const sources = JSON.parse(process.env.CANDY_VIDEO_SOURCES || '{}');
    if (!Object.hasOwn(sources, key) || typeof sources[key] !== 'string') return;
    const url = new URL(sources[key]);
    if (url.protocol === 'https:' && !url.username && !url.password && /\.(mp4|webm)$/i.test(url.pathname)) return url.href;
  } catch {}
}
export default async function handler(req,res) {
  if(req.method!=='GET') return res.status(405).end();
  const {id,type,season='1',episode='1'}=req.query;
  if(typeof id!=='string'||!imdb.test(id)||!['movie','tv'].includes(type)) return res.status(400).end();
  const result={};
  if(type==='movie'||[season,episode].every(value=>typeof value==='string'&&/^\d{1,4}$/.test(value))){
    const key=type==='movie'?id:[id,Number(season),Number(episode)].join('/');
    const video=directVideo(key);
    if(video)result.video=video;
  }
  const fetchJson=async(url,options={})=>{
    const response=await fetch(url,{...options,signal:AbortSignal.timeout(4500)});
    if(!response.ok) throw Object.assign(Error('provider unavailable'),{status:response.status});
    return response.json();
  };
  const template=type==='movie'?process.env.SUPERFLIX_MOVIE_URL:process.env.SUPERFLIX_SERIES_URL;
  await Promise.allSettled([
    (async()=>{
      const token=(process.env.TMDB_READ_TOKEN||'').trim().replace(/^Bearer\s+/i,'');
      if(!token){result.tmdbStatus='unconfigured';return;}
      const data=await fetchJson('https://api.themoviedb.org/3/find/'+id+'?external_source=imdb_id&language=pt-BR',{headers:{Authorization:'Bearer '+token}}).catch(error=>{result.tmdbStatus=error.status||'unreachable';return null;});
      if(!data)return;
      const item=(type==='movie'?data.movie_results:data.tv_results)?.[0];
      if(item){result.tmdb=item.id;if(item.backdrop_path)result.backdrop="https://image.tmdb.org/t/p/w1280"+item.backdrop_path;result.description=item.overview;result.name=item.title||item.name;}
    })(),
    (async()=>{
      if(!process.env.OMDB_API_KEY)return;
      const data=await fetchJson('https://www.omdbapi.com/?i='+id+'&apikey='+encodeURIComponent(process.env.OMDB_API_KEY));
      if(data.imdbRating && data.imdbRating!=='N/A')result.rating=data.imdbRating;
    })()
  ]);
  if(!result.video && template && /^\d{1,4}$/.test(season)&&/^\d{1,4}$/.test(episode)&&(!template.includes('{tmdb}')||result.tmdb)){
    try{
      const url=new URL(template.replaceAll('{imdb}',id).replaceAll('{tmdb}',String(result.tmdb)).replaceAll('{season}',season).replaceAll('{episode}',episode));
      if(url.protocol==='https:'&&!url.username&&!url.password)result.player=url.href;
    }catch{}
  }
  if(req.query.trailer==='1' && result.tmdb){
    const token=(process.env.TMDB_READ_TOKEN||'').trim().replace(/^Bearer\s+/i,'');
    const path='https://api.themoviedb.org/3/'+type+'/'+result.tmdb+'/videos?language=';
    const options={headers:{Authorization:'Bearer '+token}};
    const localized=await Promise.allSettled(['pt-BR','en-US'].map(language=>fetchJson(path+language,options)));
    const videos=localized.flatMap(response=>response.status==='fulfilled'?response.value.results||[]:[]);
    const trailer=videos.find(video=>video.official&&video.site==='YouTube'&&video.type==='Trailer'&&/^[\w-]{11}$/.test(video.key));
    if(trailer)result.trailer=trailer.key;
  }
  res.setHeader('Cache-Control','public, s-maxage=300');
  res.status(200).json(result);
}