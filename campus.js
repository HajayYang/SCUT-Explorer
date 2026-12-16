// Positions are digitised on the north-up plan published by the campus office.
// Source: https://www2.scut.edu.cn/scutnxq/8550/list.htm (normalised width 1500).
export const unit=.36, axisAngle=Math.PI/3;
export function worldPoint(px,py){return {x:(px-832)*unit,z:(py-996)*unit}}
export function planPoint(x,z){return [x/unit+832,z/unit+996]}
export function axial(across,along){
  return {x:across*.5+along*Math.sin(axisAngle),z:along*.5-across*Math.sin(axisAngle)};
}
export function fromAxis(x,z){return [x*.5-z*Math.sin(axisAngle),z*.5+x*Math.sin(axisAngle)]}
export const start={...axial(0,169.8),yaw:axisAngle};

// Roads, banks and crossings share a source with the minimap and navigation mask.
export const campusEdge=[[71,272],[235,205],[546,79],[740,24],[996,12],[1355,11],[1361,65],[1334,200],[1264,345],[1216,464],[1102,608],[1076,704],[1083,813],[1122,912],[1237,993],[1400,1044],[966,1674],[408,1072],[256,906],[112,768],[49,702],[128,503],[130,380]];
export const divider=[[720,30],[692,169],[651,269],[586,384],[555,516],[539,696],[505,829],[413,1033]];
export const roads=[
 [[950,36],[949,283],[930,356],[886,416],[840,438],[776,451],[735,475],[716,515],[712,863],[703,902],[654,989],[640,1051],[661,1117],[921,1381],[963,1397],[1001,1381],[1044,1320],[1214,1028]],
 [[948,268],[958,322],[986,343],[1090,331],[1170,316],[1245,360]],
 [[949,60],[1080,56],[1172,43],[1307,45],[1330,67],[1321,180],[1279,291],[1197,449],[1112,542],[1063,624],[1049,712],[1066,848],[1108,920],[1195,984],[1223,1013],[1214,1028]],
 [[949,64],[785,66],[728,72]],
 [[718,866],[1083,866]],[[635,1283],[693,1185],[743,1136],[771,1084]],
 [[646,1047],[617,996],[703,870]],[[696,871],[595,853],[572,866],[472,1064]],
 [[102,369],[271,370],[439,369],[486,309],[516,219],[518,100]],
 [[445,366],[388,430],[360,524],[377,637],[392,703],[441,767],[514,793]],
 [[136,751],[194,731],[371,731],[422,812],[392,983]],
 [[135,541],[361,540]],[[150,526],[152,379]],
 [[908,864],[915,770],[892,669],[912,622],[958,566],[949,507],[981,464],[1057,451],[1145,478]]
];
export const walks=[
 [[822,980],[831,860],[828,568],[739,567]],[[820,555],[902,553],[926,515]],
 [[785,611],[847,611]],[[777,711],[842,711]],[[783,809],[847,809]],
 [[926,726],[1050,727]],[[782,869],[714,849],[615,808]],
 [[659,951],[707,941],[776,905],[828,903]],[[896,1004],[994,881]],
 [[950,1005],[1106,1092],[1194,1135]],[[911,1091],[1044,1182],[1137,1219]],
 [[884,1086],[820,1215],[736,1181]],[[966,1117],[894,1263]],[[1054,1157],[971,1303]],
 [[997,1382],[965,1455],[963,1600]],[[675,1190],[553,1001],[552,894],[680,789],[685,464]],
 [[628,993],[532,991]],[[603,866],[557,833],[556,777]],[[724,459],[772,409],[828,364],[886,346],[933,292]],
 [[965,162],[1090,161],[1164,82],[1278,95]],[[974,324],[973,175],[1086,169],[1139,264],[1231,258],[1272,310]],
 [[1208,131],[1100,228],[993,241]],[[802,153],[938,153]],
 [[260,368],[261,527],[213,731]],[[145,472],[324,472],[366,470]],
 [[142,606],[352,604]],[[251,251],[279,362]],[[164,313],[441,212],[488,173]],
 [[439,309],[321,309],[322,233]],[[244,733],[316,819],[365,930]],
 [[272,767],[335,801],[402,790]],[[375,529],[458,533],[478,375],[537,309]],
 [[385,657],[489,656]],[[148,695],[363,708]],[[424,770],[348,775]],
 [[916,545],[868,549],[831,551]],[[947,519],[976,467],[1015,449],[1084,452]],
 [[652,64],[612,167],[501,194]],[[593,124],[573,200],[534,358]],
 [[840,558],[837,848]],[[855,851],[896,850]],[[722,864],[762,862]],
 [[830,863],[800,914],[774,954]],[[947,336],[983,353],[970,385],[928,422]],
 [[1113,327],[1109,372],[1135,386],[1187,399],[1205,395],[1223,372]]
];
export const lakes=[
 [[866,854],[855,852],[855,572],[883,568],[919,517],[923,477],[891,476],[864,465],[892,442],[957,405],[985,353],[1068,346],[1118,344],[1100,377],[1132,401],[1190,408],[1194,418],[1164,462],[1132,476],[1087,451],[1040,439],[991,449],[951,477],[935,508],[929,569],[897,619],[887,666],[900,732],[888,787],[884,853]],
 [[862,871],[855,916],[842,954],[869,957],[895,990],[906,978],[877,941],[871,914],[876,866]],
 [[756,1170],[742,1152],[765,1110],[832,1112],[889,1046],[907,1058],[870,1117],[823,1131],[789,1174]]
];
export const islands=[ [1064,425,17,16],[1051,395,13,12],[1156,434,15,9] ];
export const bridges=[
 {name:'博学桥',points:[[839,726],[918,726]],width:13},
 {name:'尚学路',points:[[840,866],[898,866]],width:20},
 {name:'栈道',points:[[873,554],[907,554],[907,540],[946,540]],width:9},
 {name:'琴湖栈道',points:[[943,371],[970,371],[970,402],[944,402],[944,426],[917,426],[917,446],[882,446]],width:10},
 {name:'东一门通道',points:[[429,763],[581,817]],width:15},
 {name:'东二门通道',points:[[513,381],[637,417]],width:14}
];
export const destinations=[
 ['南门',1222,1221,axisAngle],['东门',1065,865],['北门',948,46],['西门',647,1264],
 ['文雍广场',878,1031,axisAngle-.045,.018],['博学广场',829,685],['A1 教学楼',821,810,Math.PI/2,-.055],['A4 教学楼',833,561,0,-.045],
 ['琴湖栈道',970,392],['月湖',777,1101],['体育馆',638,810,.26,.013],['生活区体育场',446,548],
 ['第一饭堂',455,754,.075,.006],['第二饭堂',488,378,-.53,.013],['C 区宿舍',252,533],['E 区宿舍',1101,152],
 ['学术大讲堂',911,981,-.11,-.042],['音乐厅',666,974,-2.43,.018],['仁厚里',1143,395,-.32],['一方亭',970,399,0]
].map(([name,px,py,yaw,pitch])=>({name,yaw,pitch,...worldPoint(px,py)}));

function polygon(g,points,color){
  g.beginPath();
  for(const [x,y] of points) g.lineTo(x,y);
  g.closePath();g.fillStyle=color;g.fill();
}
function line(g,points,width,color){
  g.beginPath();
  for(const [x,y] of points)g.lineTo(x,y);
  g.lineWidth=width;g.strokeStyle=color;g.stroke();
}
function water(g,color,land){
  for(const lake of lakes)polygon(g,lake,color);
  for(const [x,y,rx,ry] of islands){
    g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=land;g.fill();
  }
}
export function paintSite(g){
  g.save();g.lineJoin='round';g.lineCap='round';
  g.fillStyle='#b9dccc';g.fillRect(-400,-400,2400,2600);
  g.save();
  g.shadowColor='#226a585c';g.shadowOffsetY=14;g.shadowBlur=40;
  polygon(g,campusEdge,'#649780');g.restore();
  polygon(g,campusEdge,'#a6d573');
  line(g,[...campusEdge,campusEdge[0]],29,'#dae3c5');
  line(g,[...campusEdge,campusEdge[0]],19,'#9baeb0');
  for(const p of walks)line(g,p,9,'#fcf0d6');
  for(const p of roads){
    line(g,p,21,'#f8efce');line(g,p,14,'#b4c2bd');
  }
  line(g,divider,69,'#78b66f');line(g,divider,51,'#e6e1c9');
  line(g,divider,45,'#82989e');line(g,divider,7,'#8fc46b');
  g.setLineDash([10,8]);
  for(const p of roads)line(g,p,1.1,'#fffbdf');
  g.setLineDash([]);
  water(g,'#56cbd0','#7fc268');
  for(const bridge of bridges){
    line(g,bridge.points,bridge.width+2,'#b08a60');
    line(g,bridge.points,bridge.width,'#ffdb9f');
  }
  g.fillStyle='#f8e8c8';g.fillRect(811,558,38,296);
  g.save();g.translate(832,996);g.rotate(-axisAngle);
  g.fillRect(-43,0,79,467);
  g.fillRect(-60,393,120,68);
  g.fillStyle='#88bc60';g.fillRect(-42,415,84,17);
  for(const d of [147,233,317]){
    g.fillStyle='#f5e5c9';g.fillRect(-99,d-9,208,18);
  }
  for(const d of [110,188,274,354]){
    g.fillStyle='#98ca57';for(const side of [-1,1])g.fillRect(side*19-8,d-24,16,48);
  }
  g.restore();
  for(const [r,c] of [[68,'#dec09a'],[62,'#eee1c8'],[51,'#a9bbac'],[40,'#fbe5bf'],[30,'#ddbf96'],[26,'#f9ecd6'],[14,'#7dbd4f']]){
    g.fillStyle=c;g.beginPath();g.arc(832,996,r,0,Math.PI*2);g.fill();
  }
  g.restore();
}

// Keep the road median, open water and the outside of the campus impassable.
// Resample only once on load. Bridge decks take priority over their banks.
export function surfaceMask(){
  const c=document.createElement('canvas');c.width=3000;c.height=3440;
  const g=c.getContext('2d',{willReadFrequently:true});
  g.scale(2,2);g.lineJoin='round';g.lineCap='round';
  polygon(g,campusEdge,'white');
  line(g,[...campusEdge,campusEdge[0]],19,'black');
  line(g,divider,55,'black');water(g,'black','white');
  g.fillStyle='white';g.beginPath();g.arc(832,996,68,0,Math.PI*2);g.fill();
  for(const bridge of bridges)line(g,bridge.points,bridge.width,'#00ff00');
  const pixels=g.getImageData(0,0,c.width,c.height).data;
  return (x,z)=>{
    const u=Math.floor(1664+x*2/unit),v=Math.floor(1992+z*2/unit);
    if(u<0||v<0||u>=3000||v>=3440)return 0;
    const k=(v*3000+u)*4;
    return pixels[k+1]<128?0:pixels[k]<128?2:1;
  }
}
