import * as THREE from 'three'

// 小特效:光晕贴图 / 光晕精灵 / 烟雾粒子

let tex = null
export function glowTexture() {
  if (tex) return tex
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.18, 'rgba(255,255,255,0.55)')
  g.addColorStop(0.45, 'rgba(255,255,255,0.14)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  tex = new THREE.CanvasTexture(c)
  return tex
}

export function glowSprite(color = 0xffffff, size = 2) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }))
  s.scale.setScalar(size)
  return s
}

// 焊接时助焊剂冒的烟:一组缓缓上升、变大、变淡的半透明精灵
export function createSmoke(scene, count = 26) {
  const group = new THREE.Group()
  scene.add(group)
  const ps = []
  for (let i = 0; i < count; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xdcdcdc, transparent: true, opacity: 0, depthWrite: false }))
    s.visible = false
    group.add(s)
    ps.push({ s, life: 0, max: 1, vx: 0, vz: 0, vy: 0 })
  }
  let acc = 0
  return {
    // rate: 每秒冒多少团;origin: THREE.Vector3
    update(dt, origin, rate) {
      acc += dt * rate
      while (acc > 1) {
        acc -= 1
        const p = ps.find((q) => q.life <= 0)
        if (!p) break
        p.life = p.max = 1.4 + Math.random() * 0.9
        p.s.position.copy(origin)
        p.vx = (Math.random() - 0.5) * 1.6
        p.vz = (Math.random() - 0.5) * 1.6
        p.vy = 5 + Math.random() * 3
        p.s.visible = true
      }
      ps.forEach((p) => {
        if (p.life <= 0) return
        p.life -= dt
        const k = 1 - p.life / p.max
        p.s.position.x += (p.vx + Math.sin(k * 6 + p.vy) * 1.2) * dt
        p.s.position.z += p.vz * dt
        p.s.position.y += p.vy * dt
        p.s.scale.setScalar(1.2 + k * 5)
        p.s.material.opacity = 0.34 * Math.sin(Math.PI * Math.min(1, k * 1.05)) * (1 - k * 0.5)
        if (p.life <= 0) p.s.visible = false
      })
    },
  }
}

// 跟随 3D 锚点的 HTML 标签。list: [{ id, text, at: Vector3, onClick? }]
export function createTags(stage) {
  const overlay = document.createElement('div')
  overlay.className = 'stage-overlay'
  stage.container.appendChild(overlay)
  let items = []
  const tmp = {}
  const off = stage.onFrame(() => {
    items.forEach((it) => {
      stage.project(it.at, tmp)
      it.el.style.transform = `translate(${tmp.x.toFixed(1)}px, ${tmp.y.toFixed(1)}px) translate(-50%, -50%)`
    })
  })
  stage.addCleanup(() => { off(); overlay.remove() })
  return {
    set(list) {
      items.forEach((it) => it.el.remove())
      items = list.map((it) => {
        const el = document.createElement(it.onClick ? 'button' : 'div')
        el.className = it.className ? `${it.className}${it.on ? ' on' : ''}` : `tag3d${it.onClick ? ' is-btn' : ''}${it.on ? ' on' : ''}`
        el.textContent = it.text
        if (it.onClick) { el.type = 'button'; el.addEventListener('click', () => it.onClick(it.id)) }
        overlay.appendChild(el)
        return { ...it, el }
      })
    },
    get: (id) => items.find((it) => it.id === id)?.el,
    all: () => items,
  }
}
