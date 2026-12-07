export default async function handler(req,res){
  if(req.method!=='GET')return res.status(405).end();
  const {q='',kind,id}=req.query;
  const lookup=['movie','tv'].includes(kind)&&/^\d{1,10}$/.test(id);
  const restore=/^tt\d{7,10}$/.test(id);
  if(!lookup&&!restore&&(typeof q!=='string'||q.trim().length<2||q.length>100))return res.status(400).end();
  const path=lookup?kind+'/'+id+'/external_ids':restore?'find/'+id:'search/multi';
  const params=new URLSearchParams({language:'pt-BR',include_adult:'false',external_source:'imdb_id',query:q});
  try{
    const token=(process.env.TMDB_READ_TOKEN||'').trim().replace(/^Bearer\s+/i,'');
    const upstream=await fetch('https://api.themoviedb.org/3/'+path+'?'+params,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(6000)});
    if(!upstream.ok)throw Error();
    const data=await upstream.json();
    res.setHeader('Cache-Control','public,s-maxage=600');
    if(lookup)return res.json({id:data.imdb_id});
    const rows=restore?[...data.movie_results.map(x=>({...x,media_type:'movie'})),...data.tv_results.map(x=>({...x,media_type:'tv'}))]:data.results;
    res.json(rows.filter(x=>['movie','tv'].includes(x.media_type)&&!x.adult).map(x=>({key:x.id,kind:x.media_type,type:x.media_type==='movie'?'Filme':'Série',name:x.title||x.name,description:x.overview,year:(x.release_date||x.first_air_date||'').slice(0,4),genre:'',poster:x.poster_path?'https://image.tmdb.org/t/p/w342'+x.poster_path:''})));
  }catch{res.status(502).json({error:'Busca indisponível'});}
}