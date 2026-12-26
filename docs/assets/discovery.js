const q=new URLSearchParams(location.search),slug=location.pathname==='/release/'?q.get('slug'):location.pathname==='/translations/'?q.get('id'):null;
if(slug&&/^[a-z0-9-]+$/.test(slug))document.querySelector('link[rel=canonical]').href=location.origin+location.pathname+'?'+(location.pathname==='/release/'?'slug':'id')+'='+slug;
const target=document.querySelector('.foot')||document.querySelector('main');
if(target&&!location.pathname.startsWith('/admin/')){
 const group=document.createElement('nav');group.className='actions';
 for(const [label,prefix] of [['X','https://twitter.com/intent/tweet?url='],['Telegram','https://t.me/share/url?url='],['WhatsApp','https://wa.me/?text='],['RSS','']]){
 const a=document.createElement('a');a.textContent=label;a.href=prefix?prefix+encodeURIComponent(document.querySelector('link[rel=canonical]').href):'https://ojgrzuidmhuznepstomi.supabase.co/functions/v1/public-catalog/rss.xml';a.target='_blank';a.rel='noopener noreferrer';group.append(a)}
 target.append(group)
}
