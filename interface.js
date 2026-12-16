import {worldPoint,destinations} from './campus.js';
import {drawMap} from './map.js';
import {area} from './play.js';
const icon=name=>'<svg><use href="#ic-'+name+'"/></svg>';
export function interfaceUI({$,s,go,spawn,refresh,save,release,env,aerial,snap,startRun,leaveRun}){
 const panel=$('panel'),content=$('content'),spots=s.spots;
 let timer,kind,ctx,audioLevel;
 function toast(text){
  clearTimeout(timer);$('toast').textContent=text;$('toast').classList.add('show');
  timer=setTimeout(()=>$('toast').classList.remove('show'),2100);
 }
 function tone(notes,d=.1){
   if(s.muted||!window.AudioContext)return;
   ctx??=new AudioContext();if(ctx.state==='suspended')ctx.resume();
   notes.forEach((note,i)=>{
     let a=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*d;
     a.type='sine';a.frequency.value=note;
     g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12,t+.014);g.gain.exponentialRampToValueAtTime(.0001,t+d+.48);
     a.connect(g);g.connect(ctx.destination);a.start(t);a.stop(t+d+.52);
   });
 }
 function soundIcon(){
   $('sound').innerHTML=icon(s.muted?'mute':'sound');$('sound').title=(s.muted?'开启':'关闭')+'音效 (V)';
 }
 function volume(){s.muted=!s.muted;soundIcon();save();tone([523,659,784]);toast(s.muted?'音效已关闭':'音效已开启')}
 soundIcon();
 function show(name,html){
  kind=name;panel.classList.toggle("atlas",name==="map");release();content.innerHTML=html;
  if(!panel.open)panel.showModal();panel.scrollTop=0;$('close').focus({preventScroll:true});
 }
 const close=()=>{panel.close();$('game').focus({preventScroll:true})};
 const title=(ic,text)=>'<h2>'+icon(ic)+text+'</h2>';
 const button=(id,text,ic='',cls='')=>'<button class="action '+cls+'" id="'+id+'">'+(ic?icon(ic):'')+text+'</button>';
 const actions=(...els)=>'<div class="actions">'+els.join('')+'</div>';
 function map(){
   const stops=spots.map((p,i)=>'<button data-stamp="'+i+'" class="'+(i===s.target?'active':'')+'"><i>'+(s.done.includes(i)?'✓':i+1)+'</i>'+p.name+'</button>').join('');
   const links=destinations.map((p,i)=>'<button data-site="'+i+'">'+p.name+'</button>').join('');
   show('map',title('map','大学城校区 · 漫游地图')+
    '<div class="atlasBody"><canvas id="bigmap" width="1500" height="1720" aria-label="校园地图，点击地点前往"></canvas>'+
    '<div class="atlasLinks"><h3>集章路线</h3><div class="stops">'+stops+'</div><h3>校园地标</h3><div class="links">'+links+'</div>'+
    '<p>点地图任意位置或选地标带路。移动或按 Esc 可中途停止。金点是锦鲤。</p></div></div>'+
    actions(button('gate','回到南门','home','alt'),button('bird','俯瞰校园','camera','alt'),button('book2','集章手册','book')));
   content.querySelectorAll('[data-stamp]').forEach(el=>el.onclick=()=>{close();go(+el.dataset.stamp)});
   content.querySelectorAll('[data-site]').forEach(el=>el.onclick=()=>{close();go(null,destinations[+el.dataset.site])});
   $('bird').onclick=()=>{close();aerial()};
   const c=$('bigmap'),points=drawMap(c,s);
   c.onclick=e=>{
     const b=c.getBoundingClientRect(),x=(e.clientX-b.left)*c.width/b.width,y=(e.clientY-b.top)*c.height/b.height;
     const i=points.findIndex(p=>{
       const a=p.box;return a&&x>a.x-4&&x<a.x+a.w+4&&y>a.y-4&&y<a.y+a.h+4||Math.hypot(x-p.x,y-p.y)<30;
     });
     close();
     if(i>=0)go(i);
     else go(null,{...worldPoint(x,y),name:'地图标记点'});
   };
   $('gate').onclick=()=>{close();spawn()};$('book2').onclick=album;
 }
 function album(){
   show('album',title('book','集章手册 <b>'+s.done.length+' / 6</b>')+
    '<p>'+(s.done.length===6?'恭喜成为「校园漫游家」！六枚纪念章都到齐了。':'到达金色光圈后按 E 盖章，解锁游戏内校园影像。')+'</p>'+
    '<div class="grid">'+spots.map((p,i)=>'<button class="card" data-i="'+i+'">'+(s.done.includes(i)?'<img alt="'+p.name+'" src="'+(photos[i]||photos.scut)+'"><div class="postmark">'+icon('stamp')+'</div>':'<div class="pending">'+icon('loc')+'</div>')+'<span>0'+(i+1)+'　'+p.name+'</span></button>').join('')+'</div>'+
    '<div class="details row"><b>'+icon('fish')+'　'+(s.found.length===12?'锦鲤之友':'寻找锦鲤')+'　'+s.found.length+' / 12</b><span>靠近锦鲤即可收集</span></div>'+
    actions(button('openmap','打开地图','map','alt'),button('resume','继续漫游','arrow')));
   content.querySelectorAll('.card').forEach(el=>el.onclick=()=>{
     const i=+el.dataset.i;if(s.done.includes(i))detail(i,false);
     else {close();go(i)}
   });
   $('openmap').onclick=map;$('resume').onclick=close;
 }
 function detail(i,fresh){
   let p=spots[i],last=fresh&&s.done.length===6,n=0;
   const len=photos[i+'-1']?2:1;
   show('detail',title('stamp',(last?'六枚印章集齐了！':fresh?'盖章成功 · ':'纪念章 · ')+(last?'':p.name)+' <b>'+s.done.length+' / 6</b>')+
    '<div class="feature"><img id="view" alt="'+p.name+'影像" src="'+(photos[i]||photos.scut)+'"><div class="postmark">'+icon('stamp')+'</div>'+
    (len>1?'<button aria-label="上一张" class="round prev" id="prev">'+icon('arrow')+'</button><button aria-label="下一张" class="round next" id="next">'+icon('arrow')+'</button>':'')+'</div>'+
    '<div class="row"><h3>'+p.title+'</h3><span class="tiny" id="page"></span></div><p>'+p.note+'</p>'+
    (last?'<div class="details"><b>获得「校园漫游家」称号</b>　带上相机，把最喜欢的角落做成一张明信片吧。</div>':'')+
    actions(button('back','集章手册','book','alt'),button('resume','继续漫游'),i===4?button('tryRun','环场冲刺','run'):fresh&&s.target>=0?button('nextStop','前往'+spots[s.target].name,'arrow'):''));
   if($('tryRun'))$('tryRun').onclick=challenge;
   function update(j){n=(j+len)%len;$('view').src=(photos[i+'-'+n]||photos[i]||photos.scut);$('page').textContent='游戏取景　'+(n+1)+' / '+len}
   update(0);if(len>1){$('next').onclick=()=>update(n+1);$('prev').onclick=()=>update(n-1)}
   $('back').onclick=album;$('resume').onclick=close;if($('nextStop'))$('nextStop').onclick=()=>{close();go(s.target)};
 }
 function help(){
   show('help',title('help','鲤工漫游 · 玩法与设置')+
    '<p>沿着林荫道逛华工。跟随橙色标记，集齐六枚纪念章，沿途还能找到 12 条锦鲤。</p>'+
    '<div class="helpgrid">'+[['WASD','移动'],['Shift','奔跑'],['鼠标拖动','转动视角'],['滚轮','拉近拉远'],['空格','跳跃'],['E','盖章'],['M','地图带路'],['B','集章手册'],['C','拍明信片'],['R','视角回正'],['P','行人 / 跟随'],['J','隐藏 / 显示界面']].map(a=>'<kbd>'+a[0]+'</kbd><span>'+a[1]+'</span>').join('')+'</div>'+
    '<div class="details">按 G 俯瞰校园，再按一次返回地面。手机上用左下角摇杆移动，滑动空白区域转动镜头。点击小地图上的地标可自动前往。<br>进度保存在本机浏览器中。校园按华工大学城校区管委会地图绘制。游戏内距离采用缩尺。</div>'+
    actions(button('day',s.sunset?'切换晴天':'切换黄昏','sun','alt'),button('tryRun','环场冲刺','run','alt'),button('reset','重新开始','','warn'),button('resume','继续漫游','arrow')));
   $('tryRun').onclick=challenge;
   $('day').onclick=()=>{s.sunset=!s.sunset;env.colorSunset(s.sunset);save();close()};
   $('reset').onclick=()=>{
    show('reset',title('home','重新开始漫游？')+'<p>这会清除印章、锦鲤和冲刺纪录，并返回南门。</p>'+actions(button('cancel','取消','','alt'),button('confirm','确认重新开始','','warn')));
    $('cancel').onclick=help;$('confirm').onclick=()=>{s.done=[];s.found=[];s.best=null;spawn();close()};
   };
   $('resume').onclick=close;
 }
 function challenge(){
   show('challenge',title('run','环场冲刺')+
    '<p>前往运动场跑一圈，收集跑道上的 17 颗星星，跨过 4 道栏架。挑战结束会回到出发前的位置。</p>'+
    '<div class="details">倒数结束后自动起跑。按 <b>A / D</b> 或 <b>← / →</b> 换道，按 <b>空格</b> 跳跃。也可以点屏幕下方的按钮。<br>碰栏会减速。收集至少 15 颗星且不碰栏，就能摘金！</div>'+
    (s.best?'<p>个人最佳　'+s.best.award+' · '+s.best.collected+' 颗星 · '+s.best.time+' 秒</p>':'')+
    actions(button('resume','返回校园','','alt'),button('begin','开始挑战','run')));
   $('resume').onclick=close;$('begin').onclick=()=>{close();startRun()};
 }
 function results(result){
   const rank=v=>['完赛','铜牌','银牌','金牌'].indexOf(v.award)*1000+v.collected*20-Number(v.time);
   const record=!s.best||rank(result)>rank(s.best);
   leaveRun();
   if(record){s.best=result;save()}
   show('results',title('run','环场冲刺 · '+result.award)+
     '<div class="details row"><b>★　'+result.collected+' / 17</b><b>'+result.time+' 秒</b><b>碰栏 '+result.hits+' 次</b></div>'+
     '<p>'+(record?'个人新纪录！':'个人最佳　'+s.best.award+' · '+s.best.collected+' 颗星 · '+s.best.time+' 秒')+'</p>'+
     actions(button('resume','返回校园','','alt'),button('again','再跑一圈','run')));
   $('resume').onclick=close;$('again').onclick=()=>{close();startRun()};
 }
 function postcard(canvas){
   const c=document.createElement('canvas'),g=c.getContext('2d');
   const w=1600,h=Math.round(w*canvas.height/canvas.width);
   c.width=w+100;c.height=h+211;g.fillStyle='#fff9e9';g.fillRect(0,0,c.width,c.height);
   g.drawImage(canvas,50,50,w,h);g.drawImage($('logo'),53,h+75,105,105);
   g.fillStyle='#123e54';g.font='900 43px Microsoft YaHei,sans-serif';g.fillText('华南理工大学 · 大学城校区',187,h+125);
   g.font='bold 26px Microsoft YaHei,sans-serif';g.fillStyle='#4a7982';g.fillText('鲤工漫游    /    '+(s.skyView?'俯瞰校园':area(s))+'    /    '+new Date().toLocaleDateString('zh-CN'),189,h+166);
   g.textAlign='right';g.fillStyle='#cb6132';g.font='bold 34px Microsoft YaHei,sans-serif';
   g.fillText(s.done.length===6?'校园漫游家':'纪念章  '+s.done.length+' / 6',1645,h+138);
   return c.toDataURL('image/jpeg',.94);
 }
 function photo(){
   const src=snap();tone([990,580],.048);
   show('photo',title('camera','校园明信片')+'<div class="feature"><img src="'+src+'" alt="当前游戏视角的校园明信片"></div>'+
     '<p>当前地点 · '+(s.skyView?'俯瞰校园':area(s))+'　可通过拖动视角和滚轮调整构图后再拍。</p>'+actions(button('resume','返回取景','','alt'),'<a class="action" href="'+src+'" download="鲤工漫游-'+(s.skyView?'俯瞰校园':area(s))+'-'+Date.now()+'.jpg">保存明信片</a>'));
   $('resume').onclick=close;
 }
 function dialogKey(e){
   if((kind==='map'&&e.code==='KeyM')||(kind==='album'&&e.code==='KeyB')||(kind==='help'&&e.code==='KeyH')||(kind==='photo'&&e.code==='KeyC'))close();
   if(kind==='detail'&&!e.repeat){if(e.code==='ArrowRight')$('next')?.click();if(e.code==='ArrowLeft')$('prev')?.click();if(e.code==='KeyE')close()}
 }
 $('track').onclick=challenge;$('close').onclick=close;$('identity').onclick=$('mini').onclick=map;$('book').onclick=$('progress').onclick=album;$('photo').onclick=photo;$('sound').onclick=volume;$('help').onclick=help;
 panel.addEventListener('click',e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
 return {toast,tone,album,map,detail,help,volume,photo,dialogKey,postcard,challenge,results};
}
