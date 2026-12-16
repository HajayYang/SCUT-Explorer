import {develop} from './materials.js';
import {vegetation} from './nature.js';
import * as T from 'three';
import {buildResidences} from './residences.js';
import {buildSports} from './sports.js';
import {axial,axisAngle,worldPoint,unit,paintSite,bridges,roads,divider,campusEdge,lakes,islands,surfaceMask} from './campus.js';
import { buildLibrary } from './library.js';
import { buildHalls } from './halls.js';
import { buildHeritage } from './heritage.js';
import { buildTeaching } from './teaching.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PI=Math.PI,tau=PI*2;
function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
export function paint(w,h,fn){
 const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
export function landscape(scene,logo){
 const rnd=random(1934),range=(a,b)=>a+(b-a)*rnd(),pick=list=>list[Math.floor(rnd()*list.length)];
 const campus=new T.Group(), moving=new T.Group(),walls=[],circles=[];
 let ground=campus,dynamic=moving;
 function axialGroup(offset){
   const pos=axial(0,offset);
   const wallStart=walls.length, circleStart=circles.length;
   ground=new T.Group();dynamic=new T.Group();
   for(const g of [ground,dynamic]){
     g.rotation.y=axisAngle;g.position.set(pos.x,0,pos.z);
   }
   campus.add(ground);moving.add(dynamic);
   return ()=>{
     for(const b of circles.slice(circleStart))Object.assign(b,axial(b.x,b.z+offset));
     const boxes=walls.splice(wallStart);
     for(const b of boxes){
       const nx=Math.ceil(2*b.a/.94),nz=Math.ceil(2*b.b/.94);
       const w=2*b.a/nx,d=2*b.b/nz;
       for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
          const p=axial(b.x-b.a+w*(i+.5),b.z+offset-b.b+d*(j+.5));
          rect(p.x,p.z,w*.5+d*.866,d*.5+w*.866,b.h);
       }
     }
     ground=campus;dynamic=moving;
   };
 }
 const rect=(x,z,w,d,h=16)=>walls.push({x,z,a:w/2,b:d/2,h});
 const treeHit=(x,z,r,h=3)=>circles.push({x,z,r,h});
 const materials={},ico=new T.IcosahedronGeometry(1,0),ball=new T.IcosahedronGeometry(1,1),cube=new T.BoxGeometry(1,1,1), cyls={};
 function mat(c){
  if(c?.isMaterial)return c;
  return materials[c]??=new T.MeshLambertMaterial({color:c});
 }
 const tex=(t,extras={})=>new T.MeshLambertMaterial({map:t,...extras});
 function mesh(g,c,x,y,z,sx,sy,sz,cast=true,rot=0,parent=ground){
   const m=new T.Mesh(g,mat(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.y=rot;
   m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;
 }
 const box=(x,y,z,w,h,d,c,rot=0,cast=h>.08)=>mesh(cube,c,x,y,z,w,h,d,cast,rot);
 const blob=(x,y,z,w,h,d,c,detail=false,cast=true)=>mesh(detail?ball:ico,c,x,y,z,w,h,d,cast,rnd()*tau);
 const cyl=(x,y,z,rt,rb,h,c,sides=10,cast=true)=>{
    const k=sides+'_'+(rt/rb).toFixed(2);
    const g=cyls[k]??=new T.CylinderGeometry(rt/rb,1,1,sides);
    return mesh(g,c,x,y,z,rb,h,rb,cast);
 };
 function stick(ax,ay,az,bx,by,bz,r,c,n=7){
   const vec=new T.Vector3(bx-ax,by-ay,bz-az);
   const m=cyl((ax+bx)/2,(ay+by)/2,(az+bz)/2,r,r,vec.length(),c,n);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),vec.normalize());return m;
 }
 const plane=new T.PlaneGeometry(1,1);
 function sign(x,y,z,w,h,c,rot=0){
    const m=mesh(plane,c,x,y,z,w,h,1,false,rot);return m;
 }
 function disc(x,z,y,r,c,inner=0,segments=100){
   const m=mesh(new T.RingGeometry(inner,r,segments),c,x,y,z,1,1,1,false);m.rotation.x=-PI/2;return m;
 }
 // Shared paving textures. World-space repeats keep the tile size constant across the paths.
 const pebble=paint(1024,1024,(g,w,h)=>{
   g.fillStyle='#897c72';g.fillRect(0,0,w,h);
   for(let j=0;j<12;j++)for(let i=-1;i<9;i++){
    const x=i*128+(j%2)*64,y=j*h/12;
    g.fillStyle=pick(['#c7c5bd','#c2beb5','#ccc7bb','#c5bfb2','#c2bbb2','#c7c3bd']);g.fillRect(x+1,y+1,126,h/12-2);
    g.fillStyle='#dfded8';g.fillRect(x+2,y+1,124,1.5);
   }
   for(let i=0;i<40000;i++){g.fillStyle=rnd()>.5?'#91664612':'#ffffff28';g.fillRect(rnd()*w,rnd()*h,rnd()*3,1+rnd()*2)}
 });
 const grass=paint(512,512,(g,w,h)=>{
   g.fillStyle='#798d4e';g.fillRect(0,0,w,h);
   for(let i=0;i<12700;i++){
    const x=rnd()*w,y=rnd()*w; g.fillStyle=pick(['#4b9a4c29','#e0f99252','#82c55e68','#cdf38075']);
    g.beginPath();g.moveTo(x,y);g.lineTo(x+range(3,11),y+1);g.lineTo(x+range(1,6),y-range(1,6));g.fill();
   }
 });
 const pavements={};
 function pave(x,z,w,d,y=.013,type=pebble,shade='#ffffff'){
    const step=type===grass?4:6, k=[type.id,w,d,shade].join(':');
    if(!pavements[k]){let t=type.clone();t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(w/step,d/step);t.needsUpdate=true;pavements[k]=tex(t,{color:shade})}
    const m=mesh(plane,pavements[k],x,y,z,w,d,1,false);m.rotation.x=-PI/2;
 }
 const cream='#fff2d5', stone='#dfc8a2', dark='#284452', brown='#7c513a', leaf=['#2f9661','#60b445','#78c347','#419c50','#9ccf42','#46ad70'];

 const surface=surfaceMask();
 const siteTexture=paint(3000,3440,g=>{g.scale(2,2);paintSite(g)});
 const terrainMat=tex(siteTexture);
 const wave={value:0};
 const center=worldPoint(750,860);
 const surfacePlane=mesh(plane,terrainMat,center.x,.001,center.z,540,619.2,1,false);
 surfacePlane.rotation.x=-PI/2;
 box(0,-.16,0,2800,.2,2800,'#b9dccc',0,false);
 buildTeaching(T,campus,rect);
 buildResidences(T,campus,rect);
 buildSports(T,campus,rect);
 buildHalls(T,campus,rect,paint);
 buildHeritage(T,campus,rect);
 const finishPlaza=axialGroup(21);
 buildLibrary(T,ground,rect);
 // Plaza
 disc(0,-21,.037,21.6,'#d7b393');
 for(const [r,c,y] of [[21,'#eee3ce',.04],[18.9,'#9bacac',.043],[15.5,'#dbb292',.046],[15.1,'#f2e0ca',.049],[12.8,'#d8b18f',.051],[11.9,'#b5beba',.053],[9.6,'#fae3c6',.056],[6.4,'#bc8e6c',.06],[6,'#ffefd6',.063],[5.6,'#758556',.066]])disc(0,-21,y,r,c);
 for(let i=0;i<32;i++){
   const a=i*PI/16;box(Math.sin(a)*13.5,.068,-21+Math.cos(a)*13.5,.057,.003,15.5,'#d5bca1',a);
 }
 cyl(0,.23,-21,5.25,5.37,.34,'#c6beab',80);cyl(0,.42,-21,5.11,5.11,.08,'#6c844d',80,false);
 treeHit(0,-21,5.21,.85);
 const logoMap=new T.Texture(logo);logoMap.colorSpace=T.SRGBColorSpace;logoMap.needsUpdate=true;
 const print=tex(logoMap,{alphaTest:.35,side:T.DoubleSide});
 const school=tex(paint(1380,288,(g,w,h)=>{
    g.font='bold 260px Arial';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fffefa';g.fillText('I',142,154);g.fillText('SCUT',885,154);
    g.fillStyle='#e82836';g.beginPath();g.moveTo(342,248);g.bezierCurveTo(160,113,256,9,342,95);g.bezierCurveTo(428,9,524,113,342,248);g.fill();
 }),{alphaTest:.5,side:T.DoubleSide});
 sign(0,1.29,-17.48,7.4,1.56,school);
 const flags=[];
 const redFlag=paint(384,256,g=>{
    g.fillStyle='#f12729';g.fillRect(0,0,384,256);
    function star(x,y,r,rot=0){g.beginPath();for(let i=0;i<10;i++){let a=i*PI/5-PI/2+rot,b=i%2?r*.382:r;g.lineTo(x+b*Math.cos(a),y+b*Math.sin(a))}g.fillStyle='#ffde47';g.fill()}
    star(64,64,38);for(let [x,y] of [[128,13],[154,38],[154,77],[128,103]])star(x,y,12.8,Math.atan2(64-y,64-x)+PI/2)
 });
 const uniFlag=paint(384,256,g=>{g.fillStyle='white';g.fillRect(0,0,384,256);g.drawImage(logo,20,76,104,104);g.fillStyle='#104485';g.font='bold 37px STXingkai,KaiTi,serif';g.fillText('鲤工漫游',135,143)});
 for(let j=0;j<2;j++){
    let x=j===0?-1.33:1.33,h=j===0?14:12.5;
    cyl(x,h/2,-21,.055,.11,h,'#f2f3e9');blob(x,h,-21,.14,.14,.14,'#edba48');
    let f=new T.Mesh(new T.PlaneGeometry(3.14,2.09,16,2).translate(1.57,0,0),tex(j===0?redFlag:uniFlag,{side:T.DoubleSide}));f.position.set(x,h-1.17,-21);dynamic.add(f);flags.push(f);
 }
 const nature=vegetation(paint,stick,cyl);
 // Shade trees and flowering borders
 function tree(x,z,s=1,flower=false,hit=true){
    if(hit)treeHit(x,z,.32*s,8);
    circles.push({x,z,r:3.08*s,h:8.1*s,base:3.42*s});
    nature.tree(ground,x,z,s,flower);
 }
 function bush(x,z,r=1,flowers=false){nature.bush(ground,x,z,r,flowers)}
 function border(x,z,w,d,n=18){
   for(let i=0;i<n;i++)nature.bush(ground,x+range(-.5,.5)*w,z+range(-.5,.5)*d,range(.31,.69),true);
 }
 const banner=tex(paint(256,640,(g,w,h)=>{
   g.fillStyle='#305263';g.fillRect(0,0,w,h);g.fillStyle='#ffd578';g.fillRect(0,610,w,30);g.drawImage(logo,38,35,180,180);
   g.textAlign='center';g.fillStyle='#fffde8';g.font='bold 66px Microsoft Yahei,sans-serif';
   for(let i=0;i<4;i++)g.fillText('大学城校区'[i],128,304+70*i);
   g.fillText('区',128,584);
 }),{side:T.DoubleSide});
 const lantern=new T.MeshLambertMaterial({color:0xfff5d7,emissive:0xffcf81,emissiveIntensity:.04});
 function lamp(x,z,b=false,dir=1){
    treeHit(x,z,.15,4);cyl(x,2.02,z,.055,.102,4,dark);cyl(x,.32,z,.136,.215,.6,dark);
    cyl(x,4,z,.23,.1,.24,dark);cyl(x,4.34,z,.29,.22,.49,lantern,8);cyl(x,4.69,z,.05,.385,.24,dark,6);blob(x,4.87,z,.09,.12,.09,'#e0af51');
    if(b){box(x+dir*.48,3.85,z,1.14,.05,.065,dark);sign(x+dir*.49,2.77,z,.813,2.032,banner)}
 }
 function seat(x,z,dir){
    for(let i=0;i<4;i++)box(x+dir*(i*.17-.25),.55,z,.156,.085,2.65,'#bc6938');
    for(const dz of [-.97,.97]){
      box(x,.29,z+dz,.56,.47,.14,dark);
      box(x+dir*.35,.85,z+dz,.075,.81,.11,dark)
    }
    for(let i=0;i<3;i++)box(x+dir*.354,.8+i*.164,z,.089,.14,2.65,'#c4743d');
    rect(x,z,.78,2.65,1.3);
 }

 for(let i=0;i<28;i++){
   const a=i*tau/28;bush(4.38*Math.sin(a),-21+4.38*Math.cos(a),Math.cos(a)>.6?.47:.86,true)
 }
 for(const s of [-1,1]){
   for(const [u,v,r] of [[11.8,-43.5,.79],[16.1,-42.7,.81],[21.3,-41.4,.77],[26,-39.5,.89]]){
     cyl(s*u,.13,v,1.41,1.47,.26,'#cdc4b7',12,false);
     cyl(s*u,.266,v,1.23,1.23,.02,'#91bc59',12,false);
     tree(s*u,v,r);bush(s*u+.52,v+.54,.62,true);
   }
 }
 finishPlaza();
 const fallen=tex(paint(48,64,g=>{
   g.fillStyle='#886636';g.beginPath();g.moveTo(24,2);
   g.bezierCurveTo(5,27,2,39,24,62);g.bezierCurveTo(46,39,43,27,24,2);g.fill();
   g.strokeStyle='#c29c67';g.lineWidth=2;g.beginPath();g.moveTo(24,14);g.lineTo(24,60);g.stroke();
 }),{alphaTest:.5});
 const finishMall=axialGroup(0);
 pave(0,82,28,124,.016);
 for(const side of [-1,1]){
   for(const x of [3.45,10.7,12.4])box(x*side,.024,81,.21,.013,122,'#756b5a',0,false);
   for(const z of [38,68,99,129]){
     box(side*7.22,.043,z,6.87,.055,20.5,'#9b9386',0,false);
     pave(side*7.22,z,6.54,20.13,.074,grass);
     for(const n of [-1,1]){
       tree(9.2*side,z+n*6.7,range(.87,1.09),z===68&&n===1);
       bush(8.34*side,z+n*6.55,1.15,true);
       border(7.3*side,z+n*9.3,5.8,.96,18);
       lamp(4.2*side,z+n*7.9,true,side);
     }
     seat(11.2*side,z,-side);
     for(let i=0;i<128;i++){
       const a=side*range(4.2,9.4),b=z+range(-8,8);
       const m=mesh(plane,fallen,a,.079,b,.048+range(0,.09),.08,1,false);
       m.rotation.set(-PI/2,0,range(0,tau));
     }
   }
   for(const z of [32,61,93,122]){
     bush(side*12.65,z,1.17,true);tree(side*12.8,z,.85,z===61);
   }
 }
 // Street-level details are outside the main walking line. All parts are instanced
 // by the static pass; no downloaded assets or brands.
 const rimGeo=new T.TorusGeometry(.324,.018,6,32);
 function bicycle(x,z,paintColor){
   const metal='#838987',tire='#262a2a';
   const bar=(x1,y1,x2,y2,r,c=paintColor)=>stick(x+x1,y1,z,x+x2,y2,z,r,c);
   for(const dx of [-.54,.54]){
     mesh(rimGeo,tire,x+dx,.36,z,1,1,1,true);
     mesh(rimGeo,metal,x+dx,.36,z,.916,.916,.916,false);
     for(let i=0;i<6;i++){
       const a=i*PI/6,u=.299*Math.cos(a),v=.299*Math.sin(a);
       bar(dx-u,.36-v,dx+u,.36+v,.003,metal);
     }
   }
   bar(-.54,.36,-.08,.334,.018);bar(-.54,.36,-.215,.82,.018);
   bar(-.08,.334,-.237,.91,.026);bar(-.08,.334,.36,.78,.028);
   bar(-.215,.81,.36,.78,.023);bar(.54,.36,.335,.886,.024);
   bar(.335,.886,.284,1.04,.016,metal);
   stick(x+.284,1.04,z-.237,x+.284,1.04,z+.237,.017,tire);
   box(x-.22,.921,z,.24,.054,.127,tire);
   box(x+.52,.88,z,.285,.03,.287,metal);
   for(let j=0;j<=4;j++){
     for(const side of [-1,1])stick(x+.383+j*.069,.88,z+side*.135,x+.383+j*.069,1.069,z+side*.155,.006,metal);
   }
   box(x+.52,1.07,z,.292,.014,.317,metal);
   stick(x-.1,.34,z,x-.29,.022,z+.15,.012,tire);
   rect(x,z,1.7,.48,1.12);
 }
 for(const side of [-1,1]){
   for(const stop of [36,94,124]){
     for(let j=0;j<3;j++)bicycle(side*13.1,stop+j*.715,['#397d81','#a78a3b','#627b92'][(j+stop)%3]);
   }
   for(const stop of [24,55,86,115,141]){
     box(side*3.12,.024,stop,.24,.012,.795,'#5f6465',0,false);
     for(let j=-5;j<=5;j++)box(side*3.12,.033,stop+j*.067,.19,.007,.029,'#272729',0,false);
   }
 }
 finishMall();
 const finishGate=axialGroup(80);
 pave(0,80,32,26,.018);
 box(0,.01,69,51,.04,5.7,'#676968',0,false);
 for(let i=-4;i<=4;i++)box(i*.93,.035,69,.54,.005,4.7,'#fff9e7');
 for(const s of [-1,1]){
   box(s*9,.033,82,.39,.025,20,'#c99469');
   for(let i=0;i<6;i++)box(s*4.6,.03,73.8+i*3,8.5,.012,.12,'#aa9e8a');
 }
 // Landmark stone with a lightly mottled face and relief-like accents
 const granite=tex(paint(768,384,(g,w,h)=>{
    g.fillStyle='#d4c1a4';g.fillRect(0,0,w,h);
    for(let i=0;i<12000;i++){g.fillStyle=pick(['#633a1221','#86502614','#fffae94a']);g.fillRect(rnd()*w,rnd()*h,rnd()*4,rnd()*3)}
 }));
 const title=tex(paint(1600,370,(g,w,h)=>{
    g.font='263px STXingkai,STKaiti,KaiTi,serif';g.textAlign='center';g.textBaseline='middle';
    for(let i=0;i<6;i++){
     let x=147+i*260,y=203+[0,-17,5,-10,6,-5][i];
     g.lineWidth=8;g.strokeStyle='#ffe7bd';g.strokeText('华南理工大学'[i],x,y+4);
     g.fillStyle='#741b18';g.fillText('华南理工大学'[i],x,y-3);g.fillStyle='#bf221c';g.fillText('华南理工大学'[i],x+1,y+1);
    }
 }),{alphaTest:.35});
 const stoneX=0,stoneZ=71.92;
 const outline=[[-3.8,0],[-3.83,1.52],[-3.65,2.07],[-3.23,2.29],[-1.23,2.63],[.34,2.72],[2.48,2.43],[3.27,2.17],[3.65,1.63],[3.87,.16],[3.29,0]];
 const shape=new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)));
 const stoneGeo=new T.ExtrudeGeometry(shape,{depth:1.32,bevelEnabled:true,bevelSegments:2,bevelThickness:.32,bevelSize:.21});
 const uv=stoneGeo.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/8+.5,uv.getY(i)/4);
 mesh(stoneGeo,granite,stoneX,.37,stoneZ-.75,.81,.81,1);
 sign(stoneX,1.47,stoneZ+.91,5.75,1.37,title);
 rect(stoneX,stoneZ+.12,6.87,2.56,2.76);
 for(let i=0;i<3;i++)box(0,.075+i*.12,72.44,9.66-i*.46,.13,4.15-i*.48,i%2?'#ebdfca':'#ddd5c5');
 box(stoneX,.413,72.34,8.59,.066,3.02,'#5b774a');
 for(let i=0;i<84;i++){
   const a=tau*i/84,u=3.63*Math.sin(a),v=72.07+1.31*Math.cos(a);
   nature.bush(ground,u,v,.34,true,.42);
 }
 const motto=tex(paint(8*192,192,(g,w,h)=>{
    g.textAlign='center';g.textBaseline='middle';g.font='bold 156px STXingkai,KaiTi,serif';
    [...'博学慎思明辨笃行'].forEach((ch,i)=>{
       g.fillStyle='#543731';g.fillText(ch,i*192+101,103);
       g.fillStyle='#fffcf0';g.fillText(ch,i*192+96,99);
    });
 }),{alphaTest:.36});
 for(const s of [-1,1]){
   const x=15.5*s;
   box(s*9.3,.075,72.41,8.24,.144,3.28,'#708849',0,false);
   for(let k=0;k<4;k++){
     const px=s*(6.34+k*1.93),index=s<0?3-k:k+4;
     const block=box(px,.82,73.19,1.29,1.57,.45,'#8b4b41');
     block.rotation.x=-.46;
     box(px,.21,73.19,1.31,.41,1.14,'#623f38');
     const face=sign(px,.935,73.399,1.24,1.36,motto);
     face.rotation.x=-.46;
     face.geometry=plane.clone();const uv=face.geometry.attributes.uv;
     for(let j=0;j<uv.count;j++)uv.setX(j,(index+uv.getX(j))/8);
     rect(px,73.19,1.28,1.19,1.7);
     for(const v of [-.51,.51])bush(px+v,72.03,1.24);
   }
   for(let i=0;i<34;i++)nature.bush(ground,s*(5.4+.232*i),74.02,.29,true,.16);
   for(let j=0;j<2;j++){
     let a=x+j*s*2.3;
     box(a,2.08,72.54,1.66,4.16,1.38,'#b29879');
     for(let i=0;i<6;i++)box(a,.49+i*.61,72.54,1.7,.57,1.43,'#ead5b1');
     for(let i=0;i<4;i++)box(a,3.9+i*.17,72.54,1.59,.12,1.38,'#839899');
     box(a,4.65,72.54,2,.24,1.78,cream);box(a,.21,72.54,1.94,.43,1.66,'#6e756c');
     rect(a,72.54,1.83,1.6,4.65);
   }
   box(20.6*s,1,72.54,4,2,1,'#e4cdb1');rect(20.6*s,72.54,4,1,3);
   box(20.6*s,2.78,72.54,4,.12,.21,dark);
   for(let j=0;j<8;j++)box((18.7+j*.53)*s,2.4,72.54,.075,.9,.08,dark);
   lamp(s*14.4,73.5,true,-s);
   for(let i=0;i<7;i++)bush(s*(15+i*1.2),74.22,1.3,true);
   for(let i=0;i<7;i++)bush(s*(14.8+rnd()),76+i*1.8,1.7,true);
   tree(15.86*s,75.8,1.24);
   tree(s*6.85,65.4,.88);
   tree(13*s,66,1.03);
   for(let i=0;i<9;i++)bush((7+i)*s,65.5,.87,true);
 }
 sign(15.5,2.7,73.27,1.29,1.29,print);
 // Teal campus wayfinding totem
 function wayfinder(x,z){
   cyl(x,1.67,z,.078,.11,3.34,dark);blob(x,3.4,z,.127,.14,.127,'#f0b642');
   ['图书馆    ↑','←    田径场','博学广场  ↗'].forEach((v,i)=>{
     const a=x+[.24,-.33,.29][i],y=2.93-i*.59;
     const t=tex(paint(512,102,(g,w,h)=>{g.fillStyle=i===1?'#16707b':'#158796';g.fillRect(0,0,w,h);g.fillStyle='#fffbea';g.font='bold 67px Microsoft Yahei, sans-serif';g.textAlign='center';g.fillText(v,256,76)}));
     box(a,y,z+.05,2.52,.5,.15,'#e0ae5f');sign(a,y,z+.135,2.5,.49,t);
   });
   treeHit(x,z,.23,3.5);
 }
 wayfinder(13.5,76.2);
 border(13.78,76.25,1.35,1.13,30);

 for(const side of [-1,1]){
   for(let j=0;j<13;j++){
     const x=side*(13.6+rnd()*.3),z=76.5+j*.95;
     bush(x,z,.86,true);
   }
 }
 for(const side of [-1,1]){
  for(let i=0;i<4;i++) {
    const x=side*(6.02+1.16*i),z=77.4;
    cyl(x,.37,z,.081,.102,.71,'#626666',16);
    cyl(x,.694,z,.084,.084,.069,'#f1e9cf',16);
    cyl(x,.745,z,.081,.084,.04,'#363b3c',16);
    cyl(x,.066,z,.146,.146,.083,'#414243',16);
    treeHit(x,z,.114,.78);
  }
  for(let j=0;j<3;j++)box(side*(8.87+j*.118),.055,84,.065,.02,15.5,'#bfa675',0,false);
 }
 finishGate();
 // Lakeside walkways and the two pedestrian links across the divided road.
 for(const bridge of bridges){
   for(let i=1;i<bridge.points.length;i++){
     const a=worldPoint(...bridge.points[i-1]),b=worldPoint(...bridge.points[i]);
     const len=Math.hypot(a.x-b.x,a.z-b.z),width=bridge.width*unit;
     const yaw=Math.atan2(a.z-b.z,b.x-a.x);
     const deck=new T.Group();
     deck.rotation.y=yaw;deck.position.set((a.x+b.x)*.5,0,(a.z+b.z)*.5);
     campus.add(deck);ground=deck;
     const concrete=bridge.width>=13;
     const n=Math.ceil(len/(concrete?1.18:.42));
     for(let j=0;j<n;j++){
       box((j+.5)*len/n-len/2,.071,0,len/n-.01,.13,width,concrete?(j%3?'#ede2cd':'#ebd6b3'):(j%3?'#d6a36d':'#e2b77e'),0,false);
     }
     if(bridge.name!=='尚学路'&&!(bridge.name==='琴湖栈道'&&i===2))for(const sign of [-1,1]){
       const z=sign*(width/2-.05);
       const count=Math.max(1,Math.round((len-width)/2.8));
       for(let j=0;j<=count;j++)box((len-width)*(j/count-.5),.64,z,.151,1.09,.158,concrete?dark:brown);
       box(0,1.18,z,len-width+.18,.125,.155,concrete?'#516f7a':brown);
       box(0,.64,z,len-width,.057,.08,concrete?'#78989d':brown);
     }
     ground=campus;
   }
 }
 const boulevard=worldPoint(829,707);
 pave(boulevard.x,boulevard.z,13.4,102,.032);
 for(const x of [818,841]){
   for(let py=579;py<=856;py+=22){
     if(Math.min(...[610,710,726,810].map(k=>Math.abs(k-py)))<9)continue;
     const p=worldPoint(x,py);
     cyl(p.x,.078,p.z,1.25,1.34,.13,'#e6d2b0',12,false);
     tree(p.x,p.z,.85,py%3===0);
     bush(p.x+.6,p.z+.64,.87,true);
   }
 }
 for(const py of [589,644,695,756,833]){
   const p=worldPoint(845,py);seat(p.x,p.z,1);
 }
 for(const [x,z] of [[848,735],[914,734],[838,571],[835,852],[943,381],[907,654],[1082,452],[722,886],[709,602],[647,971],[646,1155],[585,841],[411,742],[960,143],[974,305]]){
   const p=worldPoint(x,z);lamp(p.x,p.z,true,-1);
 }
 // Paved forecourts meet the paths at the stairs and the sports hall.
 for(const [px,py,w,d,angle] of [[616,724,34.1,44.2,0],[616,793,13,9,0],
    [665,724,6.6,14,0],[917,944,25.7,6.7,0],[932,960,4.2,9.4,-.3],
    [687,995,21.8,10.1,.54],[673,985,6.4,6.8,.7]]){
    const at=worldPoint(px,py);
    const inset=new T.Group();inset.position.set(at.x,0,at.z);inset.rotation.y=angle;
    campus.add(inset);ground=inset;
    pave(0,0,w,d,.019+px*.000009,pebble,'#e9e9e3');
    for(const s of [-1,1])box(s*(w*.5-.21),.031,0,.124,.006,d,'#ae9f90',0,false);
    ground=campus;
 }
 // Small hall with terracotta fins and glazed entrance.
 function hall(px,py,width,depth,height,name,yaw=0){
   const at=worldPoint(px,py);
   const node=new T.Group();
   node.position.set(at.x,0,at.z);node.rotation.y=yaw;campus.add(node);ground=node;
   box(0,height*.5,0,width,height,depth,'#cb7153');
   box(0,.4,0,width+.5,.8,depth+.5,'#c4b79f');
   for(const side of [-1,1]){
     box(0,height/2,side*depth*.5,width-1,height-1.4,.105,'#528a9c');
     for(let i=-4;i<=4;i++)box(i*(width-1)/9,height/2,side*(depth*.5+.1),.39,height-.6,.54,'#cb6849');
     box(side*width/2,height*.59,0,.21,height*.5,depth-1,'#457488');
     box(side*width/2,height*.45,0,.55,.32,depth-.8,cream);
   }
   box(0,height,0,width+.91,.47,depth+1,cream);
   box(0,height+.29,0,width-1,.17,depth-1,'#618392');
   box(0,3.46,depth/2+.73,8,.34,2.45,cream);
   const graphic=paint(640,104,(g,w,h)=>{
     g.fillStyle='#194f64';g.fillRect(0,0,w,h);g.fillStyle='#fff5cc';g.textAlign='center';
     g.font='bold 69px Microsoft YaHei,sans-serif';g.fillText(name,320,77);
   });
   sign(0,4.31,depth/2+.42,7.13,1.21,tex(graphic));
   if(!yaw)rect(at.x,at.z,width+.5,depth+.5,height);
   else for(let x=-width/2+.5;x<width/2;x+=1)for(let z=-depth/2+.5;z<depth/2;z+=1){
     rect(at.x+x*Math.cos(yaw)+z*Math.sin(yaw),at.z+z*Math.cos(yaw)-x*Math.sin(yaw),1.24,1.24,height);
   }
   ground=campus;
 }
 hall(601,118,25,11,6.2,'第二冷站',.32);
 for(const [x,y,label,yaw] of [[1064,866,'东门',Math.PI/2],[945,51,'北门',Math.PI],[653,1263,'西门',-.8],[151,541,'西三门',-Math.PI/2],[511,383,'东二门',1.24],[436,768,'东一门',1.24],[501,130,'北一门',2.8],[154,758,'西二门',-1.9],[375,991,'西一门',-.85],[122,370,'西四门',-1.58]]){
   const p=worldPoint(x,y);
   const nameTag=tex(paint(222,512,g=>{
     g.fillStyle='#136375';g.fillRect(0,0,222,512);g.fillStyle='#fff9dc';g.font='bold 112px Microsoft YaHei,sans-serif';g.textAlign='center';
     [...label].forEach((letter,j)=>g.fillText(letter,111,168+j*131));
   }));
   for(const side of [-1,1]){
     const px=p.x+side*4.65*Math.cos(yaw),pz=p.z-side*4.65*Math.sin(yaw);
     box(px,1.91,pz,1.18,3.82,1.18,'#dfc6a2',yaw);
     box(px,3.88,pz,1.45,.23,1.46,cream,yaw);rect(px,pz,1.4,1.4,4);
     for(const a of [yaw,yaw+PI])sign(px+.6*Math.sin(a),2,pz+.6*Math.cos(a),1.02,2.48,nameTag,a);
   }
 }
 for(const [px,py] of [[1052,395],[1064,424],[1155,433],[1109,376]]){
   const p=worldPoint(px,py);tree(p.x,p.z,1.09,true);bush(p.x+1,p.z+1,1.63,true);
 }
 for(let i=0;i<105;i++){
    const p=worldPoint(range(849,1190),range(346,852));
    if(surface(p.x,p.z)||surface(p.x+.42,p.z))continue;
    disc(p.x,p.z,.045,range(.12,.33),pick(['#617c43','#778948']),0,16);
    if(i%3===0)for(let j=0;j<8;j++){
      const a=tau*j/8;
      const petal=mesh(ball,j%2?'#cd8a92':'#e5cfc1',p.x+Math.sin(a)*.035,.087,p.z+Math.cos(a)*.035,.031,.066,.025,false,a);
      petal.rotateX(.82);
    }
 }
 // Street trees kept off the roads, the playing fields, and the entrances.
 const occupied=(x,z,r)=>walls.some(b=>Math.abs(x-b.x)<b.a+r&&Math.abs(z-b.z)<b.b+r);
 const groves=[];
 function streetTree(px,py,s=1,flower=false,outer=false){
   const {x,z}=worldPoint(px,py);
   if(!outer&&(surface(x,z)!==1||occupied(x,z,1.7)))return;
   if(groves.some(p=>(x-p.x)**2+(z-p.z)**2<27))return;
   const [u,v]=[x*.5-z*.866,z*.5+x*.866];
   if(!outer&&Math.abs(u)<14&&v>15)return;
   if(!outer&&((px>444&&px<466&&py>730&&py<780)||(px>476&&px<526&&py>359&&py<404)||
     (px>1108&&px<1197&&py>336&&py<414)||(px>889&&px<951&&py>935&&py<988)||
     (px>646&&px<709&&py>956&&py<999)||(px>605&&px<660&&py>779&&py<833)||
     (px>680&&px<731&&py>1012&&py<1059)))return;
   if(!outer&&((px>490&&px<665&&py>974&&py<1214)||(px>367&&px<510&&py>393&&py<662)||
     (px>510&&px<616&&py>865&&py<1001)||(px>594&&px<702&&py>455&&py<652)||
     (px>166&&px<288&&py>516&&py<580)||Math.hypot(x,z)<23))return;
   groves.push({x,z});
   if(!outer)treeHit(x,z,.25*s,7);
   nature.tree(ground,x,z,s,flower,true);
   if(!outer){
     circles.push({x,z,r:2.55*s,h:8*s,base:3.5*s});
     if(rnd()<.54)bush(x+.7,z+.72,1.34,rnd()>.63);
   }
 }
 function plantRow(points,offset,spacing,outer=false){
   for(let j=1;j<points.length;j++){
     const [x,z]=points[j-1],dx=points[j][0]-x,dz=points[j][1]-z;
     const length=Math.hypot(dx,dz);
     for(let i=spacing*.36;i<length;i+=spacing){
       streetTree(x+(i*dx+offset*dz)/length,z+(i*dz-offset*dx)/length,range(.81,1.32),rnd()<.14,outer);
     }
   }
 }
 const perimeter=[...campusEdge,campusEdge[0]];
 plantRow(perimeter,24,21,true);plantRow(perimeter,-17,25);
 for(const road of roads){plantRow(road,14,25);plantRow(road,-14,28)}
 for(const side of [-1,1])plantRow(divider,side*35,22);
 for(const points of lakes)plantRow(points,10,27);
 for(const [px,py,rx,ry,count] of [[829,298,89,103,64],[1270,222,46,78,18],[763,1331,77,68,24],[723,1078,40,50,22],[687,882,25,30,11],[286,285,68,47,15],[624,897,39,42,10],[1060,228,74,62,9]]){
   for(let j=0;j<count;j++)streetTree(px+range(-rx,rx),py+range(-ry,ry),range(.82,1.52),rnd()<.21);
 }
 for(const [px,py,name,angle] of [[842,743,'博学桥',-PI/2],[851,677,'韵湖',-PI/2],[810,845,'博学广场',0],[959,366,'琴湖',0],[751,1123,'月湖',-.63],[895,1003,'文雍广场',axisAngle],[581,826,'东一门',1.26],[632,429,'东二门',1.22]]){
   const {x,z}=worldPoint(px,py);
   const label=tex(paint(512,126,(g,w,h)=>{
     g.fillStyle='#16676b';g.fillRect(0,0,w,h);g.fillStyle='#ffcc78';g.fillRect(0,115,w,11);
     g.font='bold 79px Microsoft YaHei,sans-serif';g.textAlign='center';g.fillStyle='#fff9d9';g.fillText(name,256,87);
   }));
   box(x,.97,z,.137,1.94,.137,dark,angle);treeHit(x,z,.135,2.3);
   box(x,1.77,z,3.62,.91,.17,brown,angle);
   for(const a of [angle,angle+PI])sign(x+.093*Math.sin(a),1.77,z+.093*Math.cos(a),3.57,.88,label,a);
 }
 // Keep the approach to each building clear of the planting.
 for(const [px,py,w,d] of [[898,955,7.1,1.1],[946,955,4.4,1.1],[596,789,6.3,1],[640,789,6.3,1],[442,732,4.5,1.1],[479,736,3.4,1.2]]){
   const p=worldPoint(px,py);
   box(p.x,.16,p.z,w,.31,d,'#d7bf9d');
   for(let i=.5;i<w;i+=.78)bush(p.x+i-w*.5,p.z,.72,true);
   rect(p.x,p.z,w,d,.74);
 }
 develop(campus,terrainMat,wave,pavements,walls,circles);
 mergeStatic(ground,scene);scene.add(dynamic);
 return {walls,circles,surface,update(t,dusk=false){
   lantern.emissiveIntensity=dusk?1.12:.04;
   wave.value=t;
   flags.forEach((f,j)=>{
    const p=f.geometry.attributes.position;
    for(let i=0;i<p.count;i++){let x=p.getX(i);p.setZ(i,x*.11*Math.sin(t*3+j+x*3+p.getY(i)*.81))}
    p.needsUpdate=true;
   });
 }};
}

// Batch static meshes by material. Reuse one GPU draw per combination of texture and vertex layout.
function mergeStatic(node,scene){
 node.updateMatrixWorld(true);const groups=new Map();
 node.traverse(m=>{
   if(!m.isMesh)return;
   if(Array.isArray(m.material)){let a=m.clone();a.matrixAutoUpdate=false;a.matrix.copy(m.matrixWorld);scene.add(a);return}
   let g=m.geometry;
   const k=[m.material.uuid,m.castShadow,m.receiveShadow,!!g.index,Object.keys(g.attributes).sort().join()].join('/');
   if(!groups.has(k))groups.set(k,{m,parts:[]});groups.get(k).parts.push(m);
 });
 for(const {m,parts} of groups.values()){
   let merged;
   if(parts.length>30 && parts.every(q=>q.geometry===m.geometry)){
      merged=new T.InstancedMesh(m.geometry,m.material,parts.length);
      parts.forEach((q,i)=>merged.setMatrixAt(i,q.matrixWorld));
   }else{
      const geometries=parts.map(q=>q.geometry.clone().applyMatrix4(q.matrixWorld));
      const g=geometries.length===1?geometries[0]:mergeGeometries(geometries);
      if(!g)throw Error('geometry merge failed');
      merged=new T.Mesh(g,m.material);
   }
   merged.castShadow=m.castShadow;merged.receiveShadow=m.receiveShadow;merged.matrixAutoUpdate=false;
   scene.add(merged);
 }
}

