// Coordinates on the university campus plan, resampled to 1,500 px across.
// The library plaza is the origin. The B1–B8 forecourts face the southeast gate.
export function buildTeaching(THREE, scene, addCollider) {
  const scale = .36
  const axis = Math.PI / 3
  const east = px => (px - 832) * scale
  const south = py => (py - 996) * scale
  const buildings = new THREE.Group()
  buildings.name = '教学区'
  scene.add(buildings)

  const lambert = (color, emissive = 0) =>
    new THREE.MeshLambertMaterial({ color, emissive })
  const brick = lambert(0xb9674c)
  const terra = lambert(0xcb7752)
  const rust = lambert(0x8c4736)
  const ivory = lambert(0xf4f3ed)
  const chalk = lambert(0xfff9e5, 0x343221)
  const concrete = lambert(0xc8c5b8)
  const steel = lambert(0x365062)
  const slate = lambert(0x627579)
  const shade = lambert(0x273e4b)
  const paving = lambert(0xe3d9c5)
  const glow = lambert(0xffefa5, 0xc47c2d)

  // A window bay repeats across the full ribbon of windows. Mullions and
  // highlights use the same texture, so long facades cost only a few boxes.
  const pixels = new Uint8Array(128 * 96 * 4)
  for (let j = 0; j < 96; j++) {
    for (let i = 0; i < 128; i++) {
      const a = j / 96
      const s = i - j * 0.61
      const gleam = (s > 8 && s < 22) || (s > 25 && s < 30) ? 10 : 0
      const v = gleam + (i < 44 ? -5 : i < 85 ? 5 : 0) - (j >= 79 ? 19 : 0)
      let rgb = [34 + a * 66 + v, 65 + a * 85 + v, 79 + a * 82 + v]
      if (i < 2 || i > 125 || Math.abs(i - 42) <= 1 || Math.abs(i - 85) <= 1 ||
          j < 3 || j > 92 || j === 71 || j === 72) rgb = [38, 65, 78]
      if (i === 2 || i === 44 || i === 87 || j === 3) rgb = [165, 193, 190]
      pixels.set(rgb, 4 * (128 * j + i))
      pixels[4 * (128 * j + i) + 3] = 255
    }
  }
  const pane = new THREE.DataTexture(pixels, 128, 96, THREE.RGBAFormat)
  pane.colorSpace = THREE.SRGBColorSpace
  pane.magFilter = THREE.LinearFilter
  pane.minFilter = THREE.LinearMipmapLinearFilter
  pane.generateMipmaps = true
  pane.wrapS = THREE.RepeatWrapping
  pane.needsUpdate = true
  const glass = new THREE.MeshLambertMaterial({ map: pane, emissive: 0x0a1b22 })

  // A square ventilation screen in the rear stair towers facing Yun Lake.
  const vents = new Uint8Array(32 * 32 * 4)
  for (let y=0; y<32; y++) for (let x=0; x<32; x++) {
    const inset = x>=9 && x<23 && y>=8 && y<22
    vents.set(inset ? (x<12 || y<11 ? [136,70,47,255] : [67,46,40,255])
      : [200,113,77,255],4*(x+32*y))
  }
  const grille = new THREE.DataTexture(vents,32,32,THREE.RGBAFormat)
  grille.colorSpace = THREE.SRGBColorSpace
  grille.wrapS = grille.wrapT = THREE.RepeatWrapping
  grille.magFilter = THREE.LinearFilter
  grille.minFilter = THREE.LinearMipmapLinearFilter
  grille.generateMipmaps = grille.needsUpdate = true
  grille.repeat.set(8,21)
  const screen = new THREE.MeshLambertMaterial({map:grille})

  const cubes = []
  function box(parent, mat, x, y, z, w, h, d, bays = 1) {
    if (!cubes[bays]) {
      const geometry = new THREE.BoxGeometry(1, 1, 1)
      const uv = geometry.getAttribute('uv')
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * bays)
      cubes[bays] = geometry
    }
    const item = new THREE.Mesh(cubes[bays], mat)
    item.position.set(x, y, z)
    item.scale.set(w, h, d)
    item.castShadow = mat !== glass && mat !== chalk && mat !== glow
    item.receiveShadow = true
    parent.add(item)
    return item
  }

  // Every facade has local +Z pointing out and +X to a viewer's right.
  function face(parent, x, z, nx, nz) {
    const f = new THREE.Group()
    f.position.set(x, 0, z)
    f.rotation.y = Math.atan2(nx, nz)
    parent.add(f)
    return f
  }

  function building(code, x, z, angle = 0) {
    const group = new THREE.Group()
    group.name = code
    group.position.set(x, 0, z)
    group.rotation.y = angle
    buildings.add(group)
    return group
  }

  function axialBuilding(code, across, along) {
    const cos = Math.cos(axis), sin = Math.sin(axis)
    return building(code, across * cos + along * sin, along * cos - across * sin, axis)
  }

  // Slice a rotated wall into narrow east-west strips. A single axis-aligned
  // bounding box would close the passageways beneath the middle classrooms.
  function footprint(parent, x, z, width, depth, height) {
    const w = width * parent.scale.x
    const d = depth * parent.scale.z
    const {x: cx, z: cz} = parent.localToWorld(new THREE.Vector3(x, 0, z))
    if (!parent.rotation.y) {
      addCollider(cx, cz, w, d, height)
      return
    }
    // All rotated classroom blocks share the 60° angle of the entrance axis.
    const c = Math.cos(axis), s = Math.sin(axis)
    const span = c*w + s*d
    const steps = Math.ceil(span / .63)
    const step = span / steps
    for (let i = 0; i < steps; i++) {
      const left = -.5*span + i*step
      const right = left + step
      const near = Math.max((c*left-w/2)/s, (-d/2-s*right)/c)
      const far = Math.min((c*right+w/2)/s, (d/2-s*left)/c)
      addCollider(cx + left + step/2, cz + (near+far)/2, step+.015, far-near, height)
    }
  }

  // Raised ivory lettering stays crisp even at oblique camera angles.
  const glyph = {
    A: [[[0,0],[.35,1],[.7,0]], [[.16,.39],[.54,.39]]],
    B: [[[0,0],[0,1],[.48,1],[.62,.87],[.62,.63],[.48,.5],[0,.5]],
        [[.48,.5],[.66,.37],[.66,.13],[.51,0],[0,0]]],
    1: [[[.12,.8],[.38,1],[.38,0]], [[.11,0],[.65,0]]],
    2: [[[.04,.81],[.2,1],[.48,1],[.63,.84],[.63,.64],[.03,0],[.69,0]]],
    3: [[[.04,.86],[.18,1],[.5,1],[.64,.86],[.64,.64],[.49,.5],[.23,.5]],
        [[.49,.5],[.64,.36],[.64,.14],[.5,0],[.18,0],[.04,.14]]],
    4: [[[.54,0],[.54,1],[0,.32],[.73,.32]]],
    5: [[[.64,1],[.09,1],[.06,.53],[.48,.53],[.64,.38],[.64,.15],[.5,0],[.17,0],[.04,.14]]],
    6: [[[.6,.92],[.47,1],[.22,1],[.06,.78],[.06,.16],[.21,0],[.5,0],[.64,.14],
         [.64,.38],[.5,.52],[.22,.52],[.06,.39]]],
    7: [[[0,1],[.67,1],[.19,0]]],
    8: [[[.17,.5],[.04,.63],[.04,.85],[.19,1],[.48,1],[.63,.85],[.63,.63],[.5,.5],
         [.17,.5],[.03,.36],[.03,.16],[.19,0],[.49,0],[.65,.16],[.65,.36],[.5,.5]]],
    9: [[[.07,.09],[.22,0],[.49,0],[.63,.19],[.63,.84],[.47,1],[.18,1],
         [.04,.85],[.04,.62],[.18,.47],[.45,.47],[.63,.63]]],
    0: [[[.2,0],[.04,.18],[.04,.82],[.2,1],[.49,1],[.64,.82],[.64,.18],[.49,0],[.2,0]]]
  }
  function number(f, code, u, y, t, size) {
    for (let k = 0; k < code.length; k++) {
      for (const line of glyph[code[k]]) {
        for (let i = 1; i < line.length; i++) {
          const [x0,y0] = line[i-1], [x1,y1] = line[i]
          const stroke = box(f, chalk,
            u + ((k - (code.length-1)/2) * .95 - .35 + (x0 + x1) / 2) * size,
            y + ((y0 + y1) / 2 - .5) * size, t,
            (Math.hypot(x1-x0, y1-y0) + .07) * size, .13 * size, .07)
          stroke.rotation.z = Math.atan2(y1-y0, x1-x0)
        }
      }
    }
  }

  const floor = [0, 3.55, 6.31, 9.07, 11.83, 14.59, 17.35]
  function ribbon(f, width, floors, bays, deep, bright) {
    for (let i = 0; i < floors; i++) {
      const y = floor[i]
      const top = floor[i+1]
      box(f, glass, 0, y + (i ? 1.37 : 1.64), .06,
        width - .28, i ? 1.86 : 2.44, .14, bays)
      box(f, bright ? ivory : concrete, 0, top - .12, .13, width, .23, deep ? .74 : .34)
      if (deep) {
        box(f, ivory, 0, y + .38, .09, width, .13, .38)
        box(f, shade, 0, top - .38, .10, width - .22, .12, .28)
      }
    }
    if (deep) {
      for (let i = 0; i <= bays; i++) {
        const u = (i / bays - .5) * (width - .28)
        box(f, bright ? terra : brick, u, floor[floors]/2, .17, .29, floor[floors], .42)
      }
    }
  }

  function courtyard(parent, side, code, width, depth) {
    const H = floor[4]
    const gate = code==='B1' || code==='B2'
    parent.scale.set(width / 28.6, 1, depth / 19.3)
    const main = (m, q, y, dz, w, h, d) =>
      box(parent, m, side * q, y, dz, w, h, d)
    const block = (q, dz, w, d) => footprint(parent, side*q, dz, w, d, H+.9)

    // Level entry arcade through both ends of the courtyard.
    main(paving, 0, -.011, 0, 28.76, .092, 5.50)
    main(concrete, 0, -.011, 0, 17.06, .082, 8.25)
    for (const s of [-1,1]) {
      main(rust, 0, .035, s*2.38, 28.7, .009, .14)
    }
    for (const end of [-1,1]) {
      const q = end * 11.28
      const f = face(parent, side * (q + end * 2.58), 0, side * end, 0)
      const inner = face(parent, side * (q - end * 2.58), 0, -side * end, 0)
      const detail = end < 0
      for (const s of [-1,1]) {
        main(brick, q, H/2, s * 6.00, 5.16, H, 6.72)
        block(q, s * 6.01, 5.86, 6.78)
        main(rust, q, .27, s * 6, 5.20, .53, 6.76)
        // A deep jamb and a line of warm lamps under the soffit.
        main(concrete, q, 1.77, s * 2.61, 5.13, 3.54, .10)
        main(glow, q, 3.485, s * 1.70, 2.48, .065, .20)
        for (let i = 0; i < 4; i++) {
          const y = floor[i] + (i ? 1.38 : 1.70)
          box(inner, glass, s*6.02, y, .07, 5.58, 1.81, .17, 2)
          box(inner, ivory, s*6.02, floor[i+1]-.1, .105, 6.72, .20, .45)
          box(f, glass, s*5.22, y, .055, 3.65, i ? 1.79 : 2.26, .14)
          box(f, ivory, s*5.22, floor[i+1]-.145, .145, 4.10, .20, .48)
        }
        box(f, terra, s*3.17, H/2, .19, .53, H, .43)
        box(f, rust, s*7.20, H/2, .08, .20, H, .2)
        if (detail && s === 1) {
          box(f, terra, s*8.35, 6.15, .15, 2.02, 12.30, .34)
          number(f, code, s*8.35, 9.52, .38, .92)
          box(f, ivory, s*8.35, 12.32, .16, 2.08, .15, .49)
        } else {
          box(f, glass, s*8.16, 6.34, .046, .78, 9.87, .11)
          box(f, terra, s*8.72, 6.15, .14, .31, 12.3, .33)
        }
        // Short end elevations visible from the avenues.
        const cap = face(parent, side * q, s * 9.36, 0, s)
        const corner = side * s * end
        box(cap, terra, corner*1.36, 6.26, .10, 2.41, 12.52, .24)
        box(cap, ivory, corner*1.36, 12.56, .12, 2.55, .18, .46)
        box(cap, glass, -corner*.99, 6.19, .06, 1.71, 9.98, .15)
        for (let j=1; j<=3; j++) {
          box(cap, concrete, -corner*.99, floor[j], .135, 1.87, .22, .36)
        }
        if (detail && !gate && s===1) {
          // Projecting glazed corners face the school stone. Top floor is
          // inset behind a balustrade, above two floors of curtain wall.
          box(cap,brick,0,6.48,.245,5.19,12.19,.38)
          box(cap,shade,corner*.3,10.2,.461,3.75,2.03,.17)
          box(cap,glass,-corner*1.49,10.2,.56,1.13,2.03,.17)
          box(cap,glass,0,6.27,.562,4.71,5.42,1.29,3)
          for(const level of [3.55,6.31,9.07]){
            box(cap,steel,0,level,.81,4.97,.19,1.02)
            box(cap,concrete,0,level-.095,.937,5.05,.082,.93)
          }
          for(const u of [-2.28,-.76,.76,2.28]){
            box(cap,steel,u,6.32,1.22,.11,5.5,.12)
            box(cap,ivory,u,9.39,1.22,.071,.63,.081)
          }
          for(const y of [9.27,9.46,9.68])
            box(cap,ivory,0,y,1.22,4.61,.049,.07)
          box(cap,brick,0,11.86,.37,5.35,.76,.69)
          number(cap,code,0,11.86,.78,.61)
        } else if (detail) {
          number(cap, code, corner*1.36, 9.48, .28, 1.08)
          box(cap, rust, corner*1.36, 8.45, .24, 1.87, .13, .12)
        }
      }
      main(rust, q, (H + 3.55)/2, 0, 5.16, H - 3.55, 5.28)
      main(concrete, q, 3.57, 0, 5.18, .10, 5.3)
      for (let i = 1; i <= 3; i++) {
        box(f, glass, 0, floor[i]+1.38, .095, 5.81, 2.24, .22, 2)
        box(f, ivory, 0, floor[i+1]-.15, .195, 6.10, .27, .61)
        box(inner, glass, 0, floor[i]+1.37, .05, 4.96, 1.81, .13, 2)
      }
      for (const u of [-1.46, 0, 1.46]) box(f, terra, u, 7.74, .29, .17, 8.21, .31)
      if(detail && !gate) {
        // Fine vertical sunshades on the inward-facing elevations.
        for(let i=-10;i<=10;i++){
          box(f,brick,i*.655,7.73,.41,.14,8.34,.56)
        }
        for(let i=1;i<=4;i++)
          box(f,terra,0,floor[i]-.07,.49,14.13,.51,.45)
      }
      box(f, ivory, 0, 3.58, .26, 7.23, .30, .73)
      box(f, steel, 0, 3.35, .22, 5.95, .16, .62)
      main(ivory, q, H+.07, 0, 5.67, .21, 19.21)
      main(slate, q, H+.20, 0, 5.0, .11, 18.6)
      main(ivory, q, H+.38, 0, 3.48, .24, 8.8)
      main(brick, q, H+.43, 7.1, 4.28, .8, 4.37)
      main(ivory, q, H+.91, 7.1, 4.63, .19, 4.69)
    }

    for (const s of [-1,1]) {
      const w = 17.40
      const wingH = floor[4]
      main(brick, 0, wingH/2, s * 6.54, w, wingH, 5.04)
      block(0, s*6.64, w, 5.58)
      const f = face(parent, 0, s*9.06, 0, s)
      const inner = face(parent, 0, s*4.02, 0, -s)
      ribbon(f, w, 4, 5, true, s===1)
      ribbon(inner, w, 4, 5, false, false)
      // Narrow ribs and rooftop pergolas distinguish the two longer gate
      // buildings. Their two large end windows look onto the entrance road.
      if (gate) {
        for(let i=-12;i<=12;i++){
          box(f,terra,i*.687,6.12,.498,.121,11.49,.45)
          main(ivory,i*.687,wingH+.52,s*8.63,.132,.17,2.08)
        }
        for(const sign of [-1,1]){
          const u=sign*6.76
          box(f,brick,u,6.06,.638,3.77,11.66,.46)
          box(f,glass,u,5.77,.846,3.11,9.58,.33,2)
          for(const y of [3.55,6.31,9.07])
            box(f,steel,u,y,1.025,3.13,.14,.14)
        }
      }
      main(ivory, 0, wingH+.08, s*6.54, w+.04, .23, 5.92)
      main(slate, 0, wingH+.18, s*6.54, w, .11, 5.11)
      main(concrete, 0, wingH+.27, s*6.54, 13.8, .18, 2.50)
      for (let i=-2; i<=2; i++)
        main(steel, i*2.71, wingH+.38, s*6.54, 2.58, .09, 2.23)
    }
  }

  // A link is an upper-level passage. Its lower level remains a public path.
  function gallery(parent, fromX, fromZ, toX, toZ, width=2.48) {
    const length = Math.hypot(toX-fromX, toZ-fromZ)
    const f = face(parent, (fromX+toX)/2, (fromZ+toZ)/2, toX-fromX, toZ-fromZ)
    box(f, steel, 0, 3.73, 0, width, .14, length)
    box(f, ivory, 0, 3.91, 0, width+.22, .24, length)
    box(f, ivory, 0, 6.17, 0, width+.42, .22, length)
    box(f, slate, 0, 6.31, 0, width+.12, .09, length)
    for (const sign of [-1,1]) {
      const edge = sign*(width/2-.12)
      box(f, concrete, edge, 4.38, 0, .14, .76, length)
      box(f, steel, edge, 4.81, 0, .19, .11, length)
      const spans = Math.ceil(length / 3.5)
      for (let i=0; i<spans; i++) {
        box(f, ivory, edge, 5.37, ((i+.5)/spans-.5)*length, .14, 1.45, .18)
      }
    }
  }

  // Long brick slabs with a window ribbon on both sides and a stair core
  // at each end. The lake-side classrooms use a different floor plan from
  // the gates and the paired courts along the south axis.
  function wing(parent, x, z, width, depth, levels, code='') {
    const h = floor[levels]
    box(parent, brick, x, h/2, z, width, h, depth)
    footprint(parent, x, z, width+.32, depth+.32, h+.48)
    box(parent, rust, x, .22, z, width+.12, .44, depth+.12)
    box(parent, ivory, x, h+.04, z, width+.6, .2, depth+.6)
    box(parent, slate, x, h+.17, z, width-.05, .09, depth-.05)
    box(parent, concrete, x, h+.29, z, width*.66, .16, depth*.64)

    const long = Math.max(width,depth)
    const short = Math.min(width,depth)
    const bays = Math.max(2,Math.round(long/3.4))
    for (const sign of [-1,1]) {
      const nx = width<depth ? sign : 0
      const nz = width<depth ? 0 : sign
      const side = face(parent, x+nx*short/2, z+nz*short/2, nx, nz)
      ribbon(side, long-.22, levels, bays, false, true)
      for (let i=0; i<=bays; i++) {
        const u = (i/bays-.5)*(long-.5)
        box(side, i%2 ? brick : terra, u, h/2, .17, .32, h, .44)
      }
      const end = face(parent, x+nz*long/2, z+nx*long/2, nz, nx)
      box(end, glass, 0, h/2, .08, short*.52, h-.51, .19)
      for (let i=1; i<levels; i++) {
        box(end, ivory, 0, floor[i]-.12, .11, short*.68, .24, .42)
      }
      if (!code) continue
      const u = long*.5 - 1.96
      box(side, terra, u, h*.5, .49, 3.4, h+.26, .34)
      box(side, ivory, u, h+.24, .49, 3.69, .27, .78)
      box(side, rust, u, h-2.98, .7, 2.62, .11, .13)
      number(side, code, u, h-1.87, .72, code.length>2 ? .85 : 1.1)
      box(side, ivory, 0, 3.28, .68, 4.71, .28, 1.39)
      box(side, steel, 0, 1.55, .37, 4.2, 3.1, .21)
      box(side, glass, 0, 1.54, .48, 3.92, 2.92, .1, 2)
    }
  }

  function roundHall(parent, x, z, radius, levels) {
    const cylinder = new THREE.CylinderGeometry(1,1,1,20)
    const ring = (material, y, h, r) => {
      const item = new THREE.Mesh(cylinder, material)
      item.position.set(x,y,z)
      item.scale.set(r,h,r)
      item.castShadow = item.receiveShadow = true
      parent.add(item)
    }
    for (let i=0; i<levels; i++) {
      ring(glass, (floor[i]+floor[i+1])/2, floor[i+1]-floor[i], radius)
      ring(ivory, floor[i+1]-.16, .32, radius+.29)
    }
    ring(ivory, floor[levels]+.08, .16, radius+.36)
    ring(slate, floor[levels]+.22, .13, radius*.82)
    for (let i=0; i<10; i++) {
      const angle = i*Math.PI/5
      const col = box(parent, terra, x+Math.sin(angle)*radius, floor[levels]/2,
        z+Math.cos(angle)*radius, .27, floor[levels], .3)
      col.rotation.y = angle
    }
    footprint(parent,x,z,radius*1.94,radius*1.94,floor[levels]+.26)
  }

  // B1 and B2 are the long gate buildings, with a second overhead cross
  // passage. Behind them, six smaller courts line the ceremonial mall.
  for (const [code,across,along,width] of [['B1',45.5,151.4,46.1], ['B2',-55.2,149,49]]) {
    const court = axialBuilding(code, across, along)
    courtyard(court, Math.sign(across), code, width,18.9)
    gallery(court, 0,-4.6,0,4.6,1.9)
    box(court, brick, 0, 9.19, 0, 2.08, 5.85, 8.71)
    box(court, ivory, 0, 12.16, 0, 2.37, .19, 8.83)
    for (const side of [-1,1]) {
      const f = face(court, side*1.04, 0, side, 0)
      box(f, glass, 0, 9.22, .02, 7.85, 5.23, .09, 3)
      box(f, ivory, 0, 9.06, .07, 8.4, .22, .22)
    }
  }

  const axisLinks = axialBuilding('B区连廊',0,0)
  const teachingRows = [
    ['B3',20.2,114,1159,1027],
    ['B4',-24.4,114,1007,1287],
    ['B5',20.2,84,1083,980],
    ['B6',-24.4,84,931,1240],
    ['B7',20.2,53,1007,931],
    ['B8',-24.4,53,857,1192]
  ]
  for (const [code,across,along,px,py] of teachingRows) {
    const side = Math.sign(across)
    const court = axialBuilding(code+' 内院', across, along)
    courtyard(court, side, code, side>0 ? 12.1 : 13.1, 24.9)

    // The outer wings are grid-aligned even though the forecourts rotate
    // with the entrance axis. The elevated link meets the southern wing.
    const outer = building(code, east(px), south(py))
    wing(outer, side*1.39, -6.78, 21.57, 7.11, 4, code)
    wing(outer,-side*1.39,  6.78, 21.57, 7.11, 4)
    gallery(outer, -6.72, -3.8, -6.72, 3.8, 2.17)
    gallery(outer,  6.72, -3.8,  6.72, 3.8, 2.17)
    const tipX = across + side*4.9
    const tipZ = along-7.44
    const tip = axisLinks.localToWorld(new THREE.Vector3(tipX,0,tipZ))
    const entryZ = side > 0 ? 7.7 : -7.7
    gallery(buildings,tip.x,tip.z,outer.position.x-side*4.98,outer.position.z+entryZ,2.12)
  }
  for (const across of [16.12,-19.7]) {
    gallery(axisLinks, across,64.8,across,72.2)
    gallery(axisLinks, across,95.8,across,102.2)
  }

  // Lake-facing white pergola spans two asymmetric towers with slit windows.
  function lakeCourt(a,code) {
    const h=floor[5]
    const back=face(a,-8.425,0,1,0)
    box(back,screen,0,6.96,.27,4.35,13.62,.48)
    box(back,ivory,0,h-.14,.25,4.76,.39,1.02)
    box(back,shade,0,1.42,.56,2.91,2.82,.09)
    box(back,glass,0,1.42,.65,2.67,2.68,.11,2)
    for (const s of [-1,1]) {
      const right=s>0
      const f=face(a,right?11.94:14.155,-s*8.77,1,0)
      box(f,terra,0,7.69,.26,5.83,8.42,.6)
      const slots=right?6:7
      for(let k=0;k<slots;k++) {
        const x=(k-(slots-1)/2)*.699 - (right?.55:0)
        box(f,shade,x,8.95,.589,.29,2.93,.081)
        for(const sign of [-1,1])
          box(f,ivory,x,8.95+sign*1.42,.65,.305,.156,.11)
        box(f,steel,x,5.59,.59,.31,.36,.094)
      }
      if (right) {
        box(f,terra,2.2,9.99,.25,1.42,12.9,.68)
        box(f,terra,0,16.02,.25,5.8,.93,.68)
        box(f,glass,-.73,13.61,.49,4.42,3.97,.38,2)
        box(f,steel,-.73,13.37,.716,4.42,.09,.15)
        number(f,code,2.2,5.82,.663,.73)
      } else {
        box(f,glass,0,13.19,.32,5.5,2.68,.62,2)
        box(f,ivory,0,h,.32,6.04,.23,.7)
      }
      box(f,ivory,0,3.48,.28,6.02,.33,1.09)
      for(const side of [-1,1]) {
        const span=right?20.36:22.57
        const walk=face(a,right?1.76:2.87,-s*8.77+side*2.915,0,side)
        for(let j=1;j<5;j++) {
          box(walk,ivory,0,floor[j]+.1,.22,span-.27,.68,.3)
          box(walk,steel,0,floor[j]+.61,.29,span-.27,.08,.11)
        }
        const count=Math.round(span/3.4)
        for(let j=0;j<=count;j++){
          const u=(j/count-.5)*(span-.5)
          box(walk,brick,u,7.62,.29,.46,9.35,.37)
          box(walk,ivory,u,13.4,.29,.36,2.3,.38)
        }
      }
    }
    const lake=face(a,14.98,0,1,0)
    box(lake,ivory,-2.365,h+.08,0,19.92,.43,.35)
    for (const u of [-12.15,7.42])
      box(lake,ivory,u,(h+3.48)/2,0,.35,h-3.48,.35)
    for (let j=0;j<=20;j++)
      box(lake,ivory,-6+j*.64,h-.015,-2.71,.15,.2,5.39)
    box(lake,ivory,0,h-.06,-5.31,13.12,.36,.31)
    box(lake,ivory,0,3.48,-1.36,21,.36,2.95)
    box(lake,concrete,0,3.26,-1.42,21,.09,2.82)
  }

  // Twelve-storey A5, closely spaced grid of brick piers on all four sides.
  function teachingTower(a){
    const h=29.7
    box(a,rust,0,h/2,0,12.91,h,13.99)
    footprint(a,0,0,13.25,14.35,h+.23)
    for (const s of [-1,1]) for(const flank of [false,true]){
      const f=flank?face(a,6.455*s,0,s,0):face(a,0,6.995*s,0,s)
      const w=flank?14.02:12.93
      const span=w-1.94, bays=flank?9:8
      for (let j=0;j<12;j++){
        const y=j*2.43
        box(f,glass,0,y+1.18,.091,span,2.14,.23,bays)
        box(f,terra,0,y+2.34,.219,w,.53,.52)
        box(f,rust,0,y+1.97,.19,span,.16,.28)
      }
      for (let i=0;i<=bays;i++){
        const edge=i===0||i===bays
        const x=edge?Math.sign(i-.5)*(w/2-.49):(i/bays-.5)*span
        box(f,terra,x,h/2,.271,edge?1.04:.305,h,.53)
      }
      box(f,terra,0,h-.26,.239,w,.53,.54)
      if(!flank){
        number(f,'A5',w/2-.5,4.44,.585,.49)
        box(f,steel,0,1.28,.32,4.25,2.56,.33)
        box(f,glass,0,1.23,.52,3.96,2.38,.1,2)
        box(f,brick,0,2.63,.99,5.05,.37,2.15)
      }
    }
    box(a,slate,0,h+.01,0,12.54,.15,13.63)
    box(a,concrete,0,h+.35,-2.42,5.1,.65,4.45)
    box(a,ivory,0,h+.72,-2.42,5.35,.15,4.71)
  }

  for (const [code,py] of [['A1',809],['A2',710],['A3',611]]) {
    const a = building(code,east(774),south(py))
    wing(a,-11.53,0,6.21,21.3,5)
    wing(a,1.76,-8.77,20.36,5.83,5)
    wing(a,2.87,8.77,22.57,5.83,5)
    lakeCourt(a,code)
    // The exterior stair landings mark the entrance from the lakeside.
    for (const sign of [-1,1]) {
      box(a,terra,11.54,1.85,sign*5.38,.51,3.7,.57)
      footprint(a,11.54,sign*5.38,.51,.57,3.7)
    }
  }
  for (const py of [611,710]) {
    const x=east(753), z=south(py+49.5)
    gallery(buildings,x,south(py+30),x,south(py+69),2.15)
    for (let i=2;i<5;i++){
      box(buildings,ivory,x,floor[i+1],z,2.41,.29,14.08)
      for(const sign of [-1,1]) {
        box(buildings,ivory,x+sign,floor[i]+.49,z,.14,.82,14.02)
        box(buildings,steel,x+sign,floor[i]+1.09,z,.11,.08,14.02)
      }
    }
    for(const u of [-1,1]) for(let k=-1;k<=1;k++)
      box(buildings,ivory,x+u,10.46,z+k*4.59,.23,8.21,.31)
  }
  const a4 = building('A4',east(823),south(511))
  wing(a4,0,-5.72,24.17,5.46,6)
  wing(a4,0,5.45,32.02,5.6,6,'A4')
  wing(a4,-13.54,-1.49,5.6,8.44,6)
  wing(a4,11.97,-.37,5.56,6.22,6)
  roundHall(a4,-16.2,-5.22,4.44,3)
  const a5 = building('A5',east(899),south(493))
  teachingTower(a5)
  gallery(buildings,east(858),south(498),east(883),south(498))

  // Additional groups are laid out by the edges of their wings on the
  // printed plan. This keeps both sides of Boxue Bridge clear.
  function complex(code, wings) {
    const parent = building(code,0,0)
    for (const [left,top,right,bottom,levels,label] of wings) {
      wing(parent, east((left+right)/2), south((top+bottom)/2),
        (right-left)*scale, (bottom-top)*scale, levels, label ? code : '')
    }
    return parent
  }
  const b9 = complex('B9',[
    [961,747,1024,761,4], [1012,761,1024,792,4], [960,786,1024,807,4,true],
    [966,807,981,833,3], [915,831,1028,844,3], [933,748,955,771,4], [906,815,926,833,3]
  ])
  gallery(b9,east(951),south(753),east(965),south(753),1.7)
  const b10 = complex('B10',[
    [935,616,1008,630,3], [961,630,974,654,4], [962,652,1025,673,4,true],
    [1012,673,1025,702,4], [962,699,1024,713,4], [919,687,942,709,4]
  ])
  gallery(b10,east(936),south(704),east(970),south(704),1.76)
  // Pale vertical sunshades on the small glazed wings at the water's edge.
  for(const [group,px,py,width,depth,levels] of [
    [b9,944,759.5,7.92,8.28,4], [b9,916,824,7.2,6.48,3],
    [b10,930.5,698,8.28,7.92,4]
  ]){
    const x=east(px), z=south(py), h=floor[levels]
    for(const s of [-1,1]) for(const flank of [false,true]){
      const f=flank?face(group,x+s*width/2,z,s,0):face(group,x,z+s*depth/2,0,s)
      const w=flank?depth:width
      box(f,glass,0,(h+3.5)/2,.43,w+.81,h-3.5,.18,4)
      for(let i=1;i<=levels;i++)
        box(f,ivory,0,floor[i],.54,w+1.48,.23,.51)
      for(let j=-6;j<=6;j++)
        box(f,ivory,j*(w+.98)/12,(h+3.5)/2,.61,.09,h-3.5,.34)
    }
    box(group,slate,x,h+.24,z,width+1.27,.11,depth+1.27)
    box(group,glass,x,h+.91,z,width*.74,1.38,depth*.56,4)
    box(group,ivory,x,h+1.64,z,width*.77,.19,depth*.61)
  }
  roundHall(b10,east(1025),south(625),4.12,3)
  const b11 = complex('B11',[
    [983,482,1091,497,5], [1078,497,1091,523,5], [1027,520,1091,537,5,true],
    [1038,537,1052,576,4], [979,570,1052,582,4]
  ])
  roundHall(b11,east(998),south(501),4.67,4)

  const b12 = complex('B12',[
    [889,1477,960,1490,4], [889,1490,901,1520,4],
    [901,1515,951,1530,4], [918,1548,998,1563,4,true],
    [984,1486,1005,1548,4], [958,1470,980,1490,3]
  ])
  gallery(b12,east(953),south(1484),east(953),south(1553),1.8)
  const b13 = complex('B13',[
    [850,1401,913,1420,4], [835,1410,850,1461,4],
    [850,1448,912,1463,4,true], [902,1420,912,1448,3]
  ])
  gallery(b13,east(906),south(1459),east(906),south(1482),1.82)
}
