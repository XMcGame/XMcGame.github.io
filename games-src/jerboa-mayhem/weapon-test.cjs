const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const ctx={assert,console,localize(){},Geo:class{},mt:()=>({}),hex:()=>[1,1,1],W:3500,H:1800,clamp:(x,l,h)=>Math.min(h,Math.max(l,x))};
const source=['06_weapons','06b_models','06b_models2','08_game','08c_arsenal'].map(x=>fs.readFileSync(x+'.js','utf8')).join('\n');
vm.runInNewContext(source+`
assert.equal(WEAPONS.length,62);assert.equal(Object.keys(WPN).length,62);
const counts={};
for(const w of WEAPONS){
 const noop=()=>{},h={x:160,y:210,aim:0,hp:100,alive:true,dir:1,team:{ammo:{[w.id]:2}},rig:{play:noop,kick:noop,tip:()=>null}};
 const shots=[],g=Object.assign(Object.create(Game.prototype),{wpn:w,act:h,phase:'act',C:{},ctl:{fire:true},cool:0,proj:[],heroes:[h],R:{light:noop,carve:noop},terr:{carve:()=>1},cam:{shot:noop},dm:2,time:2,fuse:3,bullet:noop,snd:noop,stow:noop,endAttack:noop,puff:noop,selectWeapon:noop,wake:noop});
 const fire=g.fire;g.fire=(p,t)=>shots.push(p);
 if(w.kind==='target')g.C.t=[140,150];
 for(let i=0;i<180;i++){g.control(h,1/60);g.C={}}
 if(w.kind==='charge'){assert.equal(shots.length,0,w.id);assert.equal(g.power,1);g.ctl.fire=false;g.control(h,1/60)}
 assert.equal(shots.length,1,w.id);
 if(w.kind==='charge'){
 for(const frames of [1,20,45]){
 g.control(h,1/60);g.ctl.fire=true;
 for(let i=0;i<frames;i++)g.control(h,1/60);
 assert.equal(shots.length,1);g.ctl.fire=false;g.control(h,1/60);
 assert.ok(Math.abs(shots.pop()-frames/60/(w.chargeTime||1.15))<.0001,w.id)
 }
}
if(w.model){counts[w.cat]=(counts[w.cat]||0)+1;assert.equal(typeof MODELS[w.id],'function',w.id);fire.call(g,1,{x:180,y:130});assert.equal(h.team.ammo[w.id],1,w.id)}
}
console.log(counts);
let a=[],game={dm:4,terr:{carve:(x,y,r)=>a.push(r)},R:{carve:(x,y,r)=>a.push(r)}};Game.prototype.excavate.call(game,1,2,20);assert.deepEqual(a,[40,40])
`,ctx)
