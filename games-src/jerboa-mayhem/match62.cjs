const vm=require('node:vm'),fs=require('fs'),assert=require('node:assert/strict'),THREE=require('three');
const read=n=>fs.readFileSync(n+'.js','utf8');
const stub=new Proxy({th:{water:['#abcdef'],top:['#abcdef','#abcdef']},w:1280,h:720,view:{z:1},lightsDyn:[],P:[],shocks:[]},{get:(o,k)=>k in o?o[k]:()=>{}});
const ctx={studio:()=>({sprite:()=>({cv:{width:80,height:10}})}),setTimeout(){},console,assert,THREE,stub,performance,localize(){},_t:s=>s,namePool:()=>[],Forge:stub,Snd:stub,Rig:class{constructor(){return stub}},innerWidth:1280,innerHeight:720,Settings:{quality:'high'},mkCanvas:()=>({getContext:()=>({drawImage(){},getImageData(){return {data:new Uint8Array(2600*1300*4)}}})})};
const render=read('07_render');
const src=[read('01_core').split('function mkCanvas')[0], 'const _rgb=new Map();'+read('01_core').split('const _rgb = new Map();')[1].split('const Store')[0],read('05a_sculpt'),read('05f_view').split('\n').find(l=>l.startsWith('const spinM')), ...['06_weapons','06b_models','06b_models2'].map(read),render.slice(render.indexOf('class Terrain')), ...['08_game','08a_camera','08c_arsenal','09_ai'].map(read)].join('\n');
vm.runInNewContext(src+`
const fingerprints=new Set();
for(const w of WEAPONS.filter(w=>w.model)){
 const geo=makeModel(w.id);assert.ok(geo.P.every(Number.isFinite));assert.ok(geo.I.every(i=>i<geo.P.length/3));assert.ok(geo.J.includes(1));
 fingerprints.add(geo.P.length+':'+geo.I.length+':'+geo.box.join());
 let moved=false;
 for(let i=1;i<=3;i++)if(geo.J.includes(i)){
 const a=ANIM[w.id](i,0,{kv:250}),b=ANIM[w.id](i,.43,{kv:0});
 assert.ok(a.elements.every(Number.isFinite)&&b.elements.every(Number.isFinite));moved||=!a.equals(b)}
 assert.ok(moved,w.id);
}
assert.equal(fingerprints.size,12);console.log('12 animated meshes verified');
for(const [id] of AMMO_SKINS.slice(1)){const mesh=makeModel(id);assert.ok(mesh.P.every(Number.isFinite)&&mesh.I.length>0,id)}
const mask=new Uint8Array(W*H);mask.fill(1,660*W);
for(const mode of ["mouse","touch"])for(const w of WEAPONS){
 const g=new Game(stub,{T:{smokers:[],lights:[],mask:mask.slice(),key:'forest'},size:1,hp:150,sim:123,turn:45,teams:[{ctrl:'human',names:['A']},{ctrl:'human',names:['B']}]});
 g.stamp=()=>{};g.nextTurn();g.startAct();g.act.team.ammo[w.id]=3;g.act.team.open[w.id]=1;g.selectWeapon(w.id);assert.equal(g.wpn.id,w.id);
 const h=g.act;h.x=950;h.y=647;h.aim=-.25;h.dir=1;
 const enemy=g.heroes.find(q=>q!==h);enemy.x=990;enemy.y=647;
 for(let i=0;i<410;i++){
 const held=i>=2&&i<(w.kind==='charge'?100:3);
 g.mouse.touch=mode==='touch';g.keys.Space=g.mouse.touch&&held&&w.kind!=='target';
 g.mouse.down=!g.mouse.touch&&held;
 if(i===2)g.qc.tap=1;
 if(w.kind==='target'&&i===2)g.qc.t=['bridge','carpet'].includes(w.id)?[1100,560]:[990,645];
 g.tick(STEP);
 if(i===90&&w.kind==='charge'){assert.equal(g.power,1,w.id);assert.equal(h.team.ammo[w.id],3,w.id)}
 if(g.phase==='over'||g.act!==h)break
 }
 assert.ok(h.team.ammo[w.id]<3,w.id);assert.ok(g.heroes.every(q=>Number.isFinite(q.x+q.y+q.hp)),w.id);
}
console.log('124 engine scenarios passed');
for(const dm of [1,2,4]){
 const g=new Game(stub,{dmg:dm,T:{smokers:[],lights:[],mask:mask.slice(),key:'forest'},size:1,hp:200,sim:123,turn:45,teams:[{ctrl:'human',names:['A']},{ctrl:'human',names:['B']}]});
 const [a,b]=g.heroes;g.damage(b,10,a);assert.equal(b.hp,200-10*dm);
 g.excavate(1000,800,20);const r=Math.round(20*Math.sqrt(dm));assert.ok(!g.terr.solid(1000+r-1,800));assert.ok(g.terr.solid(1000+r+1,800));
}console.log('damage and terrain passed');
`,ctx);
