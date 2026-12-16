import fs from 'node:fs';
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import {destinations,worldPoint,axial,axisAngle} from '../campus.js';
const browser=await chromium.launch({...(process.env.CAMPUS_BROWSER?{executablePath:process.env.CAMPUS_BROWSER}:{channel:'msedge'}),headless:true,args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:1360,height:840}});
  const url=pathToFileURL(path.resolve(process.argv.slice(2).find(x=>!x.startsWith('--'))||'index.html')).href+'#verify';
  const problems=[];
  page.on('console',m=>{if(m.type()==='error'){console.log(m.text());problems.push(m.text())}});
  page.on('pageerror',e=>problems.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))problems.push(r.url())});
  await page.context().setOffline(true);
  await page.addInitScript(()=>{
    // Capture each camera pose on a single deterministic animation frame.
    window.requestAnimationFrame=fn=>{window.nextFrame=fn;return 1};
  });
  await page.goto(url);
  await page.waitForFunction(()=>window.campusCheck,null,{polling:250,timeout:105000});
  const test=await page.evaluate(sites=>{
    const {s,nav}=campusCheck;
    const out=[];
    for(const a of sites){
      const p=nav.nearest(a);
      const path=p&&nav.path(s,p);
      if(!path?.length){out.push(a.name+' unreachable');continue}
      let u=s;
      for(const v of path){
        const n=Math.ceil(Math.hypot(u.x-v.x,u.z-v.z)*16);
        for(let i=0;i<=n;i++)if(nav.hit(u.x+(v.x-u.x)*i/n,u.z+(v.z-u.z)*i/n)){
          out.push(a.name+' intersects building');break;
        }
        u=v;
      }
    }
    return out;
  },destinations);
  console.log('Unreachable or blocked routes',test);
  await page.keyboard.press('j');
  const gallery=[
    ['south',axial(0,169.8),axisAngle,-.06],
    ['library-front',axial(-4.5,25.8),axisAngle-.105,-.22],
    ['axis',axial(1.4,67),axisAngle+.046,-.115],
    ['court',axial(9,84),axisAngle-1.17,-.19],
    ['b-blocks',axial(2,136),axisAngle+.01,-.105],
    ['library-side',axial(-18.45,9.9),axisAngle-.53,-.285],
    ['track',worldPoint(630,1151),.32,-.04],
    ['a-blocks',worldPoint(882,726),1.16,-.21],
    ['gym',worldPoint(694,786),.92,.035],
    ['dorm',worldPoint(241,600),-.18,-.003],
    ['library-back',worldPoint(686,911),axisAngle+Math.PI,-.059],
    ['yun',worldPoint(877,726),0,-.045],
    ...[4,7,17].map(i=>['site'+i,destinations[i],destinations[i].yaw,destinations[i].pitch??.08])
  ];
  for(const [tag,p,yaw,pitch] of gallery){
    const info=await page.evaluate( ([p,yaw,pitch])=>{
      const {s,nav}=campusCheck;
      const point=nav.nearest(p);
      Object.assign(s,{x:point.x,z:point.z,target:-1,yaw,pitch,zoom:8.65});
      window.nextFrame(performance.now());
      return campusCheck.renderer.domElement.toDataURL('image/jpeg',.935);

    },[p,yaw,pitch]);
    console.log(tag,info.length);
    fs.writeFileSync('checks/'+tag+'.jpg',Buffer.from(info.split(',')[1],'base64'));
  }
  await page.evaluate(()=>campusCheck.ui.help()); await page.locator('#day').evaluate(el=>el.click());
  const dusk=await page.evaluate(([p,yaw])=>{const {s,renderer}=campusCheck;
   Object.assign(s,{x:p.x,z:p.z,yaw,pitch:-.085});window.nextFrame(performance.now());
   return renderer.domElement.toDataURL('image/jpeg',.94)},[axial(1.25,99),axisAngle]);
  fs.writeFileSync('checks/evening.jpg',Buffer.from(dusk.split(',')[1],'base64'));
  assert.deepEqual(test,[]);assert.deepEqual(problems,[]);
  if(process.argv.includes('--gallery')){
    fs.mkdirSync('gallery',{recursive:true});
    const names={'south':'0','axis':'1','court':'2','library-front':'3','track':'4','yun':'5','evening':'1-1','library-side':'3-1'};
    for(const [name,dest] of Object.entries(names))fs.copyFileSync('checks/'+name+'.jpg','gallery/'+dest+'.jpg');
  }
  console.log('Offline load and all '+destinations.length+' routes OK.');
}finally{await browser.close()}
