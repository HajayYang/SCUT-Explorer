// Plan coordinates are measured on the university's 1500-pixel-wide campus plan.
// +x is east, +z is south. Keep the racing path and the painted lanes in one frame.
const toX = pixel => (pixel - 832) * .36;
const toZ = pixel => (pixel - 996) * .36;
const floorY = .085;
const pi = Math.PI;

export const raceTrack = {
  x: toX(586), z: toZ(1098), yaw: .207, scale: 1
};

export function buildSports(T, scene, addCollider) {
  const boxGeometry = new T.BoxGeometry(1, 1, 1);
  const plane = new T.PlaneGeometry(1, 1);
  const materials = new Map();
  const cream = '#fff4db', steel = '#345669', silver = '#b9c9ca';
  const glass = '#32748e', aqua = '#5fadc4', tile = '#c76c4b';
  const white = '#fffdf2', rust = '#a14532', blue = '#2285aa';

  function paint(width, height, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext('2d'), width, height);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return new T.MeshLambertMaterial({ map, alphaTest: .5 });
  }

  function group(name, x, z, angle = 0) {
    const node = new T.Group();
    node.name = name;
    node.position.set(x, 0, z);
    node.rotation.y = angle;
    scene.add(node);
    return node;
  }

  function material(color) {
    if (typeof color !== 'string') return color;
    if (!materials.has(color)) materials.set(color, new T.MeshLambertMaterial({ color }));
    return materials.get(color);
  }

  function mesh(parent, geometry, color, x, y, z, cast = true) {
    const part = new T.Mesh(geometry, material(color));
    part.position.set(x, y, z);
    part.castShadow = cast;
    part.receiveShadow = true;
    parent.add(part);
    return part;
  }

  function box(parent, x, y, z, width, height, depth, color) {
    const part = mesh(parent, boxGeometry, color, x, y, z, height > .1);
    part.scale.set(width, height, depth);
    return part;
  }

  // Keep the same geometry for braces, masts and roof seams so they batch with columns.
  const up = new T.Vector3(0, 1, 0);
  function beam(parent, a, b, width, color) {
    const v = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const part = box(parent, (a[0] + b[0]) * .5, (a[1] + b[1]) * .5, (a[2] + b[2]) * .5,
                     width, v.length(), width, color);
    part.quaternion.setFromUnitVectors(up, v.normalize());
    if (width < .1) part.castShadow = false;
    return part;
  }

  function surface(parent, x, z, w, d, texture, y = floorY) {
    const part = mesh(parent, plane, texture, x, y, z, false);
    part.rotation.x = -pi / 2;
    part.scale.set(w, d, 1);
  }

  function sign(parent, x, y, z, w, h, text, angle = 0) {
    const face = paint(768, 128, (ctx, width, height) => {
      ctx.fillStyle = '#166675';
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = '#fddba3';
      ctx.lineWidth = 4;
      ctx.strokeRect(5, 5, width - 10, height - 10);
      ctx.fillStyle = '#fffaf0';
      ctx.font = 'bold 78px Microsoft YaHei, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, width / 2, height / 2 + 4, width - 48);
    });
    const board = mesh(parent, plane, face, x, y, z, false);
    board.rotation.y = angle;
    board.scale.set(w, h, 1);
  }

  // A narrow stack of boxes follows each rotated footprint, keeping paths passable.
  function block(parent, x, z, width, depth, height) {
    const c = Math.cos(parent.rotation.y), s = Math.sin(parent.rotation.y);
    const cx = parent.position.x + c * x + s * z;
    const cz = parent.position.z - s * x + c * z;
    if (Math.abs(s) < .001 || Math.max(width, depth) < 1.4) {
      addCollider(cx, cz, width, depth, height);
      return;
    }
    const dx = width / 2, dz = depth / 2;
    const corners = [[-dx,-dz],[dx,-dz],[dx,dz],[-dx,dz]].map(
      ([u,v]) => ({ x: u * c + v * s, z: v * c - u * s })
    );
    const extent = Math.abs(s) * dx + Math.abs(c) * dz;
    const count = Math.ceil(2 * extent / 1.15);
    const step = extent * 2 / count;
    for (let i = 0; i < count; i++) {
      const lo = i * step - extent, hi = lo + step;
      const edges = [];
      corners.forEach((a, j) => {
        const b = corners[(j + 1) % 4];
        if (a.z >= lo && a.z <= hi) edges.push(a.x);
        for (const line of [lo,hi]) {
          const t = (line - a.z) / (b.z - a.z);
          if (t >= 0 && t <= 1) edges.push(a.x + (b.x - a.x) * t);
        }
      });
      const min = Math.min(...edges), max = Math.max(...edges);
      addCollider(cx + (min + max) / 2, cz + (lo + hi) / 2, max - min, step, height);
    }
  }

  function pitchTexture(straight, radius, trackWidth) {
    return paint(1536, 2048, (ctx, w, h) => {
      ctx.translate(w / 2, h / 2);
      ctx.scale(w / 54, h / 72);
      function oval(r) {
        ctx.beginPath();
        ctx.arc(0, -straight, r, pi, 2 * pi);
        ctx.arc(0, straight, r, 0, pi);
        ctx.closePath();
      }
      const inner = radius - trackWidth;
      oval(radius + .65);
      ctx.fillStyle = '#beb6a3';
      ctx.fill();
      oval(radius);
      ctx.fillStyle = '#a64e3b';
      ctx.fill();
      ctx.strokeStyle = '#fff3df';
      ctx.lineWidth = .067;
      for (let i = 0; i <= 6; i++) {
        oval(inner + trackWidth * i / 6);
        ctx.stroke();
      }
      for (let i = 0; i < 6; i++) {
        const lane = inner + trackWidth * i / 6;
        ctx.fillStyle = '#fff7df';
        ctx.font = 'bold .68px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(String(i + 1), lane + trackWidth / 12, straight + .88);
        ctx.fillRect(lane, -straight + i * .58, trackWidth / 6, .095);
      }
      ctx.fillRect(inner, straight, trackWidth, .12);
      ctx.fillRect(-radius, -straight + 3, trackWidth, .085);
      ctx.save();
      oval(inner - .07);
      ctx.clip();
      for (let j = -12; j < 12; j++) {
        ctx.fillStyle = j % 2 ? '#59804a' : '#698f55';
        ctx.fillRect(-inner, j * 3, 2 * inner, 3);
      }
      ctx.restore();
      ctx.lineWidth = .093;
      ctx.strokeRect(-11, -17, 22, 34);
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.lineTo(11, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 3.48, 0, 2 * pi);
      ctx.stroke();
      for (const side of [-1, 1]) {
        ctx.strokeRect(-6.4, side * 17, 12.8, -side * 5.35);
        ctx.strokeRect(-3.5, side * 17, 7, -side * 1.95);
        ctx.beginPath();
        ctx.arc(0, side * 13, 2.8, side < 0 ? .51 : pi + .51, side < 0 ? pi - .51 : 2 * pi - .51);
        ctx.stroke();
      }
      ctx.fillStyle = '#fffbee';
      for (const z of [-13, 0, 13]) {
        ctx.beginPath();
        ctx.arc(0, z, .16, 0, pi * 2);
        ctx.fill();
      }
    });
  }

  const poleGeometry = new T.CylinderGeometry(.089, .185, 12, 9);
  function floodlight(parent, x, z) {
    mesh(parent, poleGeometry, silver, x, 6.04, z);
    box(parent, x, .27, z, .52, .54, .52, steel);
    block(parent, x, z, .42, .42, 12.8);
    const board = new T.Group();
    board.position.set(x, 11.87, z);
    board.rotation.y = Math.atan2(-x, -z);
    parent.add(board);
    box(board, 0, 0, 0, 3.48, 1.42, .24, steel);
    for (let i = -2; i <= 2; i++) {
      for (const j of [-1, 1]) box(board, i * .67, j * .335, .18, .57, .56, .15, white);
    }
  }

  const goalNet = paint(160, 80, (ctx, width, height) => {
    ctx.fillStyle = '#fffaf0';
    for (let x = 0; x < width; x += 8) ctx.fillRect(x, 0, 1, height);
    for (let y = 0; y < height; y += 8) ctx.fillRect(0, y, width, 1);
  });
  goalNet.side = T.DoubleSide;
  function footballGoals(parent) {
    for (const side of [-1, 1]) {
      const z = 17 * side;
      for (const x of [-2.6, 2.6]) {
        box(parent, x, 1.09, z, .12, 2.07, .12, white);
        box(parent, x, 1.08, z + side * .57, .075, 2.36, .09, white).rotation.x = -side * .52;
        block(parent, x, z, .14, .14, 2.15);
      }
      box(parent, 0, 2.1, z, 5.28, .12, .12, white);
      const back = mesh(parent, plane, goalNet, 0, 1.09, z + .58 * side, false);
      back.rotation.x = -side * .52;
      back.scale.set(5.18, 2.31, 1);
    }
  }

  const field = group('田径场', raceTrack.x, raceTrack.z, raceTrack.yaw);
  surface(field, 0, 0, 54, 72, pitchTexture(9, 21, 6));
  footballGoals(field);
  for (const x of [-19.7, 19.7]) {
    for (const z of [-19.8, 19.8]) floodlight(field, x, z);
  }
  const residenceField = group('生活区体育场', toX(446), toZ(548), -.123);
  surface(residenceField, 0, 0, 54, 72, pitchTexture(14, 18.8, 4.3));
  footballGoals(residenceField);
  for (const x of [-16.4, 16.4]) {
    for (const z of [-25.2, 25.2]) floodlight(residenceField, x, z);
  }

  // East stadium, west stand. The canopy hangs from a row of eleven stayed steel masts.
  const stands = group('田径场西看台', raceTrack.x, raceTrack.z, raceTrack.yaw);
  block(stands, -26.4, 0, 7.9, 32, 9.6);
  box(stands, -26.4, .26, 0, 7.9, .52, 32, cream);
  for (let j = 0; j < 7; j++) {
    const x = -22.95 - j, y = .54 + j * .49;
    box(stands, x, y / 2, 0, 1, y, 31.8, cream);
    for (let i = -15; i <= 15; i++) {
      if (i % 8 === 0) continue;
      box(stands, x, y + .16, i, .66, .3, .87, j % 3 === 1 ? aqua : blue);
    }
  }
  box(stands, -29.81, 1.73, 0, .91, 3.43, 31.83, tile);
  box(stands, -30.27, 1.88, 0, .12, 1.33, 31.62, steel);
  for (let i = -5; i <= 5; i++) {
    const z = i * 3.13;
    box(stands, -30.27, 1.74, z, .14, 3.48, .36, cream);
    beam(stands, [-29.36, 3.4, z], [-30.14, 9.72, z], .18, white);
    beam(stands, [-30.08, 9.36, z], [-22.28, 7.08, z], .071, steel);
    beam(stands, [-30.08, 9.36, z], [-31.09, 6.82, z], .066, steel);
    beam(stands, [-31.09, 6.74, z], [-29.5, 5.1, z], .09, white);
    beam(stands, [-29.81, 5.85, z], [-22, 6.84, z], .14, silver);
    for (let j = 0; j < 5; j++) {
      const x = -29.81 + j * 1.52, y = 5.85 + j * .19;
      beam(stands, [x, y, z], [x+.74, 6.57 + j * .05, z], .075, white);
      beam(stands, [x+.74, 6.57 + j * .05, z], [x+1.52, y+.19, z], .075, white);
    }
  }
  box(stands, -26.48, 6.84, 0, 9.3, .24, 32.5, white).rotation.z = .035;
  box(stands, -21.88, 6.93, 0, .2, .34, 32.7, silver);
  box(stands, -22.26, 6.72, 0, .12, .12, 31.5, steel);
  for (let i = -9; i<=9; i++) box(stands, -22.19, 6.61, i * 1.69, .31, .18, .73, white);
  box(stands, -21.77, 6.77, 0, .17, 1.13, 7.89, steel);
  sign(stands, -21.67, 6.77, 0, 7.83, 1.08, '华南理工大学 · 田径场', pi / 2);

  // Shared court markings are painted once for the four outdoor clusters.
  const basketball = paint(256,512,(ctx,w,h) => {
    ctx.fillStyle = '#54a69d';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d88964';
    ctx.fillRect(13, 37, 230, 438);
    ctx.strokeStyle = '#fffbec';
    ctx.lineWidth = 3;
    ctx.strokeRect(13, 37, 230, 438);
    ctx.fillStyle = '#65b7b2';
    for (const side of [-1,1]) {
      const end = side < 0 ? 37 : 475;
      ctx.fillRect(87, end, 82, -side * 88);
      ctx.strokeRect(87, end, 82, -side * 88);
      ctx.beginPath();
      ctx.arc(128, end - side * 88, 28, 0, pi * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(128, end - side * 30, 103, side < 0 ? 0 : pi, side < 0 ? pi : pi * 2);
      ctx.stroke();
    }
    ctx.fillRect(13, 255, 230, 3);
    ctx.fillStyle = '#fffbed';
    ctx.fillRect(13, 255, 230, 3);
    ctx.beginPath();
    ctx.arc(128, 256, 29, 0, pi * 2);
    ctx.fill();
    ctx.stroke();
  });
  const tennis = paint(256,512,(ctx,w,h) => {
    ctx.fillStyle = '#58a688';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#318fb8';
    ctx.fillRect(40, 65, 176, 382);
    ctx.strokeStyle = white;
    ctx.lineWidth = 3;
    ctx.strokeRect(40,65,176,382);
    ctx.strokeRect(64,65,128,382);
    ctx.strokeRect(64,154,128,204);
    ctx.fillStyle = white;
    ctx.fillRect(126.5,154,3,204);
  });
  const rim = new T.TorusGeometry(.23, .029, 4, 12);
  function outdoorCourt(node, x, z, w, d, isTennis) {
    surface(node, x, z, w, d, isTennis ? tennis : basketball);
    if (isTennis) {
      const net = mesh(node, plane, goalNet, x, .57, z, false);
      net.scale.set(w * .79, .89, 1);
      box(node, x, 1.022, z, w * .8, .07, .07, white);
      for (const end of [-1,1]) box(node, x + w * .395 * end, .57, z, .11, 1.04, .11, steel);
      block(node, x, z, w * .8, .1, 1.1);
      return;
    }
    for (const end of [-1,1]) {
      const post = z + d * .476 * end;
      box(node, x, 1.26, post, .102, 2.42, .1, steel);
      box(node, x, 2.53, post - .38 * end, .087, .096, .79, steel);
      box(node, x, 2.5, post - .78 * end, 1.35, .87, .08, white);
      box(node, x, 2.41, post - .825 * end, .51, .35, .032, rust);
      box(node, x, 2.41, post - .852 * end, .408, .267, .035, white);
      mesh(node, rim, '#f85229', x, 2.27, post - 1.095 * end).rotation.x = pi / 2;
      block(node, x, post, .14, .14, 2.75);
    }
  }
  const courts = group('田径场北篮球场', toX(564), toZ(948), .207);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3 + row; col++) {
      outdoorCourt(courts, (2 - col) * 7, (row - 1) * 12.6, 6.93, 12.53, false);
    }
  }
  const eastCourts = group('东二门篮球场', toX(480), toZ(413), -.344);
  for (const col of [-1.5,-.5,.5,1.5]) outdoorCourt(eastCourts, col * 8.3, 0, 8.23, 13.45, false);
  const westCourts = group('西三门篮球场', toX(215), toZ(547));
  for (const col of [-1,0,1]) outdoorCourt(westCourts, col * 6.75, 0, 6.65, 12.36, false);
  const tennisCourts = group('网球场', toX(654), toZ(508));
  for (const x of [-11.8,-3.93,3.93,11.8]) {
    for (const z of [-8,8]) outdoorCourt(tennisCourts, x, z, 7.78, 15.85, true);
  }

  // North-south outdoor pools with a shaded open gallery beside the east deck.
  const baths = group('游泳馆', toX(657), toZ(606));
  const swimming = paint(384,768,(ctx,w,h) => {
    const water=ctx.createLinearGradient(0,0,w,h);
    water.addColorStop(0,'#0486a6');water.addColorStop(.48,'#32c8cf');water.addColorStop(1,'#0586a9');
    ctx.fillStyle = water;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle='#c6fdff40';
    for (let x=0;x<w;x+=16)ctx.fillRect(x,0,1,h);
    for (let y=0;y<h;y+=16)ctx.fillRect(0,y,w,1);
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = i % 2 ? '#bff9f955' : '#0384b039';
      ctx.fillRect(w * (i * .28417 % 1), h * (i * .87911 % 1), 2 + i % 13, 1+i%3);
    }
    for (let lane = 0; lane < 8; lane++) {
      ctx.fillStyle = '#11445c';
      ctx.fillRect(22 + lane * 48, 21, 4, h - 42);
      for (const y of [19, h - 19]) ctx.fillRect(14 + lane * 48, y, 20, 4);
    }
  });
  surface(baths, 0, 0, 28.8, 25.7, cream);
  for (const x of [-6.53, 6.53]) {
    box(baths, x, .117, 0, 10.05, .168, 21.24, silver);
    surface(baths, x, 0, 9.48, 20.7, swimming, .207);
    block(baths, x, 0, 10.05, 21.24, .28);
    for (let i = 0; i < 8; i++) {
      const sx=x+(i-3.5)*1.185;
      box(baths, sx, .444, 10.48, .34, .63, .41, white);
      box(baths, sx, .786, 10.48, .48, .08, .49, blue);
    }
    for (const d of [-1,1]) {
      const bx=x+4.69, bz=7.72*d;
      for (const s of [-1,1]){
        const z=bz+s*.25;
        box(baths,bx-.17,.46,z,.05,.56,.05,silver);
        box(baths,bx+.29,.46,z,.05,.56,.05,silver);
        mesh(baths,new T.TorusGeometry(.23,.03,5,12,pi),silver,bx+.06,.74,z);
      }
      box(baths,bx-.17,.46,bz,.04,.06,.5,silver);
    }
  }
  box(baths, 0, 1.49, -15.23, 26.1, 2.98, 4.52, cream);
  box(baths, 0, 1.38, -12.92, 24.63, 2.58, .15, glass);
  box(baths, 0, 3.04, -15.23, 26.93, .31, 5.37, white);
  for (let i = -6; i <= 6; i++) box(baths, i * 2, 1.49, -12.73, .14, 2.98, .28, cream);
  sign(baths, 0, 2.67, -12.51, 5.43, .91, '游 泳 场');
  block(baths, 0, -15.23, 26.5, 5.1, 4.3);
  box(baths,13.36,3.27,0,3.85,.15,21.93,'#6099a8');
  for(const x of [11.53,15.19])box(baths,x,3.27,0,.15,.2,22,white);
  box(baths,11.77,2.83,0,.08,.08,21.36,silver);
  for(let i=-4;i<=4;i++) {
    const z=i*2.62;
    box(baths,11.77,1.66,z,.108,3.16,.108,silver);
    block(baths,11.77,z,.14,.14,3.27);
    box(baths,13.36,3.13,z,3.8,.14,.09,white);
    beam(baths,[11.77,2.13,z],[14.39,3.17,z],.067,white);
    for (const s of [-1,1]) {
      if (Math.abs(i+s)>4)continue;
      beam(baths,[11.77,1.75,z],[11.77,2.84,z+s*.87],.067,white);
      beam(baths,[11.77,2.84,z],[11.77,3.19,z+s*.65],.05,white);
      beam(baths,[11.77,3.19,z+s*.65],[11.77,2.84,z+s*1.31],.05,white);
    }
  }

  // The arena's four ruled shells share a high crown and drain at the centre
  // of each facade. The diagonal legs pick up both ends of each glazed ridge.
  // References: https://www2.scut.edu.cn/scutnxq/8512/list.htm and
  // https://news.scut.edu.cn/2014/1111/c59a33417/page.htm
  const hall = group('体育馆', toX(616), toZ(724));
  const stone = '#dfdacf', glazed = '#446576', terra = '#b5785a';
  const rx = 15.58, rz = 20.83, apex = 11.63, low = 4.57, high = 7.72;
  const shell = paint(768, 1024, (g,w,h) => {
    g.fillStyle='#f4f3ec'; g.fillRect(0,0,w,h);
    for(let j=0;j<16;j++)for(let i=0;i<12;i++){
      g.fillStyle=(i*3+j*11)%7<3 ? '#e6e9e6' : '#edeeea';
      g.fillRect(i*64,j*64,64,64);
      g.fillStyle='#b9c7c8';
      g.fillRect(i*64,j*64,1.6,64);g.fillRect(i*64,j*64,64,1.6);
      g.fillStyle='#8ea3ad';g.fillRect(i*64,j*64,4,4);
    }
  });
  shell.side=T.DoubleSide;
  function roofPoint(u,v) {
    const h = apex*(1-u)*(1-v) + low*(u+v-2*u*v) + high*u*v;
    return [u*(rx-.96*v), h, v*(rz-.94*u)];
  }
  for (const sx of [-1,1]) for (const sz of [-1,1]) {
    const panel = new T.PlaneGeometry(1,1,12,16);
    const p = panel.attributes.position;
    for(let i=0;i<p.count;i++){
      const [x,y,z] = roofPoint(.5+sx*p.getX(i), .5-sz*p.getY(i));
      p.setXYZ(i,sx*x,y,sz*z);
    }
    panel.computeVertexNormals();
    mesh(hall,panel,shell,0,0,0);
    const corner = [sx*(rx-.96),high-.16,sz*(rz-.94)];
    beam(hall,[sx*rx,low-.16,0],corner,.33,white);
    beam(hall,[0,low-.16,sz*rz],corner,.33,white);
    beam(hall,[sx*rx,low-.39,0],[corner[0],high-.39,corner[2]],.13,silver);
    beam(hall,[0,low-.39,sz*rz],[corner[0],high-.39,corner[2]],.13,silver);
  }
  // The broad walls sit behind the stone piers. Door bays open under the roof valleys.
  block(hall, 0, 0, 28.25, 38.45, 12.95);
  box(hall,0,2,0,26.5,4,36.7,terra);
  box(hall,0,1.08,0,26.65,2.13,36.85,glazed);
  box(hall,0,2.24,0,27.89,.29,38.04,stone);
  box(hall,0,.23,0,27.3,.36,37.5,steel);
  for (let k=0;k<4;k++) {
    const eastWest = k%2===1;
    const side = new T.Group();
    hall.add(side);
    side.rotation.y=k*pi/2;
    const L=eastWest?rx:rz, D=eastWest?14.01:19.13, W=eastWest?18.92:13.78;
    const n=eastWest?12:9, step=W/n, foot=D+(k===2?3.05:5.22);
    // Roof strip and tapered brace frames on each of the four facades.
    const tilt=Math.atan2(apex-low,L), span=Math.hypot(apex-low,L);
    box(side,0,(apex+low)/2+.08,L/2,1.36,.14,span,glazed).rotation.x=tilt;
    for (let j=-1;j<=1;j++) {
      beam(side,[j*.7,apex+.18,0],[j*.7,low+.18,L],j===0?.05:.12,silver);
    }
    for (let j=1;j<15;j++){
      const t=j/15;
      box(side,0,apex+(low-apex)*t+.17,t*L,1.45,.069,.09,silver).rotation.x=tilt;
    }
    for(const s of [-1,1]) {
      beam(side,[s*.58,low-.15,L-.24],[s*.58,.13,foot],.48,stone);
      beam(side,[s*.58,low+.09,L-.05],[s*.58,.34,foot+.18],.11,white);
      box(side,s*.58,.23,foot,.82,.46,.72,silver);
    }
    if(eastWest) block(hall,k===1?(D+foot)/2:-(D+foot)/2,0,foot-D+.68,2,4.7);
    else block(hall,0,k===0?(D+foot)/2:-(D+foot)/2,2,foot-D+.68,4.7);
    for(let i=-n;i<=n;i++){
      const x=i*step, h=low-.37+Math.abs(i)/n*(high-low);
      box(side,x,h*.5,D,.34,h,.52,stone);
      box(side,x,.21,D,.41,.4,.6,silver);
      if(i===n) continue;
      // The shell falls inward near its tips. Keep the recessed wall below the
      // lowest roof point across the bay, including the last bay on either side.
      const mid=x+step*.5, t=Math.abs(mid)/W;
      const height=low+.25+t*2.07;
      const door=Math.abs(mid)<4.6;
      box(side,mid,height/2,D-.88,step+.012,height,.38,door?glazed:terra);
      box(side,mid,height-.55,D-.66,step,.64,.09,steel);
      box(side,mid,height-.89,D-.51,step,.1,.42,stone);
      if (door) {
        box(side,mid,1.1,D-.61,step-.24,2.16,.12,glass);
        box(side,mid,1.12,D-.51,.073,2.14,.1,stone);
        box(side,mid,1.92,D-.51,step,.067,.1,silver);
        box(side,mid,1.04,D-.43,.21,.064,.14,white);
      } else {
        box(side,mid,1.29,D-.63,step*.57,1.39,.22,glazed);
        box(side,mid,1.29,D-.49,.07,1.39,.07,silver);
        box(side,mid,.56,D-.5,step*.68,.09,.38,stone);
      }
    }
    for(const s of [-1,1]){
      beam(side,[0,low-.38,D-.3],[s*W,high-.67,D-.3],.53,glazed);
      beam(side,[0,low-.7,D-.28],[s*W,high-.98,D-.28],.49,glazed);
      beam(side,[0,low-.89,D-.22],[s*W,high-1.26,D-.22],.086,stone);
    }
    box(side,0,2.24,D-.41,2*W,.24,.81,stone);
    // Freestanding dark lettering on the roof edge as seen from Wenyong Road.
    const name = paint(512,112,(g,w,h)=>{
      g.fillStyle='#183951';
      g.font='bold 90px Microsoft YaHei, sans-serif';
      g.textBaseline='middle'; g.textAlign='center';
      g.fillText(['体育馆南门','体育馆东门','体育馆北门','体育馆西门'][k],w/2,h/2+2,w-12);
    });
    box(side,0,low+.73,L+.1,4.68,.94,.09,white);
    const title = mesh(side,plane,name,0,low+.73,L+.16,false);
    title.scale.set(4.58,.94,1);
    box(side,0,low+.27,L+.16,4.69,.084,.12,steel);
    for(const s of [-1,1])box(side,s*1.74,low+.27,L-.16,.09,.08,.7,steel);
  }
  mesh(hall,new T.CylinderGeometry(2.13,1.65,.29,8),stone,0,apex+.09,0);
  mesh(hall,new T.CylinderGeometry(2.04,1.44,.94,8),steel,0,apex+.66,0);
  mesh(hall,new T.CylinderGeometry(2.65,2.61,.17,8),silver,0,apex+1.19,0);
  mesh(hall,new T.CylinderGeometry(1.85,2.63,.17,8),white,0,apex+1.34,0);
  for(let i=0;i<8;i++){
    const a=i*pi/4, u=Math.sin(a), v=Math.cos(a);
    beam(hall,[1.49*u,apex+.23,1.49*v],[2.16*u,apex+1.18,2.16*v],.13,white);
  }

  // Two wings follow the angled sides of the student service centre parcel.
  function centreWing(px, pz, yaw, width, depth, main) {
    const wing = group('学生社区服务中心', toX(px), toZ(pz), yaw);
    const height = main ? 10.45 : 8.2;
    box(wing, 0, height / 2, 0, width, height, depth, tile);
    for (let i = 0; i < 3; i++) {
      const y = (i + .5) * height / 3;
      box(wing, 0, y, 0, width + .1, height * .208, depth + .12, i === 2 ? aqua : glass);
      box(wing, 0, y + height / 6, 0, width + .71, .24, depth + .71, cream);
    }
    const bays = Math.round(width / 2.73);
    for (let i = 0; i <= bays; i++) {
      const x = width * (i / bays - .5);
      for (const face of [-1,1]) box(wing, x, height / 2, face * depth / 2, .45, height, .35, tile);
    }
    box(wing, 0, height + .29, 0, width + 1.22, .41, depth + 1.31, white);
    box(wing, 0, height + .58, 0, width * .67, .23, depth * .57, silver);
    box(wing, 0, 3.31, depth / 2 + .87, width * .57, .26, 2.53, cream);
    if (main) sign(wing, 0, 4.28, depth / 2 + .325, 12.87, 1.81, '学生社区服务中心');
    block(wing, 0, 0, width + .17, depth + .17, height);
  }
  centreWing(676, 381, -.303, 13.38, 25.53, false);
  centreWing(748, 366, -.748, 52.93, 10.25, true);
}
