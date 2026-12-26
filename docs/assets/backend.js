/* Browser-safe publishable key only. Member registration is provided by the member-auth Edge Function. */
window.XMCGAME_CONFIG=Object.freeze({url:"https://ojgrzuidmhuznepstomi.supabase.co",publishableKey:"sb_publishable_WJaOE9MX6mDOcOmqPusBcQ_jRot-SSu",registrationReady:true});

// Use first-party storage where available, with tab and memory fallbacks for restricted webviews.
(() => {
 const values=new Map();let backend=null,mode="memory";
 for(const name of ["localStorage","sessionStorage"]){try{const candidate=window[name],probe="__xmcgame_storage_probe";candidate.setItem(probe,"1");candidate.removeItem(probe);backend=candidate;mode=name;break;}catch{}}
 window.XMCGAME_STORAGE_MODE=mode;
 window.XMCGAME_AUTH_STORAGE={getItem(key){try{return backend ? backend.getItem(key) : (values.get(key)??null);}catch{return values.get(key)??null;}},setItem(key,value){values.set(key,value);try{backend?.setItem(key,value);}catch{}},removeItem(key){values.delete(key);try{backend?.removeItem(key);}catch{}}};
})();
