const base='https://xmcgame.github.io/';
const xml=(v:string)=>v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
async function rows(path:string){
 const all=[];for(let n=0;;n+=100){
 const r=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/'+path+'&order=slug&limit=100&offset='+n,{headers:{apikey:Deno.env.get('SUPABASE_ANON_KEY')!}});
 if(!r.ok)throw Error('catalog');const a=await r.json();all.push(...a);if(a.length<100)return all}
}
Deno.serve(async req=>{
 try{
 const [games,patches]=await Promise.all([rows('xmcgame_entries?select=slug,title,updated_at&kind=eq.game&published=eq.true'),rows('arabic_releases?select=slug,title,created_at')]);
 const items=[...games.map(g=>({t:g.title,u:base+(['jerboa-mayhem','pearl-tank'].includes(g.slug)?'games/'+g.slug+'/':'release/?slug='+encodeURIComponent(g.slug)),d:g.updated_at})),...patches.map(p=>({t:'تعريب '+p.title,u:base+(p.slug==='hellraiser-revival-ar'?'translations/hellraiser-revival-ar/':'translations/?id='+encodeURIComponent(p.slug)),d:p.created_at}))];
 const rss=new URL(req.url).pathname.endsWith('rss.xml');
 const body=rss?'<rss version="2.0"><channel><title>XMcGame</title><link>'+base+'</link><description>الألعاب والتعريبات</description>'+items.sort((a,b)=>Date.parse(b.d)-Date.parse(a.d)).map(i=>'<item><title>'+xml(i.t)+'</title><link>'+xml(i.u)+'</link><guid>'+xml(i.u)+'</guid></item>').join('')+'</channel></rss>':'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[base,base+'games/',base+'translations/',...items.map(i=>i.u)].map(u=>'<url><loc>'+xml(u)+'</loc></url>').join('')+'</urlset>';
 return new Response('<?xml version="1.0" encoding="UTF-8"?>'+body,{headers:{'content-type':'application/xml; charset=utf-8','cache-control':'public,max-age=300'}})
 }catch{return new Response('Unavailable',{status:503})}
})
