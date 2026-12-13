import * as THREE from 'three'
import { createStage } from '../stage.js'
import { buildIron, aim } from '../solder.js'
import { createTags, glowSprite } from '../fx.js'

// 焊接工具全家福:烙铁插在烙铁架上,旁边是清洁球、海绵、焊锡丝、镊子、吸锡器
export const TOOL_STOPS = ['tip', 'heater', 'handle', 'stand', 'wool', 'sponge', 'spool', 'tweezers', 'sucker']

export function createToolsScene(container) {
  const HOME = [[80, 250, 470], [10, 26, 20]]
  const stage = createStage(container, { pos: HOME[0], target: HOME[1], floor: false, minDist: 60, maxDist: 900, fov: 30 })
  stage.key.position.set(120, 260, 160)
  stage.key.shadow.camera.left = stage.key.shadow.camera.bottom = -260
  stage.key.shadow.camera.right = stage.key.shadow.camera.top = 260
  stage.key.shadow.camera.far = 900
  stage.key.shadow.camera.updateProjectionMatrix()
  const scene = stage.scene
  const std = (o) => new THREE.MeshStandardMaterial(o)
  const add = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m }

  // 桌垫
  const desk = add(new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), std({ color: 0x3b4a5a, roughness: 0.95 })))
  desk.rotation.x = -Math.PI / 2
  desk.castShadow = false

  // —— 烙铁架:铸铁底座 + 弹簧套 ——
  const dark = std({ color: 0x26282b, metalness: 0.6, roughness: 0.55 })
  const steel = std({ color: 0xc9ccd0, metalness: 1, roughness: 0.25 })
  add(new THREE.Mesh(new THREE.BoxGeometry(150, 9, 80), dark), 0, 4.5, 0)
  const A = new THREE.Vector3(18, 26, 0)       // 弹簧低端(烙铁头在这里)
  const B = new THREE.Vector3(-27.5, 62, 0)      // 弹簧高端(烙铁从这里插进去)
  const axis = B.clone().sub(A)
  const len = axis.length()
  const dir = axis.clone().normalize()
  const side = new THREE.Vector3(0, 0, 1)
  const up = new THREE.Vector3().crossVectors(side, dir).normalize()
  const pts = []
  const turns = 10
  for (let i = 0; i <= turns * 24; i++) {
    const k = i / (turns * 24)
    const r = 6 + k * 5.5
    const a = k * turns * Math.PI * 2
    pts.push(A.clone().addScaledVector(dir, k * len).addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r))
  }
  add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 700, 1.3, 8), steel))
  // 支柱
  const post = add(new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 22, 16), steel), 22, 18, 0)
  post.rotation.z = -0.2
  add(new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 44, 16), steel), -27, 30, 0)

  // —— 烙铁 ——
  const iron = buildIron()
  iron.position.copy(A).addScaledVector(dir, 6)
  aim(iron, dir)
  scene.add(iron)
  const ironAt = (d) => iron.position.clone().addScaledVector(dir, d)
  const heatGlow = glowSprite(0xff6a20, 26)
  heatGlow.position.copy(ironAt(6))
  heatGlow.material.opacity = 0
  scene.add(heatGlow)

  // —— 黄铜清洁球(装在小罐里) ——
  add(new THREE.Mesh(new THREE.CylinderGeometry(17, 15, 16, 32), dark), 52, 17, 6)
  const woolGeo = new THREE.IcosahedronGeometry(15, 5)
  const wp = woolGeo.attributes.position
  for (let i = 0; i < wp.count; i++) {
    // 噪声只跟位置有关,这样共用同一位置的顶点不会被扯开
    const x = wp.getX(i), y = wp.getY(i), z = wp.getZ(i)
    const n = 1 + 0.07 * Math.sin(x * 1.9 + y * 2.7) + 0.06 * Math.sin(z * 2.3 - x * 1.3) + 0.05 * Math.sin(y * 3.1 + z * 1.7)
    wp.setXYZ(i, x * n, y * n * 0.7, z * n)
  }
  woolGeo.computeVertexNormals()
  add(new THREE.Mesh(woolGeo, std({ color: 0xd9a63a, metalness: 1, roughness: 0.42, flatShading: true })), 52, 26, 6)
  // —— 湿海绵 ——
  add(new THREE.Mesh(new THREE.BoxGeometry(34, 6, 26), std({ color: 0xe6c84a, roughness: 1 })), -50, 12, 22)

  // —— 焊锡丝卷 ——
  const blue = std({ color: 0x2a62c9, roughness: 0.45 })
  const wireMat = std({ color: 0xd3d5d8, metalness: 1, roughness: 0.3 })
  const spool = new THREE.Group()
  const fl = (y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 3, 40), blue); m.position.y = y; m.castShadow = true; return m }
  spool.add(fl(1.5), fl(33.5))
  const wound = new THREE.Mesh(new THREE.CylinderGeometry(18, 18, 30, 40), wireMat)
  wound.position.y = 17.5
  wound.castShadow = true
  spool.add(wound)
  for (let i = 0; i < 14; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(18.1, 0.55, 6, 48), wireMat)
    ring.rotation.x = Math.PI / 2
    ring.position.y = 4 + i * 2.1
    spool.add(ring)
  }
  const tail = new THREE.CatmullRomCurve3([new THREE.Vector3(18, 26, 0), new THREE.Vector3(26, 30, 10), new THREE.Vector3(30, 18, 30), new THREE.Vector3(22, 1, 52), new THREE.Vector3(-4, 0.6, 70)])
  spool.add(new THREE.Mesh(new THREE.TubeGeometry(tail, 40, 0.55, 8), wireMat))
  spool.position.set(130, 0, -30)
  scene.add(spool)

  // —— 镊子 ——
  const tw = new THREE.Group()
  ;[-1, 1].forEach((s) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(110, 1, 5), steel)
    arm.geometry.translate(55, 0, 0)
    arm.rotation.y = s * 0.045
    arm.position.y = 2 + s * 0.2
    arm.castShadow = true
    tw.add(arm)
  })
  tw.position.set(60, 0, 82)
  tw.rotation.y = 0.5
  scene.add(tw)

  // —— 吸锡器 ——
  const sucker = new THREE.Group()
  const sBody = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 120, 28), blue)
  sBody.rotation.z = Math.PI / 2
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(2, 7, 22, 20), std({ color: 0xe9e6dc, roughness: 0.5 }))
  nozzle.rotation.z = Math.PI / 2
  nozzle.position.x = -70
  const plunger = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 50, 16), steel)
  plunger.rotation.z = Math.PI / 2
  plunger.position.x = 82
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 8, 20), dark)
  knob.rotation.z = Math.PI / 2
  knob.position.x = 108
  const btn = new THREE.Mesh(new THREE.BoxGeometry(12, 5, 8), std({ color: 0xe0b23a, roughness: 0.5 }))
  btn.position.set(-20, 10, 0)
  sucker.add(sBody, nozzle, plunger, knob, btn)
  sucker.traverse((o) => { o.castShadow = true })
  sucker.position.set(-90, 9, 92)
  sucker.rotation.y = -0.25
  scene.add(sucker)

  // —— 热点 ——
  const V = (x, y, z) => new THREE.Vector3(x, y, z)
  const SPOT = {
    tip: [ironAt(3).add(V(0, 0, 18)), [[60, 60, 110], ironAt(8)]],
    heater: [ironAt(36).add(V(0, 12, 0)), [[30, 110, 150], ironAt(34)]],
    handle: [ironAt(110).add(V(0, 14, 0)), [[-40, 190, 230], ironAt(110)]],
    stand: [V(-27, 44, 16), [[60, 120, 240], V(-10, 30, 0)]],
    wool: [V(52, 46, 6), [[110, 90, 120], V(52, 22, 6)]],
    sponge: [V(-50, 22, 22), [[-30, 100, 130], V(-50, 12, 22)]],
    spool: [V(130, 46, -30), [[200, 110, 110], V(130, 16, -20)]],
    tweezers: [V(100, 12, 108), [[130, 110, 240], V(100, 0, 105)]],
    sucker: [V(-90, 28, 92), [[-70, 130, 270], V(-80, 8, 92)]],
  }
  const tags = createTags(stage)
  let onSelect = null
  let current = null
  const refresh = () => tags.set(TOOL_STOPS.map((id, i) => ({
    id, text: String(i + 1), at: SPOT[id][0], className: 'hotspot', on: id === current, onClick: (k) => onSelect?.(k),
  })))
  refresh()

  return {
    stage,
    onSelect(cb) { onSelect = cb },
    focus(id) {
      current = id
      refresh()
      if (!id) return stage.flyTo(HOME[0], HOME[1], 0.9)
      const [p, t] = SPOT[id][1]
      stage.flyTo(p, t.toArray(), 0.9)
    },
    setTemp(c) {
      iron.userData.setHeat(c)
      heatGlow.material.opacity = THREE.MathUtils.clamp((c - 250) / 400, 0, 0.45)
    },
    dispose: () => stage.dispose(),
  }
}
