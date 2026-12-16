const minX=-289,maxX=210,minZ=-358,maxZ=254;
export function navigate({walls,circles,surface}){
 // Spatial index shared by walking, the follow camera and the route planner.
 const size=8, buckets=new Map(),key=(x,z)=>Math.floor(z/size)*100+Math.floor(x/size);
 for(const b of [...walls,...circles]){
  const w=(b.a??b.r)+1,d=(b.b??b.r)+1;
  for(let i=Math.floor((b.x-w)/size);i<=Math.floor((b.x+w)/size);i++)
   for(let j=Math.floor((b.z-d)/size);j<=Math.floor((b.z+d)/size);j++){
    const k=j*100+i;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(b);
   }
 }
 function hit(x,z,r=.33,y=null){
   if(y===null && (x<minX||x>maxX||z<minZ||z>maxZ))return true;
   if(y===null){
     if(!surface(x,z))return true;
     const inset=r-.33;
     if(inset>0 && (!surface(x-inset,z)||!surface(x+inset,z)||!surface(x,z-inset)||!surface(x,z+inset)))return true;
   }
   const bs=buckets.get(key(x,z));if(!bs)return false;
   for(const b of bs){
     if(b.base!==undefined&&(y===null||y<b.base))continue;
     if(y!==null&&y>b.h+.15)continue;
     const dx=Math.abs(x-b.x),dz=Math.abs(z-b.z);
     if(b.r!=null? dx*dx+dz*dz<(b.r+r)**2 : dx<b.a+r&&dz<b.b+r)return true;
   }
   return false;
 }
 const pitch=1,width=(maxX-minX)*pitch+1,height=(maxZ-minZ)*pitch+1,n=width*height;
 const field=new Uint8Array(n);
 const point=i=>({x:i%width/pitch+minX,z:Math.floor(i/width)/pitch+minZ});
 const index=(x,z)=>Math.round((z-minZ)*pitch)*width+Math.round((x-minX)*pitch);
 for(let i=0;i<n;i++){const p=point(i);field[i]=+hit(p.x,p.z,.68)}
 function line(a,b,r=.37){
   const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)*11);
   for(let i=1;i<=n;i++)if(hit(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,r))return false;
   return true;
 }
 function nearest(p,limit=20){
   const center=index(p.x,p.z);
   let best=null,distance=limit;
   if(!field[center]&&!hit(p.x,p.z,.45)&&line(point(center),p))return p;
   for(let j=-limit;j<=limit;j++)for(let i=-limit;i<=limit;i++){
     const k=center+j*width+i;
     if(k<0||k>=n||field[k])continue;
     const q=point(k),d=Math.hypot(q.x-p.x,q.z-p.z);
     if(d<distance){best=q;distance=d}
   }
   return best;
 }
 function path(start,end){
   const q=new Int32Array(n),prev=new Int32Array(n).fill(-1);
   let t=0;
   const from=index(start.x,start.z),to=index(end.x,end.z);
   if(hit(end.x,end.z))return [];
   if(field[to]){
     const fallback=nearest(end,4);
     if(!fallback||!line(fallback,end,.34))return [];
     const legs=path(start,fallback);
     if(legs.length)legs.push(end);
     return legs;
   }
   for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
    let k=from+j*width+i;
    if(k>=0&&k<n&&!field[k]&&line(start,point(k),.33)){prev[k]=k;q[t++]=k}
   }
   for(let h=0;h<t&&prev[to]===-1;h++){
     const k=q[h];
     for(const dir of [width,-width,1,-1,width+1,width-1,1-width,-1-width]){
       let p=k+dir;
       if(prev[p]!==-1||field[p]||Math.abs(k%width-p%width)>1)continue;
       if(Math.abs(dir)>width-2&&Math.abs(dir)!==width){
         let offset=(dir+width)%width===1?1:-1;
         if(field[k+offset]||field[p-offset])continue;
       }
       prev[p]=k;q[t++]=p;
     }
   }
   if(prev[to]===-1)return [];
   let route=[end,point(to)];
   for(let k=to;prev[k]!==k;){k=prev[k];route.push(point(k))}
   let out=[],p=start;
   for(let i=route.length-1;i>=0;){
     let j=i;
     while(j>0&&line(p,route[j-1],.56))j--;
     p=route[j];out.push(p);i=j-1;
   }
   return out;
 }
 function floor(x,z){
   if(surface(x,z)===2)return .144;
   return .091;
 }
 return {hit,path,floor,nearest};
}
