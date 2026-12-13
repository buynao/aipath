import * as THREE from 'three'
import { createStage } from '../stage.js'
import { makeMats, chipN, sot23, soic8, soic16, qfp32, qfn, dip8, axialResistor, led5mm, radialCap, coin } from '../parts.js'
import { createTags } from '../fx.js'

// 封装陈列:直插件和贴片件按真实比例摆在一块切割垫上,旁边放一枚一元硬币当比例尺
function matTexture() {
  const c = document.createElement('canvas')
  c.width = 1400
  c.height = 700
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#1f5f57'
  ctx.fillRect(0, 0, c.width, c.height)
  const S = 10 // px / mm
  for (let i = 0; i <= 140; i++) {
    ctx.strokeStyle = i % 10 === 0 ? 'rgba(255,255,255,0.5)' : i % 5 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.09)'
    ctx.lineWidth = i % 10 === 0 ? 1.6 : 1
    ctx.beginPath(); ctx.moveTo(i * S, 0); ctx.lineTo(i * S, c.height); ctx.stroke()
    if (i <= 70) { ctx.beginPath(); ctx.moveTo(0, i * S); ctx.lineTo(c.width, i * S); ctx.stroke() }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.6)'
  ctx.font = '600 15px Arial'
  for (let i = 1; i < 14; i++) ctx.fillText(`${i * 10}`, i * S * 10 + 4, 16)
  ctx.fillText('mm', 6, 16)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

export const PKG_STOPS = ['axial', 'led', 'ecap', 'dip', 'chips', 'sot', 'soic', 'qfp', 'qfn']

export function createPackagesScene(container) {
  const HOME = [[0, 124, 132], [0, 0, 4]]
  const stage = createStage(container, { pos: HOME[0], target: HOME[1], floor: false, minDist: 10, maxDist: 260, fov: 30 })
  stage.key.position.set(80, 95, 40)
  const M = makeMats()
  const mat = new THREE.Mesh(new THREE.BoxGeometry(140, 2, 70), [
    ...Array(2).fill(new THREE.MeshStandardMaterial({ color: 0x184a44, roughness: 0.9 })),
    new THREE.MeshStandardMaterial({ map: matTexture(), roughness: 0.82 }),
    ...Array(3).fill(new THREE.MeshStandardMaterial({ color: 0x184a44, roughness: 0.9 })),
  ])
  mat.position.y = -1
  mat.receiveShadow = true
  stage.scene.add(mat)

  const items = {}
  const place = (id, obj, x, z, ry = 0) => {
    obj.position.set(x, 0, z)
    obj.rotation.y = ry
    stage.scene.add(obj)
    ;(items[id] ||= []).push(obj)
  }
  // 后排:直插件
  place('axial', axialResistor(M), -44, -16)
  place('led', led5mm(M), -6, -16)
  place('ecap', radialCap(M), 28, -16)
  place('dip', dip8(M), 54, -15)
  // 前排:贴片件
  place('chips', chipN(M, 3.2, 1.6, 0.55, { mark: '103' }), -56, 12)
  place('chips', chipN(M, 2.0, 1.25, 0.5, { mark: '103' }), -50, 12)
  place('chips', chipN(M, 1.6, 0.8, 0.45, { mark: '103' }), -45, 12)
  place('chips', chipN(M, 1.0, 0.5, 0.35, { mark: '' }), -41.2, 12)
  place('sot', sot23(M), -30, 12)
  place('soic', soic8(M), -17, 12)
  place('soic', soic16(M, { mark: ['CH340G', 'SOIC-16'] }), -3, 12)
  place('qfp', qfp32(M, { mark: ['MEGA328P', 'TQFP-32'] }), 15, 12)
  place('qfn', qfn(M), 31, 12)
  place('coin', coin(M), 54, 14)

  const boxOf = (id) => {
    const b = new THREE.Box3()
    items[id].forEach((o) => b.expandByObject(o))
    return b
  }
  const tags = createTags(stage)
  let onSelect = null
  let current = null
  function refresh() {
    tags.set([
      ...PKG_STOPS.map((id, i) => {
        const b = boxOf(id)
        const c = b.getCenter(new THREE.Vector3())
        c.y = b.max.y + 2.2
        return { id, text: String(i + 1), at: c, className: 'hotspot', on: id === current, onClick: (k) => onSelect?.(k) }
      }),
      { id: 'coin', text: '一元硬币 Ø25mm', at: new THREE.Vector3(54, 2, 30) },
      { id: 'tht', text: '直插件 THT', at: new THREE.Vector3(-56, 2, -29) },
      { id: 'smd', text: '贴片件 SMD', at: new THREE.Vector3(-56, 2, 22) },
    ])
  }
  refresh()

  return {
    stage,
    onSelect(cb) { onSelect = cb },
    focus(id) {
      current = id
      refresh()
      if (!id) return stage.flyTo(HOME[0], HOME[1], 0.9)
      const b = boxOf(id)
      const c = b.getCenter(new THREE.Vector3())
      const size = b.getSize(new THREE.Vector3())
      const d = Math.max(16, Math.max(size.x, size.z) * 2.1)
      stage.flyTo([c.x - d * 0.25, c.y + d * 0.62, c.z + d * 0.78], [c.x, c.y, c.z], 0.9)
    },
    dispose: () => stage.dispose(),
  }
}
