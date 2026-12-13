import * as THREE from 'three'
import { createStage, damp } from '../stage.js'
import { makeMats } from '../parts.js'
import { glowSprite, createTags } from '../fx.js'

// 「走线 / 焊盘 / 过孔」剖面:把一小块板子沿着走线从中间切开,看电怎么从正面钻到背面。
// 为了看得清,铜箔和阻焊的厚度被放大了约 3 倍,其余尺寸接近真实。
export function createViaScene(container) {
  const stage = createStage(container, {
    pos: [-5, 12.5, 23], target: [-1, -0.4, -2], floorY: -5.2, minDist: 8, maxDist: 60, fov: 30, maxPolar: Math.PI * 0.9,
  })
  stage.key.position.set(10, 30, 26)
  stage.key.shadow.camera.left = stage.key.shadow.camera.bottom = -24
  stage.key.shadow.camera.right = stage.key.shadow.camera.top = 24
  stage.key.shadow.camera.updateProjectionMatrix()
  const M = makeMats()
  const g = new THREE.Group()
  stage.scene.add(g)

  const T = 1.6        // 板厚
  const CU = 0.12      // 铜厚(放大)
  const MK = 0.06      // 阻焊厚(放大)
  const X0 = -15, X1 = 13, Z0 = -9
  const VIA = { x: -2, hole: 0.32, ring: 0.78 }
  const TH = { x: 7, hole: 0.52, ring: 1.05 }
  const PAD = { x: -10.5, w: 2.2, d: 0.9, win: 2.75 }
  const TW = 0.32      // 走线半宽(另一半被切掉了)

  const shadow = (m) => { m.castShadow = true; m.receiveShadow = true; return m }
  // 俯视轮廓:矩形,前缘(z=0)上有半圆缺口。挤出方向是厚度
  function slabShape(notches, x0 = X0, x1 = X1) {
    const s = new THREE.Shape()
    s.moveTo(x0, Z0)
    s.lineTo(x1, Z0)
    s.lineTo(x1, 0)
    ;[...notches].sort((a, b) => b.x - a.x).forEach((n) => {
      s.lineTo(n.x + n.r, 0)
      s.absarc(n.x, 0, n.r, 0, Math.PI, true)
    })
    s.lineTo(x0, 0)
    s.closePath()
    return s
  }
  function slab(shape, thick, mat, yTop) {
    const geo = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 20 })
    geo.rotateX(Math.PI / 2) // 形状的 y → 世界 z,挤出 → 向下
    const m = shadow(new THREE.Mesh(geo, mat))
    m.position.y = yTop
    return m
  }
  const halfRing = (inner, outer, thick, mat, x, yTop) => {
    const s = new THREE.Shape()
    s.absarc(0, 0, outer, Math.PI, 0, true)
    s.lineTo(inner, 0)
    s.absarc(0, 0, inner, 0, Math.PI, false)
    s.closePath()
    // 上面的半环在 +y 半边,旋转后会落到 +z;我们要它在 -z(板子里面),所以翻一下
    const geo = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 20 })
    geo.rotateX(-Math.PI / 2)
    const m = shadow(new THREE.Mesh(geo, mat))
    m.position.set(x, yTop - thick, 0)
    return m
  }
  const box = (w, h, d, mat, x, y, z) => {
    const m = shadow(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat))
    m.position.set(x, y, z)
    return m
  }

  // —— 基材 ——
  const fr4 = new THREE.MeshStandardMaterial({ color: 0xb9a868, roughness: 0.75, transparent: true, opacity: 1 })
  g.add(slab(slabShape([{ x: VIA.x, r: VIA.hole + 0.04 }, { x: TH.x, r: TH.hole + 0.04 }]), T, fr4, 0))

  // —— 铜 ——
  const cu = M.copper
  const gold = M.gold
  const yT = CU / 2            // 顶层铜中心
  const yB = -T - CU / 2       // 底层铜中心
  // 贴片焊盘 + 顶层走线(到过孔)
  g.add(box(PAD.w, CU, PAD.d, gold, PAD.x, yT, -PAD.d / 2))
  g.add(box(VIA.x - VIA.ring - (PAD.x + PAD.w / 2) + 0.1, CU, TW, cu, (VIA.x - VIA.ring + PAD.x + PAD.w / 2) / 2, yT, -TW / 2))
  // 过孔:上下焊环 + 孔壁镀铜
  g.add(halfRing(VIA.hole, VIA.ring, CU, cu, VIA.x, CU))
  g.add(halfRing(VIA.hole, VIA.ring, CU, cu, VIA.x, -T))
  const barrel = (r, mat, x, y0, y1) => {
    const geo = new THREE.CylinderGeometry(r, r, y1 - y0, 28, 1, true, Math.PI / 2, Math.PI)
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, (y0 + y1) / 2, 0)
    m.receiveShadow = true
    return m
  }
  const cuIn = cu.clone()
  cuIn.side = THREE.DoubleSide
  const goldIn = gold.clone()
  goldIn.side = THREE.DoubleSide
  g.add(barrel(VIA.hole + 0.03, cuIn, VIA.x, -T - CU, CU))
  // 底层走线:过孔 → 通孔焊盘
  g.add(box(TH.x - TH.ring - (VIA.x + VIA.ring) + 0.1, CU, TW, cu, (TH.x - TH.ring + VIA.x + VIA.ring) / 2, yB, -TW / 2))
  // 通孔焊盘:上下焊环(镀金)+ 孔壁
  g.add(halfRing(TH.hole, TH.ring, CU, gold, TH.x, CU))
  g.add(halfRing(TH.hole, TH.ring, CU, gold, TH.x, -T))
  g.add(barrel(TH.hole + 0.03, goldIn, TH.x, -T - CU, CU))
  // 一条横着穿过的顶层走线——就是它挡了路
  g.add(box(0.64, CU, -Z0, cu, 2.6, yT, Z0 / 2))
  // 远处再来两条平行线,增加一点「真板子」的感觉
  g.add(box(X1 - 4.2, CU, 0.34, cu, (X1 + 4.2) / 2 + 0, yT, -6.2))
  g.add(box(18, CU, 0.34, cu, -6, yT, -4.6))
  g.add(box(18, CU, 0.34, cu, -6, yT, -5.5))
  // 底层大面积铺铜(地),给底层走线留出一条隔离带
  g.add(slab(slabShape([], X0, X1).setFromPoints([
    new THREE.Vector2(X0, Z0), new THREE.Vector2(X1, Z0), new THREE.Vector2(X1, -1.3), new THREE.Vector2(X0, -1.3),
  ]), CU, cu, -T))

  // —— 阻焊(半透明绿漆,焊盘处开窗) ——
  const maskMat = new THREE.MeshPhysicalMaterial({ color: 0x0a5a2c, roughness: 0.25, transparent: true, opacity: 0.86, clearcoat: 0.6 })
  const maskTop = new THREE.Shape()
  maskTop.moveTo(X0, Z0)
  maskTop.lineTo(X1, Z0)
  maskTop.lineTo(X1, 0)
  maskTop.lineTo(TH.x + TH.ring + 0.12, 0)
  maskTop.absarc(TH.x, 0, TH.ring + 0.12, 0, Math.PI, true)
  maskTop.lineTo(PAD.x + PAD.w / 2 + 0.12, 0)
  maskTop.lineTo(PAD.x + PAD.w / 2 + 0.12, -PAD.win)
  maskTop.lineTo(PAD.x - PAD.w / 2 - 0.12, -PAD.win)
  maskTop.lineTo(PAD.x - PAD.w / 2 - 0.12, 0)
  maskTop.lineTo(X0, 0)
  maskTop.closePath()
  const mt = slab(maskTop, CU + MK, maskMat, CU + MK)
  mt.castShadow = false
  g.add(mt)
  const mb = slab(slabShape([{ x: TH.x, r: TH.ring + 0.12 }]), CU + MK, maskMat, -T)
  mb.castShadow = false
  g.add(mb)

  // —— 贴片电阻:一端踩在贴片焊盘上(整个器件在剖面后方) ——
  const res = new THREE.Group()
  res.add(box(1.5, 0.5, 1.25, M.resTop, 0, 0.27, 0))
  ;[-1, 1].forEach((s) => res.add(box(0.44, 0.56, 1.3, M.tin, s * 0.8, 0.28, 0)))
  res.rotation.y = Math.PI / 2
  res.position.set(PAD.x, CU, -1.25)
  g.add(res)
  g.add(box(PAD.w, CU, 1.0, gold, PAD.x, yT, -2.1))

  // —— 通孔器件的引脚 + 焊锡 ——
  g.add(box(0.64, 7.6, 0.64, M.gold, TH.x, 0.2, 0))
  const fillet = (h, r0, flip) => {
    const pts = []
    for (let i = 0; i <= 10; i++) {
      const k = i / 10
      pts.push(new THREE.Vector2(r0 - (r0 - 0.34) * Math.pow(k, 0.45), h * k))
    }
    const geo = new THREE.LatheGeometry(pts, 24, Math.PI / 2, Math.PI)
    const m = shadow(new THREE.Mesh(geo, M.solder))
    m.material = M.solder.clone()
    m.material.side = THREE.DoubleSide
    if (flip) m.rotation.x = Math.PI
    return m
  }
  const f1 = fillet(1.3, TH.ring - 0.05, true)
  f1.rotation.set(Math.PI, Math.PI, 0)
  f1.position.set(TH.x, -T - CU, 0)
  g.add(f1)
  const f2 = fillet(0.45, TH.ring - 0.2, false)
  f2.position.set(TH.x, CU, 0)
  g.add(f2)
  // 孔里填的锡
  const fill = barrel(TH.hole, M.solder.clone(), TH.x, -T - CU, CU)
  fill.material.side = THREE.DoubleSide
  g.add(fill)

  // —— 电流粒子:焊盘 → 顶层走线 → 过孔 → 底层走线 → 通孔焊盘 → 引脚 ——
  const zf = 0.12
  const PATH = [
    [PAD.x, CU + 0.05, zf], [VIA.x - 0.02, CU + 0.05, zf], [VIA.x - 0.02, -T - CU - 0.05, zf],
    [TH.x - 0.5, -T - CU - 0.05, zf], [TH.x - 0.5, 3.8, zf],
  ].map((p) => new THREE.Vector3(...p))
  const cum = [0]
  for (let i = 1; i < PATH.length; i++) cum.push(cum[i - 1] + PATH[i].distanceTo(PATH[i - 1]))
  const total = cum[cum.length - 1]
  const N = 9
  const dots = Array.from({ length: N }, () => {
    const s = glowSprite(0xffd060, 0.62)
    s.material.depthTest = false
    s.renderOrder = 9
    g.add(s)
    return s
  })
  let flow = true
  let xray = 0
  let xrayTarget = 0
  stage.onFrame((dt, t) => {
    dots.forEach((s, k) => {
      s.visible = flow
      const d = ((k / N) * total + t * 5.2) % total
      let i = 1
      while (i < cum.length - 1 && cum[i] < d) i++
      s.position.lerpVectors(PATH[i - 1], PATH[i], (d - cum[i - 1]) / (cum[i] - cum[i - 1]))
    })
    xray = damp(xray, xrayTarget, 6, dt)
    fr4.opacity = 1 - 0.78 * xray
    fr4.depthWrite = xray < 0.5
    maskMat.opacity = 0.86 - 0.66 * xray
  })

  // —— 标签 ——
  const tags = createTags(stage)
  const V = (x, y, z) => new THREE.Vector3(x, y, z)
  const ANCHOR = {
    pad: V(PAD.x, 1.5, -1), trace: V(-6, 0.9, 0), via: V(VIA.x + 1.5, -0.8, 0.4), bottom: V(2.4, -2.5, 0.4),
    th: V(TH.x + 1.9, 0.9, 0), mask: V(-13, 0.75, -6.5), core: V(11, -0.8, 0.3), block: V(2.6, 0.9, -5.5),
  }
  const VIEW = {
    all: [[-5, 12.5, 23], [-1, -0.4, -2]],
    pad: [[-12.5, 6, 11], [-10, 0.2, -1]],
    trace: [[-7, 5.5, 13], [-6, 0, -1]],
    via: [[-3.4, 2.2, 9.5], [-2, -0.8, 0]],
    bottom: [[2, -6.5, 14], [2.5, -1.4, 0]],
    th: [[9.5, 3.4, 12.5], [7, -0.4, 0]],
    block: [[1, 10, 13], [1.5, 0, -3]],
  }
  function setLabels(list, active) {
    tags.set(list.map(({ id, text }) => ({ id, text, at: ANCHOR[id], on: id === active })))
  }
  return {
    stage,
    setLabels,
    view(id) { const v = VIEW[id] || VIEW.all; stage.flyTo(v[0], v[1], 1.0) },
    setFlow(v) { flow = v },
    setXray(v) { xrayTarget = v ? 1 : 0 },
    dispose: () => stage.dispose(),
  }
}
