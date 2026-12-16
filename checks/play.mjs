import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import {destinations} from '../campus.js';
const browser=await chromium.launch({...(process.env.CAMPUS_BROWSER?{executablePath:process.env.CAMPUS_BROWSER}:{channel:'msedge'}),headless:true,args:['--enable-unsafe-swiftshader']});
const errors=[];
try{
 const context=await browser.newContext({viewport:{width:1280,height:800},acceptDownloads:true});
 const p=await context.newPage(),loc=pathToFileURL(path.resolve('index.html')).href+'#verify';
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 const key=k=>p.keyboard.press(k);
 const shot=async f=>{await p.waitForTimeout(350);await p.screenshot({path:'checks/'+f+'.jpg',quality:93})};
 const ready=()=>p.waitForFunction(()=>window.campusCheck&&!document.querySelector('.failed'));
 await p.goto(loc);await ready();
 console.log('Game loaded');
 if(process.argv.includes('crossings')){
   const stats=[];
   for(const number of [12,8,2]){
     await key('m');
     await p.click('[data-site="'+number+'"]');
     const expected=await p.evaluate(()=>{
       const {s}=campusCheck;
       return s.waypoint&&{...s.waypoint};
     });
     assert.ok(expected);
     await p.waitForFunction(()=>campusCheck.auto===0,null,{timeout:47000});
     const gap=await p.evaluate(dest=>Math.hypot(dest.x-campusCheck.s.x,dest.z-campusCheck.s.z),expected);
     stats.push([expected.name,gap]);
     assert.ok(gap<.15,JSON.stringify(stats));
     console.log('Arrived',expected.name,gap);
     await shot('arrival'+number);
   }
   await browser.close();process.exit(0);
 }
 if(process.argv.includes('sprint')){
   await key('t');await p.click('#begin');await shot('countdown');
   await p.evaluate(()=>{
    let lane=0,h=0;
    const press=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}));
    function run(){
     if(!campusCheck.s.racing)return;
     const d=(parseFloat(document.querySelector('#racebar').style.width)||0)/100*(36+Math.PI*36);
     const dest=[0,0,1,1,1,0,-1,-1,0,0,1,1,0,-1,-1,0,0][Math.min(16,Math.max(0,Math.floor((d-9+7)/8.25)))];
     if(lane!==dest)press(lane<dest?'KeyD':'KeyA');lane=dest;
     if(d>=[29,61,97,130][h]-3.45){press('Space');h++}
     requestAnimationFrame(run)
    }
    run();
   });
   await p.waitForTimeout(5000);await shot('sprint');await p.waitForTimeout(3350);await shot('turn');
   await p.waitForFunction(()=>!campusCheck.s.racing,null,{timeout:32000});await shot('medal');
   let result=await p.evaluate(()=>campusCheck.s.best);console.log('RACE',result,errors);assert.equal(result.award,'金牌');
   await p.click('#again');await key('Escape');await p.waitForTimeout(190);assert.equal(await p.evaluate(()=>campusCheck.s.racing),false);
   await p.reload();await ready();assert.equal(await p.evaluate(()=>campusCheck.s.best.award),'金牌');
   console.log('Retry, resume, personal best OK');await browser.close();process.exit(0);
 }
 const blocked=await p.evaluate(()=>{
  const {nav,s}=campusCheck;
  const out=[];
  for(const a of s.spots)for(const b of s.spots){
   const r=nav.path(a,b);
   let last=a;
   for(const q of r){
    for(let j=0;j<501;j++){
      const k=j/500;
      if(nav.hit(k*q.x+(1-k)*last.x,k*q.z+(1-k)*last.z)){out.push([a.name,b.name,'blocked']);break}
    }
    last=q;
   }
   if(!r.length)out.push([a.name,b.name,'no path']);
  }
  for(const coin of s.coins){
    if(!nav.path(s,coin).length)out.push(['no path to koi',coin.id])
  }
  return out;
 });
 console.log('Route errors',blocked);assert.deepEqual(blocked,[]);
 const routeResults=await p.evaluate(sites=>{
    const {s,nav}=campusCheck;
    return sites.map(site=>{
      const goal=nav.nearest(site);
      const path=goal&&nav.path(s,goal);
      return [site.name,path?.length||0];
    });
 },destinations);
 console.log('Additional navigation targets',routeResults);
 assert.ok(routeResults.every(r=>r[1]>0));
 await key('v');await key('Space');
 await p.keyboard.down('w');await p.waitForFunction(()=>campusCheck.near===0);await p.keyboard.up('w');await shot('stamp');
 for(let i=0;i<6;i++){
  if(i){
    if(i===1){
      await key('m');await p.waitForTimeout(340);
      const box=await p.locator('#bigmap').boundingBox();
      await p.mouse.click(box.x+box.width*.706,box.y+box.height*.651);
      await p.waitForFunction(()=>!document.querySelector('dialog').open,null,{timeout:1000});
    }else await p.evaluate(j=>campusCheck.go(j),i);
    await p.waitForFunction(()=>campusCheck.auto===0,null,{timeout:41000});
  }
  const state=await p.evaluate(()=>[campusCheck.near,campusCheck.s.x,campusCheck.s.z,campusCheck.s.found.length]);
  console.log('Reached',state);await shot('spot'+i);assert.equal(state[0],i);
  await key('e');
  await p.waitForFunction(()=>document.querySelector('#view')?.naturalWidth>0,null,{timeout:2000});
  if(i===0||i===5){await shot('reward'+i)}
  await p.click('#resume');await p.waitForTimeout(75);
 }
 await key('b');await shot('album');await key('Escape');
 await key('c');await shot('postcard');
 const download=p.waitForEvent('download');await p.click('a.action');let file=await download;console.log('download',file.suggestedFilename(),await file.failure());
 await key('Escape');await p.reload();await ready();assert.equal(await p.evaluate(()=>campusCheck.s.done.length),6);
 await key('h');await p.click('#reset');await p.click('#confirm');await p.waitForTimeout(200);
 assert.equal(await p.evaluate(()=>campusCheck.s.done.length),0);
 for(let id=0;id<12;id++){
   await p.evaluate(i=>{const s=campusCheck.s,f=s.coins.find(v=>v.id===i);if(f){s.x=f.x;s.z=f.z}},id);
   await p.waitForFunction(i=>campusCheck.s.found.includes(i),id,{timeout:1200});
 }
 assert.equal(await p.textContent('#num'),'12');await p.reload();await ready();
 assert.equal(await p.textContent('#num'),'12');console.log('Koi collection and restore OK');
 await p.mouse.move(550,450);await p.mouse.down();await p.mouse.move(795,400);await p.mouse.up();assert.ok((await p.evaluate(()=>campusCheck.s.yaw))<0);
 console.log('All six stamps, progress, reset, download, drag, gallery and sound passed.');
 const mob=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});await mob.goto(loc);await mob.waitForFunction(()=>window.campusCheck);
 const session=await mob.context().newCDPSession(mob);const send=(type,x,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y,id:1}]:[]});
 await send('touchStart',76,761);await send('touchMove',76,687);
 await mob.waitForFunction(()=>campusCheck.near===0,null,{timeout:6000});await send('touchEnd');
 await mob.tap('#stamp');await mob.waitForTimeout(300);await mob.screenshot({path:'checks/touch.jpg',quality:93});
 assert.equal(await mob.evaluate(()=>campusCheck.s.done.length),1);
 console.log('Touch movement & interaction passed',errors);assert.equal(errors.length,0);
}finally{await browser.close()}
