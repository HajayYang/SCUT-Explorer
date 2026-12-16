import * as T from 'three';
import {createStudent} from './avatar.js';
import {axial,worldPoint,planPoint,fromAxis} from './campus.js';
import {raceTrack} from './sports.js';
import {paint} from './world.js';
const d2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const spots=[
 {...axial(-1.45,156.85),name:'南门校名石',title:'从南门出发',pics:['0'],note:'绕过校名石，穿过 B 区中轴草坪，便能到达文雍广场和图书馆。校名石两侧的八个字连起来，就是华工校训。'},
 {...axial(0,94),name:'中轴草坪',title:'草坪间的风',pics:['1'],note:'面向图书馆，B3、B5、B7 在右侧，B4、B6、B8 在左侧。可以穿过连廊走进楼群中庭。'},
 {...axial(20.2,84),name:'B5 中庭',title:'穿过红砖连廊',pics:['2'],note:'从中庭回到中轴，继续往西北走。文雍广场旁，图书馆的红砖外墙弯成了一道弧线。'},
 {...axial(0,-16),name:'图书馆',title:'文雍广场的弧线',pics:['3'],note:'退到文雍广场的旗杆附近，可以把图书馆的弧形立面拍进明信片。向西去田径场，向北沿博学广场去韵湖。'},
 {x:raceTrack.x,z:raceTrack.z,name:'田径场',title:'再跑一圈',pics:['4'],note:'这里是图书馆西南侧的田径场。另一座体育场在生活区，旁边就是第一饭堂。'},
 {...worldPoint(879,726),name:'博学桥',title:'韵湖两岸',pics:['5'],note:'博学桥连接韵湖两岸，西边是博学广场和 A 区，东边是 B9 和 B10。沿湖向北，可以走到琴湖栈道。'}
];
export const fish=[
 axial(-1,137),axial(0,107),axial(-7,53),axial(2,25),axial(8,0),
 worldPoint(829,670),worldPoint(970,392),worldPoint(446,548),
 worldPoint(447,756),worldPoint(251,534),worldPoint(586,1048),worldPoint(944,66)
].map((p,id)=>({...p,id}));
export function area(p){
 const [x,y]=planPoint(p.x,p.z),[u,v]=fromAxis(p.x,p.z);
 if(x>1095&&x<1205&&y>330&&y<408)return '仁厚里';
 if(x>960&&x<980&&y>371&&y<393)return '一方亭';
 if(x>874&&x<960&&y>883&&y<990)return '学术大讲堂';
 if(x>659&&x<732&&y>967&&y<1050)return '音乐厅';
 if(Math.hypot(p.x,p.z)<23)return '文雍广场';
 if(Math.abs(u)<34&&v<0&&v>-42)return '图书馆';
 if(Math.abs(u)<25&&v>135)return '南门广场';
 if(x<534&&y<994){
   if(x>368&&y>428&&y<670)return '生活区体育场';
   if(x>380&&y>665&&y<762)return '第一饭堂';
   if(x>458&&y>256&&y<389)return '第二饭堂';
   return '生活区';
 }
 if(y<336)return x>976?'研究生宿舍':'北区';
 if(x<698&&y>981)return '田径场';
 if(x<710&&y<881)return y>649?'体育馆':'运动区';
 if(y<470&&x>900)return '琴湖';
 if(x>840&&x<925&&Math.abs(y-726)<10)return '博学桥';
 if(y<865&&x<854)return x>809?'博学广场':'A 区';
 if(y<864&&x<928)return '韵湖';
 if(y>1088&&x<855)return '月湖';
 if(Math.abs(u)<13&&v>20&&v<139)return '中轴草坪';
 return 'B 区';
}
export function players(scene,nav){
 const shadowMap=paint(128,128,g=>{const a=g.createRadialGradient(64,64,2,64,64,63);a.addColorStop(0,'#1f273b99');a.addColorStop(.45,'#23334a64');a.addColorStop(1,'#32323b00');g.fillStyle=a;g.fillRect(0,0,128,128)});
 const shadow=new T.Mesh(new T.PlaneGeometry(1.39,.98),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));
 shadow.rotation.x=-Math.PI/2;
 const hero=createStudent(T,0);
 scene.add(hero.root,shadow);
 // A moving silhouette follows the student's joints without rebuilding the whole
 // campus shadow map when the player takes a step.
 const contact=paint(160,160,()=>{}),ctx=contact.image.getContext('2d');
 contact.generateMipmaps=false;contact.minFilter=T.LinearFilter;
 const cast=new T.Mesh(new T.PlaneGeometry(4.8,4.8),new T.MeshBasicMaterial({map:contact,transparent:true,opacity:.24,depthWrite:false}));
 cast.rotation.x=-Math.PI/2;scene.add(cast);
 const parts={},v=new T.Vector3();
 hero.root.traverse(m=>parts[m.name]=m);
 function castStudent(h,x,z){
   cast.position.set(x-.23,h+.012,z-1.08);
   hero.root.updateMatrixWorld(true);
   ctx.clearRect(0,0,160,160);ctx.fillStyle='#303551';
   function joint(name,y,r){
     v.set(0,y,0).applyMatrix4(parts[name].matrixWorld);
     const px=80+33.333*(v.x-cast.position.x-.23*(v.y-h)),pz=80+33.333*(v.z-cast.position.z-1.15*(v.y-h));
     ctx.beginPath();ctx.ellipse(px,pz,r*34,r*32,-.48,0,2*Math.PI);ctx.fill();
   }
   joint('head',.14,.132);joint('body',.27,.226);
   for(const s of [-1,1]){
     joint('arm'+s,-.1,.137);joint('elbow'+s,-.08,.117);
     joint('leg'+s,-.16,.105);joint('shin'+s,-.13,.09);
     joint('foot'+s,-.065,.136);
   }
   contact.needsUpdate=true;
 }
 const walks=[
   [axial(2.4,144),axial(2.4,36)],[axial(-2.5,26),axial(-2.5,142)],
   [axial(-13,84),axial(23,84)],[axial(10,53),axial(-11,53)],
   [axial(-12,11),axial(12,11)],[axial(13,-13),axial(-13,-13)],
   [axial(12,143),axial(-13,143)],
   [axial(-12.96,155.35),axial(-6.44,155.35)],[axial(6.15,155.72),axial(12.05,155.72)],
   [axial(1.7,128),axial(1.7,40)],[axial(-1.35,38),axial(-1.35,138)],
   [axial(9.2,85),axial(-12.6,85)],[axial(12,9.5),axial(-12,9.5)],
   ...[[829,597,829,852],[840,726,912,726],[945,157,945,279],[705,525,705,830],
       [154,369,404,369],[826,868,1041,868],[425,768,577,815],[478,551,476,628],
       [690,1161,734,1118],[514,381,630,415],[187,730,340,730],[1002,167,1051,166]]
       .map(([x,y,a,b])=>[worldPoint(x,y),worldPoint(a,b)])
 ];
 const people=walks.map(([start,end],i)=>{
  const {x,z}=start,{x:a,z:b}=end;
  const p=createStudent(T,i%5+1),s=shadow.clone();p.root.scale.setScalar(.91+.06*Math.sin(i));scene.add(p.root,s);return {p,s,x,z,a,b,l:Math.hypot(a-x,b-z),speed:1.4+(i%3)*.22};
 });
 function move(t,s,speed,run,mt,y){
  const h=nav.floor(s.x,s.z);hero.root.position.set(s.x,h+y,s.z);shadow.position.set(s.x,h+.014,s.z);shadow.scale.setScalar(1-y*.23);
  hero.animate(t,speed,run,mt);castStudent(h,s.x,s.z);
  people.forEach(({p,x,z,a,b,l,s,speed},i)=>{
   const k=(t*speed/l+(.126+i*.376)%1)%2;
   const mix=k>1?2-k:k;
   const xx=x+(a-x)*mix,zz=z+(b-z)*mix,yy=nav.floor(xx,zz);
   const dist=d2({x:xx,z:zz},hero.root.position);
   p.root.visible=s.visible=dist<63 && dist>2.35;
   if(!s.visible)return;
   p.root.position.set(xx,yy-.036,zz);s.position.set(xx,yy-.019,zz);p.root.rotation.y=Math.atan2(x-a,z-b)+(k>1?Math.PI:0);p.animate(t+i,speed,false,t+i);
  });
 }
 return {hero,move};
}
export function pickups(scene){
 const markers=[];
 const gold=new T.MeshBasicMaterial({color:0xffb126}),rim=new T.MeshBasicMaterial({color:0xfffaac,side:T.DoubleSide});
 const sparkleTexture=paint(64,64,g=>{g.fillStyle='#fffac2';g.beginPath();g.moveTo(32,0);g.quadraticCurveTo(35,30,61,32);g.quadraticCurveTo(35,34,32,64);g.quadraticCurveTo(29,34,3,32);g.quadraticCurveTo(29,30,32,0);g.fill()});
 const sparkleMat=new T.SpriteMaterial({map:sparkleTexture,transparent:true,depthWrite:false});
 const halo=paint(256,256,g=>{let a=g.createRadialGradient(128,128,18,128,128,128);a.addColorStop(0,'#ffffe600');a.addColorStop(.57,'#ffdb4450');a.addColorStop(.76,'#fff1a2b5');a.addColorStop(.91,'#ffbb4019');a.addColorStop(1,'#ffb12800');g.fillStyle=a;g.fillRect(0,0,256,256)});
 for(const p of spots){
   const o=new T.Group();o.position.set(p.x,p.name==='博学桥'?.18:.135,p.z);scene.add(o);
   const ground=new T.Mesh(new T.PlaneGeometry(3.86,3.86),new T.MeshBasicMaterial({map:halo,transparent:true,depthWrite:false}));ground.rotation.x=-Math.PI/2;o.add(ground);
   const a=new T.Mesh(new T.RingGeometry(1.23,1.31,60),gold);a.rotation.x=-Math.PI/2;a.position.y=.014;o.add(a);
   const b=new T.Mesh(new T.RingGeometry(1.34,1.38,60),rim);b.rotation.x=-Math.PI/2;b.position.y=.018;o.add(b);
   const sparks=Array.from({length:10},()=>{const m=new T.Sprite(sparkleMat);o.add(m);return m});
   markers.push({o,sparks});
 }
 const koi=new T.Group(),white=new T.MeshLambertMaterial({color:0xfffee9}),orange=new T.MeshLambertMaterial({color:0xff702b,emissive:0x853208});
 function part(x,y,z,a,b,c,mat,rot=0){const m=new T.Mesh(new T.SphereGeometry(1,10,7),mat);m.position.set(x,y,z);m.scale.set(a,b,c);m.rotation.z=rot;koi.add(m)}
 part(0,0,0,.43,.263,.21,white);part(-.19,.04,0,.24,.25,.209,orange);
 part(.13,.012,0,.086,.247,.212,orange,.12);
 for(const s of [1,-1]){
  part(.42,s*.101,0,.23,.093,.064,orange,s*.65);part(-.238,.046,s*.201,.044,.054,.026,new T.MeshBasicMaterial({color:0x17344a}));
  part(.02,-.085,s*.173,.115,.075,.08,gold,.4);
 }
 const coins=fish.map(f=>{let o=koi.clone();scene.add(o);const spark=new T.Sprite(sparkleMat);scene.add(spark);return {o,spark,...f}});
 const fx=[];
 function burst(p){
   for(let i=0;i<23;i++){
    let sprite=new T.Sprite(sparkleMat);scene.add(sprite);sprite.position.set(p.x,1.2,p.z);
    fx.push({sprite,age:0,a:i*2.4,speed:Math.random()*4+1});
   }
 }
 function update(t,dt,state,hidden){
   markers.forEach(({o,sparks},i)=>{
    o.visible=!hidden&&(!state.done.includes(i)||state.target===i)&&d2(spots[i],state)<5.8;
    if(!o.visible)return;
    o.rotation.y=.85*t;sparks.forEach((sp,j)=>{
      const a=j*2.526,age=(t*.56+j*.19)%1;
      sp.position.set(1.04*Math.sin(a),age*1.87,1.04*Math.cos(a));sp.scale.setScalar(.09*Math.sin(age*Math.PI));
    });
   });
   for(const f of coins){
     f.o.visible=f.spark.visible=!hidden&&!state.found.includes(f.id)&&d2(f,state)<17;
     if(!f.o.visible)continue;
     const t1=t*2.63+f.id;
     f.o.position.set(f.x,1+.16*Math.sin(t1),f.z);f.o.rotation.set(0,t1*.56,.17*Math.sin(t1));
     f.spark.position.set(f.x+.26,1.38+.1*Math.sin(t1),f.z+.05);f.spark.scale.setScalar(.34+.15*Math.cos(t1*1.7));
   }
   for(let i=fx.length-1;i>=0;i--){let v=fx[i];v.age+=dt;
    v.sprite.visible=!hidden;v.sprite.position.x+=Math.cos(v.a)*dt*v.speed;v.sprite.position.z+=Math.sin(v.a)*dt*v.speed;v.sprite.position.y+=dt*(v.speed+1-9.2*v.age);
    v.sprite.scale.setScalar(.42*(1-v.age));if(v.age>=1){scene.remove(v.sprite);fx.splice(i,1)}
   }
 }
 return {burst,update};
}
