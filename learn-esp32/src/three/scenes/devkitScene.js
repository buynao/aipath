import * as THREE from 'three'
import { createStage } from '../stage.js'
import { buildDevKit } from '../devkit.js'
import { createTags } from '../fx.js'
import { damp } from '../stage.js'

// ESP32 开发板导览:热点、聚焦、揭开屏蔽罩、按键动画
export function createDevKitScene(container, { pos = [-26, 52, 56], target = [0, 0, 1], autoRotate = false, tags: showTags = true } = {}) {
  const stage = createStage(container, { pos, target, autoRotate, floorY: -10.35, minDist: 14, maxDist: 160 })
  stage.key.shadow.camera.left = stage.key.shadow.camera.bottom = -50
  stage.key.shadow.camera.right = stage.key.shadow.camera.top = 50
  stage.key.shadow.camera.updateProjectionMatrix()
  const kit = buildDevKit()
  stage.scene.add(kit.group)
  const HOME = [pos, target]

  let reveal = 0
  let revealTarget = 0
  stage.onFrame((dt) => {
    reveal = damp(reveal, revealTarget, 6, dt)
    kit.setReveal(reveal)
  })

  const tags = createTags(stage)
  let spots = []
  let current = null
  let onSelect = null
  const anchor = (id) => {
    const b = new THREE.Box3().setFromObject(kit.parts[id])
    const c = b.getCenter(new THREE.Vector3())
    c.y = b.max.y + 1.6
    if (id === 'pins') c.set(-2, 3.6, -11.4)
    if (id === 'module') c.y = 4.4
    return c
  }
  const refresh = () => tags.set(spots.map((s, i) => ({ id: s, text: String(i + 1), at: anchor(s), className: 'hotspot', on: s === current, onClick: (k) => onSelect?.(k) })))

  // 直接点 3D 零件
  const el = stage.renderer.domElement
  let down = null
  const onDown = (e) => { down = [e.clientX, e.clientY] }
  const onUp = (e) => {
    if (!down) return
    const moved = Math.hypot(e.clientX - down[0], e.clientY - down[1])
    down = null
    if (moved > 6 || !onSelect) return
    const hit = stage.pick(e, [kit.group])
    const id = hit?.object.userData.partId
    if (id && spots.includes(id)) onSelect(id)
  }
  el.addEventListener('pointerdown', onDown)
  el.addEventListener('pointerup', onUp)
  stage.addCleanup(() => { el.removeEventListener('pointerdown', onDown); el.removeEventListener('pointerup', onUp) })

  return {
    stage, kit,
    setSpots(list) { spots = showTags ? list : []; refresh() },
    onSelect(cb) { onSelect = cb },
    setReveal(v) { revealTarget = v ? 1 : 0 },
    press(id, v) { kit.press(id, v) },
    focus(id) {
      current = id
      refresh()
      if (!id) return stage.flyTo(HOME[0], HOME[1], 0.9)
      const b = new THREE.Box3().setFromObject(kit.parts[id])
      const c = b.getCenter(new THREE.Vector3())
      const size = b.getSize(new THREE.Vector3())
      const d = Math.max(18, Math.max(size.x, size.z) * 1.9)
      stage.flyTo([c.x - d * 0.35, c.y + d * 0.75, c.z + d * 0.62], [c.x, c.y, c.z], 0.9)
    },
    dispose: () => stage.dispose(),
  }
}
