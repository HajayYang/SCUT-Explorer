// The library opens towards the round plaza. All lengths are in world metres.
export function buildLibrary(THREE, scene, addCollider) {
  const library = new THREE.Group();
  library.name = '大学城校区 · 图书馆';
  scene.add(library);
  const { sin, cos } = Math;

  function paint(w, h, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext('2d'));
    const map = new THREE.CanvasTexture(canvas);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }
  const solid = color => new THREE.MeshLambertMaterial({ color });
  const mortar = solid(0xb46d54);
  const edge = solid(0xe49e79);
  const soffit = solid(0x824736);
  const limestone = solid(0xfffcf4);
  const granite = solid(0xdbcdb7);
  const slate = solid(0x264355);
  const metal = solid(0x8fabb2);
  const silver = solid(0xddeaf0);
  const brick = new THREE.MeshLambertMaterial({
    map: paint(512, 512, c => {
      c.fillStyle = '#854635';
      c.fillRect(0, 0, 512, 512);
      const colors = ['#c3785a', '#c27a5f', '#c88062', '#c4785b', '#c88066'];
      for (let row = 0; row < 10; row++) {
        for (let i = 0; i < 5; i++) {
          c.fillStyle = colors[Math.floor((sin(row * 649 + i * 73) + 1) * 2.49)];
          c.fillRect(i*102.4+1,row*51.2+1,100.9,49.7);
          c.fillStyle='#ffe9c635';
          c.fillRect(i*102.4+1,row*51.2+1,100.9,1.4);
        }
      }
    })
  });
  const glass = new THREE.MeshLambertMaterial({
    emissive: 0x03080d,
    map: paint(512, 256, c => {
      const reflection = c.createLinearGradient(0, 0, 0, 256);
      reflection.addColorStop(0, '#254656');
      reflection.addColorStop(.12, '#2c4f64');
      reflection.addColorStop(.25, '#46718b');
      reflection.addColorStop(.64, '#2e5266');
      reflection.addColorStop(1, '#193345');
      c.fillStyle = reflection;
      c.fillRect(0, 0, 512, 256);
      c.fillStyle = 'rgba(205,244,255,0.10)';
      for (const [x, w] of [[100, 16], [126, 75], [345, 40], [395, 8]]) {
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x + w, 0);
        c.lineTo(x + w - 94, 256);
        c.lineTo(x - 94, 256);
        c.fill();
      }
    })
  });

  function mesh(geometry, material, x = 0, y = 0, z = 0, angle = 0) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.rotation.y = -angle;
    m.castShadow = m.receiveShadow = true;
    library.add(m);
    return m;
  }

  const cube = new THREE.BoxGeometry(1, 1, 1);
  function box(mat, x, y, z, w, h, d, angle = 0) {
    let geometry = cube;
    if (mat === brick || mat === glass) {
      geometry = cube.clone();
      const uv = geometry.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        const uLength = i < 8 ? d : w;
        const vLength = i >= 8 && i < 16 ? d : h;
        uv.setXY(i, uv.getX(i) * uLength / (mat === brick ? 5 : 6),
          uv.getY(i) * (mat === brick ? vLength / 5 : 1));
      }
    }
    const m = mesh(geometry, mat, x, y, z, angle);
    m.scale.set(w, h, d);
    return m;
  }

  // s is distance along the curved frontage, d is offset towards the plaza.
  const radius = 64, originZ = 15, end = 27;
  const location = (s, d) => [(radius - d) * sin(s / radius), originZ - (radius - d) * cos(s / radius)];
  function bay(mat, s, y, d, w, h, depth) {
    const [x, z] = location(s, d);
    return box(mat, x, y, z, w, h, depth, s / radius);
  }
  function band(mat, low, high, rear, front, left = -end, right = end) {
    const positions = [], uv = [], indices = [];
    const count = Math.ceil((right - left) / 1.5);
    const vertex = (s, y, d) => {
      const [x, z] = location(s, d);
      return [x, y, z];
    };
    const quad = (a, b, c, d, u0, u1, v1) => {
      const start = positions.length / 3;
      positions.push(...a, ...b, ...c, ...d);
      uv.push(u0, 0, u1, 0, u1, v1, u0, v1);
      indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
    };
    let last;
    for (let i = 0; i <= count; i++) {
      const s = left + (right - left) * i / count;
      const current = [vertex(s, low, front), vertex(s, high, front), vertex(s, high, rear), vertex(s, low, rear)];
      if (last) {
        const u = (right - left) / (count * (mat === glass ? 6 : 5));
        for (let j = 0; j < 4; j++) {
          const k = (j + 1) % 4;
          const v = mat === glass ? 1 : (j % 2 ? front - rear : high - low) / 5;
          quad(last[j], current[j], current[k], last[k], (i - 1) * u, i * u, v);
        }
      }
      if (i === 0) quad(...current, 0, 1, 1);
      if (i === count) quad(...current.slice().reverse(), 0, 1, 1);
      last = current;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    mesh(geometry, mat);
  }

  const pillar=new THREE.CylinderGeometry(1,1,1,16);
  function column(mat,x,z,bottom,top,r){
    const post=mesh(pillar,mat,x,(top+bottom)/2,z);
    post.scale.set(r,top-bottom,r);
  }
  // Front and back have different cutouts in the five-storey ceramic screen.
  band(slate, 0, 14.55, -11.45, -1.63);
  band(glass, .1, 3.11, -11.64, -1.59);
  for (const sign of [-1, 1]) {
    for (let i = 10.5; i < 26; i += 4) {
      const [x,z]=location(i*sign,-.77);
      column(limestone,x,z,0,3.14,.36);
    }
    const a = sign > 0 ? 9 : -end, b = sign > 0 ? end : -9;
    band(soffit, 2.85, 3.11, -1.9, -.03, a, b);
    band(brick, 3.1, 3.49, -1.85, .01, a, b);
  }
  band(glass,3.1,14.58,-11.68,-1.54,-25,25);
  const reveal=solid(0x172e3b);
  for(let row=0;row<5;row++){
    const y=3.29+row*2.26;
    const openings=row<2?[[-22,-9],[9,23]]:[[-22,row>2?19:23]];
    for(const [l,r] of openings){
      band(glass,y,y+1.57,-1.85,-.3,l,r);
      band(brick,y+1.55,y+2.26,-1.85,.04,l,r);
      band(soffit,y+1.49,y+1.56,-.34,.045,l,r);
      band(reveal,y+1.11,y+1.17,-.39,-.21,l,r);
      band(edge,y+2.22,y+2.265,-.02,.065,l,r);
      for(let s=l;s<=r;s++){
        bay(brick,s,y+.77,-.155,.51,1.56,.405);
        if(s<r)bay(silver,s+.315,y+.77,-.24,.066,1.52,.12);
      }
    }
    band(brick,y+1.56,y+2.26,-11.95,-11.43,-23,23);
    for(let s=-22;s<=22;s++){
      if((row===4 && s>5 && s<12)||(row===0&&Math.abs(s+5)<6))continue;
      bay(mortar,s,y+.78,-11.76,.66,1.59,.41);
      bay(silver,s-.39,y+.78,-11.69,.061,1.55,.09);
    }
  }
  band(brick,7.29,7.82,-1.83,.04,-9,9);
  band(brick,13.86,14.59,-1.83,.05,19,24);
  band(brick,9.97,10.14,-1.82,.15,19,23);
  for(let i=0;i<3;i++)band(metal,10.2+.33*i,10.25+.33*i,-.63,-.56,19,23);
  for(let s=19;s<=23;s+=.5)bay(metal,s,10.56,-.61,.045,.93,.05);
  for(let s=-23;s<24;s+=2){
    bay(metal,s,1.52,-11.66,.07,3.04,.16);
    if(s%4===1 || s%4===-3){
      const [x,z]=location(s,-11.95);column(limestone,x,z,0,3.29,.31);
    }
  }
  band(brick, 2.82, 3.32, -11.95, -11.26);
  band(metal,1.82,1.92,-11.73,-11.62);

  // Deep open colonnade underneath the projecting roof.
  band(brick,14.56,14.83,-12.05,.08);
  band(glass,14.82,17.17,-9.94,-4.9);
  for(let s=-24;s<=24;s+=4){
    for(const d of [-.97,-11.42]){
      const [x,z]=location(s,d);
      column(limestone,x,z,14.8,17.37,.245);
    }
    if(s<24)bay(slate,s+2,16.05,-4.84,.13,2.56,.22);
  }
  for(const d of [-.25,-11.88]){
    for(let s=-25;s<=25;s++)bay(metal,s,15.12,d,.04,.62,.04);
    for(const h of [15,15.39])band(silver,h,h+.044,d-.02,d+.03);
  }
  band(limestone, 17.17, 17.29, -12.31, .48, -27.62, 27.62);
  band(brick, 17.28, 17.62, -12.35, .52, -27.68, 27.68);
  band(edge,17.61,17.68,-12.38,.53,-27.7,27.7);
  band(glass, 17.67, 19.3, -10.4, -4.64, -18.25, 18.25);
  for (let i = -28; i <= 28; i++) {
    bay(i % 7 ? metal : granite, i * .65, 18.48, -4.59, i % 7 ? .085 : .23, 1.65, .22);
  }
  for (let i = 0; i <= 3; i++) band(slate, 17.7 + .44 * i, 17.79 + .44 * i, -4.84, -4.45, -18.3, 18.3);
  band(limestone, 19.28, 19.52, -10.65, -4.28, -18.58, 18.58);

  // Flanking brick towers and the lower glazed stair wings.
  for (const side of [-1, 1]) {
    const angle = side * end / radius, [x0, z0] = location(side * end, 0);
    const point = (u, d) => [x0 + u * side * cos(angle) - d * sin(angle),
      z0 + u * side * sin(angle) + d * cos(angle)];
    function wing(mat, u, y, d, width, height, depth) {
      const [x, z] = point(u, d);
      box(mat, x, y, z, width, height, depth, angle);
    }
    // On the left a full-height name tower is separated by a glazed slit.
    // The opposite corner has a two-storey recessed balcony.
    wing(glass,-1.97,8.47,-6.16,4.86,12.53,11.6);
    if(side<0){
      wing(brick,-1.51,8.79,-5.61,4.72,17.58,12.6);
      for(let i=0;i<5;i++)wing(silver,-4.45,3+i*2.26,-.27,1.24,.19,.19);
    }else{
      wing(brick,-2.04,6.57,-.12,4.52,7.11,.49);
      wing(brick,-1.96,14.19,-.13,4.44,1.3,.5);
      wing(brick,-1,11.71,-.16,2.43,3.72,.57);
      wing(brick,-1,15.28,-5.85,2.39,4.3,11.85);
      wing(brick,-2.1,8.5,-11.96,4.68,12.3,.3);
      for(let i=0;i<4;i++)wing(slate,-3.3,10.32+i*.26,-.25,2.15,.06,.16);
    }
    const length = side < 0 ? 6.15 : 4.33, floors = side < 0 ? 4 : 3;
    const u = length / 2, d = side < 0 ? -6.15 : -7.06;
    for(let i=0;i<3;i++){
      const [x,z]=point(length-.42,d+(i-1)*2.65);
      column(limestone,x,z,0,2.64,.27);
    }
    for (let i = 0; i <= floors; i++) {
      const y = 2.6 + 2.79 * i;
      wing(limestone, u, y, d, length + .59, .48, 7.26);
      if (i === floors) break;
      wing(glass, u, y + 1.39, d, length, 2.39, 6.83);
      for(let k=0;k<4;k++)wing(slate,u,y+.64+k*.51,d,length+.14,.086,6.96);
      for (let j = 1; j <= 5; j++) {
        wing(metal, length * j / 5, y + 1.39, d + 3.42, .078, 2.4, .085);
        wing(metal, length, y + 1.39, d + (j - 3) * 1.14, .085, 2.4, .078);
      }
    }
    if (side > 0) {
      wing(brick, length - .45, 7.11, d - 2.6, 1.37, 14.22, 2.54);
      wing(limestone, length - .45, 14.22, d - 2.6, 1.59, .25, 2.77);
    }
    if (side < 0) {
      const letters = new THREE.MeshLambertMaterial({
        alphaTest: .36,
        map: paint(256, 1024, c => {
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.font = 'bold 204px KaiTi, STKaiti, SimSun, serif';
          [...'图书馆'].forEach((ch, i) => {
            c.fillStyle = '#783222';
            c.fillText(ch, 133, i * 304 + 216);
            c.fillStyle = '#ffe09a';
            c.fillText(ch, 128, i * 304 + 207);
          });
        })
      });
      const [x, z] = point(-1.51, .717);
      mesh(new THREE.PlaneGeometry(1.44, 5.76), letters, x, 13.67, z, angle).castShadow = false;
    }
    // Approximate each wing's angled footprint in three short strips.
    for (let i = 0; i < 3; i++) {
      const [x, z] = point((i + .5) * length / 3, d);
      addCollider(x, z, length / 3 + 2.18, 6.65);
    }
  }

  // Wide entrance stair, glazed doors and four freestanding limestone columns.
  for (let i = 0; i < 11; i++) {
    const h = .15 * (i + 1), z = -41.17 - i * .32;
    box(granite, 0, h / 2, z - .16, 16.86, h, .321);
    box(limestone, 0, h - .024, z - .03, 16.9, .05, .1);
  }
  box(granite, 0, .825, -47.69, 16.86, 1.65, 6.04);
  box(glass, 0, 4.48, -50.18, 17.65, 5.71, .24);
  for(const sign of [-1,1]){
    box(brick,sign*8.55,3.56,-47.03,.57,7.12,6.74);
    for(const x of [8.23,4.28]){
      for(let j=0;j<=5;j++)column(metal,sign*x,-41.31-.64*j,.15+j*.3,1.02+j*.3,.034);
      for(const y of [1.27,1.53,1.79])box(silver,sign*x,y,-42.94,.067,.066,3.73).rotation.x=.438;
    }
  }
  for (let i = -6; i <= 6; i++) {
    box(slate, i * 1.42, 4.47, -49.99, .105, 5.68, .19);
    if (i % 2) {
      for (const side of [-1, 1]) box(limestone, i * 1.42 + side * .16, 2.73, -49.84, .045, .72, .075);
    }
  }
  for(const y of [3.98,5.04,6.13])box(slate, 0, y, -49.94, 17.7, .11, .14);
  for (const x of [-6.6, -2.2, 2.2, 6.6]) {
    column(limestone,x,-45.35,1.65,7.15,.436);
    column(granite,x,-45.35,1.65,1.87,.47);
    column(metal,x,-45.35,6.86,7.05,.48);
    column(granite,x,-45.35,7.02,7.14,.52);
  }
  box(soffit,0,7.14,-46.94,17.26,.14,6.9);
  box(brick,0,7.48,-46.92,17.77,.62,7.04);
  box(edge,0,7.81,-46.92,17.82,.065,7.08);
  for(let i=-3;i<=3;i++){
    box(limestone,i*2.25,7.053,-46.69,.44,.04,.17);
    box(limestone,i*2.25,7.053,-48.97,.44,.04,.17);
  }

  addCollider(0, -45.97, 16.86, 9.6);
  for (let i = 0; i < 10; i++) {
    const x = i * 3 + 1.5;
    const zFront = originZ - Math.sqrt(radius ** 2 - x ** 2) + (i >= 7 ? .75 : 0);
    const zBack = originZ - Math.sqrt(75.85 ** 2 - x ** 2);
    const limit = i === 9 ? -47.3 : zFront;
    for (const sign of [-1, 1]) addCollider(x * sign, (limit + zBack) / 2, 3, limit - zBack);
  }
  return library;
}
