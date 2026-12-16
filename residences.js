// Pixel coordinates on the SCUT plan at 1500px width. Each wing is represented
// by its centre, width, depth and clockwise angle in the plan's coordinate frame.
// The first wing of each block carries the main entrance and building sign.
export const residenceBlocks = [
  {name:'C1', type:'C', wings:[
    [355,919,44,10,0],[356,888,47,11,0],[373,904,10,24,0],[332,899,10,17,0],
    [329,932,23,8,-40],[328,956,36,8,47]
  ]},
  {name:'C2', type:'C', wings:[[250,866,113,15,45],[267,860,26,13,-43]]},
  {name:'C3', type:'C', wings:[
    [346,816,57,10,0],[366,831,11,23,0],[342,847,50,10,0],[311,827,10,22,0]
  ]},
  {name:'C4', type:'C', wings:[
    [201,747,50,11,0],[221,764,11,24,0],[204,780,36,10,0],[167,759,33,10,-43],[166,781,32,10,45]
  ]},
  {name:'C5', type:'C', wings:[
    [303,778,63,10,0],[303,747,68,11,0],[334,763,10,23,0],[271,759,10,16,0]
  ]},
  {name:'C6', type:'C', wings:[
    [303,690,60,11,0],[308,629,61,10,0],[334,660,10,52,0],[301,660,56,10,0],[268,676,10,20,0]
  ]},
  {name:'C7', type:'C', wings:[
    [172,692,91,11,0],[162,659,91,11,0],[219,677,10,26,0],
    [121,674,10,23,0],[132,640,10,28,0],[155,630,36,10,0]
  ]},
  {name:'C8', type:'C', wings:[
    [199,586,72,14,0],[156,587,11,29,0],[303,581,67,15,0],[342,586,10,23,0]
  ]},
  {name:'C9', type:'C', wings:[
    [301,514,84,15,0],[351,504,10,32,0],[205,505,58,14,0],[170,497,11,32,0]
  ]},
  {name:'C10', type:'C', wings:[
    [316,456,68,11,0],[317,392,78,11,0],[320,424,70,10,0],[356,426,10,58,0],[283,437,10,16,0]
  ]},
  {name:'C11', type:'C', wings:[
    [202,456,70,11,0],[199,392,70,11,0],[167,425,10,57,0],[202,424,61,10,0],[231,409,10,20,0]
  ]},
  {name:'C12', type:'C', wings:[
    [148,272,62,11,-19],[134,316,11,74,-19],[165,305,32,10,-19],
    [155,290,10,22,-19],[187,352,83,10,0]
  ]},
  {name:'C13', type:'C', wings:[
    [243,239,95,11,-19],[231,263,11,32,-19],[268,250,11,32,-19],[254,273,77,10,-19]
  ]},
  {name:'C14', type:'C', wings:[
    [346,201,95,11,-19],[337,225,11,32,-19],[373,212,11,32,-19],[360,233,74,10,-19]
  ]},
  {name:'C15', type:'C', wings:[
    [451,156,89,11,-19],[446,182,11,32,-19],[489,168,10,45,-19],[465,193,55,10,-6]
  ]},
  {name:'C16', type:'C', wings:[
    [445,276,70,10,0],[447,242,67,10,0],[479,260,10,26,0],[417,263,10,15,0]
  ]},
  {name:'C17', type:'C', wings:[
    [346,350,140,11,0],[351,318,134,11,0],[414,334,11,23,0],[372,334,10,23,0],[311,334,10,23,0]
  ]},
  {name:'D1', type:'D', wings:[[395,956,22,17,0]]},
  {name:'D2', type:'D', wings:[[417,892,22,18,0]]},
  {name:'D3', type:'D', wings:[[441,829,21,19,0]]},
  {name:'D4', type:'D', wings:[[406,789,21,19,0]]},
  {name:'D5', type:'D', wings:[[378,751,21,19,0]]},
  {name:'E1', type:'E', wings:[[1061,122,54,24,-32],[1021,138,35,22,0]]},
  {name:'E2', type:'E', wings:[[1140,107,55,24,-32],[1183,96,35,22,0]]},
  {name:'E3', type:'E', wings:[[1271,108,55,24,32],[1228,96,35,22,0]]},
  {name:'第一饭堂', type:'dining', wings:[
    [446,682,73,31,0],[459,709,36,31,4],[436,711,42,19,48]
  ]},
  {name:'第二饭堂', type:'dining', wings:[[530,320,48,78,23],[532,276,13,24,23]]},
  {name:'校医院', type:'clinic', wings:[[564,234,40,12,23],[556,223,11,25,23],[560,168,33,13,-16]]},
  {name:'中心酒店', type:'hotel', wings:[[881,129,80,19,0],[850,88,72,22,0],[824,111,19,34,0],[895,104,46,19,45]]}
];

// The planner works with axis-aligned obstacles. For rotated wings, intersect
// the footprint with narrow vertical strips so the corners leave paths clear.
function blockFootprint(addCollider, x, z, w, d, angle, height) {
  if (!angle) {
    addCollider(x,z,w,d,height);
    return;
  }
  const c = Math.cos(angle), s = Math.sin(angle);
  const points = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j]) =>
    [i*w*c/2 - j*d*s/2, i*w*s/2 + j*d*c/2]);
  const span = w*Math.abs(c) + d*Math.abs(s);
  const count = Math.ceil(span/.67);
  const step = span/count;
  for (let k=0; k<count; k++) {
    const left = -span/2 + k*step, right = left+step;
    const edges = [];
    for (let j=0; j<4; j++) {
      const [ax,az] = points[j], [bx,bz] = points[(j+1)%4];
      if (ax>=left && ax<=right) edges.push(az);
      for (const edge of [left,right]) {
        const f = (edge-ax)/(bx-ax);
        if (f>=0 && f<=1) edges.push(az+(bz-az)*f);
      }
    }
    const low = Math.min(...edges), high = Math.max(...edges);
    addCollider(x + left + step/2, z + (low+high)/2, step, high-low, height);
  }
}

export function buildResidences(THREE, scene, addCollider) {
  const group = new THREE.Group();
  group.name = '生活区与北区';
  scene.add(group);
  const material = color => new THREE.MeshLambertMaterial({color});
  const clay = material(0xd4855b), burnt = material(0xb96041);
  const cream = material(0xfff3db), sand = material(0xe8cfaf);
  const slate = material(0x697e84), shadow = material(0x365365);
  const teal = material(0x187f80), gold = material(0xe9e3d7);
  const base = new THREE.BoxGeometry(1,1,1);
  function box(node, mat, x, y, z, w, h, d, geometry=base) {
    const item = new THREE.Mesh(geometry,mat);
    item.position.set(x,y,z);
    item.scale.set(w,h,d);
    item.castShadow = h>.14;
    item.receiveShadow = true;
    node.add(item);
    return item;
  }
  function painted(w, h, draw) {
    const canvas = document.createElement('canvas');
    canvas.width=w;
    canvas.height=h;
    draw(canvas.getContext('2d'));
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return new THREE.MeshLambertMaterial({map:texture});
  }

  // One repeated glazed bay per room. The balcony rails and mullions are
  // painted at room scale, with projecting slabs modelled separately.
  function facade(color, balcony) {
    const mat = painted(256,256, ctx => {
      const rect = (fill,x,y,w,h) => {
        ctx.fillStyle=fill;
        ctx.fillRect(x,y,w,h);
      };
      rect(color,0,0,256,256);
      const light = ctx.createLinearGradient(0,0,0,229);
      light.addColorStop(0,'#244153');
      light.addColorStop(.4,'#48809a');
      light.addColorStop(.86,'#81c4d4');
      light.addColorStop(1,'#2c5c75');
      rect('#253f50',19,31,218,181);
      rect(light,25,37,211,166);
      rect('#8bb4c266',37,43,48,154);
      rect('#325268',24,72,212,6);
      for (const x of [94,166]) rect('#2b485c',x,31,6,181);
      rect('#fffbeb',19,211,225,7);
      rect('#71342940',0,0,256,26);
      if (balcony) {
        rect('#83524377',0,145,256,111);
        rect('#ffefcf',0,153,256,7);
        for (let x=9; x<256; x+=22) rect('#faedd0',x,159,4,70);
        rect('#fff5e2',0,221,256,35);
      }
    });
    mat.map.wrapS = mat.map.wrapT = THREE.RepeatWrapping;
    return mat;
  }
  // C courtyards have open walkways on one side and the deeper, screened
  // laundry balconies on the other. Both stand off from the brick infill.
  function tile(draw){
    const mat=painted(256,256,ctx=>{
      const r=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
      draw(r,ctx);
    });
    mat.map.wrapS=mat.map.wrapT=THREE.RepeatWrapping;
    return mat;
  }
  const walkways=tile((r,c)=>{
    r('#b77352',0,0,256,256);
    for(let row=0;row<32;row++){
      r('#925940',0,row*8,256,1);
      for(let x=(row%2)*16;x<256;x+=32)r('#9d654c',x,row*8,1,8);
    }
    r('#674f47',40,35,87,220);r('#ede2cf',44,39,78,217);r('#415062',48,42,70,31);
    r('#bdac98',48,77,70,174);r('#423b3a',105,162,10,5);
    r('#65504a',161,43,62,41);r('#405563',166,47,52,33);r('#81939a',189,47,4,34);
    r('#453c37',141,96,6,18);r('#3b3431',131,109,26,8);r('#ffdda2',137,117,15,6);
    const shade=c.createLinearGradient(0,0,0,234);
    shade.addColorStop(0,'#261719c9');shade.addColorStop(.55,'#35252333');shade.addColorStop(1,'#36282500');
    r(shade,0,0,256,256);r('#455157',246,0,7,256);
  });
  const screens=tile(r=>{
    r('#efeae2',0,0,256,256);
    r('#543c33',15,14,226,239);r('#375362',24,34,156,198);
    r('#55737e',26,49,67,124);r('#b1bcbb',94,41,5,180);
    r('#bb6d49',169,0,65,256);r('#965138',164,0,7,256);
    r('#8c695b',3,10,6,246);
    for(let x=16;x<166;x+=11)r('#293842',x,120,3,111);
    r('#26353d',15,116,155,6);r('#f9eedd',0,224,256,32);
    r('#44332466',0,0,256,25);
  });
  const rails=tile(r=>{
    for(let y=4;y<256;y+=49)r('#4a5355',0,y,256,7);
    for(let x=0;x<256;x+=128)r('#394345',x,0,5,256);
    r('#888682',76,44,5,212);
    r('#eae3dc',0,44,76,212);
    for(let y=58;y<256;y+=14)r('#cfc8bf',0,y,77,1);
  });
  rails.alphaTest=.38;rails.side=THREE.DoubleSide;
  const halls = facade('#ebdfcf',true);
  const offices = facade('#fdedcf',false);
  const towers = facade('#a95543',false);
  const repeated = new Map();
  function sheet(node,mat,x,y,z,w,h,bays=1,rows=1,angle=0){
    const key='p'+bays+'/'+rows;
    if(!repeated.has(key)){
      const g=new THREE.PlaneGeometry(),uv=g.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*bays,uv.getY(i)*rows);
      repeated.set(key,g);
    }
    const p=box(node,mat,x,y,z,w,h,1,repeated.get(key));
    p.rotation.y=angle;p.castShadow=false;
    return p;
  }
  function windowGrid(width, depth, floors) {
    const across = Math.max(1,Math.round(width/2.24));
    const ends = Math.max(1,Math.round(depth/2.24));
    const key = [across,ends,floors].join('/');
    if (!repeated.has(key)) {
      const g=base.clone();
      const {normal,uv}=g.attributes;
      for (let i=0; i<uv.count; i++) {
        const bays = normal.getX(i) ? ends : across;
        uv.setXY(i,uv.getX(i)*bays,uv.getY(i)*floors);
      }
      repeated.set(key,g);
    }
    return repeated.get(key);
  }

  // Pack all door signs into one material for the static batcher.
  const signs = painted(1536,1024,ctx => {
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    residenceBlocks.forEach(({name,type},index)=>{
      const x=index%4*384, y=Math.floor(index/4)*128;
      ctx.fillStyle = type==='clinic' ? '#bc463d' : '#126574';
      ctx.fillRect(x,y,384,128);
      ctx.fillStyle='#fff7e2';
      ctx.font='bold 68px "Microsoft Yahei",sans-serif';
      ctx.fillText(type.length===1 ? name+' 栋' : name,x+192,y+66,345);
    });
  });
  function entry(node, index, d, doorWidth, passage, offset) {
    const sign = new THREE.PlaneGeometry(3.15,1.05);
    const uv=sign.attributes.uv;
    for (let i=0; i<uv.count; i++) {
      uv.setXY(i,(index%4+.025+uv.getX(i)*.95)/4,
        (7-Math.floor(index/4)+.035+uv.getY(i)*.93)/8);
    }
    for (const direction of [-1,1]) {
      const front=new THREE.Group();
      front.position.set(offset,0,d*direction/2);
      front.rotation.y=direction<0 ? Math.PI : 0;
      node.add(front);
      if (!passage) {
        box(front,shadow,0,1.3,.035,doorWidth,2.6,.1);
        box(front,sand,0,1.25,.10,.06,2.5,.08);
      }
      for (const side of [-1,1]) {
        box(front,cream,side*(doorWidth/2+.09),1.45,.08,.18,2.9,.23);
      }
      box(front,gold,0,2.95,.49,doorWidth+1.08,.2,1.37);
      box(front,teal,0,3.60,.39,3.16,1.05,.24);
      const plaque=new THREE.Mesh(sign,signs);
      plaque.position.set(0,3.60,.53);
      front.add(plaque);
    }
  }

  // Both dining halls have a two-storey brick screen and a recessed glazed
  // third level. Their entrances are distinct, a sweep of white columns at
  // the first hall and a tall, glazed corner stair at the second.
  const curtain=tile((r,c)=>{
    const sky=c.createLinearGradient(0,0,0,256);
    sky.addColorStop(0,'#203b42');sky.addColorStop(.46,'#4c7983');
    sky.addColorStop(.76,'#719296');sky.addColorStop(1,'#27444c');
    r(sky,0,0,256,256);
    r('#dbf8fa26',8,0,63,256);r('#142f3666',164,15,54,228);
    for(const x of [0,82,164,250])r('#263d42',x,0,6,256);
    for(const y of [0,54,197,250])r('#1d3738',0,y,256,6);
    r('#d4e0d94d',88,6,3,240);
  });
  function diningHall(node,first,w,d){
    const front=d/2;
    const letters=painted(192,1152,c=>{
      c.font='bold 160px "Microsoft Yahei",sans-serif';c.textAlign='center';c.textBaseline='middle';
      c.fillStyle='#fffce8';c.shadowColor='#55352f';c.shadowBlur=5;c.shadowOffsetX=7;c.shadowOffsetY=7;
      [...(first?'第一学生食堂':'第二学生食堂')].forEach((s,i)=>c.fillText(s,93,i*192+96));
    });
    letters.alphaTest=.24;
    const col=new THREE.CylinderGeometry(.155,.175,1,12);
    function stair(x,z,width){
      for(let j=0;j<18;j++){
        const h=(j+1)*.18;
        box(node,sand,x,h/2,z-.11-j*.21,width,h,.214);
        box(node,slate,x,h,z-.02-j*.21,width,.022,.042);
      }
      for(const side of [-1,1]){
        const ax=x+side*(width/2-.07);
        for(let j=0;j<19;j+=3)box(node,slate,ax,.51+j*.18,z-.11-j*.21,.048,.86,.05);
        box(node,slate,ax,2.57,z-1.94,.065,.075,5.04).rotation.x=.709;
      }
      box(node,cream,x,3.17,z-4.36,width,.16,1.25);
      sheet(node,curtain,x,4.5,z-4.92,width,2.53);
    }
    function surround(n,x,width){
      box(n,cream,x,3.06,.085,width,6.12,.18);
      sheet(n,curtain,x,2.91,.19,width-.31,5.8,1,2);
      box(n,sand,x,2.98,.24,width-.19,.28,.18);
      box(n,slate,x,2.89,.55,width+.15,.067,1.23);
      box(n,cream,x,2.94,1.15,width+.25,.055,.08);
      for(const side of [-1,1]){
        box(n,cream,x+side*(width/2-.05),3.04,.16,.1,6.05,.24);
      }
    }
    if(first){
      // Front edge in local metres, clockwise from the west end.
      const edge=[[-13.14,1],[-12.66,4.15],[-11.10,7.40],[-8.9,10.16],[-6,12.51],[-2.78,14.18],[.93,15.26],[4.68,15.61],[9.14,15.61]];
      const outline=[[-13.14,-front],...edge,[9.14,10.63],[11.88,10.63],[11.88,3.2],[13.14,3.2],[13.14,-front]];
      function prism(pts,mat,h,y){
        const shape=new THREE.Shape(pts.map(([x,z])=>new THREE.Vector2(x,-z)));
        const geom=new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false});
        box(node,mat,0,y,0,1,1,1,geom).rotation.x=-Math.PI/2;
      }
      prism(outline,clay,9.44,0);
      prism(outline,cream,.17,9.45);
      prism(outline,sand,.045,9.63);
      for(let j=1;j<edge.length;j++){
        const [a,b]=edge[j-1],[x,z]=edge[j],len=Math.hypot(x-a,z-b);
        const n=new THREE.Group();
        n.position.set((a+x)/2,0,(b+z)/2);n.rotation.y=-Math.atan2(z-b,x-a);node.add(n);
        if(j===1){
          sheet(n,curtain,0,4.41,.055,len-.26,8.75,1,3);
        }else if(j<edge.length-1)surround(n,0,len*.78);
        else{
          for(let k=0;k<3;k++)for(let floor=0;floor<2;floor++)
            box(n,shadow,-1.74+k*.54,1.80+3.1*floor,.04,.23,1.63,.1);
          sheet(n,letters,.95,3.62,.09,.78,4.18);
        }
        box(n,cream,0,6.45,.48,len+.26,.16,1.40);
        sheet(n,curtain,0,7.89,.041,len*.8,2.52);
        sheet(n,rails,0,6.98,1.095,len,.95);
        box(n,cream,-len/2,7.98,.94,1,3.06,1,col);
        box(n,cream,0,9.52,.75,len+.74,.24,2.48);
        box(n,sand,0,9.66,1.87,len+.74,.09,.17);
      }
      stair(10.48,15.59,2.61);
      for(const z of [11.4,16.19]){
        box(node,cream,12.06,4.74,z,1,9.47,1,col);
        box(node,cream,10.67,9.48,z,3.94,.27,.3);
      }
      box(node,cream,12.04,9.48,13.54,.86,.28,7.66);
      box(node,cream,10.55,9.48,16.73,4.06,.28,1.57);
      for(let k=0;k<6;k++)box(node,cream,10.52,9.44,11.62+k*.79,3.40,.13,.13);
      sheet(node,curtain,0,4.69,-front-.03,w-2,8.7,8,3,Math.PI);
      for(const side of [-1,1])sheet(node,curtain,side*(w/2+.04),4.61,-2.55,5.39,8.61,2,3,side*Math.PI/2);
      sheet(node,curtain,11.91,4.81,6.64,6,8.6,2,3,Math.PI/2);
      box(node,cream,0,9.54,-front+.34,w+.57,.23,1.83);
      for(let i=1;i<8;i++)box(node,cream,(i/8-.5)*(w-2),4.8,-front-.16,.19,9.37,.34);
      box(node,sand,.8,.051,16.91,23,.062,5.7);
    }else{
      // South entrance, full-height return glazing on the western face.
      const near=front-5;
      box(node,clay,0,4.72,-2.5,w,9.44,d-5);
      box(node,cream,0,9.53,-1.91,w+.8,.27,d-3.18);
      box(node,sand,0,9.69,-1.91,w-.33,.07,d-4.22);
      for(const side of [-1,1]){
        sheet(node,curtain,side*(w/2+.04),4.73,-2.48,d-6.8,8.97,8,3,side*Math.PI/2);
        for(let j=0;j<9;j++)box(node,cream,side*(w/2+.12),4.65,(j/8-.5)*(d-6.8)-2.48,.35,9.32,.24);
        for(let j=0;j<3;j++)box(node,cream,side*(w/2+.12),j*3.07+.19,-2.48,.42,.29,d-5);
        box(node,clay,side*(w/2+.18),3.08,-10.58,.54,6.16,3.06);
      }
      sheet(node,curtain,0,4.9,-front-.04,w-1,8.47,5,3,Math.PI);
      sheet(node,curtain,0,7.91,near+.045,w-.6,2.83,5);
      box(node,clay,-6.78,5.9,front-2.5,3.76,11.8,5.11);
      box(node,cream,-6.78,11.87,front-2.5,3.96,.14,5.24);
      box(node,shadow,-8.1,4.9,front+.32,1.91,9.8,1.36);
      sheet(node,curtain,-8.1,4.9,front+1.02,1.89,9.73,1,3);
      sheet(node,curtain,-9.076,4.9,front+.25,1.45,9.73,1,3,-Math.PI/2);
      for(let j=1;j<4;j++)box(node,j===3?cream:teal,-8.1,j*3.26,front+.37,2.16,.17,1.51);
      sheet(node,letters,-6.04,5.03,front+.09,.76,4.03);
      stair(-3.49,front,2.7);
      box(node,clay,3.29,3.31,front-2.54,10.71,6.62,5.1);
      const n=new THREE.Group();n.position.z=front+.02;node.add(n);
      for(let i=0;i<4;i++)surround(n,-.55+2.5*i,2.09);
      box(n,cream,.28,3.05,.85,4.56,.21,2.1);
      sheet(n,rails,.28,3.54,1.88,4.58,.85,2);
      box(node,sand,0,.051,front+2.55,w+1,.06,5.27);
    }
  }

  const courtyard = new Set(['C1','C3','C4','C5','C6','C7','C10','C11','C13','C14','C15','C16','C17']);
  for (const [id,block] of residenceBlocks.entries()) {
    const {name,type,wings}=block;
    const dorm=type.length===1;
    const levels = {C:6,D:6,E:12,dining:2,clinic:2,hotel:7}[type];
    const floorHeight = type==='dining' ? 3.26 : type==='E'?1.93:2.04;
    const finish = dorm ? clay : cream;
    const panes = type==='C' || type==='E' ? halls : type==='D' ? towers : offices;
    wings.forEach(([px,py,planW,planD,deg],i)=>{
      const x=(px-832)*.36, z=(py-996)*.36;
      const w=planW*.36, d=planD*.36;
      const angle=deg*Math.PI/180;
      const node=new THREE.Group();
      node.name = name;
      node.position.set(x,0,z);
      node.rotation.y=-angle;
      group.add(node);
      const stories=levels-(type==='E'&&i || type==='C'&&i&&planD>planW ? 1:0);
      const height = 3.03+floorHeight*stories - (i%3)*.035;
      const open = !i && courtyard.has(name);
      const doorWidth = open ? 3.36 : 2.6;
      const offset = name==='C17' ? 1.34 : 0;
      if(type==='dining'){
        blockFootprint(addCollider,x,z,w+.05,d+.05,angle,height);
        if(!i)diningHall(node,name==='第一饭堂',w,d);
        else if(name==='第二饭堂'){
          box(node,clay,0,3.28,0,w,6.56,d);
          box(node,cream,0,6.6,0,w+.25,.19,d+.28);
        }
        return;
      }
      function baseSection(low,high) {
        const center = (low+high)/2, width=high-low;
        box(node,finish,center,1.53,0,width,3.06,d);
        box(node,slate,center,.22,0,width+.045,.44,d+.05);
        blockFootprint(addCollider,x+center*Math.cos(angle),z+center*Math.sin(angle),
          width+.05,d+.05,angle,height);
        if (width<2.8) return;
        const cols = Math.max(1,Math.round(width/2.9));
        const pitch = width/cols;
        for(let j=0; j<cols; j++) {
          const here=low+pitch*(j+.5);
          if (!i && !open && Math.abs(here-offset)<doorWidth/2+pitch*.43) continue;
          box(node,shadow,here,1.72,0,pitch*.69,1.41,d+.045);
        }
      }
      if (open) {
        baseSection(-w/2,offset-doorWidth/2);
        baseSection(offset+doorWidth/2,w/2);
      } else baseSection(-w/2,w/2);
      if (!i) entry(node,id,d,doorWidth,open,offset);

      if(type==='C'){
        const long=w>d, width=Math.max(w,d), depth=Math.min(w,d);
        const wing=new THREE.Group();
        wing.rotation.y=(long?0:Math.PI/2)+(i%2?0:Math.PI);
        node.add(wing);
        const bays=Math.max(2,Math.round(width/2.14)),mid=(height+3)/2;
        box(wing,clay,0,mid,0,width,height-3,depth-.48);
        sheet(wing,walkways,0,mid,depth/2-.22,width-.12,height-3,bays,stories);
        sheet(wing,screens,0,mid,.22-depth/2,width-.12,height-3,bays,stories,Math.PI);
        for(let j=0;j<stories;j++){
          const y=3+floorHeight*j;
          box(wing,cream,0,y,0,width+.1,.2,depth+.75);
          sheet(wing,rails,0,y+.49,depth/2+.33,width,.86,bays);
        }
        for(const side of [-1,1]){
          box(wing,clay,side*(width/2-.15),mid,0,.31,height-2,depth+.78);
          box(wing,burnt,side*(width/2+.02),mid,0,.028,height-3,.14);
        }
        for(let j=1;j<bays;j+=2){
          box(wing,cream,width*(j/bays-.5),mid,-depth/2,.12,height-3,.69);
        }
        box(wing,cream,0,height,0,width+.18,.17,depth+.86);
        box(wing,sand,0,height+.10,0,width-.12,.06,depth+.09);
        sheet(wing,rails,0,height+.5,depth/2+.20,width,.82,bays);
        if(!i||width>18){
          for(let j=0;j<=bays;j+=1)box(wing,clay,width*(j/bays-.5),height+.60,-depth/2,.22,1.21,.23);
          box(wing,clay,0,height+1.14,-depth/2,width+.22,.25,.24);
          const stairX=width*.34;
          box(wing,clay,stairX,height+.74,0,2.26,1.33,depth*.81);
          box(wing,cream,stairX,height+1.47,0,2.39,.12,depth*.87);
        }
        return;
      }
      box(node,panes,0,(height+3)/2,0,w,height-3,d,windowGrid(w,d,stories));
      for (let floor=0; floor<stories; floor++) {
        box(node,cream,0,3+floor*floorHeight,0,w+.17,.15,d+(dorm ? .58 : .29));
      }
      const ribCount = Math.max(1,Math.round(w/7.8));
      for(let j=0; j<=ribCount; j++) {
        const ribX = (j/ribCount-.5)*(w-.32);
        box(node,dorm?burnt:sand,ribX,(height+3)/2,0,type==='E'?.74:.34,height-3,d+.24);
      }
      if(type==='E'||type==='D'){
        for(const side of [-1,1]){
          box(node,clay,side*(w/2-.25),height/2+.28,0,.63,height+.56,d+.52);
          box(node,cream,side*(w/2-.26),height+.62,0,.78,.15,d+.66);
        }
        if(type==='E'){
          box(node,clay,w*.27,height/2+1,0,2.34,height+1.14,d+.91);
          box(node,shadow,w*.27,height/2+1,0,1.02,height-.19,d+.96);
          box(node,cream,w*.27,height+1.6,0,2.56,.22,d+1.14);
          for(let j=1;j<=stories;j++)box(node,cream,w*.27,3+j*floorHeight,0,1.19,.12,d+1.01);
        }
      }
      box(node,cream,0,height,0,w+.48,.28,d+.52);
      box(node,type==='E'?burnt:slate,0,height+.164,0,w-.28,.07,d-.34);
      if (!i) {
        const serviceW = Math.min(4.4,w*.4);
        const serviceD = Math.min(2.3,d*.68);
        box(node,finish,-w*.21,height+.56,0,serviceW,.79,serviceD);
        box(node,cream,-w*.21,height+.99,0,serviceW+.18,.13,serviceD+.18);
      }
    });
  }
  return group;
}
