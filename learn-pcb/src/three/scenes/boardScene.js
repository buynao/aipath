import * as THREE from 'three'
import { createStage } from '../stage.js'
import { buildBoard } from '../board.js'
import { TRACES } from '../design.js'
import { glowSprite } from '../fx.js'

// 通用「开发板场景」:导览、电源、单片机、原理图联动、万用表几课共用。
// 能力:点选器件 / 热点按钮 / 聚焦高亮 / 网络(走线)发光 + 电流粒子 / LED 与按键控制。
export function createBoardScene(container, opts = {}) {
  const {
    pos = [-30, 82, 92], target = [0, 0, 2], autoRotate = false, mask = 'green', orbit = true,
    minDist = 24, maxDist = 240,
  } = opts
  const stage = createStage(container, { pos, target, autoRotate, floorY: -4.45, minDist, maxDist, orbit })
  const board = buildBoard({ mask })
  stage.scene.add(board.group)
  const partMeshes = Object.values(board.parts)

  // ---------- 聚焦高亮:一个会呼吸的发光框 ----------
  const haloMat = new THREE.MeshBasicMaterial({ color: 0xffc23d, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false })
  const lineMat = new THREE.LineBasicMaterial({ color: 0xffd060, transparent: true, opacity: 0.95, toneMapped: false })
  const halo = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), haloMat)
  const haloLines = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), lineMat)
  halo.add(haloLines)
  halo.visible = false
  halo.renderOrder = 5
  stage.scene.add(halo)
  let focused = null

  function focus(id, { fly = true, dist } = {}) {
    focused = id && board.parts[id] ? id : null
    hotspotEls.forEach((el, k) => el.classList.toggle('on', k === focused))
    if (!focused) {
      halo.visible = false
      if (fly) stage.reset()
      return
    }
    const box = board.box(focused)
    const size = box.getSize(new THREE.Vector3())
    const c = box.getCenter(new THREE.Vector3())
    halo.position.copy(c)
    halo.scale.set(size.x + 1.2, size.y + 1.0, size.z + 1.2)
    halo.visible = true
    if (fly) {
      const d = dist || Math.max(34, Math.max(size.x, size.z) * 3.4)
      // 保持当前方位角,只是凑近
      const dir = stage.camera.position.clone().sub(stage.controls.target)
      dir.y = Math.max(dir.y, dir.length() * 0.55)
      dir.setLength(d)
      stage.flyTo(c.clone().add(dir).toArray(), c.toArray())
    }
  }

  // ---------- 点选 ----------
  let pickCb = null
  let down = null
  const el = stage.renderer.domElement
  const onDown = (e) => { down = [e.clientX, e.clientY] }
  const onUp = (e) => {
    if (!down || !pickCb) return
    const moved = Math.hypot(e.clientX - down[0], e.clientY - down[1])
    down = null
    if (moved > 6) return
    const hit = stage.pick(e, partMeshes)
    pickCb(hit ? hit.object.userData.partId : null, hit)
  }
  const onMove = (e) => {
    if (!pickCb) return
    const hit = stage.pick(e, partMeshes)
    el.style.cursor = hit && (!pickable || pickable.has(hit.object.userData.partId)) ? 'pointer' : ''
  }
  el.addEventListener('pointerdown', onDown)
  el.addEventListener('pointerup', onUp)
  el.addEventListener('pointermove', onMove)
  let pickable = null

  // ---------- 热点:叠在画布上的 HTML 小圆钮,跟着器件走 ----------
  const overlay = document.createElement('div')
  overlay.className = 'stage-overlay'
  container.appendChild(overlay)
  const hotspotEls = new Map()
  const anchors = new Map()
  function setHotspots(list, onClick) {
    hotspotEls.forEach((h) => h.remove())
    hotspotEls.clear()
    anchors.clear()
    list.forEach(({ id, label }, i) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.className = 'hotspot'
      b.textContent = label ?? String(i + 1)
      b.setAttribute('aria-label', `查看 ${id}`)
      b.addEventListener('click', () => onClick(id))
      overlay.appendChild(b)
      hotspotEls.set(id, b)
      const box = board.box(id)
      const c = box.getCenter(new THREE.Vector3())
      c.y = box.max.y + 1.2
      anchors.set(id, c)
    })
  }
  const tmp = {}
  stage.onFrame((dt, t) => {
    hotspotEls.forEach((b, id) => {
      stage.project(anchors.get(id), tmp)
      b.style.transform = `translate(${tmp.x.toFixed(1)}px, ${tmp.y.toFixed(1)}px) translate(-50%, -50%)`
    })
    if (halo.visible) {
      const k = 0.5 + 0.5 * Math.sin(t * 4)
      haloMat.opacity = 0.1 + 0.12 * k
    }
  })

  // ---------- 网络高亮 + 电流粒子 ----------
  const netGroup = new THREE.Group()
  stage.scene.add(netGroup)
  let flows = []
  function clearNets() {
    netGroup.traverse((o) => {
      if (o.geometry) o.geometry.dispose()
      if (o.material) o.material.dispose()
    })
    netGroup.clear()
    flows = []
  }
  // items: [{ net, color, flow, reverse }];net 支持前缀匹配写法 'D*'
  function setNets(items = []) {
    clearNets()
    items.forEach(({ net, color = 0xffb320, flow = true, reverse = false, speed = 16 }) => {
      const match = (n) => (net.endsWith('*') ? n.startsWith(net.slice(0, -1)) : n === net)
      TRACES.filter((t) => match(t.net)).forEach((t) => {
        const bottom = t.layer === 'bottom'
        const mat = new THREE.MeshBasicMaterial({
          color, transparent: true, opacity: bottom ? 0.42 : 0.92, toneMapped: false, depthWrite: false,
          depthTest: !bottom, side: THREE.DoubleSide,
        })
        const y = 0.06
        const w = Math.max(t.w, 0.34) + 0.12
        const pts = reverse ? [...t.pts].reverse() : t.pts
        for (let i = 0; i < pts.length - 1; i++) {
          const [x1, z1] = pts[i]
          const [x2, z2] = pts[i + 1]
          const len = Math.hypot(x2 - x1, z2 - z1)
          const seg = new THREE.Mesh(new THREE.PlaneGeometry(len, w), mat)
          seg.rotation.x = -Math.PI / 2
          seg.rotation.z = -Math.atan2(z2 - z1, x2 - x1)
          seg.position.set((x1 + x2) / 2, y, (z1 + z2) / 2)
          seg.renderOrder = bottom ? 3 : 4
          netGroup.add(seg)
          const dot = new THREE.Mesh(new THREE.CircleGeometry(w / 2, 16), mat)
          dot.rotation.x = -Math.PI / 2
          dot.position.set(x2, y, z2)
          dot.renderOrder = seg.renderOrder
          netGroup.add(dot)
        }
        if (flow) {
          const cum = [0]
          for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
          const total = cum[cum.length - 1]
          const n = Math.max(1, Math.round(total / 6))
          for (let k = 0; k < n; k++) {
            const s = glowSprite(0xfff2c0, bottom ? 1.5 : 2.3)
            s.material.depthTest = !bottom
            s.renderOrder = 6
            netGroup.add(s)
            flows.push({ s, pts, cum, total, off: (k / n) * total, speed })
          }
        }
      })
    })
  }
  stage.onFrame((dt, t) => {
    flows.forEach((f) => {
      const d = (f.off + t * f.speed) % f.total
      let i = 1
      while (i < f.cum.length - 1 && f.cum[i] < d) i++
      const k = (d - f.cum[i - 1]) / (f.cum[i] - f.cum[i - 1] || 1)
      const a = f.pts[i - 1], b = f.pts[i]
      f.s.position.set(a[0] + (b[0] - a[0]) * k, 0.25, a[1] + (b[1] - a[1]) * k)
    })
  })

  stage.addCleanup(() => {
    el.removeEventListener('pointerdown', onDown)
    el.removeEventListener('pointerup', onUp)
    el.removeEventListener('pointermove', onMove)
    overlay.remove()
  })

  return {
    stage, board, focus, setNets, setHotspots,
    showNets(v) { netGroup.visible = v },
    onPick(cb, ids) { pickCb = cb; pickable = ids ? new Set(ids) : null },
    setLed: (id, v) => board.setLed(id, v),
    pressButton: (v) => board.parts.SW1.userData.setPressed(v),
    setMask: (k) => board.setMask(k),
    dispose: () => { clearNets(); stage.dispose() },
  }
}
