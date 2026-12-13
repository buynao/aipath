import * as THREE from 'three'
import { BOARD, HOLES, HOLE_R, PARTS, padsOf } from './design.js'
import { makeFaceTextures } from './textures.js'
import { BUILDERS, makeMats } from './parts.js'

// 板框轮廓(圆角矩形 + 4 个安装孔),顶面 / 底面 / 侧壁共用
export function boardShape() {
  const { w, h, r } = BOARD
  const s = new THREE.Shape()
  const x = -w / 2, y = -h / 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y)
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false)
  s.lineTo(x + w, y + h - r)
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false)
  s.lineTo(x + r, y + h)
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false)
  s.lineTo(x, y + r)
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false)
  HOLES.forEach(([hx, hy]) => {
    const p = new THREE.Path()
    p.absarc(hx, hy, HOLE_R, 0, Math.PI * 2, true)
    s.holes.push(p)
  })
  return s
}

// 把 ShapeGeometry 摆成水平面,并把 UV 对到整板贴图上。up=true 朝上(顶面),false 朝下(底面)
export function faceGeometry(up) {
  const geo = new THREE.ShapeGeometry(boardShape(), 24)
  const pos = geo.attributes.position
  const uv = geo.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    const u = (pos.getX(i) + BOARD.w / 2) / BOARD.w
    const v = (pos.getY(i) + BOARD.h / 2) / BOARD.h
    uv.setXY(i, u, up ? v : 1 - v)
  }
  geo.rotateX(up ? -Math.PI / 2 : Math.PI / 2)
  return geo
}

export function edgeGeometry(t = BOARD.t) {
  const geo = new THREE.ExtrudeGeometry(boardShape(), { depth: t, bevelEnabled: false, curveSegments: 24 })
  geo.rotateX(Math.PI / 2)
  return geo
}

function faceMaterial(tex) {
  return new THREE.MeshStandardMaterial({
    map: tex.map, roughnessMap: tex.orm, metalnessMap: tex.orm, roughness: 1, metalness: 1,
    bumpMap: tex.bump, bumpScale: 1.2,
  })
}

// 焊点:烙铁焊好的通孔焊点是一个内凹的小圆锥
export function filletGeometry(padR = 0.85, pinR = 0.34, h = 1.0, seg = 20) {
  const pts = []
  for (let i = 0; i <= 10; i++) {
    const k = i / 10
    pts.push(new THREE.Vector2(padR - (padR - pinR) * Math.pow(k, 0.45), h * k))
  }
  pts.push(new THREE.Vector2(0, h))
  return new THREE.LatheGeometry(pts, seg)
}

// 组装整块开发板。返回 { group, parts, setLed, setMask, M }
export function buildBoard({ mask = 'green', components = true, textureScale = 20 } = {}) {
  const group = new THREE.Group()
  const M = makeMats()
  const parts = {}

  let texTop = makeFaceTextures('top', mask, textureScale)
  let texBot = makeFaceTextures('bottom', mask, Math.min(textureScale, 14))
  const top = new THREE.Mesh(faceGeometry(true), faceMaterial(texTop))
  top.receiveShadow = true
  const bottom = new THREE.Mesh(faceGeometry(false), faceMaterial(texBot))
  bottom.position.y = -BOARD.t
  bottom.castShadow = true
  const hidden = new THREE.MeshBasicMaterial({ visible: false })
  const fr4 = new THREE.MeshStandardMaterial({ color: 0x9c8f58, roughness: 0.75, metalness: 0 })
  const edge = new THREE.Mesh(edgeGeometry(), [hidden, fr4])
  edge.castShadow = true
  const pcb = new THREE.Group()
  pcb.add(top, bottom, edge)
  pcb.userData.isPcb = true
  group.add(pcb)

  if (components) {
    PARTS.forEach((p) => {
      const g = BUILDERS[p.type](M, p)
      g.position.set(p.x, 0, p.y)
      g.rotation.y = -(p.rot || 0)
      g.userData.id = p.id
      g.traverse((o) => { o.userData.partId = p.id })
      parts[p.id] = g
      group.add(g)
    })
    // 排针在背面的焊点
    const pads = PARTS.filter((p) => p.type === 'header').flatMap(padsOf)
    const joints = new THREE.InstancedMesh(filletGeometry(), M.solder, pads.length)
    const m = new THREE.Matrix4()
    const flip = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI)
    pads.forEach((p, i) => {
      m.compose(new THREE.Vector3(p.x, -BOARD.t, p.y), flip, new THREE.Vector3(1, 1, 1))
      joints.setMatrixAt(i, m)
    })
    group.add(joints)
  }

  return {
    group, parts, pcb, top, bottom, M,
    setLed(id, level) { parts[id]?.userData.setLevel?.(level) },
    setMask(key) {
      const a = makeFaceTextures('top', key, textureScale)
      const b = makeFaceTextures('bottom', key, Math.min(textureScale, 14))
      ;[[top, a, texTop], [bottom, b, texBot]].forEach(([meshObj, next, prev]) => {
        Object.values(prev).forEach((t) => t.dispose())
        Object.assign(meshObj.material, { map: next.map, roughnessMap: next.orm, metalnessMap: next.orm, bumpMap: next.bump })
        meshObj.material.needsUpdate = true
      })
      texTop = a
      texBot = b
    },
    // 某个器件在世界坐标下的包围盒
    box(id) { return new THREE.Box3().setFromObject(parts[id]) },
  }
}
