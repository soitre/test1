const known={"tv:303552:1": "hoc-tai-thi-ho", "tv:tt50164002:1": "hoc-tai-thi-ho", "tv:299764:1": "uoc-mo-chua-ha-man", "tv:tt50901064:1": "uoc-mo-chua-ha-man", "tv:200777:2": "phu-thuy-bang-kiem-se-thong-tri-the-gioi-phan-2", "tv:tt25531288:2": "phu-thuy-bang-kiem-se-thong-tri-the-gioi-phan-2", "tv:254630:1": "phi-vu-12-12-12", "tv:tt32375763:1": "phi-vu-12-12-12", "tv:254364:1": "chuyen-an-giau", "tv:tt30577514:1": "chuyen-an-giau", "tv:254480:1": "hoa-truong-truy-hung", "tv:326975:1": "so-thich-kho-cuong-cua-sep", "tv:tt50828583:1": "so-thich-kho-cuong-cua-sep", "tv:226045:1": "dai-chua-te-3d", "tv:tt27497198:1": "dai-chua-te-3d", "tv:305986:1": "thoi-ke-quan", "tv:206484:1": "tru-tien", "tv:tt28651453:1": "tru-tien", "tv:230246:1": "day-so-dau-tien", "tv:tt29007226:1": "day-so-dau-tien", "movie:1706692:1": "quy-tu-vuot-giau", "movie:639798:1": "can-ho-cua-quy", "movie:tt10952782:1": "can-ho-cua-quy", "movie:1559982:1": "chut-vi-ngot-cua-duong", "movie:tt38884617:1": "chut-vi-ngot-cua-duong", "movie:1780021:1": "lai-mot-ky-nghi-tham-hoa", "movie:tt45862036:1": "lai-mot-ky-nghi-tham-hoa", "movie:1760714:1": "buoi-tu-ho-trung-thanh", "movie:tt51547785:1": "buoi-tu-ho-trung-thanh", "movie:1272405:1": "kungfu-quai-chuong-ban-quoc-te", "movie:tt32080771:1": "kungfu-quai-chuong-ban-quoc-te", "movie:1536008:1": "ta-su-sam-hoi", "movie:tt44632295:1": "ta-su-sam-hoi", "movie:1159470:1": "han-gan-tinh-than", "movie:tt28568332:1": "han-gan-tinh-than", "movie:1417487:1": "an-trom-tren-troi-2", "movie:tt38354266:1": "an-trom-tren-troi-2", "movie:1381273:1": "ho-giay-2026", "movie:tt34385689:1": "ho-giay-2026"};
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
    const slug=known[kind+':'+num+':'+(tv?(season||1):1)];
    let hit=slug?{slug}:null;
    if(!hit){
    if(!key)return [];
    if(/^tt\d+$/.test(num)){
      const found=await json(tmdb+'find/'+num+'?external_source=imdb_id&api_key='+encodeURIComponent(key));
      num=String(found[kind+'_results'][0].id);
    }
    if(!/^\d+$/.test(num))return [];
    const meta=await json(tmdb+kind+'/'+num+'?language=vi-VN&api_key='+encodeURIComponent(key));
    const titles=[meta.title||meta.name,meta.original_title||meta.original_name];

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
    }
    const movie=(await json(site+'/api/film/'+encodeURIComponent(hit.slug))).movie;
    const rows=[];
    for(const g of movie.episodes||[]){
      const items=g.items||[];
      const item=tv?items.find(e=>Number(String(e.name||e.slug).replace(/^(tập|tap)[ -]*/i,''))===Number(episode||1)):items[0];
      if(item)rows.push({server:g.server_name||'HD',item});
    }
    rows.sort((a,b)=>rank(a.server)-rank(b.server));
    return (await Promise.all(rows.map(r=>source(r,movie).catch(err=>{console.log("Nguồn C: "+err.message);return null;})))).filter(Boolean);
  }catch(err){console.log('Nguồn C: không tìm thấy nguồn phù hợp');return [];}
}
if(typeof module!=="undefined")module.exports={getStreams};
if(typeof globalThis!=="undefined")globalThis.getStreams=getStreams;
