import * as THREE from 'three'
import { createStage, damp } from '../stage.js'
import { buildIron, buildWire, aim, jointGeometry, solderMaterial, tuneSolder, PAD_R } from '../solder.js'
import { createSmoke, glowSprite } from '../fx.js'

// 焊接模拟器:一块练习板(焊接面朝上),4 根引脚等着你焊。
// 鼠标 / 手指移动烙铁;按住(鼠标键、空格或「送锡」按钮)送焊锡丝。
// 物理是简化的一阶模型:焊盘升温 → 够热时锡才会「流」开;不够热只会堆成球(冷焊);烫太久会过热。

export const MELT = 217      // 无铅焊锡熔点
export const FLOW = 235      // 焊盘达到这个温度,锡才能很好地润湿
export const HOT = 335       // 超过它就开始伤害焊盘 / 烧助焊剂
const PITCH = 5.08
const PADS_X = [-1.5, -0.5, 0.5, 1.5].map((k) => k * PITCH)

function boardTexture() {
  const S = 24
  const c = document.createElement('canvas')
  c.width = 46 * S
  c.height = 24 * S
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#0c6b35'
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.setTransform(S, 0, 0, S, c.width / 2, c.height / 2)
  ctx.lineCap = 'round'
  // 走线 + 间隙
  const routes = PADS_X.map((x, i) => [[x, 0], [x, -4 - (i % 2) * 1.5], [x + (i < 2 ? -3 : 3), -7 - (i % 2) * 1.5], [x + (i < 2 ? -3 : 3), -12]])
  ;[['#06431f', 1.3], ['#0c6b35', 0.7]].forEach(([color, w]) => {
    ctx.strokeStyle = color
    ctx.lineWidth = w
    routes.forEach((pts) => {
      ctx.beginPath()
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
      ctx.stroke()
    })
  })
  ctx.fillStyle = '#06431f'
  PADS_X.forEach((x) => { ctx.beginPath(); ctx.arc(x, 0, PAD_R + 0.3, 0, Math.PI * 2); ctx.fill() })
  ctx.fillStyle = '#f3f3ec'
  ctx.font = '700 2.2px "Helvetica Neue", Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  PADS_X.forEach((x, i) => ctx.fillText(String(i + 1), x, 4.4))
  ctx.font = '700 1.4px "PingFang SC", "Helvetica Neue", sans-serif'
  ctx.fillText('焊接练习板 · 背面(焊接面)', 0, 7.6)
  ctx.strokeStyle = '#f3f3ec'
  ctx.lineWidth = 0.18
  ctx.strokeRect(-PITCH * 2, -2.2, PITCH * 4, 4.4)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

export function createSolderScene(container) {
  const VIEWS = {
    front: [[0, 15, 25], [0, 1.2, 0]],
    top: [[0, 32, 6], [0, 0, 0]],
    close: [[-4, 8, 15], [0, 1, 0]],
  }
  const stage = createStage(container, { pos: VIEWS.front[0], target: VIEWS.front[1], fov: 30, orbit: false, floor: false, minDist: 10, maxDist: 60 })
  stage.key.position.set(-30, 60, 40)
  const scene = stage.scene

  // —— 桌垫 ——
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x3b4a5a, roughness: 0.95 }))
  desk.rotation.x = -Math.PI / 2
  desk.position.y = -4.32
  desk.receiveShadow = true
  scene.add(desk)

  // —— 练习板 ——
  const board = new THREE.Mesh(new THREE.BoxGeometry(46, 1.6, 24), [
    ...Array(2).fill(new THREE.MeshStandardMaterial({ color: 0x9c8f58, roughness: 0.75 })),
    new THREE.MeshStandardMaterial({ map: boardTexture(), roughness: 0.38 }),
    ...Array(3).fill(new THREE.MeshStandardMaterial({ color: 0x9c8f58, roughness: 0.75 })),
  ])
  board.position.y = -0.8
  board.castShadow = true
  board.receiveShadow = true
  scene.add(board)
  // 板子下面露出一点排针的黑色塑料座
  const base = new THREE.Mesh(new THREE.BoxGeometry(PITCH * 4, 2.6, 2.6), new THREE.MeshStandardMaterial({ color: 0x111112, roughness: 0.6 }))
  base.position.y = -2.95
  base.castShadow = true
  scene.add(base)

  const gold = new THREE.MeshStandardMaterial({ color: 0xe0ab45, metalness: 1, roughness: 0.25 })
  const pads = PADS_X.map((x) => {
    const padMat = new THREE.MeshStandardMaterial({ color: 0xe0ab45, metalness: 1, roughness: 0.3, emissive: 0xff5a14, emissiveIntensity: 0 })
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.52, PAD_R, 40), padMat)
    ring.rotation.x = -Math.PI / 2
    ring.position.set(x, 0.012, 0)
    ring.receiveShadow = true
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.52, 24), new THREE.MeshBasicMaterial({ color: 0x15100c }))
    hole.rotation.x = -Math.PI / 2
    hole.position.set(x, 0.008, 0)
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.64, 6.2, 0.64), gold)
    pin.position.set(x, 3.1 - 2.9, 0)
    pin.castShadow = true
    const mat = solderMaterial()
    const joint = new THREE.Mesh(new THREE.BufferGeometry(), mat)
    joint.position.set(x, 0.015, 0)
    joint.castShadow = true
    joint.visible = false
    const glow = glowSprite(0xff7a2a, 5)
    glow.position.set(x, 0.4, 0)
    glow.material.opacity = 0
    scene.add(ring, hole, pin, joint, glow)
    return { x, temp: 25, s: 0, cold: 0, burn: 0, wet: 0, grade: null, padMat, joint, mat, glow, shape: '', touched: false }
  })

  // —— 烙铁与焊锡丝 ——
  const iron = buildIron()
  const IRON_DIR = new THREE.Vector3(0.7, 0.68, 0.2)
  aim(iron, IRON_DIR)
  scene.add(iron)
  const wire = buildWire(70, 0.4)
  const WIRE_DIR = new THREE.Vector3(-0.74, 0.5, 0.45).normalize()
  aim(wire, WIRE_DIR)
  scene.add(wire)
  const tipBlobMat = solderMaterial()
  const tipBlob = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), tipBlobMat)
  tipBlob.visible = false
  scene.add(tipBlob)
  const smoke = createSmoke(scene, 30)

  // —— 状态 ——
  let setTemp = 350
  let feeding = false
  let pointerIn = false
  const want = new THREE.Vector3(8, 4, 6)      // 指针想让烙铁头去的位置
  const tip = new THREE.Vector3(12, 8, 8)
  const wireTip = new THREE.Vector3(-14, 7, 6)
  let active = -1                               // 烙铁正贴着哪个焊盘
  let blob = 0
  let stateCb = null
  let since = 0
  const tmp = new THREE.Vector3()

  function rebuild(p) {
    const key = `${p.s.toFixed(2)}|${p.cold.toFixed(2)}`
    if (key === p.shape) return
    p.shape = key
    p.joint.geometry.dispose()
    p.joint.geometry = jointGeometry({ s: p.s, cold: p.s > 0 ? Math.min(1, p.cold / p.s) : 0 })
    p.joint.visible = p.s > 0.03
  }
  function grade(p) {
    if (p.s < 0.06) return null
    const coldFrac = p.cold / p.s
    if (coldFrac > 0.35) return { ok: false, key: 'cold', label: '冷焊', why: '焊盘还没热透就送锡了,锡没有和焊盘熔在一起,只是堆成了一个球。' }
    if (p.burn > 1) return { ok: false, key: 'burnt', label: '过热', why: '烙铁停留太久(或温度太高),助焊剂烧光、焊点发乌,真板子上焊盘可能会翘起脱落。' }
    if (p.s < 0.5) return { ok: false, key: 'less', label: '锡太少', why: '焊锡没有盖满整个焊盘,连接不牢靠。再补一点锡。' }
    if (p.s > 1.4) return { ok: false, key: 'more', label: '锡太多', why: '焊点鼓成了球,看不出引脚的轮廓。浪费锡,还可能掩盖里面的虚焊。' }
    return { ok: true, key: 'good', label: '合格', why: '光亮、内凹的小火山,焊盘被完全盖住,引脚轮廓清晰。' }
  }

  stage.onFrame((dt, t) => {
    // 1) 烙铁头位置:靠近焊盘就吸附上去
    let near = -1
    if (pointerIn) {
      pads.forEach((p, i) => { if (Math.hypot(want.x - p.x, want.z) < 1.9) near = i })
    }
    active = near
    if (near >= 0) tmp.set(pads[near].x + 0.62, 0.42 + Math.min(1.2, pads[near].s * 0.5), 0.3)
    else if (pointerIn) tmp.set(want.x, 2.6, want.z)
    else tmp.set(10, 7, 9)
    tip.x = damp(tip.x, tmp.x, 16, dt)
    tip.y = damp(tip.y, tmp.y, 16, dt)
    tip.z = damp(tip.z, tmp.z, 16, dt)
    iron.position.copy(tip)
    const touching = active >= 0 && tip.distanceTo(tmp) < 0.5

    // 2) 焊锡丝:送锡时伸到焊点左侧,否则退开
    const target = touching ? pads[active] : null
    if (feeding) tmp.set(target ? target.x - 0.7 : tip.x - 1.2, target ? 0.5 + target.s * 0.4 : tip.y + 0.4, 0.25)
    else tmp.set(tip.x - 9, tip.y + 4.5, 3.5)
    wireTip.x = damp(wireTip.x, tmp.x, feeding ? 14 : 6, dt)
    wireTip.y = damp(wireTip.y, tmp.y, feeding ? 14 : 6, dt)
    wireTip.z = damp(wireTip.z, tmp.z, feeding ? 14 : 6, dt)
    wire.position.copy(wireTip)
    const wireThere = feeding && wireTip.distanceTo(tmp) < 0.7

    // 3) 每个焊盘的温度与焊锡
    let smokeAt = null
    let smokeRate = 0
    pads.forEach((p, i) => {
      const on = touching && i === active
      if (on) {
        p.touched = true
        p.temp += (setTemp - p.temp) * (1 - Math.exp(-0.9 * dt))
      } else {
        p.temp += (25 - p.temp) * (1 - Math.exp(-0.55 * dt))
      }
      const molten = p.temp >= MELT && p.s > 0
      if (on && wireThere && setTemp >= MELT) {
        if (p.temp >= FLOW) p.s += 0.6 * dt
        else { p.s += 0.42 * dt; p.cold += 0.42 * dt }
        p.s = Math.min(p.s, 2.2)
        smokeAt = p
        smokeRate = 16
      }
      if (p.temp >= FLOW && p.cold > 0) p.cold = Math.max(0, p.cold - 0.55 * dt)   // 重新熔透能救回冷焊
      if (p.temp > HOT) p.burn += dt * (1 + (p.temp - HOT) / 40) * 0.3
      if (on && p.s > 0 && p.temp > MELT && !smokeAt) { smokeAt = p; smokeRate = p.burn > 1 ? 9 : 3 }
      rebuild(p)
      tuneSolder(p.mat, { cold: p.s > 0 ? Math.min(1, p.cold / p.s) : 0, burnt: Math.min(1, Math.max(0, p.burn - 0.4)), molten })
      const heat = THREE.MathUtils.clamp((p.temp - 120) / 300, 0, 1)
      p.padMat.emissiveIntensity = heat * 0.55
      p.glow.material.opacity = heat * 0.4
      // 凝固后才给评价
      p.grade = p.temp < 150 ? grade(p) : null
    })

    // 4) 没贴着焊盘就送锡:锡全熔在烙铁头上
    if (feeding && !touching && wireTip.distanceTo(tmp) < 0.7 && setTemp >= MELT) {
      blob = Math.min(1, blob + dt * 0.7)
      smokeAt = { x: tip.x, fake: true }
      smokeRate = 14
    } else {
      blob = Math.max(0, blob - dt * 0.12)
    }
    tipBlob.visible = blob > 0.03
    tipBlob.scale.setScalar(0.35 + blob * 0.75)
    tipBlob.position.copy(tip).addScaledVector(IRON_DIR.clone().normalize(), 0.6 + blob * 0.4)

    smoke.update(dt, smokeAt ? tmp.set(smokeAt.x, smokeAt.fake ? tip.y + 0.5 : 1.2, 0.1) : tmp.set(0, 0, 0), smokeAt ? smokeRate : 0)

    // 5) 汇报给界面(每秒约 12 次)
    since += dt
    if (stateCb && since > 0.08) {
      since = 0
      stateCb({
        active, touching, feeding, blob,
        pads: pads.map((p) => ({ temp: p.temp, s: p.s, grade: p.grade, touched: p.touched, burn: p.burn })),
      })
    }
  })

  // —— 输入 ——
  const el = stage.renderer.domElement
  el.style.cursor = 'none'
  el.style.touchAction = 'none'
  const move = (e) => {
    pointerIn = true
    stage.pointOnPlane(e, 0.5, want)
    want.x = THREE.MathUtils.clamp(want.x, -22, 22)
    want.z = THREE.MathUtils.clamp(want.z, -11, 11)
  }
  const down = (e) => { move(e); if (e.pointerType === 'mouse') feeding = true }
  const up = (e) => { if (e.pointerType === 'mouse') feeding = false }
  const leave = (e) => { if (e.pointerType === 'mouse') { pointerIn = false; feeding = false } }
  const key = (e) => {
    if (e.code !== 'Space' || !pointerIn) return
    e.preventDefault()
    feeding = e.type === 'keydown'
  }
  el.addEventListener('pointermove', move)
  el.addEventListener('pointerdown', down)
  el.addEventListener('pointerup', up)
  el.addEventListener('pointerleave', leave)
  window.addEventListener('keydown', key)
  window.addEventListener('keyup', key)
  stage.addCleanup(() => {
    el.removeEventListener('pointermove', move)
    el.removeEventListener('pointerdown', down)
    el.removeEventListener('pointerup', up)
    el.removeEventListener('pointerleave', leave)
    window.removeEventListener('keydown', key)
    window.removeEventListener('keyup', key)
  })

  iron.userData.setHeat(setTemp)
  return {
    stage,
    onState(cb) { stateCb = cb },
    setFeeding(v) { feeding = v },
    setTemp(v) { setTemp = v; iron.userData.setHeat(v) },
    view(name) { const v = VIEWS[name] || VIEWS.front; stage.setHome(v[0], v[1]); stage.flyTo(v[0], v[1], 0.6) },
    reset(i) {
      pads.forEach((p, k) => {
        if (i !== undefined && i !== k) return
        Object.assign(p, { temp: 25, s: 0, cold: 0, burn: 0, grade: null, touched: false })
        rebuild(p)
      })
      blob = 0
    },
    // 给自动化测试 / 演示用:直接把烙铁放到某个焊盘上
    _hold(i, feed) { pointerIn = i >= 0; if (i >= 0) want.set(pads[i].x, 0.5, 0); feeding = !!feed },
    dispose: () => stage.dispose(),
  }
}
