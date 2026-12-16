import * as T from 'three';

// Linear-light skydome with filtered, wind-driven cloud layers.
export function environment(scene, renderer){
 const fog=scene.fog=new T.FogExp2('#c9d8df',.0045);
 const size=256, data=new Uint8Array(size*size);
 let seed=71;for(let i=0;i<data.length;i++)data[i]=(seed=Math.imul(1664525,seed)+1013904223)>>>24;
 const cloud=new T.DataTexture(data,size,size,T.RedFormat);
 cloud.wrapS=cloud.wrapT=T.RepeatWrapping;
 cloud.magFilter=cloud.minFilter=T.LinearFilter;cloud.needsUpdate=true;
 const sunlight=new T.Vector3(),dusk={value:0},time={value:0};
 const sky=new T.Mesh(new T.SphereGeometry(1450,36,22),new T.ShaderMaterial({
  uniforms:{sunlight:{value:sunlight},dusk,time,cloud:{value:cloud}},
  vertexShader:`varying vec3 vD;
   void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 vD; uniform vec3 sunlight; uniform float dusk,time; uniform sampler2D cloud;
  float cloudField(vec2 p) {
    float s=0., a=.53;
    for(int i=0;i<5;i++){ s+=a*texture2D(cloud,p).r; p=mat2(1.69,-1.18,1.18,1.69)*p+vec2(.135,.482);a*=.5; }
    return s;
  }
  void main(){
    vec3 d=normalize(vD); float h=max(d.y,0.),sun=max(dot(d,sunlight),0.);
    vec3 horizon=mix(vec3(.65,.743,.81),vec3(1.,.52,.30),dusk);
    vec3 zenith=mix(vec3(.056,.234,.47),vec3(.097,.132,.302),dusk);
    vec3 col=mix(horizon,zenith,1.-exp(-3.55*h));
    vec2 uv=d.xz/(.044+h)*.0106+vec2(time*.00018,.094);
    float n=cloudField(uv);
    float density=smoothstep(.493,.79,n)*smoothstep(.015,.21,h);
    float lin=smoothstep(.46,.78,n)-smoothstep(.43,.83,cloudField(uv+.0015*sunlight.xz));
    vec3 cloudColor=mix(vec3(.90,.93,.99),vec3(1.,.67,.44),dusk)*(.91+lin*.81);
    col=mix(col,cloudColor,density);
    col+=mix(vec3(1.,.898,.717),vec3(1.,.55,.25),dusk)*
       (.27*pow(sun,6.)+.45*pow(sun,90.)+.5*pow(sun,700.)+2.*smoothstep(.99991,.99997,sun))*(1.-.65*density);
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`,side:T.BackSide,depthWrite:false}));
 sky.renderOrder=-10;scene.add(sky);
 const hemi=new T.HemisphereLight(0xe3eeff,0xc5bda9,1.65),sun=new T.DirectionalLight(0xffe5bb,2.32);
 sun.castShadow=true;scene.add(sun,sun.target,hemi);
 const res=Math.min(renderer.capabilities.maxTextureSize,matchMedia('(pointer:coarse)').matches?2048:4096);
 sun.shadow.mapSize.set(res,res);
 sun.shadow.bias=-.000055;sun.shadow.normalBias=.032;sun.shadow.radius=1.32;
 let anchored=false;
 function colorSunset(yes){
   dusk.value=+yes;
   sunlight.set(yes?-.60:.19,yes?.31:.83,yes?-.73:.963).normalize();
   sun.color.set(yes?'#ffbc82':'#ffead1');sun.intensity=yes?2.73:2.92;
   hemi.color.set(yes?'#ddd1e6':'#d9eaff');hemi.intensity=yes?1.27:1.39;
   fog.color.set(yes?'#e9b59a':'#cddce4');anchored=false;
 }
 const birds=[];
 const wing=new T.BufferGeometry();wing.setAttribute('position',new T.Float32BufferAttribute([0,0,.16, .4,.08,0, .89,-.17,.2,0,0,-.19],3));
 wing.setIndex([0,1,3,0,2,1]);const birdmat=new T.MeshBasicMaterial({color:0x456378,side:T.DoubleSide});
 for(let i=0;i<7;i++){const b=new T.Group();for(let s of [-1,1]){const m=new T.Mesh(wing,birdmat);m.scale.x=s;b.add(m)}scene.add(b);birds.push(b)}
 return {colorSunset,update(t,camera,player){
   sky.position.copy(camera.position);time.value=t;
   const r=player.skyView?396:113, target=sun.target.position;
   if(!anchored||r!==sun.shadow.camera.right||(!player.skyView&&Math.hypot(target.x-player.x,target.z-player.z)>29)){
     target.set(player.skyView?0:player.x,0,player.skyView?0:player.z);
     sun.position.copy(target).addScaledVector(sunlight,510);
     Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:10,far:1010});
     sun.shadow.camera.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true;anchored=true;
   }
   for(let i=0;i<birds.length;i++){
    const b=birds[i],f=i*3.2+.084*t,k=Math.floor(i/5),a=.052*t+k*2.26+(i%5)*.035;
    b.position.set(Math.sin(a)*(51+9*k),13+k*4+Math.cos(f)*1.55,21-Math.cos(a)*(51+9*k)+i%5*1.3);
    b.rotation.y=-a-1.57;b.children[0].rotation.z=.33*Math.cos(t*5+f);b.children[1].rotation.z=-b.children[0].rotation.z;
   }
   
 }};
}

