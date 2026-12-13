import * as THREE from 'three'
import { createBoardScene } from './boardScene.js'
import { createTags } from '../fx.js'
import { pin } from '../design.js'
import { aim } from '../solder.js'
import { damp } from '../stage.js'

// 万用表排错:在开发板上标出一串测试点,红表笔点哪里、表上就显示那里的电压
export const POINTS = [
  { id: 'usb', label: 'A', name: 'USB 口的 5V 脚', at: pin('J1', 'P6') },
  { id: 'd1k', label: 'B', name: '二极管 D1 之后', at: pin('D1', 'K') },
  { id: 'u2in', label: 'C', name: '稳压芯片 U2 输入脚', at: pin('U2', '3') },
  { id: 'u2out', label: 'D', name: '稳压芯片 U2 输出', at: pin('U2', 'TAB') },
  { id: 'vcc', label: 'E', name: '单片机电源脚旁(C6)', at: pin('C6', 'A') },
  { id: 'hdr', label: 'F', name: '排针 3V3 脚', at: pin('J3', '3') },
  { id: 'led', label: 'G', name: '电源灯电阻 R1 进线端', at: pin('R1', 'B') },
  { id: 'led2', label: 'H', name: '电源灯 D2 正极(R1 之后)', at: pin('D2', 'B') },
  { id: 'gnd', label: '⏚', name: '排针 GND 脚', at: pin('J3', '1') },
]

function buildProbe(color) {
  const g = new THREE.Group()
  const steel = new THREE.MeshStandardMaterial({ color: 0xd0d3d6, metalness: 1, roughness: 0.2 })
  const body = new THREE.MeshStandardMaterial({ color, roughness: 0.45 })
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.06, 3, 12), steel)
  tip.position.y = 1.5
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 9, 12), steel)
  needle.position.y = 7.5
  const pts = [[0.6, 12], [1.9, 14], [2.2, 17], [1.9, 19], [1.9, 46], [1.4, 52], [0.9, 54], [0, 54]].map(([r, y]) => new THREE.Vector2(r, y))
  const handle = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), body)
  g.add(tip, needle, handle)
  g.traverse((o) => { o.castShadow = true })
  return g
}

export function createDebugScene(container) {
  const base = createBoardScene(container, { pos: [-22, 86, 78], target: [-4, 0, 6] })
  const { stage } = base
  const V = (id) => { const p = POINTS.find((q) => q.id === id); return new THREE.Vector3(p.at[0], 0.1, p.at[1]) }

  const red = buildProbe(0xcc2a22)
  const black = buildProbe(0x1b1b1d)
  aim(red, new THREE.Vector3(0.28, 0.9, 0.36))
  red.scale.setScalar(0.8)
  black.scale.setScalar(0.8)
  aim(black, new THREE.Vector3(-0.32, 0.9, 0.28))
  black.position.copy(V('gnd')).setY(3.4)   // 黑表笔一直搭在 GND 排针顶上
  const redRest = new THREE.Vector3(44, 6, 30)
  red.position.copy(redRest)
  stage.scene.add(red, black)

  const tags = createTags(stage)
  let onProbe = null
  let current = null
  const refresh = () => tags.set(POINTS.filter((p) => p.id !== 'gnd').map((p) => {
    const at = V(p.id)
    at.y = p.id === 'hdr' ? 10 : 2.4
    return { id: p.id, text: p.label, at, className: 'hotspot', on: p.id === current, onClick: (k) => onProbe?.(k) }
  }).concat([{ id: 'gnd', text: '黑表笔 → GND', at: V('gnd').setY(22) }]))
  refresh()

  const target = redRest.clone()
  stage.onFrame((dt) => {
    red.position.x = damp(red.position.x, target.x, 9, dt)
    red.position.y = damp(red.position.y, target.y, 9, dt)
    red.position.z = damp(red.position.z, target.z, 9, dt)
  })

  return {
    ...base,
    onProbe(cb) { onProbe = cb },
    probe(id) {
      current = id
      refresh()
      if (!id) return target.copy(redRest)
      target.copy(V(id))
      if (id === 'hdr') target.y = 8.7   // 排针:点在针尖上
    },
  }
}
