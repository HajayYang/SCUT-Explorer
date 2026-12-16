import * as T from 'three';

// Detail is measured in scene metres, not UVs. Shared materials keep batching intact.
const clay=/^(b9674c|cb7752|8c4736|d4855b|b96041|b46d54|e49e79|824736|b26745|cb7153|cb6849|c76c4b|a14532)$/;
const glazing=/^(365365|32748e|5fadc4)$/;
const functions=`
varying vec3 vSitePos;
varying vec3 vSiteNormal;
uniform sampler2D aggregate,siteShade;
uniform float waveTime;
float hashCell(vec2 q){
  vec3 p=fract(vec3(q.xyx)*vec3(.1031,.103,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float detail(vec2 uv){return texture2D(aggregate,uv).r-.5;}
`;
const common=`
vec3 siteP=vSitePos;
vec3 siteN=normalize(vSiteNormal);
vec2 faceUV=abs(siteN.y)>.7 ? siteP.xz : vec2(dot(siteP.xz,vec2(siteN.z,-siteN.x)),siteP.y);
float fleck=detail(faceUV*.185);
float stains=detail(faceUV*vec2(.009,.0012));
float mottle=detail(faceUV*.0008);
float nearGrade=smoothstep(-.24,1.7,siteP.y);
vec3 albedo=diffuseColor.rgb;`;
const walls=`
vec2 bricks=faceUV*vec2(3.47,10.5);
bricks.x+=.5*mod(floor(bricks.y),2.);
vec2 edge=abs(fract(bricks)-.5);
float joint=max(smoothstep(.46,.495,edge.x),smoothstep(.407,.49,edge.y));
float fade=(1.-smoothstep(.15,.98,max(fwidth(bricks.y),fwidth(faceUV.x)*4.)))*(1.-abs(siteN.y));
albedo*=vec3(.82,.91,.934);
albedo*=1.+fade*.34*(hashCell(floor(bricks))-.5);
albedo=mix(albedo,vec3(.31,.26,.21),joint*fade*.81);
albedo*=.80+.15*nearGrade+.16*stains+.29*fleck+.11*mottle;`;
const facade=`
float lum=dot(albedo,vec3(.2126,.7152,.0722));
albedo=mix(albedo,vec3(lum),.16)*(.93+.18*fleck+.076*mottle+.089*stains);
albedo*=mix(.76,1.,nearGrade);
if(siteP.y<.1&&abs(siteN.y)>.8){
  vec2 grid=faceUV*vec2(1.20,1.6);
  vec2 f=abs(fract(grid)-.5);
  float joint=max(smoothstep(.487,.497,f.x),smoothstep(.481,.494,f.y));
  float crisp=1.-smoothstep(.054,.26,length(fwidth(grid)));
  albedo*=.965+.075*(hashCell(floor(grid))-.5)*crisp-.29*joint*crisp;
}`;
const panes=`
vec3 eyeRay=normalize(siteP-cameraPosition);
vec3 refl=reflect(eyeRay,siteN);
float fresnel=pow(1.-abs(dot(siteN,eyeRay)),3.);
vec2 unitID=floor(faceUV/vec2(1.55,3.35));
float office=hashCell(unitID);
float skyline=.09*detail(vec2(refl.x*.132+refl.z*.113,siteP.y*.0004))+.028;
float skyMask=smoothstep(skyline-.035,skyline+.035,refl.y);
vec3 reflection=mix(vec3(.039,.067,.059),mix(vec3(.63,.72,.8),vec3(.11,.32,.54),smoothstep(.0,.72,refl.y)),skyMask);
float frame=max(smoothstep(.478,.496,abs(fract(faceUV.x/1.55)-.5)),smoothstep(.479,.492,abs(fract(faceUV.y/3.35)-.5)));
float blinds=step(.74,office)*smoothstep(.25,.27,fract(faceUV.y/3.35));
blinds*=.88+.12*cos(faceUV.y*96.);
vec3 interior=mix(vec3(.025,.034,.04),vec3(.29,.263,.217),blinds);
interior+=step(.958,office)*vec3(.42,.253,.082);
albedo=mix(albedo*.78,mix(interior,reflection,.30+.53*fresnel),.55);
albedo*=.875+.2*office+.045*stains;
albedo=mix(albedo,vec3(.038,.052,.056),.86*frame);
albedo+=.062*vec3(.8,.89,1.)*smoothstep(.02,.25,refl.y);`;
const surface=`
if(albedo.b>albedo.r*2. && albedo.b>albedo.g*.92) {
  vec2 q=siteP.xz*vec2(.013,.071);
  float wave=.64*detail(q+vec2(.0,.011)*waveTime)+.36*detail(q*vec2(1.71,1.32)-vec2(.003,.014)*waveTime);
  vec3 ray=normalize(siteP-cameraPosition);
  float glint=pow(1.-abs(ray.y),3.);
  vec3 mirror=reflect(ray,normalize(vec3(wave*.084,1.,wave*.22)));
  // The ground-contact field also approximates distant silhouettes along a
  // reflection ray. A finite, shallow sample avoids rendering the campus twice.
  float shore=0.;
  for(int k=0;k<7;k++){
    float r=3.+float(k*k)*1.42;
    vec2 uv=((siteP.xz+mirror.xz*r)/.36+vec2(832.,996.))/vec2(1500.,1720.);
    shore=max(shore,(1.-texture2D(siteShade,uv).r)*(1.-smoothstep(3.,12.,r*mirror.y)));
  }
  vec3 waterSky=mix(vec3(.36,.485,.53),vec3(.043,.088,.076),shore);
  albedo=mix(vec3(.027,.095,.084),waterSky,clamp(.84*glint+.76*wave,0.,1.));
  albedo+=vec3(.69,.63,.49)*pow(max(dot(mirror,normalize(vec3(-.85,.49,.54))),0.),280.);
}else if(albedo.g>albedo.r*1.08&&albedo.g>albedo.b*1.18){
  albedo=mix(albedo*vec3(.52,.489,.351),vec3(.132,.212,.075),.58)*(.91+.47*mottle+.51*fleck+.33*stains);
}else{
  albedo*=.74+.295*fleck+.115*stains+.093*mottle;
}`;
// Bake a ground contact field once, in plan coordinates. Sampling this mask is
// much less expensive than adding a full-screen ambient occlusion pass.
function contactField(walls,circles) {
 const c=document.createElement('canvas');c.width=1500;c.height=1720;
 const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
 g.fillStyle='#242424';
 for(const {x,z,a,b,h} of walls){
   if(h<.42)continue;
   g.fillRect(832+(x-a)/.36,996+(z-b)/.36,2*a/.36,2*b/.36);
 }
 for(const {x,z,r,base} of circles){
   if(base)continue;
   g.beginPath();g.arc(832+x/.36,996+z/.36,Math.max(1.4,r/.36+1.),0,Math.PI*2);g.fill();
 }
 const baked=document.createElement('canvas');baked.width=c.width;baked.height=c.height;
 const ctx=baked.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
 ctx.filter='blur(5px)';ctx.drawImage(c,0,0);
 ctx.globalAlpha=.5;ctx.filter='blur(1.1px)';ctx.drawImage(c,0,0);
 const map=new T.CanvasTexture(baked);map.flipY=false;return map;
}
export function develop(campus,terrain,wave,pavements,wallsList,treeList) {
 const shade=contactField(wallsList,treeList);
 const size=256,data=new Uint8Array(size*size);
 let seed=881;for(let i=0;i<data.length;i++)data[i]=(seed=Math.imul(1664525,seed)+1013904223)>>>24;
 const stone=new T.DataTexture(data,size,size,T.RedFormat);
 stone.wrapS=stone.wrapT=T.RepeatWrapping;stone.minFilter=T.LinearMipmapLinearFilter;
 stone.magFilter=T.LinearFilter;stone.generateMipmaps=true;stone.needsUpdate=true;
 const seen=new Set(),floors=new Set(Object.values(pavements));
 campus.traverse(o=>{
   const m=o.material;
   if(!m?.isMeshLambertMaterial||seen.has(m)||m.transparent||m.vertexColors)return;
   const field=m.map?.image?.width===1536&&m.map?.image?.height===2048;
   if(m.alphaTest&&!field)return;
   seen.add(m);
   const hex=m.color.getHexString(),img=m.map?.image;
   let kind='concrete',stage=facade;
   if(field){kind='track';stage='albedo*=.94+.42*fleck+.1*stains+.18*mottle+.18*detail(faceUV*.65);'}
   else if(m===terrain){kind='site';stage=surface}
   else if(floors.has(m)){kind='pavement';stage='albedo*=.90+.31*fleck+.101*stains+.143*mottle;'}
   else if(glazing.test(hex)||(img&&['03080d','0a1b22','031112'].includes(m.emissive.getHexString()))){kind='window';stage=panes}
   else if(clay.test(hex)){kind='clay';stage=walls}
   else if(img&&img.width!==768&&img.width!==512&&img.width!==384)return;
   m.customProgramCacheKey=()=> 'campus-'+kind;
   m.onBeforeCompile=s=>{
     s.uniforms.aggregate={value:stone};s.uniforms.siteShade={value:shade};s.uniforms.waveTime=wave;
     s.vertexShader='varying vec3 vSitePos,vSiteNormal;\n'+s.vertexShader.replace('#include <project_vertex>',`
       #include <project_vertex>
       vec4 siteLocal=vec4(transformed,1.);
       #ifdef USE_INSTANCING
         siteLocal=instanceMatrix*siteLocal;
       #endif
       vSitePos=(modelMatrix*siteLocal).xyz;
       vSiteNormal=inverseTransformDirection(transformedNormal,viewMatrix);
     `);
     s.fragmentShader=functions+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+common+stage+'\n float ao=texture2D(siteShade,(siteP.xz/.36+vec2(832.,996.))/vec2(1500.,1720.)).r;diffuseColor.rgb=albedo*mix(.42+.58*ao,1.,smoothstep(.05,1.8,siteP.y));');
   };
 });
}

