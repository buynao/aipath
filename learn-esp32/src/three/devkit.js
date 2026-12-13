import * as THREE from 'three'
import { makeMats, usbc, sot223, qfn, soic8, xtal, button, led, res, cap, mesh, markPlane } from './parts.js'
import { filletGeometry } from './board.js'

// ESP32-DevKitC(38 针)的 3D 模型。横放:USB 在左(-x),天线在右(+x)。单位毫米,板子正面 y = 0。
// 引脚顺序按官方 DevKitC V4:天线朝上竖着看时的左列 = 这里的上排(z 为负),右列 = 下排。
export const DK = { w: 54.4, h: 27.9, t: 1.6 }
export const TOP_PINS = ['3V3', 'EN', 'VP', 'VN', '34', '35', '32', '33', '25', '26', '27', '14', '12', 'GND', '13', 'D2', 'D3', 'CMD', '5V']
export const BOT_PINS = ['GND', '23', '22', 'TX', 'RX', '21', 'GND', '19', '18', '5', '17', '16', '4', '0', '2', '15', 'D1', 'D0', 'CLK']
// 第 i 个引脚(从天线那头数起)的 x 坐标
export const pinX = (i) => 22.86 - i * 2.54
export const ROW_Z = 12.7 - 1.27

function boardTexture() {
  const S = 22
  const c = document.createElement('canvas')
  c.width = Math.round(DK.w * S)
  c.height = Math.round(DK.h * S)
  const ctx = c.getContext('2d')
  ctx.setTransform(S, 0, 0, S, c.width / 2, c.height / 2)
  ctx.fillStyle = '#17181b'
  ctx.fillRect(-DK.w / 2, -DK.h / 2, DK.w, DK.h)
  // 隔着阻焊隐约可见的走线:每个引脚往板内拉一小段
  ctx.strokeStyle = '#25272c'
  ctx.lineWidth = 0.32
  ctx.lineCap = 'round'
  for (let i = 0; i < 19; i++) {
    ;[-1, 1].forEach((s) => {
      ctx.beginPath()
      ctx.moveTo(pinX(i), s * ROW_Z)
      ctx.lineTo(pinX(i), s * 9.4)
      ctx.lineTo(pinX(i) * 0.92, s * 8.2)
      ctx.stroke()
    })
  }
  // 焊盘
  for (let i = 0; i < 19; i++) {
    ;[-1, 1].forEach((s) => {
      ctx.fillStyle = '#d9a845'
      if (i === 0 && s < 0) ctx.fillRect(pinX(i) - 0.85, s * ROW_Z - 0.85, 1.7, 1.7)
      else { ctx.beginPath(); ctx.arc(pinX(i), s * ROW_Z, 0.85, 0, Math.PI * 2); ctx.fill() }
    })
  }
  // 丝印:引脚名(朝向板内)
  ctx.fillStyle = '#f2f2ec'
  ctx.font = '700 1.05px "Helvetica Neue", Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  TOP_PINS.forEach((n, i) => ctx.fillText(n, pinX(i), -ROW_Z + 1.75))
  BOT_PINS.forEach((n, i) => ctx.fillText(n, pinX(i), ROW_Z - 1.75))
  ctx.font = '800 1.5px "Helvetica Neue", Arial, sans-serif'
  ctx.save()
  ctx.translate(-7.5, 0)
  ctx.fillText('ESP32-DevKitC', 0, -0.6)
  ctx.font = '600 0.95px "Helvetica Neue", Arial, sans-serif'
  ctx.fillText('V4 · learn-esp32', 0, 1.1)
  ctx.restore()
  ctx.font = '700 1.1px "Helvetica Neue", Arial, sans-serif'
  ctx.fillText('EN', -21.6, -5.6)
  ctx.fillText('BOOT', -21.6, 5.6)
  ctx.fillText('PWR', -4.2, 6.4)
  ctx.strokeStyle = '#f2f2ec'
  ctx.lineWidth = 0.14
  ctx.strokeRect(-DK.w / 2 + 0.6, -DK.h / 2 + 0.6, DK.w - 1.2, DK.h - 1.2)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

// 模组底板 + PCB 天线(蛇形走线)
function antennaTexture() {
  const c = document.createElement('canvas')
  c.width = 360
  c.height = 400
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#1b1d24'
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.strokeStyle = '#c89a3a'
  ctx.lineWidth = 9
  ctx.lineJoin = 'miter'
  ctx.beginPath()
  ctx.moveTo(30, 380)
  ctx.lineTo(30, 40)
  for (let k = 0; k < 5; k++) {
    const x = 30 + k * 60
    ctx.lineTo(x + 30, 40)
    ctx.lineTo(x + 30, 300)
    ctx.lineTo(x + 60, 300)
    ctx.lineTo(x + 60, 40)
  }
  ctx.stroke()
  ctx.fillStyle = '#e9e7df'
  ctx.font = '600 26px Arial'
  ctx.fillText('PCB ANTENNA', 110, 360)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export function buildDevKit() {
  const M = makeMats()
  const g = new THREE.Group()
  const parts = {}
  const tag = (id, obj) => { obj.traverse((o) => { o.userData.partId = id }); parts[id] = obj; g.add(obj); return obj }

  // —— 板子 ——
  const top = new THREE.MeshStandardMaterial({ map: boardTexture(), roughness: 0.42 })
  const edge = new THREE.MeshStandardMaterial({ color: 0x8c8253, roughness: 0.75 })
  const pcb = mesh(new THREE.BoxGeometry(DK.w, DK.t, DK.h), [edge, edge, top, new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.5 }), edge, edge], 0, -DK.t / 2, 0)
  g.add(pcb)

  // —— 模组:底板 + 屏蔽罩 + 罩下的芯片 ——
  const mod = new THREE.Group()
  const MX0 = 1.0, MX1 = 26.5            // 模组 x 范围(天线端略伸出板外)
  const mlen = MX1 - MX0
  const modPcb = mesh(new THREE.BoxGeometry(mlen, 0.8, 18), new THREE.MeshStandardMaterial({ color: 0x1b1d24, roughness: 0.45 }), (MX0 + MX1) / 2, 0.4, 0)
  mod.add(modPcb)
  const ant = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 17.6), new THREE.MeshStandardMaterial({ map: antennaTexture(), roughness: 0.4, metalness: 0.3 }))
  ant.rotation.x = -Math.PI / 2
  ant.rotation.z = Math.PI / 2
  ant.position.set(MX1 - 3.5, 0.805, 0)
  const antG = new THREE.Group()
  antG.add(ant)
  // 模组边缘的半孔焊盘
  for (let i = 0; i < 13; i++) {
    ;[-1, 1].forEach((s) => mod.add(mesh(new THREE.BoxGeometry(0.9, 0.82, 0.5), M.gold, MX0 + 1.5 + i * 1.27, 0.41, s * 8.85)))
  }
  // 罩子下面:主芯片 + Flash + 晶振 + 一圈小电容
  const inside = new THREE.Group()
  const chip = qfn(M, { mark: ['ESP32', 'D0WD-V3'] })
  chip.position.set(9.2, 0.8, 0.8)
  const flash = soic8(M, { mark: ['FLASH', '4MB'] })
  flash.scale.setScalar(0.62)
  flash.position.set(15.2, 0.8, -3.6)
  const xt = xtal(M, { mark: '40.000' })
  xt.scale.setScalar(0.55)
  xt.position.set(5.3, 0.8, -4.6)
  inside.add(chip, flash, xt)
  ;[[4.6, 3.6], [5.6, 5.2], [13.4, 4.4], [14.6, 1.6], [12.8, -6.2], [6.8, -1.6], [16.4, 5.8]].forEach(([x, z], i) => {
    const p = (i % 2 ? res : cap)(M, { mark: '' })
    p.scale.setScalar(0.5)
    p.position.set(x, 0.8, z)
    inside.add(p)
  })
  mod.add(inside)
  // 屏蔽罩
  const shieldTex = markPlane(15.4, 15.6, 0, ['ESPRESSIF', 'ESP32-WROOM-32E', '', 'Wi-Fi + Bluetooth'], { w: 512, h: 512, dot: false, color: '#5d6268', size: 0.085, bg: '#ffffff' }).material.map
  const shieldTop = new THREE.MeshStandardMaterial({ color: 0xd3d6da, metalness: 1, roughness: 0.32, map: shieldTex, transparent: true })
  const shieldSide = new THREE.MeshStandardMaterial({ color: 0xc6c9cd, metalness: 1, roughness: 0.3, transparent: true })
  const shield = mesh(new THREE.BoxGeometry(17.2, 2.3, 17.0), [shieldSide, shieldSide, shieldTop, shieldSide, shieldSide, shieldSide], MX0 + 0.3 + 8.6, 0.8 + 1.15, 0)
  const shieldG = new THREE.Group()
  shieldG.add(shield)
  mod.add(shieldG)
  mod.position.y = 0
  g.add(mod)
  tag('module', mod)
  tag('antenna', antG)
  parts.chip = chip
  parts.flash = flash
  parts.xtal = xt
  chip.traverse((o) => { o.userData.partId = 'chip' })
  flash.traverse((o) => { o.userData.partId = 'flash' })
  shieldG.traverse((o) => { o.userData.partId = 'module' })

  // —— USB、USB 转串口、稳压、按键、灯 ——
  const usb = usbc(M)
  usb.position.set(-24.0, 0, 0)
  tag('usb', usb)
  const bridge = qfn(M, { mark: ['CP2102N', ''] })
  bridge.scale.setScalar(0.8)
  bridge.position.set(-13.5, 0, -4.5)
  tag('uart', bridge)
  const ldo = sot223(M, { mark: ['AMS1117', '3.3'] })
  ldo.position.set(-12.5, 0, 5.2)
  ldo.rotation.y = Math.PI
  tag('ldo', ldo)
  const mkBtn = (z) => {
    const b = button(M)
    b.scale.set(0.62, 0.62, 0.62)
    b.position.set(-21.6, 0, z)
    return b
  }
  const en = tag('en', mkBtn(-9.4))
  const boot = tag('boot', mkBtn(9.4))
  const pwr = led(M, { color: 0xff3a2a })
  pwr.position.set(-4.2, 0, 8.6)
  tag('led', pwr)
  pwr.userData.setLevel(1)
  ;[[-7, -4.5, 0], [-7, 4.2, 0], [-17, -9.8, Math.PI / 2], [-17.4, 9.6, Math.PI / 2], [-3, -6.5, 0], [-9.5, -9.8, 0], [-4.5, 3.4, Math.PI / 2], [-16.8, 1.2, 0]].forEach(([x, z, r], i) => {
    const p = (i % 3 === 1 ? res : cap)(M, { mark: i % 3 === 1 ? '103' : '' })
    p.position.set(x, 0, z)
    p.rotation.y = r
    g.add(p)
  })

  // —— 排针:塑料座在背面,针朝下,正面露出针尖和焊点 ——
  const pinsG = new THREE.Group()
  // 自己摆塑料座和针:针在正面只露出 1.3 mm
  const blockGeo = new THREE.BoxGeometry(2.44, 2.5, 2.44)
  const blocks = new THREE.InstancedMesh(blockGeo, M.plastic, 38)
  const pinsIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.64, 11.4, 0.64), M.gold, 38)
  const m3 = new THREE.Matrix4()
  for (let i = 0; i < 19; i++) {
    ;[-1, 1].forEach((s, k) => {
      blocks.setMatrixAt(i * 2 + k, m3.makeTranslation(pinX(i), -DK.t - 1.25, s * ROW_Z))
      pinsIM.setMatrixAt(i * 2 + k, m3.makeTranslation(pinX(i), 1.3 - 5.7, s * ROW_Z))
    })
  }
  blocks.castShadow = pinsIM.castShadow = true
  pinsG.add(blocks, pinsIM)
  const fil = new THREE.InstancedMesh(filletGeometry(0.85, 0.36, 0.7), M.solder, 38)
  const m4 = new THREE.Matrix4()
  for (let i = 0; i < 19; i++) [-1, 1].forEach((s, k) => fil.setMatrixAt(i * 2 + k, m4.makeTranslation(pinX(i), 0, s * ROW_Z)))
  fil.castShadow = true
  pinsG.add(fil)
  tag('pins', pinsG)

  return {
    group: g, parts,
    // 揭开屏蔽罩:0 = 盖着,1 = 掀起来
    setReveal(k) {
      shieldG.position.y = k * 9
      shieldG.rotation.z = k * 0.25
      shieldTop.opacity = shieldSide.opacity = 1 - k * 0.65
      shieldTop.depthWrite = shieldSide.depthWrite = k < 0.5
    },
    press(id, v) { parts[id]?.userData.setPressed?.(v) },
  }
}
