import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { makeMarkTexture } from './textures.js'
import { glowTexture } from './fx.js'

// 元器件 3D 模型库。每个 builder 返回一个 Group:原点在封装中心,y=0 贴着板面,单位毫米。
// 局部坐标的 x / z 对应设计数据(design.js)里的 x / y。

export function makeMats() {
  const std = (o) => new THREE.MeshStandardMaterial(o)
  return {
    epoxy: std({ color: 0x18181a, roughness: 0.52, metalness: 0.05 }),
    plastic: std({ color: 0x111112, roughness: 0.62, metalness: 0.0 }),
    tin: std({ color: 0xd4d6d8, roughness: 0.28, metalness: 1 }),
    steel: std({ color: 0xc9ccd0, roughness: 0.2, metalness: 1 }),
    alu: std({ color: 0xd8dade, roughness: 0.34, metalness: 1 }),
    gold: std({ color: 0xe0ab45, roughness: 0.24, metalness: 1 }),
    copper: std({ color: 0xc87a3c, roughness: 0.3, metalness: 1 }),
    solder: std({ color: 0xcfd2d6, roughness: 0.16, metalness: 1 }),
    ceramicTan: std({ color: 0xb48a5c, roughness: 0.62, metalness: 0.0 }),
    ceramicWhite: std({ color: 0xe6e3da, roughness: 0.7, metalness: 0.0 }),
    resTop: std({ color: 0x121214, roughness: 0.45, metalness: 0.05 }),
    rubber: std({ color: 0x0d0d0e, roughness: 0.85, metalness: 0.0 }),
  }
}

const mesh = (geo, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat)
  m.position.set(x, y, z)
  m.castShadow = true
  m.receiveShadow = true
  return m
}
const rbox = (w, h, d, r = 0.12, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01))

// 一批小方块(引脚)合成一个 InstancedMesh,省 draw call
function boxes(list, mat) {
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, list.length)
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  list.forEach((b, i) => {
    m.compose(new THREE.Vector3(...b.p), q, new THREE.Vector3(...b.s))
    im.setMatrixAt(i, m)
  })
  im.castShadow = true
  im.receiveShadow = true
  return im
}

// 鸥翼形引脚:肩 → 垂直段 → 脚掌。pins: [{x, z, dx, dz}],(x,z) 是引脚离开塑封体的位置
function gullLeads(pins, mat, { w = 0.35, shoulderY = 0.62, reach = 0.95, th = 0.13 } = {}) {
  const list = []
  pins.forEach(({ x, z, dx, dz }) => {
    const along = (len) => (dx ? [len, th, w] : [w, th, len])
    const knee = 0.36
    list.push({ p: [x + dx * knee / 2, shoulderY, z + dz * knee / 2], s: along(knee + th) })
    list.push({ p: [x + dx * knee, shoulderY / 2 + th / 4, z + dz * knee], s: dx ? [th, shoulderY + th / 2, w] : [w, shoulderY + th / 2, th] })
    const foot = reach - knee
    list.push({ p: [x + dx * (knee + foot / 2), th / 2, z + dz * (knee + foot / 2)], s: along(foot + th) })
  })
  return boxes(list, mat)
}

function markPlane(w, d, y, lines, opts) {
  const t = makeMarkTexture(lines, opts)
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2 }),
  )
  m.rotation.x = -Math.PI / 2
  m.position.y = y
  return m
}

const range = (n) => Array.from({ length: n }, (_, i) => i)

export function qfp32(M, p = {}) {
  const g = new THREE.Group()
  g.add(mesh(rbox(7, 1.2, 7, 0.18), M.epoxy, 0, 0.72, 0))
  const pins = []
  range(8).forEach((i) => {
    const t = (i - 3.5) * 0.8
    pins.push({ x: t, z: -3.5, dx: 0, dz: -1 }, { x: t, z: 3.5, dx: 0, dz: 1 }, { x: -3.5, z: t, dx: -1, dz: 0 }, { x: 3.5, z: t, dx: 1, dz: 0 })
  })
  g.add(gullLeads(pins, M.tin, { w: 0.36 }))
  g.add(markPlane(6.4, 6.4, 1.325, p.mark || ['MCU'], { dot: 'tl', size: 0.17 }))
  return g
}

export function soic16(M, p = {}) {
  const g = new THREE.Group()
  g.add(mesh(rbox(10, 1.5, 3.9, 0.16), M.epoxy, 0, 0.87, 0))
  const pins = []
  range(8).forEach((i) => {
    const t = (i - 3.5) * 1.27
    pins.push({ x: t, z: -1.95, dx: 0, dz: -1 }, { x: t, z: 1.95, dx: 0, dz: 1 })
  })
  g.add(gullLeads(pins, M.tin, { w: 0.42, shoulderY: 0.75, reach: 1.35 }))
  g.add(markPlane(9.4, 3.5, 1.625, p.mark || ['IC'], { w: 512, h: 190, dot: 'bl', size: 0.3 }))
  return g
}

export function sot223(M, p = {}) {
  const g = new THREE.Group()
  g.add(mesh(rbox(6.5, 1.6, 3.5, 0.16), M.epoxy, 0, 0.86, 0))
  const pins = [-2.3, 0, 2.3].map((x) => ({ x, z: 1.75, dx: 0, dz: 1 }))
  g.add(gullLeads(pins, M.tin, { w: 0.72, shoulderY: 0.7, reach: 1.95 }))
  g.add(gullLeads([{ x: 0, z: -1.75, dx: 0, dz: -1 }], M.tin, { w: 3.0, shoulderY: 0.7, reach: 1.95 }))
  g.add(markPlane(6.0, 3.1, 1.665, p.mark || ['REG'], { w: 384, h: 200, dot: false, size: 0.3 }))
  return g
}

// 0805 贴片件的公共骨架:陶瓷体 + 两端的金属端帽
function chipBody(M, bodyMat, h, capMat = M.tin) {
  const g = new THREE.Group()
  g.add(mesh(rbox(1.36, h, 1.22, 0.05), bodyMat, 0, h / 2 + 0.02, 0))
  ;[-1, 1].forEach((s) => g.add(mesh(rbox(0.42, h + 0.04, 1.27, 0.06), capMat, s * 0.8, h / 2 + 0.02, 0)))
  // 两端的焊锡爬坡
  ;[-1, 1].forEach((s) => {
    const f = mesh(rbox(0.5, 0.2, 1.3, 0.09), M.solder, s * 1.08, 0.08, 0)
    f.rotation.z = s * -0.5
    g.add(f)
  })
  return g
}

export function res(M, p = {}) {
  const g = chipBody(M, M.ceramicWhite, 0.5)
  g.add(mesh(new THREE.BoxGeometry(1.2, 0.04, 1.2), M.resTop, 0, 0.54, 0))
  g.add(markPlane(1.15, 1.0, 0.565, p.mark || '103', { w: 128, h: 110, dot: false, color: '#e8e8e2', size: 0.52 }))
  return g
}

export function cap(M) {
  return chipBody(M, M.ceramicTan, 0.85)
}

// 给任意发光体配一套「灯光 + 光晕」,返回 set(level 0..1)
export function makeGlow(group, color, { y = 0.8, size = 9, light = 26 } = {}) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(), color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
  }))
  sprite.scale.setScalar(size)
  sprite.position.y = y
  sprite.renderOrder = 10
  const pl = new THREE.PointLight(color, 0, 26, 2)
  pl.position.y = y + 1.2
  group.add(sprite, pl)
  return (level) => {
    sprite.material.opacity = Math.min(1, level) * 0.95
    sprite.scale.setScalar(size * (0.55 + 0.45 * Math.min(1, level)))
    pl.intensity = level * light
  }
}

export function led(M, p = {}) {
  const color = new THREE.Color(p.color ?? 0x35e06a)
  const g = chipBody(M, M.ceramicWhite, 0.32, M.gold)
  const lensMat = new THREE.MeshStandardMaterial({
    color: color.clone().lerp(new THREE.Color(0xffffff), 0.72), roughness: 0.25, metalness: 0,
    transparent: true, opacity: 0.86, emissive: color, emissiveIntensity: 0,
  })
  g.add(mesh(rbox(1.3, 0.5, 1.1, 0.2, 4), lensMat, 0, 0.56, 0))
  const glow = makeGlow(g, color, { y: 0.9 })
  g.userData.setLevel = (level) => {
    lensMat.emissiveIntensity = level * 3.2
    glow(level)
  }
  return g
}

export function diode(M) {
  const g = new THREE.Group()
  g.add(mesh(rbox(4.3, 2.2, 2.6, 0.15), M.epoxy, 0, 1.2, 0))
  const band = mesh(new THREE.BoxGeometry(0.55, 2.22, 2.62), new THREE.MeshStandardMaterial({ color: 0xbfc0c0, roughness: 0.7 }), 1.45, 1.2, 0)
  g.add(band)
  ;[-1, 1].forEach((s) => {
    g.add(mesh(new THREE.BoxGeometry(0.9, 0.16, 1.5), M.tin, s * 2.35, 0.08, 0))
    g.add(mesh(new THREE.BoxGeometry(0.16, 1.1, 1.5), M.tin, s * 2.2, 0.6, 0))
  })
  return g
}

export function ecap(M, p = {}) {
  const g = new THREE.Group()
  // 黑色塑料底座(切掉两个角的那种,这里用圆角方块近似)
  g.add(mesh(rbox(5.3, 0.7, 5.3, 0.2), M.plastic, 0, 0.4, 0))
  const can = mesh(new THREE.CylinderGeometry(2.5, 2.5, 5.2, 48), M.alu, 0, 3.3, 0)
  g.add(can)
  const lid = mesh(new THREE.CylinderGeometry(2.38, 2.5, 0.16, 48), M.alu, 0, 5.98, 0)
  g.add(lid)
  // 顶部打标:半月形黑块标负极
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')
  ctx.translate(128, 128)
  ctx.beginPath()
  ctx.arc(0, 0, 120, 0, Math.PI * 2)
  ctx.clip()
  ctx.fillStyle = '#17181a'
  ctx.fillRect(28, -128, 100, 256)
  ctx.fillStyle = '#17181a'
  ctx.font = '700 58px Arial'
  ctx.textAlign = 'center'
  ctx.fillText(p.mark || '100', -40, -8)
  ctx.font = '700 44px Arial'
  ctx.fillText('16V', -40, 48)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  const top = new THREE.Mesh(
    new THREE.CircleGeometry(2.36, 48),
    new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -2 }),
  )
  top.rotation.x = -Math.PI / 2
  top.position.y = 6.065
  g.add(top)
  ;[-1, 1].forEach((s) => g.add(mesh(new THREE.BoxGeometry(1.5, 0.14, 0.9), M.tin, s * 2.75, 0.07, 0)))
  return g
}

export function xtal(M, p = {}) {
  const g = new THREE.Group()
  g.add(mesh(rbox(5, 0.35, 3.2, 0.1), M.ceramicTan, 0, 0.2, 0))
  g.add(mesh(rbox(4.6, 0.75, 2.8, 0.28, 4), M.steel, 0, 0.72, 0))
  g.add(markPlane(4.0, 2.0, 1.1, p.mark || '16.000', { w: 256, h: 128, dot: false, color: '#4b4f55', size: 0.36 }))
  return g
}

export function button(M) {
  const g = new THREE.Group()
  g.add(mesh(rbox(6, 3.1, 6, 0.2), M.plastic, 0, 1.6, 0))
  g.add(mesh(rbox(6.1, 0.3, 6.1, 0.1), M.steel, 0, 3.3, 0))
  ;[[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => {
    g.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 16), M.plastic, a * 2.25, 3.5, b * 2.25))
  })
  const cap = mesh(new THREE.CylinderGeometry(1.7, 1.75, 1.5, 32), M.plastic, 0, 4.15, 0)
  g.add(cap)
  const pins = [[-3, -2.25, -1], [3, -2.25, 1], [-3, 2.25, -1], [3, 2.25, 1]].map(([x, z, dx]) => ({ x, z, dx, dz: 0 }))
  g.add(gullLeads(pins, M.tin, { w: 0.7, shoulderY: 0.9, reach: 1.6, th: 0.2 }))
  g.userData.setPressed = (v) => { cap.position.y = 4.15 - 0.45 * v }
  g.userData.cap = cap
  return g
}

export function usbc(M) {
  const g = new THREE.Group()
  // 金属外壳:跑道形截面的管子,开口朝 -x
  const W = 8.94, Hh = 3.2, wall = 0.28, D = 7.4
  const stadium = (w, h) => {
    const r = h / 2
    const s = new THREE.Shape()
    s.moveTo(-w / 2 + r, -r)
    s.lineTo(w / 2 - r, -r)
    s.absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2, false)
    s.lineTo(-w / 2 + r, r)
    s.absarc(-w / 2 + r, 0, r, Math.PI / 2, Math.PI * 1.5, false)
    return s
  }
  const outer = stadium(W, Hh)
  outer.holes.push(stadium(W - wall * 2, Hh - wall * 2))
  const shellGeo = new THREE.ExtrudeGeometry(outer, { depth: D, bevelEnabled: false, curveSegments: 16 })
  shellGeo.rotateY(Math.PI / 2) // 挤出方向 z → x,截面的宽度方向落在 z 上
  const shell = mesh(shellGeo, M.steel, -D / 2 - 0.9, Hh / 2 + 0.05, 0)
  g.add(shell)
  // 后盖 + 舌片
  g.add(mesh(new THREE.BoxGeometry(0.4, Hh - 0.3, W - 1.2), M.plastic, 2.4, Hh / 2 + 0.05, 0))
  g.add(mesh(rbox(5.6, 0.7, 6.6, 0.12), M.plastic, -0.6, Hh / 2 + 0.05, 0))
  ;[-1, 1].forEach((s) => {
    g.add(mesh(new THREE.BoxGeometry(4.4, 0.03, 0.22 * 12), M.gold, -1.0, Hh / 2 + 0.05 + s * 0.37, 0))
  })
  // 尾部的贴片引脚
  const tails = range(8).map((i) => ({ p: [3.3, 0.07, (i - 3.5) * 0.9], s: [1.5, 0.12, 0.3] }))
  g.add(boxes(tails, M.tin))
  return g
}

export function header(M, p = {}) {
  const n = p.n || 8
  const g = new THREE.Group()
  const blocks = []
  const pins = []
  range(n).forEach((i) => {
    const x = (i - (n - 1) / 2) * 2.54
    blocks.push(x)
    pins.push({ p: [x, 2.15, 0], s: [0.64, 13.1, 0.64] })
  })
  const blockGeo = rbox(2.46, 2.5, 2.46, 0.3, 2)
  const im = new THREE.InstancedMesh(blockGeo, M.plastic, n)
  const m = new THREE.Matrix4()
  blocks.forEach((x, i) => im.setMatrixAt(i, m.makeTranslation(x, 1.25, 0)))
  im.castShadow = true
  im.receiveShadow = true
  g.add(im, boxes(pins, M.gold))
  return g
}

export const BUILDERS = { qfp32, soic16, sot223, res, cap, led, diode, ecap, xtal, button, usbc, header }
export { mesh, rbox, boxes, gullLeads, markPlane }

// ============ 以下是「封装陈列」一课用到的额外器件 ============

// 任意尺寸的贴片阻容:L×W×H(毫米)
export function chipN(M, L, W, H, { mark, body = M.ceramicWhite } = {}) {
  const g = new THREE.Group()
  const capL = Math.max(0.2, L * 0.2)
  g.add(mesh(rbox(L - capL * 1.2, H, W * 0.97, 0.04), body, 0, H / 2, 0))
  ;[-1, 1].forEach((s) => g.add(mesh(rbox(capL, H + 0.03, W, 0.05), M.tin, s * (L / 2 - capL / 2), H / 2, 0)))
  if (mark) {
    g.add(mesh(new THREE.BoxGeometry(L - capL * 2.1, 0.03, W * 0.94), M.resTop, 0, H + 0.01, 0))
    g.add(markPlane(L - capL * 2.2, W * 0.8, H + 0.03, mark, { w: 128, h: 96, dot: false, color: '#e8e8e2', size: 0.56 }))
  }
  return g
}

export function sot23(M) {
  const g = new THREE.Group()
  g.add(mesh(rbox(2.9, 1.0, 1.3, 0.1), M.epoxy, 0, 0.6, 0))
  g.add(gullLeads([{ x: -0.95, z: 0.65, dx: 0, dz: 1 }, { x: 0.95, z: 0.65, dx: 0, dz: 1 }, { x: 0, z: -0.65, dx: 0, dz: -1 }], M.tin, { w: 0.4, shoulderY: 0.5, reach: 0.6, th: 0.12 }))
  return g
}

export function soic8(M, p = {}) {
  const g = new THREE.Group()
  g.add(mesh(rbox(4.9, 1.5, 3.9, 0.16), M.epoxy, 0, 0.87, 0))
  const pins = []
  range(4).forEach((i) => {
    const t = (i - 1.5) * 1.27
    pins.push({ x: t, z: -1.95, dx: 0, dz: -1 }, { x: t, z: 1.95, dx: 0, dz: 1 })
  })
  g.add(gullLeads(pins, M.tin, { w: 0.42, shoulderY: 0.75, reach: 1.05 }))
  g.add(markPlane(4.5, 3.5, 1.625, p.mark || ['NE555'], { w: 256, h: 200, dot: 'bl', size: 0.26 }))
  return g
}

export function qfn(M, p = {}) {
  const g = new THREE.Group()
  g.add(mesh(rbox(5, 0.85, 5, 0.08), M.epoxy, 0, 0.445, 0))
  const pads = []
  range(8).forEach((i) => {
    const t = (i - 3.5) * 0.5
    pads.push({ p: [t, 0.12, -2.49], s: [0.25, 0.22, 0.06] }, { p: [t, 0.12, 2.49], s: [0.25, 0.22, 0.06] })
    pads.push({ p: [-2.49, 0.12, t], s: [0.06, 0.22, 0.25] }, { p: [2.49, 0.12, t], s: [0.06, 0.22, 0.25] })
  })
  g.add(boxes(pads, M.tin))
  g.add(markPlane(4.6, 4.6, 0.88, p.mark || ['ESP32', 'QFN'], { dot: 'tl', size: 0.2 }))
  return g
}

// 双列直插:引脚朝下,自己能站住
export function dip8(M, p = {}) {
  const g = new THREE.Group()
  const bodyY = 3.8
  g.add(mesh(rbox(9.3, 3.3, 6.35, 0.2), M.epoxy, 0, bodyY + 1.65, 0))
  const list = []
  range(4).forEach((i) => {
    const x = (i - 1.5) * 2.54
    ;[-1, 1].forEach((s) => {
      list.push({ p: [x, bodyY + 1.4, s * 3.5], s: [1.4, 0.25, 0.7] })      // 肩
      list.push({ p: [x, bodyY + 0.3, s * 3.81], s: [1.4, 2.4, 0.25] })     // 宽的上半截
      list.push({ p: [x, 1.6, s * 3.81], s: [0.5, 3.2, 0.25] })             // 细的下半截
    })
  })
  g.add(boxes(list, M.tin))
  g.add(markPlane(8.6, 5.6, bodyY + 3.31, p.mark || ['NE555P', 'DIP-8'], { w: 320, h: 208, dot: 'bl', size: 0.24 }))
  return g
}

const COLOR_HEX = { 黑: 0x1a1a1a, 棕: 0x7a4a21, 红: 0xd0281c, 橙: 0xf08a1c, 黄: 0xf2d51f, 绿: 0x2f9e44, 蓝: 0x2b6fd6, 紫: 0x8b45c9, 金: 0xc9a227 }
// 直插色环电阻,平躺,引脚是直的(刚从编带上剪下来的样子)
export function axialResistor(M, bands = ['棕', '黑', '红', '金']) {
  const g = new THREE.Group()
  const R = 1.15
  const prof = []
  const L = 6.4
  for (let i = 0; i <= 24; i++) {
    const k = i / 24
    const x = (k - 0.5) * L
    const edge = Math.min(k, 1 - k) * L           // 离端面的距离
    const r = edge < 0.35 ? R * Math.sqrt(Math.max(0.05, edge / 0.35)) : edge < 1.5 ? R : edge < 2.0 ? R - 0.18 * ((edge - 1.5) / 0.5) : R - 0.18
    prof.push(new THREE.Vector2(r, x))
  }
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xd8bf8a, roughness: 0.45 })
  const body = mesh(new THREE.LatheGeometry(prof, 32), bodyMat)
  body.rotation.z = Math.PI / 2
  g.add(body)
  ;[-1.9, -0.85, 0.2, 1.9].forEach((x, i) => {
    const edge = L / 2 - Math.abs(x)
    const r = (edge < 1.5 ? R : R - 0.18) + 0.015
    const b = mesh(new THREE.CylinderGeometry(r, r, 0.52, 32), new THREE.MeshStandardMaterial({ color: COLOR_HEX[bands[i]], roughness: 0.4, metalness: bands[i] === '金' ? 0.8 : 0 }))
    b.rotation.z = Math.PI / 2
    b.position.x = x
    g.add(b)
  })
  const lead = mesh(new THREE.CylinderGeometry(0.28, 0.28, 30, 12), M.tin)
  lead.rotation.z = Math.PI / 2
  g.add(lead)
  g.position.y = R
  const wrap = new THREE.Group()
  wrap.add(g)
  return wrap
}

// 5mm 直插 LED,平躺,长脚是正极
export function led5mm(M, color = 0xff3b30) {
  const g = new THREE.Group()
  const lens = new THREE.MeshPhysicalMaterial({ color, roughness: 0.08, transparent: true, opacity: 0.78, emissive: color, emissiveIntensity: 0.25, clearcoat: 1 })
  const pts = []
  for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI / 2; pts.push(new THREE.Vector2(2.5 * Math.cos(a), 6.2 + 2.5 * Math.sin(a))) }
  const dome = mesh(new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(2.9, 0), new THREE.Vector2(2.9, 1), new THREE.Vector2(2.5, 1), ...pts], 36), lens)
  g.add(dome)
  // 里面的两片金属(大的是负极)
  g.add(mesh(new THREE.BoxGeometry(1.6, 2.6, 0.3), M.tin, -0.75, 3.6, 0))
  g.add(mesh(new THREE.BoxGeometry(0.7, 2.2, 0.3), M.tin, 0.95, 3.4, 0))
  g.add(mesh(new THREE.BoxGeometry(0.5, 16, 0.5), M.tin, -1.27, -8, 0))   // 短脚 = 负极
  g.add(mesh(new THREE.BoxGeometry(0.5, 19, 0.5), M.tin, 1.27, -9.5, 0))  // 长脚 = 正极
  g.rotation.z = -Math.PI / 2 // 躺下:头朝 +x
  g.position.y = 2.9
  const wrap = new THREE.Group()
  wrap.add(g)
  return wrap
}

// 直插电解电容,平躺
export function radialCap(M) {
  const g = new THREE.Group()
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#16233f'
  ctx.fillRect(0, 0, 512, 256)
  ctx.fillStyle = '#c9ccd0'
  ctx.fillRect(40, 0, 70, 256)
  ctx.fillStyle = '#16233f'
  ctx.font = '700 44px Arial'
  ;[40, 110, 180].forEach((y) => ctx.fillText('−', 62, y + 20))
  ctx.fillStyle = '#e9e9e4'
  ctx.font = '700 38px Arial'
  ctx.save()
  ctx.translate(300, 128)
  ctx.rotate(-Math.PI / 2)
  ctx.textAlign = 'center'
  ctx.fillText('470µF', 0, -20)
  ctx.fillText('16V', 0, 30)
  ctx.restore()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  const sleeve = new THREE.MeshStandardMaterial({ map: t, roughness: 0.35 })
  const body = mesh(new THREE.CylinderGeometry(3.15, 3.15, 11, 40, 1, true), sleeve, 0, 5.5, 0)
  g.add(body)
  g.add(mesh(new THREE.CylinderGeometry(3.0, 3.0, 10.9, 40), M.alu, 0, 5.5, 0))
  g.add(mesh(new THREE.CylinderGeometry(3.1, 3.1, 0.3, 40), M.rubber, 0, 0.1, 0))
  g.add(mesh(new THREE.CylinderGeometry(0.28, 0.28, 13, 10), M.tin, -1.25, -6.5, 0))  // 短脚 = 负极
  g.add(mesh(new THREE.CylinderGeometry(0.28, 0.28, 16, 10), M.tin, 1.25, -8, 0))     // 长脚 = 正极
  g.rotation.z = -Math.PI / 2
  g.position.y = 3.2
  const wrap = new THREE.Group()
  wrap.add(g)
  return wrap
}

// 一元硬币(直径 25 mm),当比例尺
export function coin(M) {
  const g = new THREE.Group()
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#c6c9cc'
  ctx.fillRect(0, 0, 256, 256)
  ctx.strokeStyle = '#9a9da1'
  ctx.lineWidth = 6
  ctx.beginPath(); ctx.arc(128, 128, 112, 0, Math.PI * 2); ctx.stroke()
  ctx.fillStyle = '#8f9296'
  ctx.font = '700 150px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('1', 100, 132)
  ctx.font = '700 44px "PingFang SC", sans-serif'
  ctx.fillText('元', 176, 150)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  const face = new THREE.MeshStandardMaterial({ map: t, metalness: 0.9, roughness: 0.36 })
  g.add(mesh(new THREE.CylinderGeometry(12.5, 12.5, 1.85, 64), [M.steel, face, M.steel], 0, 0.925, 0))
  return g
}
