import * as T from 'three';
import {paint} from './world.js';
import {raceTrack} from './sports.js';
const R=18,L=Math.PI*R,len=L*2+36;
function track(s,offset=0){
 const r=R+offset;
 let d=(s+len)%len,a=0,x,z;
 if(d<18){x=r;z=9-d}
 else if(d<18+L){a=(d-18)/R;x=r*Math.cos(a);z=-9-r*Math.sin(a)}
 else if(d<36+L){a=Math.PI;x=-r;z=-9+d-(18+L)}
 else{a=Math.PI+(d-36-L)/R;x=r*Math.cos(a);z=9-r*Math.sin(a)}
 const {yaw,scale}=raceTrack;
 const c=Math.cos(yaw)*scale,sine=Math.sin(yaw)*scale;
 return {x:raceTrack.x+c*x+sine*z,z:raceTrack.z+c*z-sine*x,a:a+yaw};
}
const awards=['金牌','银牌','铜牌','完赛'];
export function makeSprint({scene,s,$,tone,finish}){
 const group=new T.Group(),start=new T.Group();
 scene.add(group);group.visible=false;
 const mats={},block=new T.BoxGeometry(1,1,1);
 function box(g,x,y,z,w,h,d,c){
   const mat=mats[c]??=new T.MeshLambertMaterial({color:c});
   const m=new T.Mesh(block,mat);m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);
 }
 function at(o,d,side=0){const p=track(d,side);o.position.set(p.x,.095,p.z);o.rotation.y=p.a;group.add(o)}
 const checker=paint(512,80,g=>{
  for(let j=0;j<4;j++)for(let i=0;i<26;i++){
   g.fillStyle=(j+i)%2?'#fff9e8':'#145567';g.fillRect(i*20,j*20,20,20);
  }
 });
 const bar=new T.Mesh(new T.BoxGeometry(6.55,1.03,.08),new T.MeshBasicMaterial({map:checker}));bar.position.y=4.05;start.add(bar);
 for(const k of [-1,1]){
   box(start,k*3.26,2.14,0,.17,4.3,.17,'#185569');
   box(start,k*3.26,4.57,0,.27,.27,.27,'#ffbb43');
   box(start,k*3.26,.21,0,.59,.42,.59,'#fff9df');
 }
 at(start,0);
 const obstacles=[29,61,97,130].map(d=>{
   const o=new T.Group();
   for(const k of [-1,1]){
    box(o,k*2.67,.34,0,.105,.66,.12,'#255577');
    box(o,k*2.67,.047,.29,.19,.09,.89,'#255577');
   }
   for(let i=-6;i<=6;i++)box(o,i*.439,.61,0,.44,.221,.097,i%2===0?'#fffcda':'#ed4838');
   at(o,d);return {o,d};
 });
 const outline=new T.Shape();
 for(let j=0;j<10;j++){const r=j%2?.22:.404,a=j*Math.PI/5;outline[j?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)}
 outline.closePath();
 const geo=new T.ExtrudeGeometry(outline,{depth:.11,bevelThickness:.054,bevelSize:.039,bevelSegments:2});geo.center();
 const tint=new T.MeshStandardMaterial({color:0xffcd32,emissive:0xde7810,emissiveIntensity:.54,roughness:.33});
 const stars=[0,0,1,1,1,0,-1,-1,0,0,1,1,0,-1,-1,0,0].map((lane,i)=>{
   const d=9+i*8.25,o=new T.Mesh(geo,tint);at(o,d,lane*1.78);
   return {o,lane,d,a:o.rotation.y};
 });
 const display=$('racecount'),status=$('racepoints'),clock=$('racetime'),meter=$('racebar'),note=$('racehint');
 let lane=0,side=0,progress=0,time=-3,lift=0,vy=0,stun=0,collected=0,hits=0,prev=4,popup=0,done=false;
 function place(){
    let p=track(progress,side);s.x=p.x;s.z=p.z;s.yaw=p.a;
 }
 function startRun(){
   lane=side=progress=lift=vy=stun=collected=hits=popup=0;time=-3;prev=4;done=false;
   s.racing=true;group.visible=true;$('hud').classList.add('racing');display.hidden=false;note.textContent='';
   for(const v of obstacles){v.o.rotation.x=0;v.o.rotation.order='YXZ';v.o.visible=true}
   for(const v of stars)v.o.visible=true;
   place();
 }
 function end(){group.visible=false;s.racing=false;$('hud').classList.remove('racing')}
 function input(code){
   if(done)return;
   if(code==='ArrowLeft'||code==='KeyA')lane=Math.max(-1,lane-1);
   if(code==='ArrowRight'||code==='KeyD')lane=Math.min(1,lane+1);
   if(code==='Space'&&lift===0&&time>=0){vy=6.55;tone([396,554],.045)}
 }
 function step(dt){
   if(done)return {speed:0,lift:0};
   time+=dt;
   if(time<.62){
     const number=Math.max(0,Math.ceil(-time));
     if(prev!==number){prev=number;display.textContent=number||'出发！';tone([number?440:880],.15)}
   }else display.hidden=true;
   side+=T.MathUtils.clamp(lane*1.78-side,-dt*8.8,dt*8.8);
   const speed=time<0?0:stun>0?3:8.45;
   const last=progress;
   progress+=speed*dt;
   stun=Math.max(0,stun-dt);
   vy-=17*dt;lift+=vy*dt;if(lift<=0){lift=0;vy=0}
   place();
   popup-=dt;if(popup<=0)note.textContent='';
   for(const k of stars){
    if(!k.o.visible)continue;
    k.o.rotation.y=k.a+.64*Math.sin(time*4+k.d);
    k.o.position.y=1.04+.13*Math.cos(time*3+k.d);
    if(Math.abs(k.d-progress)<.78&&Math.abs(side-k.lane*1.78)<.84){
      k.o.visible=false;collected++;tone([784,1175],.058);
    }
   }
   for(const k of obstacles){
    if(last<k.d&&progress>=k.d){
      if(lift<.67){
       stun=1.16;hits++;k.o.rotation.x=-Math.PI*.49;note.textContent='碰栏减速';tone([196,147],.11);
      }else{note.textContent='漂亮！';tone([659,988],.062)}
      popup=.82;
    }
   }
   status.textContent=collected+' / '+stars.length;
   clock.textContent=Math.max(0,time).toFixed(2)+' s';
   meter.style.width=Math.min(100,progress*100/len)+'%';
   if(progress>=len){
    done=true;const award=awards[collected>=15&&!hits?0:collected>=11&&hits<=1?1:collected>=6?2:3];
    tone([523,659,784,1046,1318],.1);
    finish({collected,hits,time:time.toFixed(2),award});
   }
   return {speed,lift};
 }
 function cameraMove(camera){
    const p=track(progress-7.05,side*.88),q=track(progress+3.15,side*.73);
    camera.position.set(p.x,4.52+lift*.18,p.z);camera.lookAt(q.x,1.05+lift*.27,q.z);camera.updateMatrixWorld();
 }
 return {startRun,end,input,step,cameraMove};
}
