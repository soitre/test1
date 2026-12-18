// Nguồn C – Nuvio full
const site = 'https://phim.nguonc.com';
const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
async function json(url, opts) {
  const r = await fetch(url, opts || {headers:{Accept:'application/json','User-Agent':ua}});
  if (!r.ok) throw Error('HTTP '+r.status);
  return r.json();
}
function rank(s) {return /thuyết minh/i.test(s)?0:/lồng tiếng/i.test(s)?1:2;}
async function source(row,movie) {
  const e=row.item;
  let url=e.m3u8||e.link_m3u8||e.hls||e.playlist;
  const headers={'User-Agent':ua,Referer:site+'/'};
  if (!url) {
    const embed=e.embed||'';
    const match=embed.match(/^(https:\/\/[a-z0-9.-]+\.streamc\.xyz)\//i);
    if(!match) return null;
    const origin=match[1];
    const data=await json(embed,{method:'POST',headers:{'User-Agent':ua,Origin:origin,Referer:site+'/','Content-Type':'application/json',Accept:'*/*'},
      body:JSON.stringify({action:'bootstrap',referrer:site+'/',frame_origins:[site],request_grant:true,playlist_format:'hls',pretty_url:true,path_chunks:true,bootstrap_format:'json'})});
    url=(data.preissued||{}).playlist;
    if(!url || !url.startsWith(origin+'/')) return null;
    headers.Origin=origin;
    headers.Referer=embed;
  }
  if(!/^https:\/\//.test(url))return null;
  return {url,headers,name:'Nguồn C · '+row.server,title:movie.name+' · '+(e.name||'Full')+' · '+row.server,
    provider:'Nguồn C',quality:movie.quality||'HD',language:'vi',type:'hls'};
}
async function getStreams(id,type,season,episode) {
  try {
    const tv=type==='tv'||type==='series';
    const kind=tv?'tv':'movie';
    let key=typeof TMDB_API_KEY==='string'?TMDB_API_KEY:'';
    let num=String(id).replace(/^tmdb[:/]/,'').split(':')[0];
    const tmdb='https://api.themoviedb.org/3/';
    if(!key)return [];
    if(/^tt\d+$/.test(num)){
      const found=await json(tmdb+'find/'+num+'?external_source=imdb_id&api_key='+encodeURIComponent(key));
      num=String(found[kind+'_results'][0].id);
    }
    if(!/^\d+$/.test(num))return [];
    const meta=await json(tmdb+kind+'/'+num+'?language=vi-VN&api_key='+encodeURIComponent(key));
    const titles=[meta.title||meta.name,meta.original_title||meta.original_name];
    let hit;
    for(const title of titles.filter((x,i,a)=>x&&a.indexOf(x)===i)){
      for(let p=1;p<=3;p++){
        const data=await json(site+'/api/films/search?keyword='+encodeURIComponent(title)+'&page='+p);
        hit=(data.items||[]).find(m=>m.tmdb&&String(m.tmdb.id)===num&&m.tmdb.type===kind&&
          (!tv||Number(m.tmdb.season||1)===Number(season||1)));
        if(hit||p>=Number((data.paginate||{}).total_page||1))break;
      }
      if(hit)break;
    }
    if(!hit)return [];
    const movie=(await json(site+'/api/film/'+encodeURIComponent(hit.slug))).movie;
    const rows=[];
    for(const g of movie.episodes||[]){
      const items=g.items||[];
      const item=tv?items.find(e=>Number(String(e.name||e.slug).replace(/^(tập|tap)[ -]*/i,''))===Number(episode||1)):items[0];
      if(item)rows.push({server:g.server_name||'HD',item});
    }
    rows.sort((a,b)=>rank(a.server)-rank(b.server));
    return (await Promise.all(rows.map(r=>source(r,movie).catch(()=>null)))).filter(Boolean);
  }catch(err){console.log('Nguồn C: không tìm thấy nguồn phù hợp');return [];}
}
module.exports={getStreams};
