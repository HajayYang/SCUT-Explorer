import * as T from 'three';

// A few seeded, cut-out leafy branch cards per crown, real trunks and branching joints.
// Use the same geometry on all trees so the static pass can instance them.
export function vegetation(paint,stick,cyl) {
 let seed=782;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const pi=Math.PI, sin=Math.sin, cos=Math.cos;
 const card=new T.PlaneGeometry(1,1);
 const bark='#665544', branch='#615241';
 function foliage(kind) {
   const map=paint(512,512,(g,w,h)=>{
     const rgb=kind===0?[87,121,55]:kind===1?[116,141,66]:[74,111,52];
     const clusters=[];
     for(let i=0;i<56;i++){
       const a=i*2.39996,r=Math.sqrt((i+.5)/56)*(.245+.19*random());
       const x=w*(.5+r*cos(a)),y=h*(.52+r*sin(a)*.95);
       g.beginPath();g.lineWidth=1+random()*1.75;g.strokeStyle='#574e37';
       g.moveTo(256,381);g.quadraticCurveTo((256+x)/2,315,x,y);g.stroke();
       clusters.push({x,y,scale:.48+random()*.71});
     }
     for(const {x,y,scale} of clusters.sort((a,b)=>b.y-a.y)){
       for(let j=0;j<146;j++){
         const a=random()*2*pi,r=Math.sqrt(random())*scale*56;
         const px=x+r*cos(a),py=y+r*sin(a)*.81;
         const shade=.42+random()*.46+.4*(1-py/h)+.29*(y-py)/42;
         const color=(kind===2&&random()<.11?[237,158,151]:rgb).map(c=>Math.round(c*shade));
         g.fillStyle='rgb('+color.join(',')+')';
         g.beginPath();g.ellipse(px,py,2.4+random()*2.1,5+random()*5,a+random(),0,2*pi);g.fill();
       }
     }
   });
   const mat=new T.MeshLambertMaterial({map,alphaTest:.48,side:T.DoubleSide,emissive:0x0e1506});
   mat.shadowSide=T.DoubleSide;
   return mat;
 }
 const mats=[foliage(0),foliage(1),foliage(2)];
 function leaves(parent,x,y,z,w,h,a,tilt,k,cast){
   const m=new T.Mesh(card,mats[k]);
   m.position.set(x,y,z);m.scale.set(w,h,1);m.rotation.set(tilt,a,(random()-.5)*.45,'YXZ');
   m.receiveShadow=true;m.castShadow=cast;parent.add(m);
 }
 function tree(parent,x,z,s,bloom,far=false){
   const a0=random()*pi,k=random()<.69?0:1;
   s*=.96+.15*random();
   const height=(3.17+random()*1.58)*s;
   cyl(x,height/2,z,.093*s,.19*s,height,bark,9);
   const n=far?4:6;
   for(let i=0;i<n;i++){
     let a=i*pi*2/n+a0,dx=cos(a)*s,dz=sin(a)*s;
     const ty=height+(.29+random()*1.03)*s;
     const mx=x+dx*.95,mz=z+dz*.95,my=ty-.87*s;
     stick(x,(2.14+.74*random())*s,z,mx,my,mz,.10*s,branch,6);
     stick(mx,my,mz,x+2.03*dx,ty,z+2.03*dz,.054*s,branch,5);
     if(!far)stick(mx,my,mz,x+dx*1.43+.71*dz,ty+.55*s,z+dz*1.43-.71*dx,.038*s,branch,5);
     leaves(parent,x+dx*1.88,ty+random()*.64*s,z+dz*1.88,(3.82+random()*1.19)*s,(3.10+random()*.87)*s,pi/2-a,-.4-random()*.32,bloom?2:k,true);
     if(!far)leaves(parent,x+dx*1.37,ty+.34*s,z+dz*1.37,3.30*s,3.23*s,pi-a,-.86-random()*.6,k,true);
   }
   for(let i=0;i<3;i++)leaves(parent,x,height+(1.6+random()*.87)*s,z,4.94*s,4.39*s,a0+i*1.047,-.48*i,bloom?2:1,true);
 }
 function bush(parent,x,z,r,flowers=false,y=0){
   const a=random()*pi;
   for(let i=0;i<3;i++)leaves(parent,x,y+.45*r,z,2.15*r,1.46*r,a+i*1.047,-.32-i*.2,flowers&&i===1?2:0,i===1);
 }
 return {tree,bush};
}

