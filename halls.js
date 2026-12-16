// The two performance spaces beside the library, after the campus office's
// exterior photographs. Coordinates follow the north-up campus plan.
import {worldPoint} from './campus.js';

export function buildHalls(T, campus, rect, paint) {
  let parent,origin,yaw;
  const {sin,cos,PI}=Math;
  function at(name,x,y,a=0){
    origin=worldPoint(x,y);yaw=a;
    parent=new T.Group();parent.name=name;
    parent.rotation.y=a;parent.position.set(origin.x,0,origin.z);campus.add(parent);
  }
  const solid=color=>new T.MeshLambertMaterial({color});
  const dark=solid(0x213a41),steel=solid(0x627b7e),pale=solid(0xe5e0d5),shadow=solid(0x622f28);
  const trim=solid(0xb26745),rim=solid(0xf3ebd5),step=solid(0xbfb5a9);
  const pane=paint(384,256,(g,w,h)=>{
    const sky=g.createLinearGradient(0,0,0,h);
    for(const [y,c] of [[0,'#336169'],[.27,'#79b3b3'],[.5,'#4d8991'],[.53,'#346470'],[1,'#183843']])sky.addColorStop(y,c);
    g.fillStyle=sky;g.fillRect(0,0,w,h);
    for(const x of [20,50,153,269,349]){
      g.fillStyle='#d0f3ee18';g.fillRect(x,0,x%47+10,h);
    }
    g.fillStyle='#1b3f4c';
    for(let i=0;i<w;i+=96)g.fillRect(i,0,4,h);
    for(let i=0;i<h;i+=64)g.fillRect(0,i,w,4);
  });
  const tile=paint(384,256,(g,w,h)=>{
    g.fillStyle='#88462e';g.fillRect(0,0,w,h);
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      g.fillStyle=['#cb7954','#ce805c','#c77652','#cb7853'][(i*i+3*j+i*j)%4];
      g.fillRect(i*96+1,j*64+1,94.85,62.68);
      g.fillStyle='#ffd4a54f';g.fillRect(i*96+1,j*64+1,95,1.3);
    }
  });
  for(const t of [tile,pane])t.wrapS=t.wrapT=T.RepeatWrapping;
  const terracotta=new T.MeshLambertMaterial({map:tile});
  const glass=new T.MeshLambertMaterial({map:pane,emissive:0x031112});
  const cube=new T.BoxGeometry(),quad=new T.PlaneGeometry();
  function mesh(g,m,x,y,z,angle=0){
    const q=new T.Mesh(g,m);q.position.set(x,y,z);q.rotation.y=angle;
    q.castShadow=q.receiveShadow=true;parent.add(q);return q;
  }
  function box(x,y,z,w,h,d,m,angle=0){
    let g=cube;
    if(m===terracotta||m===glass){
      g=cube.clone();const uv=g.attributes.uv;
      for(let i=0;i<uv.count;i++){
        const u=i<8?d:w,v=i>=8&&i<16?d:h;
        uv.setXY(i,uv.getX(i)*u/4.4,uv.getY(i)*v/3);
      }
    }
    const o=mesh(g,m,x,y,z,angle);o.scale.set(w,h,d);return o;
  }
  function letter(ch,x,y,z,size,angle){
    const t=paint(192,192,g=>{
      g.textAlign='center';g.textBaseline='middle';g.font='900 156px KaiTi,STKaiti,serif';
      g.fillStyle='#693828';g.fillText(ch,99,106);
      g.fillStyle='#fffdeb';g.fillText(ch,94,100);
    });
    const m=new T.MeshLambertMaterial({map:t,alphaTest:.42,emissive:0x342815});
    const o=mesh(quad,m,x,y,z,angle);o.scale.set(size,size,1);o.castShadow=false;
  }
  function stairs(x,z,width,n,depth){
    const h=.15,run=depth/n;
    for(let i=0;i<n;i++){
      const top=(i+1)*h;
      box(x,top*.5,z-(i+.5)*run,width,top,run+.005,step);
      box(x,top-.015,z-i*run,width,.04,.046,pale);
    }
    for(const s of [-1,1]){
      const sx=x+s*(width*.5-.12);
      for(let i=0;i<n;i+=2)box(sx,.56+h*i,z-(i+.5)*run,.038,.87,.038,steel);
      box(sx,.97+h*n/2,z-depth/2,.062,.06,Math.hypot(depth,h*n),steel).rotation.x=Math.atan2(n*h,depth);
    }
  }
  function block(x,z,w,d,h){
    if(!yaw){rect(origin.x+x,origin.z+z,w,d,h);return}
    const nx=Math.ceil(w),nz=Math.ceil(d);
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const u=x+w*((i+.5)/nx-.5),v=z+d*((j+.5)/nz-.5);
      rect(origin.x+u*cos(yaw)+v*sin(yaw),origin.z+v*cos(yaw)-u*sin(yaw),1.18,1.18,h);
    }
  }

  // Lecture hall. Monolithic terracotta masses overlap the glazed foyer,
  // with a projecting stair lantern and a narrow strip window at the eaves.
  at('学术大讲堂',917,920);
  box(0,4.02,-1.5,24.4,8.04,12.1,terracotta);
  box(-4,5.06,-2.36,15.85,10.12,10.17,terracotta);
  box(-4,10.14,-2.36,15.4,.19,9.76,steel);
  box(0,8.06,-1.5,24,.11,11.8,step);
  box(-4.75,4.47,4.45,14.93,8.94,2.22,terracotta);
  box(-4.75,1.04,6.07,14.94,2.08,2.88,terracotta);
  box(-4.75,3.41,6.13,14.87,2.73,2.61,glass);
  box(-4.75,4.88,6.1,14.94,.24,2.92,trim);
  for(let i=0;i<6;i++)box(-4.7,2.33+i*.43,7.53,14.93,.047,.16,dark);
  for(let i=0;i<6;i++)box(-11.85+i*2.62,1.59,7.511,2.11,.19,.026,dark);
  for(const [x,y,w,h] of [[-.75,5.8,3.42,.28],[-6.37,6.48,.29,1.14],[5.86,6.7,1.18,.28],[10.33,5.2,1.54,.21]])box(x,y,x<0?5.58:4.58,w,h,.1,glass);
  box(2.65,6.63,5.68,1.96,13.26,3.32,terracotta);
  box(1.62,8.97,5.6,2.37,8.07,3.36,glass);
  box(3.52,6.64,6.45,2.54,13.28,2.71,terracotta);
  box(2.59,13.26,6.01,4.52,.3,3.74,terracotta);
  box(2.74,12.14,7.825,1.04,.49,.064,glass);
  box(4.805,12.14,7.32,.04,.49,1.03,glass);
  [...'学术大讲堂'].forEach((c,i)=>letter(c,3.49,10.88-i*.87,7.84,.94,0));
  box(8.41,4.08,4.65,1.88,7.99,.4,glass);
  box(5.94,2.33,4.76,2.21,4.23,.53,glass);
  box(5.96,4.49,5.2,2.64,.14,1.47,steel);
  stairs(5.98,7.3,2.35,6,2.36);
  for(const s of [-1,1]){
    box(s*12.23,3.36,-1.82,.19,2.68,9.8,glass);
    for(let i=0;i<8;i++)box(s*12.35,3.37,-6.6+i*1.36,.21,2.92,.082,steel);
  }
  box(0,3.4,-7.61,22.3,3.38,.24,glass);
  for(let i=-7;i<=7;i++)box(i*1.47,3.4,-7.8,.17,3.65,.44,trim);
  block(0,-1.51,24.6,12.47,10.28);
  block(-3.69,6.14,17.06,3.22,10.13);
  block(3.59,6.43,2.61,2.82,13.49);
  block(6,5.91,2.33,2.88,1.12);

  // Concert hall. Generate true elliptical frustums so the splayed ceramic
  // piers, dark slot windows, lettering and silver upper drum share a radius.
  at('音乐厅',696,1008,PI+.54);
  const rx=9.23,rz=5.71;
  function drum(lo,hi,r0,r1,m){
    const g=new T.CylinderGeometry(r1,r0,hi-lo,88);
    const uv=g.attributes.uv;
    for(let i=0;i<178;i++)uv.setXY(i,uv.getX(i)*11.5,uv.getY(i)*(hi-lo)/3);
    mesh(g,m,0,(lo+hi)*.5,0).scale.set(rx,1,rz);
  }
  function radial(theta,r,y,w,h,d,m){
    const a=Math.atan2(rz*sin(theta),rx*cos(theta));
    return box(rx*r*sin(theta),y,rz*r*cos(theta),w,h,d,m,a);
  }
  drum(0,.3,.951,.952,shadow);
  drum(.3,3.12,.95,.995,terracotta);
  drum(3.11,5.57,.948,.997,dark);
  drum(5.56,7.21,1.042,1.07,terracotta);
  drum(7.21,7.36,1.07,1.071,trim);
  drum(7.36,8.85,.885,.885,pale);
  drum(8.85,9.03,.9,.9,steel);
  drum(9.02,9.12,.843,.843,step);
  for(let i=0;i<76;i++){
    const t=2*PI*i/76;
    const w=Math.hypot(rx*cos(t),rz*sin(t))*2*PI/76;
    radial(t,1.004,4.35,w*.7,2.5,.23,terracotta).rotateX(.14);
    if(i>3&&i<25)radial(t,.996,2.56,w*.39,.4,.035,shadow);
    radial(t,.886,8.08,.025,1.5,.031,steel);
  }
  for(let i=0;i<3;i++){
    const t=(i-1)*.29;
    letter('音乐厅'[i],rx*1.069*sin(t),6.46,rz*1.069*cos(t),.97,Math.atan2(rz*sin(t),rx*cos(t)));
  }
  for(const side of [-1,1]){
    const a=side*.95;
    radial(a,1.012,2.64,1.77,3.33,.33,shadow);
    radial(a,1.049,2.62,1.38,3.23,.15,dark);
    radial(a,1.066,2.62,.045,3.23,.11,steel);
    box(side*7.58,.55,3.99,2,1.1,1.14,step);
    stairs(side*7.58,6.65,2,7,2.13);
    block(side*7.58,4.97,2.06,3.46,1.32);
  }
  for(let i=-9;i<=9;i++){
    const d=2*rz*Math.sqrt(1-(i/9.4)**2);
    block(i,0,.98,d,8.91);
  }
}
