import * as THREE from 'three'
import { createStage, damp } from '../stage.js'
import { faceGeometry, edgeGeometry } from '../board.js'
import { makeLayerTextures, makeCoreTexture } from '../textures.js'
import { BOARD } from '../design.js'

// 「把板子切开」:同一块开发板(不带器件)拆成 7 层,滑块控制爆炸距离
export const LAYER_KEYS = ['silkTop', 'maskTop', 'copperTop', 'core', 'copperBottom', 'maskBottom', 'silkBottom']

export function createLayersScene(container, { mask = 'green' } = {}) {
  const stage = createStage(container, {
    pos: [-78, 66, 132], target: [5, -1, 0], minDist: 60, maxDist: 340, maxPolar: Math.PI * 0.96, fov: 30, shadows: false, floor: false,
  })
  const group = new THREE.Group()
  stage.scene.add(group)

  const CORE_T = 1.5
  const flat = (tex, o = {}) => new THREE.MeshStandardMaterial({
    map: tex, alphaTest: 0.08, side: THREE.DoubleSide, roughness: 0.5, metalness: 0, transparent: true, ...o,
  })
  let top = makeLayerTextures('top', mask)
  let bot = makeLayerTextures('bottom', mask)
  const coreTex = makeCoreTexture()

  const layers = {}
  const add = (key, obj, restY) => {
    obj.traverse((o) => { o.userData.layer = key })
    obj.userData.restY = restY
    group.add(obj)
    layers[key] = obj
  }
  const plane = (up, mat) => new THREE.Mesh(faceGeometry(up), mat)

  // 丝印只有白字,拉开后看不清,给它垫一张只在拉开时出现的半透明「胶片」
  const films = []
  const silkLayer = (up, tex) => {
    const g = new THREE.Group()
    const film = plane(up, new THREE.MeshBasicMaterial({ color: 0x5d6b7a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }))
    film.material.userData.film = true
    film.position.y = up ? -0.01 : 0.01
    const ink = plane(up, flat(tex, { roughness: 0.9 }))
    g.add(film, ink)
    g.userData.ink = ink
    films.push(film)
    return g
  }
  add('silkTop', silkLayer(true, top.silk), 0.09)
  add('maskTop', plane(true, flat(top.mask, { roughness: 0.32 })), 0.06)
  add('copperTop', plane(true, flat(top.copper, { roughness: 0.34, metalness: 1 })), 0.03)
  const core = new THREE.Group()
  const fr4 = new THREE.MeshStandardMaterial({ map: coreTex, roughness: 0.7, transparent: true })
  const fr4Side = new THREE.MeshStandardMaterial({ color: 0xa3945a, roughness: 0.75, transparent: true })
  const coreTop = plane(true, fr4)
  const coreBot = plane(false, fr4)
  coreBot.position.y = -CORE_T
  const hidden = new THREE.MeshBasicMaterial({ visible: false })
  core.add(coreTop, coreBot, new THREE.Mesh(edgeGeometry(CORE_T), [hidden, fr4Side]))
  add('core', core, 0)
  add('copperBottom', plane(false, flat(bot.copper, { roughness: 0.34, metalness: 1 })), -CORE_T - 0.03)
  add('maskBottom', plane(false, flat(bot.mask, { roughness: 0.32 })), -CORE_T - 0.06)
  add('silkBottom', silkLayer(false, bot.silk), -CORE_T - 0.09)

  // ---------- 标签 ----------
  const overlay = document.createElement('div')
  overlay.className = 'stage-overlay'
  container.appendChild(overlay)
  const tags = {}
  let onSelect = null
  function setLabels(map) {
    LAYER_KEYS.forEach((k) => {
      if (!tags[k]) {
        const b = document.createElement('button')
        b.type = 'button'
        b.className = 'tag3d is-btn'
        b.addEventListener('click', () => onSelect?.(k))
        overlay.appendChild(b)
        tags[k] = b
      }
      tags[k].textContent = map[k]
    })
  }

  let explode = 0
  let explodeTarget = 0
  let selected = null
  const GAP = 8.5
  const anchor = new THREE.Vector3()
  const tmp = {}
  stage.onFrame((dt) => {
    explode = damp(explode, explodeTarget, 7, dt)
    LAYER_KEYS.forEach((k, i) => {
      const obj = layers[k]
      obj.position.y = obj.userData.restY + (3 - i) * GAP * explode + CORE_T / 2
      const tag = tags[k]
      if (tag) {
        anchor.set(BOARD.w / 2 + 3, obj.position.y - (k === 'core' ? CORE_T / 2 : 0), BOARD.h / 2 - 4)
        stage.project(anchor, tmp)
        tag.style.transform = `translate(${tmp.x.toFixed(1)}px, ${tmp.y.toFixed(1)}px) translate(0, -50%)`
        tag.style.opacity = Math.min(1, Math.max(0, (explode - 0.25) * 3))
        tag.style.pointerEvents = explode > 0.4 ? 'auto' : 'none'
        tag.classList.toggle('on', selected === k)
      }
      // 选中某层时,其余层淡出
      const want = !selected || selected === k ? 1 : 0.16
      obj.traverse((o) => {
        const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
        mats.forEach((m) => {
          if (m.visible === false) return
          m.opacity = damp(m.opacity, m.userData.film ? want * 0.3 * Math.min(1, explode * 2) : want, 9, dt)
        })
      })
    })
  })

  // 点选层
  const el = stage.renderer.domElement
  let down = null
  const onDown = (e) => { down = [e.clientX, e.clientY] }
  const onUp = (e) => {
    if (!down) return
    const moved = Math.hypot(e.clientX - down[0], e.clientY - down[1])
    down = null
    if (moved > 6 || explode < 0.3) return
    const hit = stage.pick(e, Object.values(layers))
    onSelect?.(hit ? hit.object.userData.layer : null)
  }
  el.addEventListener('pointerdown', onDown)
  el.addEventListener('pointerup', onUp)
  stage.addCleanup(() => {
    el.removeEventListener('pointerdown', onDown)
    el.removeEventListener('pointerup', onUp)
    overlay.remove()
  })

  return {
    stage,
    setExplode(v) { explodeTarget = v },
    select(k) { selected = k },
    onSelect(cb) { onSelect = cb },
    setLabels,
    setMask(key) {
      const a = makeLayerTextures('top', key)
      const b = makeLayerTextures('bottom', key)
      ;[['silkTop', a.silk], ['maskTop', a.mask], ['copperTop', a.copper], ['silkBottom', b.silk], ['maskBottom', b.mask], ['copperBottom', b.copper]].forEach(([k, t]) => {
        const m = (layers[k].userData.ink || layers[k]).material
        m.map.dispose()
        m.map = t
      })
      top = a
      bot = b
    },
    dispose: () => stage.dispose(),
  }
}
