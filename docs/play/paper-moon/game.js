"use strict";
(() => {
 const stage=document.getElementById("stage"), c=stage.getContext("2d"), status=document.getElementById("state");
 const start=document.getElementById("start"), jumpButton=document.getElementById("jump"), pause=document.getElementById("pause");
 const W=stage.width,H=stage.height, ground=257, player={x:113,y:ground,vy:0};
 let objects=[], points=0, hearts=3, elapsed=0, on=false, paused=false, since=0, inv=0, next=0, tprev=0, finish="";
 const duration=45;
 const nonce=new URLSearchParams(location.hash.slice(1)).get("nonce");
 const say=t=>status.textContent=t;
 const announce=()=>{if(window.parent!==window && /^[0-9a-f-]{36}$/i.test(nonce||"")) window.parent.postMessage({type:"xmcgame-play-start",nonce}, "https://xmcgame.github.io");};
 function begin(){objects=[];points=0;hearts=3;elapsed=0;inv=0;next=.4;since=0;player.y=ground;player.vy=0;on=true;paused=false;finish="";start.textContent="إعادة الجولة";pause.textContent="إيقاف مؤقت";say("انطلقت الجولة. اجمع النجوم واقفز فوق الصناديق.");announce();}
 function jump(){if(!on||paused)return;if(player.y>=ground-1)player.vy=-455;}
 function toggle(){if(!on)return;paused=!paused;pause.textContent=paused?"متابعة":"إيقاف مؤقت";say(paused?"اللعبة متوقفة مؤقتًا.":"استؤنفت الجولة.");}
 start.addEventListener("click",begin); jumpButton.addEventListener("click",jump); pause.addEventListener("click",toggle);
 addEventListener("keydown",e=>{if(e.code==="Escape"){toggle();return;}if(["Space","ArrowUp"].includes(e.code)&&e.target.tagName!=="BUTTON"){e.preventDefault();if(!e.repeat)jump();}});
 document.addEventListener("visibilitychange",()=>{if(on&&!paused&&document.hidden)toggle();});
 function star(x,y,r){c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,k=(i%2?r*.43:r); const u=x+Math.cos(a)*k,v=y+Math.sin(a)*k;i?c.lineTo(u,v):c.moveTo(u,v);}c.closePath();c.fillStyle="#ffdf74";c.fill();c.strokeStyle="#392518";c.lineWidth=3;c.stroke();}
 function tick(dt){
  elapsed+=dt;since+=dt;inv=Math.max(0,inv-dt);
  if(since>=next){since=0;const box=Math.random()>.59;objects.push({x:W+33,y:box?ground:(Math.random()>.55?ground-91:ground-39),box});next=.8+Math.random()*.6;}
  player.vy+=1080*dt;player.y=Math.min(ground,player.y+player.vy*dt);if(player.y>=ground)player.vy=0;
  for(const o of objects){o.x-=(242+elapsed*.9)*dt;if(o.hit||Math.abs(o.x-player.x)>38)continue;
    if(o.box&&o.x<player.x+28&&o.x>player.x-30&&player.y>ground-39){o.hit=true;if(!inv){hearts--;inv=.95;say("اصطدمت بصندوق. المحاولات الباقية: "+hearts+".");}}
    if(!o.box&&Math.abs(o.y-(player.y-39))<43){o.hit=true;points++;say("النجوم: "+points+" من 12.");}}
  objects=objects.filter(o=>o.x>-50&&!o.hit);
  if(points>=12||hearts<=0||elapsed>=duration){on=false;finish=points>=12?"أحسنت! اكتمل العرض.":hearts<=0?"انتهت المحاولات. جرّب مجددًا.":"انتهى الوقت. جرّب مجددًا.";say(finish);}
 }
 function draw(){
  c.fillStyle="#f6d58d";c.fillRect(0,0,W,H);c.fillStyle="#f6e3bc";c.beginPath();c.arc(640,83,57,0,Math.PI*2);c.fill();
  c.fillStyle="#dc9a53";for(let i=0;i<10;i++){const x=((i*94-elapsed*12)%900+900)%900-45;c.beginPath();c.arc(x,242,56+i%4*10,Math.PI,2*Math.PI);c.fill();}
  c.fillStyle="#935536";c.fillRect(0,ground,W,H-ground);c.fillStyle="#493021";c.fillRect(0,ground, W,5);
  for(let i=0;i<16;i++){c.fillStyle="#b16e43";c.fillRect(((i*60-elapsed*141)%950+950)%950-25,279+i%3*9,24,3);}
  for(const o of objects){if(!o.box){star(o.x,o.y,17);continue;}c.fillStyle="#875032";c.strokeStyle="#2f241c";c.lineWidth=4;c.fillRect(o.x-20,ground-35,40,35);c.strokeRect(o.x-20,ground-35,40,35);c.beginPath();c.moveTo(o.x-15,ground-30);c.lineTo(o.x+15,ground-5);c.moveTo(o.x+15,ground-30);c.lineTo(o.x-15,ground-5);c.stroke();}
  const x=player.x,y=player.y-34;
  if(inv===0||Math.floor(inv*12)%2){c.save();c.translate(x,y);c.strokeStyle="#30241b";c.lineWidth=5;c.lineCap="round";c.beginPath();c.moveTo(-12,16);c.lineTo(-18,31);c.moveTo(6,19);c.lineTo(15,30);c.stroke();c.fillStyle="#ad4835";c.fillRect(-27,29,19,7);c.fillRect(10,29,19,7);c.beginPath();c.moveTo(10,-28);c.bezierCurveTo(-29,-38,-44,16,-1,23);c.quadraticCurveTo(21,23,28,5);c.bezierCurveTo(4,13,-8,-14,10,-28);c.closePath();c.fillStyle="#fff2c6";c.fill();c.stroke();
  c.fillStyle="#30241b";c.beginPath();c.ellipse(-9,-4,3,5,0,0,Math.PI*2);c.fill();c.beginPath();c.moveTo(-6,9);c.quadraticCurveTo(1,15,9,7);c.lineWidth=2;c.stroke();c.restore();}
  c.font="bold 19px system-ui";c.textAlign="left";c.fillStyle="#2f241c";c.fillText("★ "+points+" / 12   ♥ "+hearts+"   "+Math.max(0,Math.ceil(duration-elapsed))+"s",16,28);
  if(!on||paused){c.fillStyle="#3b231cc9";c.fillRect(0,95,W,116);c.fillStyle="#fff0c4";c.textAlign="center";c.font="bold 33px system-ui";c.fillText(paused?"إيقاف مؤقت":finish||"قمر الورق",W/2,164);}
 }
 function frame(now){const dt=Math.min(.032,(now-(tprev||now))/1000);tprev=now;if(on&&!paused)tick(dt);draw();requestAnimationFrame(frame);}
 requestAnimationFrame(frame);
})();
