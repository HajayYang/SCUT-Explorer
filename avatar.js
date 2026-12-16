// The student's local forward is -Z. Each rigid part shares one indexed mesh
// across all the students wearing the same outfit.
const students = new WeakMap()
const TAU = Math.PI * 2
const { sin, cos, sqrt, acos, atan2, abs } = Math
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v))
const pow = (v, p) => Math.sign(v) * Math.pow(abs(v), p)
const sides = [-1, 1]

// Hair, hat, shirt, backpack, pocket, trousers, skin
const outfits = [
 [0x242328,0x32434a,0xe3dfd5,0x343e48,0x49535e,0x252b34,0xcb9172],
 [0x262326,0,0xd1c5b7,0x554c43,0x615a51,0x292e31,0xd7a687],
 [0x171822,0,0x87929a,0x344651,0x414e56,0x35404e,0xb78669],
 [0x372b27,0x4e5350,0x6e7366,0x463e33,0x5a5148,0x242832,0xc49075],
 [0x272025,0,0xa6847a,0x393337,0x615154,0x383438,0xdab398],
 [0x362c2a,0,0xc9cbcf,0x39413b,0x363e3b,0x525d68,0xc08e73]
];
function sculpt(T, variant) {
  const hero = variant === 0
  const [hair, cap, shirt, bag, pocket, navy, skin] = outfits[variant]
  const cream = 0xfffae8, ink = 0x231925, blush = 0xfa7867, orange = 0xff5e24
  const trim = hero ? 0x15486b : navy
  const gold = 0xffca51
  const ponytail = variant === 1 || variant === 4
  const pieces = []
  const color = new T.Color()
  let pos, normal, rgb, index

  // Draw in the rest pose, then place each mesh's origin at its joint.
  function part(name, parent, pivot, draw) {
    pos = []; normal = []; rgb = []; index = []
    draw()
    // Rescale the rest-pose coordinates and joint pivots in the same frame.
    const headPart=name==='head'||name==='eyes';
    const lower=/^(leg|shin|foot)/.test(name);
    const sx=headPart?.224:lower?.645:.697,sz=headPart?.239:lower?.758:.63;
    const sy=headPart?.318:lower?(name.startsWith('foot')?1:1.787):1.015;
    const y0=headPart?1.475-1.125*sy:lower?.108*(1-sy):.88-.54*sy;
    for(let i=0;i<pos.length;i+=3) {
      pos[i]*=sx;pos[i+1]=y0+pos[i+1]*sy;pos[i+2]*=sz;
      const x=normal[i]/sx,y=normal[i+1]/sy,z=normal[i+2]/sz;
      const length=Math.hypot(x,y,z)||1;
      normal[i]=x/length;normal[i+1]=y/length;normal[i+2]=z/length;
    }
    pivot=[pivot[0]*sx,pivot[1]*sy+y0,pivot[2]*sz];
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    g.setIndex(index)
    g.translate(-pivot[0], -pivot[1], -pivot[2])
    g.computeBoundingSphere()
    pieces.push({ name, parent, pivot, g })
  }

  // Rounded cuboids and ovals made from the same superellipsoid.
  // The sample seam is closed around Y. Optional rotation is in XY.
  function oval(c, x, y, z, w, h, d, p = 1, rot = 0, n = 10, m = 6, bottom = -Math.PI / 2, slope = 0) {
    if (!hero) { n = Math.max(6, Math.ceil(n * .7)); m = Math.max(4, Math.ceil(m * .7)) }
    const off = pos.length / 3, cr = cos(rot), sr = sin(rot)
    color.set(c)
    for (let j = 0; j <= m; ++j) {
      const lat = bottom + (Math.PI / 2 - bottom) * j / m
      for (let i = 0; i < n; ++i) {
        const a = TAU * i / n
        const X = cos(lat) * sin(a), Y = sin(lat), Z = cos(lat) * cos(a)
        const px = w * pow(X, p), py = h * pow(Y, p)
        pos.push(x + px * cr - py * sr, y + px * sr + py * cr, z + d * pow(Z, p) + px * slope)
        const nz = pow(Z, 2 - p) / d, nx = pow(X, 2 - p) / w - slope * nz, ny = pow(Y, 2 - p) / h
        const l = 1 / Math.hypot(nx, ny, nz)
        normal.push((cr * nx - sr * ny) * l, (sr * nx + cr * ny) * l, nz * l)
        rgb.push(color.r, color.g, color.b)
        if (j === m) continue
        const a0 = off + j * n + i, a1 = off + j * n + (i + 1) % n
        if (j > 0 || bottom > -Math.PI / 2) index.push(a0, a1, a0 + n)
        if (j < m - 1) index.push(a1, a1 + n, a0 + n)
      }
    }
  }

  function cord(c, r, points, segments = 8) {
    color.set(c)
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
    const tube = new T.TubeGeometry(path, hero ? segments : Math.ceil(segments * .6), r, hero ? 6 : 4)
    const off = pos.length / 3
    pos.push(...tube.attributes.position.array)
    normal.push(...tube.attributes.normal.array)
    for (let i = 0; i < tube.attributes.position.count; ++i) rgb.push(color.r, color.g, color.b)
    for (const i of tube.index.array) index.push(off + i)
    tube.dispose()
  }

  function eyes() {
    for (const s of sides) {
      oval(ink, s * .148, 1.494, -.392, .037, .057, .015, 1, 0, 12, 8, undefined, s * .275)
      oval(cream, s * .148 - .008, 1.514, -.406 - s * .002, .012, .014, .006, 1, 0, 7, 4)
    }
  }

  part('head', 'body', [0, 1.125, 0], () => {
    oval(skin, 0, 1.526, -.016, .42, .386, .397, .9, 0, 28, 16)
    for (const s of sides) {
      oval(skin, s * .408, 1.45, -.013, .072, .092, .07)
      oval(0xf38f6d, s * .429, 1.448, -.069, .031, .045, .017)
      oval(skin, s * .245, 1.421, -.339, .047, .022, .011, 1, 0, 12, 6, undefined, s * .65)
      cord(hair, .009, [[s * .104, 1.586, -.404], [s * .147, 1.596, -.393], [s * .19, 1.586, -.378]], 5)
    }
    cord(0x763632, .009, [[-.056, 1.393, -.393], [0, 1.366, -.389], [.056, 1.393, -.393]], 8)
    if (!hero) eyes()
    oval(skin, 0, 1.467, -.404, .052, .083, .066)

    // Layers of locks frame the ears and fan out towards the back.
    oval(hair, 0, 1.572, .103, .441, .381, .365, .92, 0, 22, 12)
    oval(hair, 0, 1.662, -.017, .46, .327, .449, 1, 0, 24, 9, -.14)
    const locks = hero ? 11 : 7
    for (let i = 0; i < locks; ++i) {
      const a = (i / (locks - 1) - .5) * 3.38
      const x = sin(a), z = cos(a)
      oval(hair, x * .37, 1.49 - .092 * z + .018 * sin(6 * a), .063 + z * .299,
        .103, .197 + .017 * cos(8 * a), .098, 1, -.26 * x + .15 * sin(3 * a), 9, 6)
    }
    for (const s of sides) {
      oval(hair, s * .39, 1.56, -.173, .056, .141, .071, .95, -.21 * s)
      oval(hair, s * .308, 1.615, -.288, .081, .129, .054, 1, -.31 * s)
    }
    oval(hair, -.088, 1.704, -.386, .159, .085, .076, 1, .32)
    oval(hair, .145, 1.704, -.372, .124, .093, .069, 1, -.45)

    if (ponytail) {
      oval(pocket, 0, 1.807, .406, .142, .122, .127)
      oval(hair, 0, 1.744, .519, .18, .205, .162)
      oval(hair, .039, 1.579, .546, .131, .15, .108, 1, .34)
    }

    if (!cap) return
    // Baseball cap: rolled edge, projecting bill, covered button, back strap.
    oval(cap, 0, 1.709, -.009, .49, .346, .476, 1, 0, 32, 10, -.068)
    oval(cap, 0, 1.698, -.009, .495, .039, .48, .82, 0, 32, 6)
    oval(cap, 0, 1.701, -.402, .417, .037, .284, .8, 0, 24, 6)
    oval(hero ? orange : bag, 0, 2.055, -.009, .054, .027, .054)
    oval(hair, 0, 1.697, .452, .146, .102, .028, .85, 0, 16, 8)
    oval(cap, 0, 1.69, .472, .155, .03, .02, .45, 0, 12, 6)
    oval(cream, .084, 1.69, .491, .034, .036, .009, .45, 0, 12, 5)
    if (!hero) return
    for (const x of [-.073, -.028, .017]) oval(0xa34a26, x, 1.69, .491, .009, .009, .004, 1, 0, 6, 4)
    for (const a of [-2.43, -.71, .71, 2.43]) {
      const line = []
      for (let i = 0; i <= 8; ++i) {
        const t = i * .182
        line.push([sin(a) * cos(t) * .489, 1.709 + sin(t) * .346, -.009 + cos(a) * cos(t) * .475])
      }
      cord(0xffc353, .006, line)
    }
    // Varsity S on the front.
    cord(cream, .019, [[-.06, 1.937, -.372], [-.01, 1.956, -.349], [.056, 1.929, -.381],
      [.047, 1.887, -.423], [-.048, 1.848, -.451], [-.049, 1.807, -.472],
      [.008, 1.786, -.48], [.062, 1.807, -.469]], 20)
  })
  if (hero) part('eyes', 'head', [0, 1.494, 0], eyes)

  part('body', 'root', [0, .54, 0], () => {
    oval(navy, 0, .558, 0, .232, .087, .167, .54, 0, 16, 8)
    oval(shirt, 0, .834, 0, .264, .274, .185, .62, 0, 16, 10)
    oval(shirt, 0, .601, 0, .271, .054, .192, .64, 0, 16, 6)
    oval(skin, 0, 1.109, 0, .117, .116, .104)
    oval(bag, 0, 1.096, 0, .155, .042, .134, 1, 0, 16)
    if (!hero && variant%2===0) return
    for (const s of sides) {
      cord(trim, .037, [[s * .181, .626, .195], [s * .221, .69, -.05],
        [s * .18, .785, -.162], [s * .176, 1.028, -.116],
        [s * .171, 1.075, .037], [s * .172, 1.01, .192]], 14)
      oval(bag, s * .178, .927, -.161, .044, .121, .037, .7)
      oval(trim, s * .182, .816, -.19, .036, .018, .016, .5)
    }

    // Layered rucksack. A darker edge keeps its silhouette against white clothes.
    cord(trim, .021, [[-.091, 1.025, .265], [-.063, 1.116, .252], [.063, 1.116, .252], [.091, 1.025, .265]])
    oval(trim, 0, .819, .228, .278, .27, .128, .49, 0, 20, 12)
    oval(bag, 0, .824, .251, .268, .26, .124, .5, 0, 20, 12)
    oval(trim, 0, .708, .347, .239, .129, .066, .5, 0, 16, 8)
    oval(pocket, 0, .714, .36, .232, .118, .07, .5, 0, 16, 10)
    oval(trim, 0, .773, .427, .205, .012, .008, .55, 0, 16, 4)
    if(hero) oval(cream, 0, .918, .375, .112, .082, .014, .84, 0, 20, 8)
    if (!hero) return

    // Orange and white koi, two bubbles and a gold zipper pull.
    oval(orange, -.014, .913, .39, .056, .037, .008, 1, .13, 16, 6)
    for (const s of sides) oval(orange, .051, .913 + s * .015, .39, .028, .014, .007, 1, s * .69)
    oval(cream, -.008, .914, .397, .012, .033, .004, 1, -.23)
    oval(ink, -.045, .919, .397, .008, .008, .004)
    oval(pocket, -.065, .958, .389, .009, .009, .004)
    oval(pocket, -.087, .938, .387, .006, .006, .004)
    oval(gold, -.145, .749, .444, .017, .037, .012, .55, -.13)
    oval(cream, .123, .665, .429, .052, .018, .007, .48)
    for (const s of sides) {
      oval(pocket, s * .258, .702, .236, .049, .113, .102, .57)
      oval(trim, s * .259, .796, .237, .054, .022, .106, .63)
    }
  })

  if (hero) part('charm', 'body', [.256, .895, .336], () => {
    cord(cream, .009, [[.256, .895, .336], [.287, .852, .36], [.298, .77, .371]], 5)
    oval(orange, .298, .738, .371, .039, .044, .038)
    oval(gold, .298, .744, .383, .033, .034, .036)
    for (const s of sides) oval(orange, .298 + .018 * s, .69, .372, .015, .026, .012, 1, s * .85)
  })

  for (const s of sides) {
    const ax = s * .283, lx = s * .125
    part('arm' + s, 'body', [ax, 1, 0], () => {
      oval(skin, ax, .856, 0, .068, .115, .069)
      oval(shirt, ax, .928, 0, .098, .135, .098, .7)
      oval(shirt, ax, .817, 0, .092, .024, .092, .68)
    })
    part('elbow' + s, 'arm' + s, [ax, .797, 0], () => {
      oval(skin, ax, .706, 0, .066, .14, .065, .74)
      oval(skin, ax, .581, -.011, .052, .088, .068)
      oval(skin, ax - s * .025, .594, -.064, .025, .041, .024)
      if (hero && s < 0) {
        oval(navy, ax, .673, 0, .077, .028, .073, .59)
        oval(gold, ax - .073, .673, 0, .015, .037, .037)
      }
    })
    part('leg' + s, 'root', [lx, .54, 0], () => {
      oval(navy, lx, .377, 0, .102, .119, .096, .66)
      oval(navy, lx, .477, 0, .124, .117, .132, .52, 0, 14, 8)
      if (hero) oval(bag, lx + s * .113, .456, 0, .018, .083, .026, .65)
    })
    part('shin' + s, 'leg' + s, [lx, .335, 0], () => {
      oval(navy, lx, .279, 0, .098, .122, .089, .67)
      oval(navy, lx, .178, 0, .08, .109, .079, .64)
      oval(navy, lx, .257, 0, .082, .016, .081, .6)
    })
    part('foot' + s, 'shin' + s, [lx, .108, 0], () => {
      oval(variant%2?0x494745:0xc0beb9, lx, .102, -.049, .085, .062, .154, .68, 0, 14, 8)
      oval(0x989184, lx, .034, -.049, .089, .028, .159, .51, 0, 14, 6)
      oval(navy, lx, .109, .062, .062, .036, .029, .67)
      if (hero) {
        oval(0xffa52c, lx, .17, .091, .026, .053, .019, .61)
        for (const z of [-.15, -.099]) oval(bag, lx, .175, z, .069, .011, .013, .68)
      }
    })
  }
  // The torso must be attached before the head.
  return pieces.sort((a, b) => Number(b.name === 'body') - Number(a.name === 'body'))
}

export function createStudent(THREE, variant = 0) {
  if (!students.has(THREE)) {
    students.set(THREE, { material: new THREE.MeshLambertMaterial({vertexColors: true}), outfits: [] })
  }
  const cache = students.get(THREE)
  const style = variant ? 1 + (Math.abs(variant) - 1) % (outfits.length - 1) : 0
  const pieces = cache.outfits[style] ??= sculpt(THREE, style)
  const root = new THREE.Group(), parts = {root}
  const pivot = {root: [0, 0, 0]}
  for (const part of pieces) {
    const mesh = new THREE.Mesh(part.g, cache.material)
    mesh.name = part.name
    mesh.castShadow = mesh.receiveShadow = true
    const origin = pivot[part.parent]
    mesh.position.set(...part.pivot.map((v, axis) => v - origin[axis]))
    parts[part.parent].add(mesh)
    parts[part.name] = mesh
    pivot[part.name] = part.pivot
  }
  const {body, head, eyes, charm} = parts
  let phase = variant * .137 % 1, previousTime, previousStep, gait = 0, run = 0
  function animate(time, speed = 0, running = false, movingTime = time) {
    const dt = clamp(time - (previousTime ?? time - .016), 0, .1)
    const step = clamp(movingTime - (previousStep ?? movingTime - dt), 0, .1)
    previousTime = time
    previousStep = movingTime
    gait += (clamp(speed / 1.7) - gait) * (1 - Math.exp(-19 * dt))
    run += ((running ? 1 : 0) - run) * (1 - Math.exp(-11 * dt))
    phase = (phase + step * clamp(1.13 + speed * .17, 1, 3.15)) % 1
    const t = time + variant * 1.78
    const swing = cos(TAU * (phase + .06 * run)) * gait
    const sway = sin(TAU * phase) * gait
    const rest = sin(t * 2.55) * (1 - gait)
    const reach = .177 + .058 * run
    const stance = .5 - .19 * run
    const beat = (phase % .5) * 2
    const contact = 1 - 2 * clamp(beat / (stance * 2))
    const walkHeight = .108 + sqrt(.772 ** 2 - (.31 * contact) ** 2)
    const sprintHeight = .827 - .058 * cos(TAU * (beat - .28))
    const hip = .88 + gait * (walkHeight * (1 - run) + sprintHeight * run - .88)
    body.position.y = hip + rest * .006
    body.rotation.set(-gait * (.06 + run * .16), swing * .11, sway * .053 + rest * .009)
    head.rotation.set(gait * (.05 + .13 * run) + rest * .028, -.085 * swing + sin(t * 1.39) * .052, -.044 * sway)
    if (eyes) eyes.scale.y = clamp(abs((t + 1.53) % 3.47 - 1.735) * 15, .08, 1)
    if (charm) charm.rotation.set(-.15 - gait * (.18 + .2 * sin(TAU * beat)), 0, .13 + swing * .32 + rest * .06)
    for (const s of sides) {
      const side = s * swing
      parts['arm' + s].rotation.set(-side * (.53 + .34 * run) - .12 - .19 * run * gait,
        0, s * (.135 + .04 * gait + rest * .025))
      parts['elbow' + s].rotation.x = .19 + gait * (.26 + .64 * run) - side * .119

      // Two-link leg IK. A planted foot travels back at constant speed,
      // then rolls off its toe and follows an arc into the next heel strike.
      const leg = parts['leg' + s], shin = parts['shin' + s], foot = parts['foot' + s]
      const p = (phase + (s > 0 ? 0 : .5)) % 1
      const flight = clamp((p - stance) / (1 - stance))
      const stride = p < stance ? (2 * p / stance - 1) : cos(Math.PI * flight)
      const lift = sin(Math.PI * flight)
      const roll = -stride * gait * (.1 + .12 * run) - lift * (.26 + .23 * run) * gait
      const z = stride * reach * gait * 1.73
      const ankle = .108 * cos(roll) + abs(sin(roll)) * (roll > 0 ? .098 : .192)
        + lift * (.061 + run * .029) * (1 + .37 * stride) * gait
      const h = hip - ankle
      const d = clamp(Math.hypot(h, z), .055, .772)
      const a = .366, b = .406
      const thigh = atan2(-z, h) + acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1))
      const knee = -acos(clamp((d * d - a * a - b * b) / (2 * a * b), -1, 1))
      leg.position.y = hip
      leg.rotation.x = thigh
      shin.rotation.x = knee
      foot.rotation.set(roll - thigh - knee, -.07 * s, 0)
    }
  }
  animate(0)
  return {root, animate}
}
