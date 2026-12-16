import * as T from 'three';
import {landscape} from './world.js';
import {environment} from './sky.js';
import {navigate} from './navigation.js';
import {players,pickups,spots,fish,area} from './play.js';
import {drawMap} from './map.js';
import {interfaceUI} from './interface.js';
import {start,fromAxis,worldPoint} from './campus.js';
import {makeSprint} from './sprint.js';
const $=id=>document.getElementById(id),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),clamp=T.MathUtils.clamp;
const shortest=a=>Math.atan2(Math.sin(a),Math.cos(a));
function main(){
 const renderer=new T.WebGLRenderer({canvas:$('game'),antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(47,innerWidth/innerHeight,.11,1700);
 const env=environment(scene,renderer),world=landscape(scene,$('logo')),nav=navigate(world);
 const shadows=renderer.shadowMap;shadows.autoUpdate=false;shadows.needsUpdate=true;
 const {hero,move}=players(scene,nav),items=pickups(scene);
 scene.traverse(o=>{if(o.isMesh&&o.material?.vertexColors)o.castShadow=false});
 const s={...start,spots,done:[],found:[],target:0,first:true,clean:false,pitch:-.06,zoom:8.56,sunset:false,muted:true,skyView:false};
 const saveName='ligong-roam-v2';
 try{
   const saved=localStorage.getItem(saveName);
   const old=JSON.parse(saved||localStorage.getItem('ligong-roam-v1'));
   if(old&&Array.isArray(old.done)&&Array.isArray(old.found)){
    for(const k of ['done','found','target','sunset','muted','best'])s[k]=old[k]??s[k];
    if(saved&&isFinite(old.x)&&isFinite(old.z)&&!nav.hit(old.x,old.z)){
     s.x=old.x;s.z=old.z;s.yaw=old.yaw||0;
    }
   }
 }catch{}
 const save=()=>{if(s.racing)return;try{const {done,found,target,x,z,yaw,sunset,muted,best}=s;localStorage.setItem(saveName,JSON.stringify({done,found,target,x,z,yaw,sunset,muted,best}))}catch{}};
 addEventListener('pagehide',save);env.colorSunset(s.sunset);
 function refresh(){
   s.coins=fish.filter(f=>!s.found.includes(f.id));
   $('count').textContent=s.done.length;$('num').textContent=s.found.length;
   $('book').classList.toggle('complete',s.done.length===6);save();
 }
 const keys=new Set();let joyX=0,joyY=0,sprinting=false,auto=[],lastT=0,t=0,runTime=0,dy=0,lift=0,vel=0,camDist=s.zoom,near=-1,mapTimer=1,thumb=null,drag=null;
 const facing=hero.root.rotation;facing.y=s.yaw;
 let last_save=0;
 const release=()=>{keys.clear();thumb=drag=null;joyX=joyY=0;$('stick').firstElementChild.style.translate='0 0'};
 const center=()=>{s.pitch=s.first?-.06:.127;s.zoom=8.56;s.yaw=facing.y};
 function spawn(){
   Object.assign(s,start);s.waypoint=null;facing.y=s.yaw;center();camDist=s.zoom;auto=[];dy=lift=0;
   s.target=s.done.length===6?-1:spots.findIndex((p,i)=>!s.done.includes(i));refresh();
 }
 function go(i,location=null){
   const goal=location||spots[i];
   const end=nav.nearest(goal);
   if(!end){ui.toast('请在校园内选择可通行的地点');return}
   const route=nav.path(s,end);
   if(!route.length){ui.toast('这里没有可通行的路线，请换一个落点');return}
   if(!location)s.target=i;
   s.waypoint=location?{...end,name:goal.name,yaw:goal.yaw,pitch:goal.pitch}:null;
   auto=route;save();
   if(dist(s,end)>2.25){
    s.pitch=s.first?-.02:.218;s.zoom=8.65;
    ui.toast('正在前往'+goal.name+'，移动即可接手');
   }
 }
 let orbit=0,elevation=1.18,radius=745;
 const labels=[
   ['南门',1197,1206,3],['图书馆',743,944,20],['田径场',586,1098,1],
   ['韵湖',879,709,1],['琴湖',1046,390,1],['生活区',289,486,12],['北门',945,52,2],
   ['A 区',771,621,13],['B 区',1034,1096,9],['体育馆',615,730,12],
   ['生活区体育场',447,562,1],['月湖',787,1142,1],['E 区',1174,126,15],
   ['东门',1067,856,4],['西门',644,1251,3],['文雍广场',843,1013,2],
   ['第一饭堂',448,701,8],['第二饭堂',530,316,8],
   ['学术大讲堂',917,920,12],['音乐厅',696,1008,9],['仁厚里',1151,364,5],['一方亭',970,382,5]
 ].map(([name,px,py,height])=>{
   const p=worldPoint(px,py),node=document.createElement('span');
   node.textContent=name;$('landmarks').append(node);
   return {node,pos:new T.Vector3(p.x,height,p.z),width:name.length*13+26};
 });
 function showLocations(){
   if($('landmarks').hidden)return;
   const placed=[];
   for(const {node,pos,width} of labels){
     projected.copy(pos).project(camera);
     const x=(projected.x+1)*innerWidth/2,y=(1-projected.y)*innerHeight/2-6;
     node.hidden=projected.z>1||x<width/2||x>innerWidth-width/2||y<28||y>innerHeight-69||
       placed.some(q=>Math.abs(x-q.x)<(q.width+width)*.5+4&&Math.abs(y-q.y)<34);
     if(!node.hidden){
       node.style.left=x+'px';node.style.top=y+'px';placed.push({x,y,width});
     }
   }
 }
 $('labels').onclick=()=>{
   $('landmarks').hidden=!$('landmarks').hidden;
   $('labels').textContent=$('landmarks').hidden?'显示地名':'隐藏地名';
 };
 $('closer').onclick=()=>radius=Math.max(64,radius*.8);
 $('farther').onclick=()=>radius=Math.min(1024,radius*1.25);
 const focus=worldPoint(746,866);
 function aerial(){
   release();if(s.clean)clean();s.skyView=!s.skyView;auto=[];s.waypoint=null;orbit=0;elevation=1.18;radius=745;
   Object.assign(focus,worldPoint(746,969));
   $('hud').classList.toggle('aerial',s.skyView);
   camera.near=s.skyView?8:.11;
   camera.updateProjectionMatrix();
   scene.fog.density=s.skyView?.00029:.0045;resize();
   if(!s.skyView)mapTimer=1;
 }
 $('land').onclick=aerial;
 let beforeRun;
 function startRun(){
   release();auto=[];s.waypoint=null;save();
   beforeRun={x:s.x,z:s.z,yaw:s.yaw,dir:facing.y};
   lift=dy=0;if(s.clean)clean();race.startRun();resize();
 }
 function leaveRun(){
   race.end();release();resize();Object.assign(s,{x:beforeRun.x,z:beforeRun.z,yaw:beforeRun.yaw});facing.y=beforeRun.dir;
   lift=dy=vel=0;camDist=s.zoom;mapTimer=1;
 }
 const ui=interfaceUI({$,s,go,spawn,refresh,save,release,env,aerial,startRun,leaveRun,snap:()=>{
   items.update(t,0,s,true);renderer.render(scene,camera);
   let data=ui.postcard(renderer.domElement);items.update(t,0,s,s.skyView);return data;
 }});
 const race=makeSprint({$,scene,s,tone:ui.tone,finish:ui.results});
 $('quit').onclick=leaveRun;
 for(const [button,code] of [['left','KeyA'],['right','KeyD'],['leap','Space']])$(button).onclick=()=>race.input(code);
 refresh();
 const jump=()=>{if(lift<=0&&dy===0){dy=6.05;ui.tone([378,519],.046)}};
 const interact=()=>{
   if(near<0)return;
   const i=near;auto=[];
   if(!s.done.includes(i)){
     s.done.push(i);s.target=spots.findIndex((p,j)=>!s.done.includes(j));
     items.burst(s);ui.tone(s.done.length===6?[523,659,784,1046,1318,1568]:[523,659,784,1046],.096);refresh();
     ui.detail(i,true);
   }else{if(s.target===i)s.target=spots.findIndex((p,j)=>!s.done.includes(j));ui.detail(i,false)}
 };
 $('stamp').onclick=interact;$('guide').onclick=ui.map;
 function perspective(){
   s.first=!s.first;s.pitch=s.first?-.045:.13;resize();ui.toast(s.first?'行人视角 · P 切换':'跟随视角 · P 切换');
 }
 function clean(){
   s.clean=!s.clean;document.body.classList.toggle('clean',s.clean);
 }
 $('perspective').onclick=perspective;
 const codes=['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
 addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   const k=e.code;if($('panel').open){ui.dialogKey(e);return}
   if(s.racing){e.preventDefault();if(!e.repeat){if(k==='Escape')leaveRun();else race.input(k)}return}
   if(k==='Space'||codes.includes(k))e.preventDefault();
   if(codes.includes(k)){auto=[];s.waypoint=null}
   if(s.skyView){if(!e.repeat){if(k==='KeyC')ui.photo();else if(['KeyG','Escape','KeyM'].includes(k))aerial()}return}
   keys.add(k);if(e.repeat)return;
   const shortcut={KeyP:perspective,KeyJ:clean,Space:jump,KeyT:ui.challenge,KeyG:aerial,KeyE:interact,KeyM:ui.map,KeyH:ui.help,KeyB:ui.album,KeyC:ui.photo,KeyR:center,KeyV:ui.volume,Escape:()=>{if(auto.length){auto=[];s.waypoint=null;ui.toast('已停止自动带路')}else ui.help()}};
   shortcut[k]?.();
 });
 addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',release);
 const game=$('game');
 game.oncontextmenu=e=>e.preventDefault();
 game.onpointerdown=e=>{if(s.racing)return;game.focus({preventScroll:true});game.setPointerCapture(e.pointerId);drag=[e.pointerId,e.clientX,e.clientY]};
 game.onpointermove=e=>{
   if(!drag||e.pointerId!==drag[0])return;
   if(s.skyView&&e.buttons===2){focus.x-=(e.clientX-drag[1])*radius/innerHeight;focus.z-=(e.clientY-drag[2])*radius/innerHeight}
   else if(s.skyView){orbit-=(e.clientX-drag[1])*.005;elevation=clamp(elevation+(e.clientY-drag[2])*.004,.25,1.55)}
   else{s.yaw-=(e.clientX-drag[1])*.005;s.pitch=clamp(s.pitch+(e.clientY-drag[2])*.004,s.first?-1.19:-.5,1.16)}
   drag=[e.pointerId,e.clientX,e.clientY];
 };
 game.onlostpointercapture=()=>drag=null;
 game.onwheel=e=>{e.preventDefault();if(s.racing)return;if(s.skyView)radius=clamp(radius*Math.exp(e.deltaY*.0013),64,1024);else if(s.first){camera.fov=clamp(camera.fov+e.deltaY*.04,32,83);camera.updateProjectionMatrix()}else s.zoom=clamp(s.zoom+e.deltaY*.008,4,16)};
 const stick=$('stick');
 function steer(e){
   if(thumb!==e.pointerId)return;
   const b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
   const r=Math.max(Math.hypot(x,y),b.width*.34);
   joyX=x/r;joyY=y/r;stick.firstElementChild.style.translate=joyX*34+'% '+joyY*34+'%';
 }
 stick.onpointerdown=e=>{auto=[];s.waypoint=null;thumb=e.pointerId;stick.setPointerCapture(thumb);steer(e)};
 stick.onpointermove=steer;stick.onlostpointercapture=()=>{joyX=joyY=0;thumb=null;stick.firstElementChild.style.translate='0 0'};
 $('jump').onpointerdown=jump;
 $('sprint').onclick=()=>{sprinting=!sprinting;$('sprint').classList.toggle('on',sprinting)};
 let quality=Math.min(1.45,devicePixelRatio),slow=0;
 function resize(){
   const aspect=innerWidth/innerHeight;
   camera.aspect=aspect;camera.fov=s.first&&!s.skyView&&!s.racing?(aspect<1?75:61):aspect<1.5?Math.min(73,50+(1.5-aspect)*29):50;camera.updateProjectionMatrix();
   renderer.setPixelRatio(Math.min(quality,Math.sqrt(2800000/innerWidth/innerHeight)));renderer.setSize(innerWidth,innerHeight,false);
 }
 resize();addEventListener('resize',resize);
 const has=(a,b)=>+(keys.has(a)||keys.has(b));
 function physics(dt){
   let side=has('KeyD','ArrowRight')-has('KeyA','ArrowLeft')+joyX;
   let front=has('KeyW','ArrowUp')-has('KeyS','ArrowDown')-joyY;
   s.yaw+=(has('KeyQ')-has('KeyF'))*dt*2.5;
   let dx=side*Math.cos(s.yaw)-front*Math.sin(s.yaw),dz=-front*Math.cos(s.yaw)-side*Math.sin(s.yaw);
   let running=sprinting||keys.has('ShiftLeft')||keys.has('ShiftRight');
   while(auto.length&&dist(s,auto[0])<.086)auto.shift();
   const along=auto.length>0;
   if(!along&&s.waypoint){
     if(Number.isFinite(s.waypoint.yaw)){s.yaw=s.waypoint.yaw;facing.y=s.yaw;s.pitch=(s.waypoint.pitch??.08)-(s.first?.13:0)}
     ui.toast('已到达'+s.waypoint.name+'附近');s.waypoint=null;
   }
   if(along){
     dx=auto[0].x-s.x;dz=auto[0].z-s.z;running=true;
     if(!drag)s.yaw+=shortest(Math.atan2(-dx,-dz)-s.yaw)*(1-Math.exp(-dt*5.6));
   }
   const n=Math.hypot(dx,dz),speed=(along?16:running?10.9:5.22)*(along?1:Math.min(n,1)),walk=along?Math.min(speed*dt,n):speed*dt;
   const prevX=s.x,prevZ=s.z;
   if(n>.001){
     dx*=walk/n;dz*=walk/n;
     if(!nav.hit(s.x+dx,s.z+dz)){s.x+=dx;s.z+=dz}
     else{
       if(!nav.hit(s.x+dx,s.z))s.x+=dx;
       if(!nav.hit(s.x,s.z+dz))s.z+=dz;
       if(along&&s.x===prevX&&s.z===prevZ){auto=[];s.waypoint=null;ui.toast('前方有障碍，请调整方向')}
     }
     facing.y+=shortest(Math.atan2(-dx,-dz)-facing.y)*(1-Math.exp(-dt*15));
   }
   const actual=Math.hypot(s.x-prevX,s.z-prevZ)/dt;
   vel+=(actual-vel)*(1-Math.exp(-dt*18));
   if(vel>.2)runTime+=dt;
   dy-=17*dt;lift+=dy*dt;if(lift<=0){lift=0;dy=0}
   if(t-last_save>3){save();last_save=t}
   for(const f of s.coins)if(dist(s,f)<1.32){
     s.found.push(f.id);refresh();ui.tone([740,988,1318],.072);items.burst(f);
     ui.toast(s.found.length===12?'锦鲤全部集齐！获得「锦鲤之友」称号':'拾到锦鲤  +1');break;
   }
   return running;
 }
 function cameraMove(dt){
   if(s.racing){race.cameraMove(camera);hero.root.visible=true;return}
   if(s.skyView){
     const rr=radius*(camera.aspect<.9?1.18:1);
     camera.position.set(focus.x+Math.sin(orbit)*rr*Math.cos(elevation),rr*Math.sin(elevation),focus.z+Math.cos(orbit)*rr*Math.cos(elevation));
     camera.lookAt(focus.x,0,focus.z);camera.updateMatrixWorld();hero.root.visible=true;showLocations();
     return;
   }
   if(s.first){
     camera.position.set(s.x,1.67+lift+nav.floor(s.x,s.z),s.z);
     camera.rotation.set(-s.pitch,s.yaw,0,'YXZ');camera.updateMatrixWorld();
     hero.root.visible=false;return;
   }
   const ax=Math.sin(s.yaw),az=Math.cos(s.yaw);
   const h=1.36+lift*.58+nav.floor(s.x,s.z),v=Math.sin(s.pitch),c=Math.cos(s.pitch);
   let wanted=s.zoom;
   // Trace from eye height to the camera. Under a covered walk, keep the camera below its roof.
   for(let d=.34;d<=s.zoom;d+=.18){
     const x=s.x+ax*d*c,z=s.z+az*d*c,y=h+d*v;
     const [across,along]=fromAxis(x,z);
     const corridor=along>39&&along<128&&((across>13&&across<27)||(across< -17&&across> -32));
     if(nav.hit(x,z,.235,y+d*.14)||y+d*.14<.28||(corridor&&y+d*.14>3.09)){
       wanted=Math.max(.24,d-.25);break;
     }
   }
   camDist=Math.min(wanted,camDist+(wanted-camDist)*(1-Math.exp(-10*dt)));
   const back=camDist*c;
   camera.position.set(s.x+ax*back,h+v*camDist+.14*camDist,s.z+az*back);
   camera.rotation.set(-s.pitch,s.yaw,0,'YXZ');camera.updateMatrixWorld();
   hero.root.visible=camDist>1.35;
 }
 const projected=new T.Vector3();
 function hud(){
   $('area').textContent=area(s);
   near=spots.findIndex(p=>dist(p,s)<2.48);
   const guide=$('guide'),stamp=$('stamp'),p=s.waypoint||spots[s.target];
   stamp.hidden=near<0;
   if(near>=0)stamp.querySelector('span').textContent=(s.done.includes(near)?'查看纪念章':'盖章')+' · '+spots[near].name;
   guide.hidden=!p||(!s.waypoint&&near===s.target)||auto.length>0&&dist(s,p)<2.55;
   if(!guide.hidden){
     const n=dist(s,p);
     projected.set(p.x,p===spots[0]?3.26:1.47,p.z).project(camera);
     const w=innerWidth,h=innerHeight;
     let x=(projected.x*.5+.5)*w,y=(-projected.y*.5+.5)*h;
     const off=projected.z>1||projected.z<0||x<79||x>w-79||y>h-36||y<90;
     if(off){
       const phi=shortest(Math.atan2(p.x-s.x,s.z-p.z)+s.yaw),left=phi<0;
       x=left?Math.min(96,w*.25):w-Math.min(96,w*.25);y=h*.53;
       guide.style.setProperty('--ang',left?'45deg':'225deg');guide.style.setProperty('--layout',left?'row-reverse':'row');
     }else{
       if((x<258||x>w-215)&&y<206)y=Math.min(h*.53,212);
     }
     if(s.first&&!off)y=Math.min(y,h*.335);
     guide.classList.toggle('edge',off);guide.style.left=x+'px';guide.style.top=y+'px';
     $('distance').textContent=Math.ceil(n)+' m';$('destination').textContent=p.name;
   }
   if(mapTimer>.075){drawMap($('miniCanvas'),s,true);mapTimer=0}
 }
 function frame(now){
   let real=(now-lastT)/1000;lastT=now;
   if($('panel').open||document.hidden){requestAnimationFrame(frame);return}
   if(real>1/29&&real<.4&&slow++>70&&quality>.78){quality=Math.max(.75,quality*.8);slow=0;resize()}
   let dt=clamp(real,.001,.12),n=Math.ceil(dt/.022),running=false;
   if(s.racing){
     for(let j=0;j<n;j++){
       const r=race.step(dt/n);if(!s.racing)break;
       running=true;vel=r.speed;lift=r.lift;runTime+=dt/n;facing.y=s.yaw;
     }
   }else if(!s.skyView)for(let j=0;j<n;j++)running=physics(dt/n);
   t+=dt;mapTimer+=dt;move(t,s,vel,running,runTime,lift);cameraMove(dt);world.update(t,s.sunset);env.update(t,camera,s);items.update(t,dt,s,s.clean||s.skyView||s.racing);if(!s.skyView&&!s.racing)hud();
   renderer.render(scene,camera);requestAnimationFrame(frame);
 }
 if(location.hash==='#verify')window.campusCheck={s,go,nav,renderer,spawn,interact,ui,camera,scene,get auto(){return auto.length},get near(){return near}};
 frame(performance.now());$('load').hidden=true;
}
$('logo').decode().then(main).catch(e=>{console.error(e);$('load').classList.add('failed');$('load').innerHTML='<strong>未能启动游戏</strong><span>请使用支持 WebGL 2 的 Edge 或 Chrome 浏览器，并开启图形加速后重试。</span>'});
