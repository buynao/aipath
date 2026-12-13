import * as THREE from 'three'
import { createStage } from '../stage.js'
import { jointGeometry, jointCapGeometry, solderMaterial, tuneSolder, PAD_R } from '../solder.js'
import { createTags } from '../fx.js'

// 焊点标本陈列:一条板子上并排 7 种焊点,可以「一刀切开」看剖面
export const JOINTS = [
  { id: 'good', x: -25, s: 1.0 },
  { id: 'cold', x: -17, s: 1.0, cold: 1, fill: 0.15 },
  { id: 'less', x: -9, s: 0.28, fill: 0.5 },
  { id: 'more', x: -1, s: 2.0 },
  { id: 'nowet', x: 7, s: 0.9, gap: 1, fill: 0.1 },
  { id: 'bridge', x: 15, s: 1.15, twin: 2.54 },
  { id: 'burnt', x: 26, s: 1.0, burnt: 1, lift: true },
]

function stripTexture() {
  const S = 20, W = 68, H = 14
  const c = document.createElement('canvas')
  c.width = W * S
  c.height = H * S
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#0c6b35'
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.setTransform(S, 0, 0, S, c.width / 2, c.height / 2)
  ctx.fillStyle = '#06431f'
  JOINTS.forEach((j) => {
    ;[0, j.twin].filter((d) => d !== undefined).forEach((d) => { ctx.beginPath(); ctx.arc(j.x + d, 0, PAD_R + 0.3, 0, Math.PI * 2); ctx.fill() })
    if (j.lift) { ctx.fillStyle = '#3a2a16'; ctx.beginPath(); ctx.arc(j.x, 0, PAD_R + 0.9, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#06431f' }
  })
  ctx.strokeStyle = '#f3f3ec'
  ctx.lineWidth = 0.16
  ctx.fillStyle = '#f3f3ec'
  ctx.font = '700 1.5px "Helvetica Neue", Arial, sans-serif'
  ctx.textAlign = 'center'
  JOINTS.forEach((j, i) => ctx.fillText(String(i + 1), j.x + (j.twin || 0) / 2, 5.4))
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

export function createJointsScene(container) {
  const HOME = [[0, 24, 64], [0, 0.6, 0]]
  const stage = createStage(container, { pos: HOME[0], target: HOME[1], fov: 30, floorY: -4.2, minDist: 8, maxDist: 140, maxPolar: Math.PI * 0.62 })
  stage.key.position.set(-40, 90, 70)
  const scene = stage.scene
  const front = new THREE.Group()   // 剖开时隐藏的前半部分
  const caps = new THREE.Group()    // 剖开时才显示的切面
  caps.visible = false
  scene.add(front, caps)
  const W = 68, D = 14, T = 1.6

  // —— 板子:前后两半 ——
  const fr4 = new THREE.MeshStandardMaterial({ color: 0xb9a868, roughness: 0.75 })
  const half = (z0, vOff) => {
    const tex = stripTexture()
    tex.repeat.set(1, 0.5)
    tex.offset.set(0, vOff)
    const top = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.38 })
    const m = new THREE.Mesh(new THREE.BoxGeometry(W, T, D / 2), [fr4, fr4, top, fr4, fr4, fr4])
    m.position.set(0, -T / 2, z0)
    m.castShadow = true
    m.receiveShadow = true
    return m
  }
  scene.add(half(-D / 4, 0.5))
  front.add(half(D / 4, 0))

  const gold = new THREE.MeshStandardMaterial({ color: 0xe0ab45, metalness: 1, roughness: 0.25 })
  const cutSolder = new THREE.MeshStandardMaterial({ color: 0xe6e8ea, metalness: 0.9, roughness: 0.3 })
  const dark = new THREE.MeshBasicMaterial({ color: 0x1a140f })
  const anchors = {}

  const addJoint = (x, j, mat) => {
    const params = { s: j.s, cold: j.cold || 0, gap: j.gap || 0 }
    const g = new THREE.Group()       // 后半
    const gf = new THREE.Group()      // 前半
    const gc = new THREE.Group()      // 切面
    ;[g, gf, gc].forEach((o) => o.position.set(x, 0, 0))
    // 焊盘(两个半环)
    const ringHalf = (start) => {
      const r = new THREE.Mesh(new THREE.RingGeometry(0.52, PAD_R, 32, 1, start, Math.PI), gold)
      r.rotation.x = -Math.PI / 2
      r.position.y = 0.012
      r.receiveShadow = true
      return r
    }
    g.add(ringHalf(0))            // 旋转后落在 -z 半边
    gf.add(ringHalf(Math.PI))
    // 焊点(两个半回转体)
    const back = new THREE.Mesh(jointGeometry(params, { phiStart: Math.PI / 2, phiLength: Math.PI }), mat)
    const fore = new THREE.Mesh(jointGeometry(params, { phiStart: -Math.PI / 2, phiLength: Math.PI }), mat)
    back.castShadow = fore.castShadow = true
    back.position.y = fore.position.y = 0.015
    g.add(back)
    gf.add(fore)
    // 引脚(完整的,不切)
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.64, 6.4, 0.64), gold)
    pin.position.y = -0.1
    pin.castShadow = true
    g.add(pin)
    // 切面:焊点截面 + 孔壁镀层 + 孔里的锡
    const cap = new THREE.Mesh(jointCapGeometry(params), cutSolder)
    cap.position.set(0, 0.015, 0.012)
    gc.add(cap)
    const holeBg = new THREE.Mesh(new THREE.PlaneGeometry(1.04, T), dark)
    holeBg.position.set(0, -T / 2, 0.006)
    gc.add(holeBg)
    ;[-1, 1].forEach((s) => {
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(0.07, T), gold)
      wall.position.set(s * 0.52, -T / 2, 0.01)
      gc.add(wall)
    })
    const fill = j.fill ?? 1
    const fillM = new THREE.Mesh(new THREE.PlaneGeometry(0.98, T * fill), cutSolder)
    fillM.position.set(0, -T * fill / 2, 0.008)
    gc.add(fillM)
    if (j.lift) {
      // 过热:焊盘和焊点一起从板子上翘起来
      ;[g, gf, gc].forEach((o) => { o.rotation.z = 0.1; o.position.y = 0.16 })
    }
    scene.add(g)
    front.add(gf)
    caps.add(gc)
  }

  JOINTS.forEach((j) => {
    const mat = solderMaterial()
    tuneSolder(mat, { cold: j.cold || 0, burnt: j.burnt || 0 })
    addJoint(j.x, j, mat)
    if (j.twin) {
      addJoint(j.x + j.twin, j, mat)
      // 连锡:两个焊点之间搭了一座「锡桥」
      const cx = j.x + j.twin / 2
      const mk = (start) => {
        const b = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18, start, Math.PI), mat)
        b.scale.set(1.25, 0.72, 0.95)
        b.position.set(cx, 0.55, 0)
        b.castShadow = true
        return b
      }
      scene.add(mk(Math.PI))        // 后半
      front.add(mk(0))
      const bc = new THREE.Mesh(new THREE.CircleGeometry(1, 32), cutSolder)
      bc.scale.set(1.25, 0.72, 1)
      bc.position.set(cx, 0.55, 0.011)
      caps.add(bc)
    }
    anchors[j.id] = new THREE.Vector3(j.x + (j.twin || 0) / 2, 4.4, 0)
  })

  const tags = createTags(stage)
  let onSelect = null
  let current = null
  let labels = {}
  const refresh = () => tags.set(JOINTS.map((j) => ({ id: j.id, text: labels[j.id] || j.id, at: anchors[j.id], on: j.id === current, onClick: (k) => onSelect?.(k) })))

  return {
    stage,
    setLabels(map) { labels = map; refresh() },
    onSelect(cb) { onSelect = cb },
    setSection(v) { front.visible = !v; caps.visible = v },
    focus(id) {
      current = id
      refresh()
      const j = JOINTS.find((k) => k.id === id)
      if (!j) return stage.flyTo(HOME[0], HOME[1], 0.9)
      const x = j.x + (j.twin || 0) / 2
      stage.flyTo([x - 3, 7.5, 19], [x, 1.1, 0], 0.9)
    },
    dispose: () => stage.dispose(),
  }
}
