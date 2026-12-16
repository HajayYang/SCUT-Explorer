import {paintSite,planPoint,axial,roads,campusEdge} from './campus.js';
import {residenceBlocks} from './residences.js';
// Same coordinate system as world.js: +X is right, +Z is down. The terrain
// is painted once, then cropped around the player for the circular minimap.
const tau = Math.PI * 2;
const atlasScale = 1.65;
let atlas;

function circle(c, x, y, r, fill) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fillStyle = fill;
  c.fill();
}
function rect(c, x, y, w, h, r, fill) {
  c.beginPath();
  c.roundRect(x - w / 2, y - h / 2, w, h, r);
  c.fillStyle = fill;
  c.fill();
}
function line(c, color, width) {
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke();
}
function terrain(){
 const layer=document.createElement('canvas');
 layer.width=Math.ceil(1900*atlasScale);layer.height=Math.ceil(2120*atlasScale);
 const c=layer.getContext('2d');
 c.scale(atlasScale,atlasScale);c.translate(200,200);
 c.lineJoin='round';c.lineCap='round';
 paintSite(c);
 let seed=1357;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function tree(x,y,r){
   const pink=random()<.12;
   circle(c,x+1,y+3,r,'#37726966');
   circle(c,x,y,r,pink?'#ee929a':'#419e61');
   circle(c,x-1,y-1,r*.8,pink?'#ffb9ae':'#72bd59');
   circle(c,x-2,y-3,r*.46,pink?'#fff0d9':'#afdd68');
 }
 function row(points,offset,spacing){
   for(let j=1;j<points.length;j++){
     const [x,z]=points[j-1],dx=points[j][0]-x,dz=points[j][1]-z;
     const length=Math.hypot(dx,dz);
     for(let i=spacing*.36;i<length;i+=spacing){
       tree(x+(i*dx+offset*dz)/length,z+(i*dz-offset*dx)/length,5+random()*5);
     }
   }
 }
 row([...campusEdge,campusEdge[0]],25,13);
 for(const p of roads){row(p,-16,22);row(p,16,24)}
 for(const [x,y,w,h] of [[821,276,174,201],[1113,219,246,113],[278,298,150,62],[723,1086,74,69],[785,1324,84,69],[1294,185,47,140],[734,1372,64,68]]){
   for(let j=0;j<w*h/217;j++)tree(x+(random()-.5)*w,y+(random()-.5)*h,6+random()*10);
 }
 function roof(x,y,w,h,angle=0,tint='#e68255'){
   c.save();c.translate(x,y);c.rotate(angle);
   rect(c,1,3,w+3,h+4,2,'#8d4f3d');
   rect(c,0,0,w+3,h+3,2,'#fff8df');
   rect(c,0,0,w,h,2,tint);rect(c,0,-h*.23,w-2,h*.43,1,'#ffffff42');
   c.restore();
 }
 function track(x,y,yaw){
   c.save();c.translate(x,y);c.rotate(yaw);
   rect(c,0,0,119,176,58,'#da7354');
   for(let j=0;j<4;j++){rect(c,0,0,115-j*8,172-j*8,55-j*4,'#da7354');line(c,'#ffc5a3',1.8)}
   rect(c,0,0,85,142,43,'#55b775');c.strokeStyle='#fffacf';c.lineWidth=1.7;
   c.strokeRect(-30,-47,60,94);c.strokeRect(-30,0,60,.1);
   circle(c,0,0,10,'#55b775');line(c,'#fffacf',1.7);
   c.restore();
 }
 track(586,1098,-.207);track(446,548,.123);
 for(const [x,y,w,h,a] of [[562,945,83,104,-.21],[650,504,93,81,0],[651,608,77,80,0],[477,413,75,45,.3],[212,546,65,36,0]]){
   c.save();c.translate(x,y);c.rotate(a);
   rect(c,0,0,w,h,3,y===608?'#51b9cd':'#448b76');line(c,'#fff6d5',3);
   for(let j=-2;j<=2;j++){c.beginPath();c.moveTo(w*j/5,-h*.44);c.lineTo(w*j/5,h*.44);line(c,'#d3f1df',1.8)}c.restore();
 }
 for(const block of residenceBlocks)for(const [x,y,w,h,a] of block.wings)roof(x,y,w,h,a*Math.PI/180,block.type==='C'?'#e7965c':'#bf775a');
 for(let i=-1;i<=1;i++)for(const j of [-1,1])roof(1151+i*24-j*3,364+j*9+i*8,22,15,.32,'#79726a');
 roof(970,382,12,12,0,'#cb7760');
 for(const [x,y,w,h,a] of [[615,726,93,130,0],[514,1113,27,119,-.2],[673,382,61,79,.42],[741,369,102,42,.77],[601,118,72,31,-.32],[917,920,67,41,0]]){
   roof(x,y,w,h,a,'#7296a0');
 }
 c.beginPath();c.ellipse(696,1008,26,16,-.54,0,Math.PI*2);c.fillStyle='#b86245';c.fill();line(c,'#fff8df',3);
 c.beginPath();c.ellipse(696,1008,22,13,-.54,0,Math.PI*2);c.fillStyle='#bbc5c4';c.fill();
 for(const y of [611,710,809]){
   roof(742,y,17,60);roof(778,y-24,63,16);roof(778,y+24,63,16);roof(804,y,7,27);
 }
 for(const [x,y,w,d] of [[818,496,77,15],[817,526,89,15],[779,512,15,30],[898,493,34,39],
  [1032,488,103,17],[1083,517,15,44],[1020,573,70,15],[1034,542,14,45],[1052,528,44,14],
  [968,623,78,15],[992,662,67,21],[1018,684,12,50],[992,704,63,14],[967,646,14,28],
  [990,754,66,15],[1017,775,14,40],[995,797,66,21],[976,838,116,13],[970,816,14,29],
  [909,1485,64,14],[897,1500,14,45],[931,1521,59,13],[956,1556,82,14],[995,1524,18,73],
  [841,1433,14,58],[877,1410,70,16],[878,1455,75,15],[907,1432,13,44]])roof(x,y,w,d);
 for(const [x,y] of [[1159,1027],[1007,1287],[1083,980],[931,1240],[1007,931],[857,1192]]){
    roof(x-3,y-19,60,20);roof(x+3,y+19,60,20);roof(x-18,y,6,18);roof(x+18,y,6,18);
 }
 c.save();c.translate(832,996);c.rotate(-Math.PI/3);
 for(const [x,y,w,h] of [[126,421,128,52],[-153,414,136,52],...[147,233,317].flatMap(y=>[[56,y,33,69],[-68,y,36,69]])]){
   roof(x,y,w,h);rect(c,x,y,w*.55,h*.46,2,'#ffead0');rect(c,x,y,w*.47,h*.36,1,'#85ae8a');
 }
 for(let i=0;i<14;i++)for(const sign of [-1,1])tree(28*sign,86+22*i,6);
 for(const [r,w,color] of [[88,38,'#894737'],[90,34,'#fffde3'],[90,27,'#e57d52'],[91,13,'#548294']]){
   c.beginPath();c.arc(0,12,r,-2.4,-.74);line(c,color,w);
 }
 c.restore();
 return layer;
}
function textLabel(g,x,y,text,size=24,ink='#214c54'){
 g.font='bold '+size+'px "Microsoft Yahei", sans-serif';
 g.strokeStyle='#fffde9';g.fillStyle=ink;g.lineWidth=size*.25;
 g.strokeText(text,x,y);g.fillText(text,x,y);
}
const placeLabels=[
 [946,33,'北门'],[1073,866,'东门'],[1221,1239,'南门'],[645,1268,'西门'],
 [663,992,'音乐厅'],[912,914,'学术大讲堂'],[623,729,'体育馆'],[649,608,'游泳馆'],
 [667,508,'网球场'],[616,933,'篮球场'],[587,1162,'田径场'],[442,552,'体育场'],
 [544,365,'东二门'],[471,786,'东一门'],[799,499,'A4'],[898,494,'A5'],[770,611,'A3'],[774,711,'A2'],[774,809,'A1'],
 [1257,1099,'B1'],[1111,1335,'B2'],[1161,1029,'B3'],[1005,1286,'B4'],[1095,978,'B5'],[929,1238,'B6'],[1007,933,'B7'],[857,1194,'B8'],
 [981,800,'B9'],[989,660,'B10'],[1033,528,'B11'],[949,1515,'B12'],[887,1441,'B13'],
 [835,1019,'文雍广场'],[717,945,'图书馆'],[851,632,'博学广场'],[834,762,'博学桥'],[865,811,'韵湖'],[1035,392,'琴湖'],[784,1151,'月湖'],
 [801,306,'北区'],[246,470,'生活区'],[1194,1159,'南门广场'],[1153,362,'仁厚里'],[950,352,'一方亭']
];
for(const {name,wings} of residenceBlocks){
 const x=wings.reduce((a,q)=>a+q[0],0)/wings.length,y=wings.reduce((a,q)=>a+q[1],0)/wings.length;
 placeLabels.push([x,y,name]);
}
function label(c,p,i,active,done){
 const color=active?'#f66a2d':done?'#00876e':'#154e65';
 const y=p.y-6,x=p.x;
 circle(c,x,y+4,27,'#18375155');circle(c,x,y,25,color);line(c,'#fffff1',5);
 c.font='bold 32px Arial';c.fillStyle='#fff';c.fillText(done?'✓':String(i+1),x,y+1);
 return {x,y,box:{x:x-29,y:y-29,w:58,h:58}};
}
function miniPin(c, x, y) {
  const angle = Math.atan2(y,x);
  // Leave space around the north badge and map shortcut over the round crop.
  const limit = Math.abs(angle+Math.PI/2)<.23 ? 132 : angle>.54 && angle<1.42 ? 121 : 159;
  c.save();
  if (Math.hypot(x,y)>limit) {
    c.rotate(angle); c.translate(limit,0);
    c.beginPath(); c.moveTo(19,0); c.lineTo(-9,-17); c.lineTo(-5,0); c.lineTo(-9,17); c.closePath();
    c.fillStyle='#ff582d'; c.fill(); line(c,'#fffef7',4);
  } else {
    c.translate(x,y);
    if (y<-130 || (y>0 && y<65 && Math.abs(x)<33)) c.rotate(Math.PI);
    c.beginPath(); c.moveTo(0,1); c.bezierCurveTo(-7,-7,-17,-11,-17,-24);
    c.arc(0,-24,17,Math.PI,tau); c.bezierCurveTo(17,-11,7,-7,0,1);
    c.fillStyle='#ff5a2f'; c.fill(); line(c,'#fffef7',4);
    circle(c,0,-24,6.4,'#fffef4');
  }
  c.restore();
}

function playerView(c, yaw, mini) {
  c.save(); c.rotate(-yaw);
  const r = mini ? 78 : 74;
  const view = c.createRadialGradient(0,0,12,0,0,r);
  view.addColorStop(0,'#087ac19c'); view.addColorStop(1,'#1187c416');
  c.beginPath(); c.moveTo(0,0); c.arc(0,0,r,-Math.PI*.69,-Math.PI*.31); c.closePath();
  c.fillStyle=view; c.fill();
  c.restore();
}
function playerIcon(c, yaw) {
  c.save(); c.rotate(-yaw);
  c.beginPath(); c.moveTo(0,-22); c.lineTo(16.5,17); c.lineTo(0,10.7); c.lineTo(-16.5,17); c.closePath();
  line(c,'#174b6c77',8.5);
  c.fillStyle='#007fd6'; c.fill(); line(c,'white',4.8);
  c.restore();
}

export function drawMap(canvas, state, mini=false) {
  atlas ??= terrain();
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  const [cx,cy]=mini?planPoint(state.x,state.z):[750,860];
  const scale=mini?w/300:w/1500;
  const pos=(x,y)=>({x:w/2+(x-cx)*scale,y:h/2+(y-cy)*scale});
  const project=p=>pos(...planPoint(p.x,p.z));
  const player=project(state);
  const markers=state.spots.map(project);
  c.save();c.lineCap=c.lineJoin='round';c.textAlign='center';c.textBaseline='middle';
  const sw=w*atlasScale/scale,sh=h*atlasScale/scale;
  c.drawImage(atlas,(cx+200)*atlasScale-sw/2,(cy+200)*atlasScale-sh/2,sw,sh,0,0,w,h);
  for(const [x,y,name] of placeLabels){
    const p=pos(x,y);
    if(mini&&(!/^[ABCDE]\d/.test(name)||Math.hypot(p.x-w/2,p.y-h/2)<50||Math.hypot(p.x-w/2,p.y-h/2)>154))continue;
    textLabel(c,p.x,p.y,name,mini?22:/^[CDE]/.test(name)?23:27);
  }
  c.save();c.translate(player.x,player.y);playerView(c,state.yaw,mini);c.restore();
  for(const item of state.coins){
    const p=project(item);
    if(p.x<-14||p.x>w+14||p.y<-14||p.y>h+14)continue;
    const r=mini?8:12;
    circle(c,p.x,p.y,r,'#ff9f18');line(c,'#fff9d9',3);circle(c,p.x-1,p.y-1,r*.5,'#ffe665');
  }
  if(!mini){
    markers.forEach((p,i)=>markers[i]=label(c,p,i,state.target===i,state.done.includes(i)));
    circle(c,1405,94,50,'#fffdf6');
    textLabel(c,1405,72,'北',24);
    c.beginPath();c.moveTo(1405,90);c.lineTo(1421,124);c.lineTo(1405,116);c.lineTo(1389,124);c.closePath();c.fillStyle='#e8643c';c.fill();
  }else{
    const p=state.waypoint?project(state.waypoint):markers[state.target];
    if(p){c.save();c.translate(w/2,h/2);miniPin(c,p.x-w/2,p.y-h/2);c.restore()}
  }
  c.translate(player.x,player.y);playerIcon(c,state.yaw);c.restore();
  return markers;
}
