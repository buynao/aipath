import * as THREE from 'three'

// 焊接相关的可复用模型:电烙铁、焊锡丝、焊点几何。
// 约定:电烙铁的局部坐标里,烙铁头尖端在原点,机身沿 +Y 伸出去。

export function buildIron() {
  const g = new THREE.Group()
  const std = (o) => new THREE.MeshStandardMaterial(o)
  const lathe = (pts, mat, seg = 40) => {
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), mat)
    m.castShadow = true
    m.receiveShadow = true
    return m
  }
  // 烙铁头:最前端 3 mm 是挂了锡的亮银色,后面是镀铁层
  const tinned = std({ color: 0xe4e6e8, metalness: 1, roughness: 0.08 })
  const tipMat = std({ color: 0x8d9094, metalness: 1, roughness: 0.34, emissive: 0xff5a1f, emissiveIntensity: 0 })
  const barrelMat = std({ color: 0xc4c7cb, metalness: 1, roughness: 0.26, emissive: 0xff4a10, emissiveIntensity: 0 })
  const tipEnd = lathe([[0, 0], [0.16, 0.02], [0.42, 1.2], [0.62, 3.2]], tinned)
  const tip = lathe([[0.62, 3.2], [1.15, 7.5], [1.55, 9], [1.55, 16], [1.2, 16]], tipMat)
  const barrel = lathe([[1.2, 16], [2.1, 16], [2.1, 17.5], [2.25, 18], [2.25, 52], [2.6, 52.5]], barrelMat)
  // 锁紧螺母(滚花用深色表示)
  const nut = lathe([[2.6, 52.5], [4.2, 52.5], [4.4, 53.5], [4.4, 60], [4.0, 61], [3.2, 61]], std({ color: 0x2a2b2e, metalness: 0.7, roughness: 0.45 }))
  // 握把:前挡 → 防滑橡胶 → 塑料机身 → 尾部护套
  const rubber = std({ color: 0x141416, roughness: 0.9 })
  const body = std({ color: 0x1f5fbf, roughness: 0.42 })
  const flange = lathe([[3.2, 61], [7.4, 61.5], [8.2, 63.5], [8.2, 65.5], [7.2, 67]], body)
  const grip = lathe([[7.2, 67], [7.0, 72], [6.4, 84], [6.2, 98], [6.6, 110], [7.0, 114]], rubber)
  // 握把上的防滑环
  for (let i = 0; i < 7; i++) {
    const y = 72 + i * 5.6
    const r = 7.0 - (i / 6) * 0.7 + 0.25
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r - 0.1, 0.45, 8, 36), rubber)
    ring.rotation.x = Math.PI / 2
    ring.position.y = y
    g.add(ring)
  }
  const shell = lathe([[7.0, 114], [7.6, 116], [7.6, 150], [6.6, 162], [4.6, 168], [3.2, 170]], body)
  const boot = lathe([[3.2, 170], [3.2, 174], [2.4, 186], [2.0, 190], [0, 190]], rubber)
  g.add(tipEnd, tip, barrel, nut, flange, grip, shell, boot)
  // 电源线:从尾部垂下去的一段
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 188, 0), new THREE.Vector3(0, 215, 0), new THREE.Vector3(6, 245, 4), new THREE.Vector3(22, 270, 10), new THREE.Vector3(50, 290, 14),
  ])
  const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 1.9, 10), rubber)
  cable.castShadow = true
  g.add(cable)
  g.userData.cable = cable
  // 温度 → 烙铁头微微发红(真实的 350°C 肉眼看不出发光,这里是教学示意)
  g.userData.setHeat = (celsius) => {
    const k = THREE.MathUtils.clamp((celsius - 200) / 280, 0, 1)
    tipMat.emissiveIntensity = k * 0.16
    barrelMat.emissiveIntensity = k * 0.05
  }
  return g
}

// 让一个「沿 +Y 伸出」的物体指向任意方向
export function aim(obj, dir) {
  obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize())
}

// 焊锡丝:一根细细的银色线
export function buildWire(length = 60, radius = 0.4) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xd6d8da, metalness: 1, roughness: 0.3 })
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 12), mat)
  m.geometry.translate(0, length / 2, 0)
  m.castShadow = true
  return m
}

export const PAD_R = 1.25
export const PIN_R = 0.36

// 焊点的轮廓:s = 锡量(1 为刚好),cold = 0..1(没熔透 → 球状),gap = 锡没有爬上引脚
// 返回从焊盘外沿到引脚的一串 [半径, 高度],以及焊点内壁半径
export function jointProfile({ s = 1, cold = 0, gap = 0 } = {}) {
  const rin = PIN_R + gap * 0.3
  const N = 18
  const p = THREE.MathUtils.clamp(2.6 - 1.2 * s, 0.45, 2.0)
  const R0 = PAD_R * THREE.MathUtils.clamp(0.42 + 0.62 * s, 0, s > 1.4 ? 1.08 : 1.0)
  const H = Math.min(2.3, 0.35 + 1.0 * s) * (1 - gap * 0.35)
  const rb = 0.5 + 0.45 * Math.sqrt(s)       // 冷焊:一个球坐在上面
  const cy = rb * 0.72
  const Hc = cy + rb * 0.96
  const pts = []
  for (let i = 0; i <= N; i++) {
    const k = i / N
    const good = rin + (R0 - rin) * Math.pow(1 - k, p)
    const h = k * Hc
    const ball = Math.max(rin, Math.sqrt(Math.max(0, rb * rb - (h - cy) * (h - cy))))
    const r = good + (ball - good) * cold
    pts.push([Math.max(rin, r), k * (H + (Hc - H) * cold)])
  }
  return { pts, rin, H: H + (Hc - H) * cold }
}

export function jointGeometry(params, { seg = 28, phiStart = 0, phiLength = Math.PI * 2 } = {}) {
  const { pts, rin } = jointProfile(params)
  const v = pts.map(([r, y]) => new THREE.Vector2(r, y))
  v.push(new THREE.Vector2(rin, 0.0))
  v.unshift(new THREE.Vector2(rin, 0))
  return new THREE.LatheGeometry(v, seg, phiStart, phiLength)
}

// 剖面盖板:把轮廓画成一个平面(左右对称),放在切面上
export function jointCapGeometry(params) {
  const { pts, rin } = jointProfile(params)
  const half = (sign) => {
    const s = new THREE.Shape()
    s.moveTo(sign * rin, 0)
    pts.forEach(([r, y]) => s.lineTo(sign * r, y))
    s.lineTo(sign * rin, pts[pts.length - 1][1])
    s.closePath()
    return s
  }
  return new THREE.ShapeGeometry([half(1), half(-1)])
}

export function solderMaterial() {
  return new THREE.MeshStandardMaterial({ color: 0xd2d5d8, metalness: 1, roughness: 0.14, side: THREE.DoubleSide })
}
// 根据焊点状态调材质:熔化时镜面亮,冷焊发灰发乌,过热发黄发暗
export function tuneSolder(mat, { cold = 0, burnt = 0, molten = false } = {}) {
  const base = new THREE.Color(0xd2d5d8)
  base.lerp(new THREE.Color(0x8f9092), cold * 0.8)
  base.lerp(new THREE.Color(0x7d6f55), burnt * 0.75)
  mat.color.copy(base)
  mat.roughness = molten ? 0.04 : 0.14 + cold * 0.5 + burnt * 0.4
  mat.metalness = 1 - cold * 0.35 - burnt * 0.3
}
