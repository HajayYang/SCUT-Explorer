import {worldPoint} from './campus.js';

// The two Qin Lake landmarks are built separately so their silhouettes, as well
// as the street-level details, stay readable from the aerial map.
export function buildHeritage(T, campus, rect) {
  const cube=new T.BoxGeometry();
  const rod=new T.CylinderGeometry(.5,.5,1,8);
  const up=new T.Vector3(0,1,0);
  const mat=color=>new T.MeshLambertMaterial({color});
  const white=mat(0xfaf5e4), stone=mat(0xd6d0bc), cap=mat(0xede4cf);
  const charcoal=mat(0x484852), dark=mat(0x342929), wood=mat(0x744338);
  const vermilion=mat(0xb04d3a), brass=mat(0xedc079), glass=mat(0x527079);
  const tile=mat(0x967b6c), tileLight=mat(0xb49b84), tileGray=mat(0x706a67);
  const concrete=mat(0xa4a19b), roofSlab=mat(0x716e70);
  const recess=mat(0x29343b);
  function part(n,m,x,y,z,w,h,d,g=cube) {
    const o=new T.Mesh(g,m);
    o.position.set(x,y,z);
    o.scale.set(w,h,d);
    o.castShadow=h>.16 && w>.1;
    o.receiveShadow=true;
    n.add(o);return o;
  }
  function beam(n,m,a,b,diam){
    const p=new T.Vector3(...a),q=new T.Vector3(...b);
    const center=p.clone().lerp(q,.5),v=q.sub(p);
    const o=part(n,m,center.x,center.y,center.z,diam,v.length()+.025,diam,rod);
    o.quaternion.setFromUnitVectors(up,v.normalize());
  }
  function section(parent,x,z,yaw=0){
    const node=new T.Group();
    node.position.set(x,0,z);node.rotation.y=yaw;
    parent.add(node);
    return node;
  }
  function surface(w,h,draw){
    const c=document.createElement('canvas');
    c.width=w;c.height=h;draw(c.getContext('2d'));
    const map=new T.CanvasTexture(c);
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=4;
    map.wrapS=map.wrapT=T.RepeatWrapping;
    return new T.MeshLambertMaterial({map});
  }
  function paintedPanel(n,m,x,y,z,w,h,bays=1,rows=1){
    const geom=new T.PlaneGeometry();
    const uv=geom.attributes.uv;
    for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)*bays,uv.getY(i)*rows);
    return part(n,m,x,y,z,w,h,1,geom);
  }

  // Renhouli. The row of old houses steps in and out along the shoreline.
  // Whitewashed stone walls, exposed brick and a newer glazed return frame
  // the three parallel roof ridges of the large hall on the east end.
  const origin=worldPoint(1151,364),yaw=.32;
  const village=section(campus,origin.x,origin.z,-yaw);
  village.name='仁厚里';
  const c=Math.cos(yaw),s=Math.sin(yaw);
  function obstacle(x,z,w,d,h){
    // Slice the angled footprint; keep the long alley between the halls open.
    const span=w*c+d*s,steps=Math.ceil(span/.44),stride=span/steps;
    const cx=origin.x+x*c-z*s,cz=origin.z+x*s+z*c;
    for(let j=0;j<steps;j++){
      const low=j*stride-span/2,high=low+stride;
      const bottom=Math.max((-w/2-high*c)/s,(-d/2+low*s)/c);
      const top=Math.min((w/2-low*c)/s,(d/2+high*s)/c);
      rect(cx+(low+high)/2,cz+(top+bottom)/2,stride,top-bottom,h);
    }
  }
  function masonry(colors,mortar){
    return surface(512,512,g=>{
      g.fillStyle=mortar;g.fillRect(0,0,512,512);
      for(let i=0;i<32;i++)for(let j=-1;j<8;j++){
        g.fillStyle=colors[(i*13+j*7+i*j*3+61)%colors.length];
        g.fillRect(j*64+(i%2)*32,16*i,63,15);
      }
      for(let i=0;i<16;i++){
        g.fillStyle=i%3===0?'#e2d2b312':'#644b3610';
        g.fillRect(i*33,0,15,90+(i*97)%370);
      }
    });
  }
  const brick=masonry(['#c9c2b3','#c4bcab','#beb7af','#bcb8ac','#d4cbbc'],'#a7a399');
  const warm=masonry(['#e8d4b7','#e0cdb3','#d4c5ae','#dac8b1','#d7cfb9'],'#bdb199');
  const red=masonry(['#a45943','#c56f50','#ad6249','#b26856','#d28063'],'#e1ae92');
  const ground=surface(384,384,g=>{
    g.fillStyle='#b6ac9b';g.fillRect(0,0,384,384);
    for(let k=0;k<4;k++)for(let j=0;j<8;j++){
      g.fillStyle=['#e5dcca','#e1d5bf','#eadcc7'][(j+2*k)%3];
      g.fillRect(k*96,48*j,95,47);
    }
  });
  paintedPanel(village,ground,0,.044,.86,26.9,15.6,8,5).rotation.x=-Math.PI/2;
  const gable=new T.BufferGeometry();
  gable.setAttribute('position',new T.Float32BufferAttribute([0,0,-.5,0,1,0,0,0,.5],3));
  gable.setAttribute('uv',new T.Float32BufferAttribute([0,0,.5,1,1,0],2));
  gable.setIndex([0,1,2]);gable.computeVertexNormals();
  function roof(n,w,d,h,high,gray){
    const run=d/2+.21,rise=high+.07;
    const length=Math.hypot(run,rise),pitch=Math.atan2(rise,run);
    const count=Math.ceil(w/.183);
    for(const dir of [-1,1]){
      const roof=part(n,gray?tileGray:tile,0,h+(high-.07)/2,dir*run/2,
        w+.28,.11,length);
      roof.rotation.x=dir*pitch;
      for(let j=0;j<count;j++){
        const x=(j+.5)*(w+.23)/count-(w+.23)/2;
        const rib=part(n,gray?concrete:tileLight,x,h+(high-.07)/2+.075,
          dir*run/2,.063,.07,length+.03);
        rib.rotation.x=dir*pitch;
      }
      part(n,charcoal,0,h-.15,dir*run,w+.24,.12,.15);
      part(n,cap,0,h-.23,dir*(run-.03),w+.19,.075,.12);
      for(const end of [-1,1]){
        part(n,concrete,end*(w/2+.09),h+high/2+.13,dir*run/2,.12,.19,length+.08).rotation.x=dir*pitch;
      }
    }
    part(n,charcoal,0,h+high+.14,0,w+.51,.122,.21);
    part(n,cap,0,h+high+.22,0,w+.45,.07,.18);
    for(const end of [-1,1]){
      part(n,cap,end*(w/2+.17),h+high+.26,0,.15,.19,.18);
    }
  }
  function doorway(n,x,z,w,h,redBase=false){
    const y=.19;
    part(n,dark,x,y+h/2,z+.055,w,h,.11);
    for(const dir of [-1,1]){
      part(n,redBase?wood:cap,x+dir*(w/2+.104),y+h/2,z+.105,.208,h,.24);
      part(n,concrete,x+dir*(w/2+.104),y+.16,z+.118,.26,.32,.28);
      for(let j=0;j<4;j++)
        part(n,wood,x+dir*w*(.068+j*.122),y+h/2,z+.116,.113*w,h-.115,.029);
      part(n,dark,x+dir*w*.23,y+.39,z+.146,w*.43,.067,.045);
      part(n,dark,x+dir*w*.23,y+h-.37,z+.146,w*.43,.067,.045);
      const stud=part(n,brass,x+dir*.096,y+h*.47,z+.151,.105,.065,.105,rod);
      stud.rotation.x=Math.PI/2;
    }
    part(n,redBase?wood:cap,x,y+h+.102,z+.107,w+.46,.20,.252);
    part(n,cap,x,y+h+.21,z+.172,w+.53,.069,.23);
    part(n,concrete,x,.136,z+.213,w+.66,.18,.45);
    part(n,stone,x,.088,z+.49,w+.86,.083,.24);
  }
  function home(x,z,w,d,h,wall,door=null,gray=false){
    const n=section(village,x,z);
    const rise=d*.25;
    part(n,wall,0,h/2,0,w,h,d);
    part(n,concrete,0,.26,0,w+.08,.48,d+.06);
    part(n,stone,0,.53,0,w+.081,.09,d+.07);
    part(n,cap,0,h-.36,0,w+.035,.17,d+.07);
    obstacle(x,z,w,d,h+rise);
    for(const end of [-1,1]){
      part(n,wall,end*w/2,h,0,1,rise,d,gable).rotation.y=end<0?Math.PI:0;
      part(n,concrete,end*(w/2-.081),h/2,d/2,.166,h-.04,.11);
      if(d>=3.4){
        for(let j=-1;j<=1;j++)
          part(n,recess,end*(w/2+.018),h-.64,j*.33,.05,.52,.105);
      }
    }
    roof(n,w,d,h,rise,gray);
    if(door!==null)doorway(n,door,d/2,1.08,2.19);
    return n;
  }
  // Stepped passage houses and narrow light wells in the centre.
  home(-10.16,-2.54,5.14,5.57,3.41,brick,null,true);
  home(-5.12,-4.36,4.01,3.91,3.35,warm);
  home(-5.12,-.41,4.01,2.89,3.14,brick);
  home(-5.12,2.74,4.01,2.86,3.04,brick,-.55);
  home(-1.02,-4.58,3.36,3.93,3.57,brick);
  home(-1.02,.16,3.36,3.67,3.21,warm);
  home(-1.02,4.88,3.36,3.44,3.08,brick,.63);
  home(2.74,.41,3.37,3.42,3.44,brick);
  home(2.74,4.06,3.37,3.26,3.25,warm,.20);
  home(9.45,-4.16,6.44,4.86,3.92,brick,null,true);
  home(9.45,.74,6.44,3.97,3.54,warm);
  const hall=home(9.45,4.53,6.44,2.86,3.24,brick);
  part(hall,red,0,.59,1.455,6.39,.96,.087);
  part(hall,stone,0,1.11,1.455,6.39,.095,.097);
  doorway(hall,0,1.47,1.38,2.28,true);
  part(hall,wood,0,2.84,1.86,6.49,.19,.17);
  part(hall,tile,0,3.033,1.79,6.74,.13,.98).rotation.x=.18;
  for(const x of [-2.93,-1.39,1.39,2.93]){
    part(hall,vermilion,x,1.48,1.86,.165,2.8,.165,rod);
    part(hall,stone,x,.26,1.86,.28,.32,.28,rod);
    part(hall,wood,x,2.67,1.86,.39,.18,.32);
  }
  // The dark octagonal lantern roof stands behind the central lane.
  const lantern=section(village,3.33,-3.86);
  part(lantern,brick,0,1.64,0,4.55,3.26,4.55);
  obstacle(3.33,-3.86,4.55,4.55,5.1);
  for(let k=0;k<3;k++){
    const r=2.82-k*.76;
    part(lantern,roofSlab,0,3.48+k*.56,0,1,1,1,
      new T.CylinderGeometry(k===2?.15:r-1,r,.56,8)).rotation.y=Math.PI/8;
    part(lantern,charcoal,0,3.16+k*.56,0,1,1,1,
      new T.CylinderGeometry(r,r,.098,8)).rotation.y=Math.PI/8;
  }
  // Modern glazed extension at the west end.
  const bay=section(village,-10.16,1.93);
  obstacle(-10.16,1.93,5.12,3.1,3.64);
  part(bay,glass,0,1.81,0,5.12,3.62,3.1);
  for(const y of [.15,1.82,3.62])part(bay,concrete,0,y,0,5.52,.18,3.56);
  for(let j=0;j<=9;j++)part(bay,wood,(j/9-.5)*5.07,1.81,1.565,.052,3.52,.079);
  for(let j=-1;j<=1;j++)part(bay,concrete,j*2.44,.92,1.64,.19,1.8,.18);
  part(bay,charcoal,0,3.75,0,5.34,.10,3.4);
  const name=surface(480,152,g=>{
    g.fillStyle='#603d30';g.fillRect(0,0,480,152);
    g.strokeStyle='#dbb97e';g.lineWidth=5;g.strokeRect(8,8,464,136);
    g.font='bold 113px STKaiti,KaiTi,serif';g.fillStyle='#ffe4a9';
    g.textAlign='center';g.textBaseline='middle';g.fillText('仁 厚 里',240,80,400);
  });
  paintedPanel(hall,name,0,2.744,1.98,1.47,.46);

  // Yifang Pavilion. The original walkway's centre line and floor height
  // carry through the open pavilion between the two pairs of columns.
  const at=worldPoint(970,382);
  const pavilion=section(campus,at.x,at.z);
  pavilion.name='一方亭';
  part(pavilion,stone,0,.075,0,3.72,.129,4.32);
  part(pavilion,cap,0,.138,0,3.55,.008,4.19);
  for(const side of [-1,1]){
    const x=side*1.49;
    for(const z of [-1.64,1.64]){
      part(pavilion,white,x,1.91,z,.226,3.55,.226,rod);
      part(pavilion,stone,x,.30,z,.38,.30,.38);
      part(pavilion,cap,x,.51,z,.33,.124,.33,rod);
      part(pavilion,stone,x,3.40,z,.43,.13,.43);
      part(pavilion,white,x,3.55,z,.60,.157,.60);
      rect(at.x+x,at.z+z,.31,.31,3.71);
    }
    part(pavilion,white,x,3.72,0,.27,.24,3.84);
    part(pavilion,white,0,3.72,side*1.64,3.64,.24,.27);
    part(pavilion,stone,0,3.55,side*1.64,3.04,.073,.13);
    const railX=side*1.742;
    for(const [a,b,count] of [[-2.14,2.04,4],[2.04,5.37,3]]){
      const len=b-a;
      part(pavilion,cap,railX,1.085,(a+b)/2,.15,.12,len);
      part(pavilion,stone,railX,.38,(a+b)/2,.125,.098,len);
      for(let j=0;j<=count;j++){
        if(j===0&&a>0)continue;
        const z=a+j*len/count;
        part(pavilion,white,railX,.68,z,.143,1.09,.143);
        part(pavilion,cap,railX,1.25,z,.207,.115,.207);
      }
      rect(at.x+railX,at.z+(a+b)/2,.115,len,1.21);
    }
  }
  // Curvilinear hip roof. Raise the outer tips separately from the steep
  // pitch at the central finial; stone ridges trace the four diagonals.
  const terracotta=new T.MeshLambertMaterial({color:0xc47d5d,side:T.DoubleSide});
  const radial=10,along=18;
  const point=(r,u)=>[2.56*r*u,3.86+1.49*(1-r)**2.65+.54*u**4*r**3,2.56*r];
  for(let side=0;side<4;side++){
    const n=section(pavilion,0,0,side*Math.PI/2);
    const vertices=[],indices=[];
    for(let i=0;i<=radial;i++)for(let j=0;j<=along;j++){
      const t=i/radial,u=2*j/along-1;
      vertices.push(...point(t,u));
      if(i&&j){
        const a=i*(along+1)+j,b=a-along-1;
        indices.push(b-1,a-1,a);
        if(i>1)indices.push(b-1,a,b);
      }
      if(i===radial&&j)beam(n,white,point(1,u-2/along),point(1,u),.118);
      if(j===along&&i)beam(n,white,point(t-1/radial,1),point(t,1),.143);
    }
    const skin=new T.BufferGeometry();
    skin.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    skin.setIndex(indices);skin.computeVertexNormals();
    part(n,terracotta,0,0,0,1,1,1,skin);
    beam(n,white,point(1,1),[2.69,4.605,2.69],.119);
    for(let i=-3;i<=3;i++){
      const u=i/4;
      beam(n,cap,[u*1.85,3.80,1.85],point(1,u),.062);
    }
  }
  part(pavilion,white,0,5.33,0,.35,.21,.35,rod);
  part(pavilion,white,0,5.65,0,1,1,1,new T.CylinderGeometry(.043,.125,.54,8));
  part(pavilion,cap,0,5.96,0,.107,.13,.107,new T.SphereGeometry(1,9,6));
}
