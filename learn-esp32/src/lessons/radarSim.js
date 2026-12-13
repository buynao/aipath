// 雷达对比模拟:同一个房间、同一个位置,换不同的传感器看「它眼里的世界」。单位厘米。
import { ROOM, OBSTACLES, castRay } from './carSim.js'

export { ROOM }
export const SENSORS = {
  ultra: { name: '超声波 HC-SR04', fov: 15, range: 400 },
  tof: { name: 'ToF 激光测距 VL53L1X', fov: 2, range: 400 },
  lidar: { name: '360° 激光雷达 LD06', fov: 180, range: 1200 },
  mmwave: { name: '毫米波雷达 LD2450', fov: 60, range: 600 },
}

// 房间里的人:两个在走,一个坐着不动(只有呼吸的微动)
export function people(t) {
  return [
    { id: 'A', x: 470 + Math.cos(t * 0.45) * 70, y: 175 + Math.sin(t * 0.45) * 40, r: 13, moving: true },
    { id: 'B', x: 230 + Math.sin(t * 0.3) * 150, y: 320, r: 13, moving: true },
    { id: 'C', x: 520, y: 70, r: 13, moving: false },
  ]
}

function rayCircle(ox, oy, dx, dy, c) {
  const fx = ox - c.x
  const fy = oy - c.y
  const b = fx * dx + fy * dy
  const cc = fx * fx + fy * fy - c.r * c.r
  const disc = b * b - cc
  if (disc < 0) return Infinity
  const t = -b - Math.sqrt(disc)
  return t > 0 ? t : Infinity
}
// 一条射线打在墙、障碍物或人身上的距离
export function hit(x, y, a, ppl) {
  let d = castRay(x, y, a)
  let who = null
  ppl.forEach((p) => {
    const t = rayCircle(x, y, Math.cos(a), Math.sin(a), p)
    if (t < d) { d = t; who = p.id }
  })
  return { d, who }
}

// 各传感器的读数
export function readSensor(kind, s, ppl, t) {
  const S = SENSORS[kind]
  if (kind === 'ultra' || kind === 'tof') {
    let best = { d: Infinity, who: null }
    const n = kind === 'ultra' ? 7 : 1
    for (let k = 0; k < n; k++) {
      const a = s.a + (n > 1 ? ((k / (n - 1)) * 2 - 1) * S.fov : 0) * Math.PI / 180
      const h = hit(s.x, s.y, a, ppl)
      if (h.d < best.d) best = h
    }
    return { dist: Math.min(best.d, S.range), out: best.d > S.range, who: best.who }
  }
  if (kind === 'lidar') {
    const pts = []
    for (let deg = 0; deg < 360; deg += 1) {
      const a = (deg * Math.PI) / 180
      const h = hit(s.x, s.y, a, ppl)
      if (h.d < S.range) {
        const d = h.d + Math.sin(deg * 12.9 + t * 7) * 0.8
        pts.push([s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, h.who])
      }
    }
    return { pts }
  }
  // 毫米波:只看得见人,看不见墙和家具;给出相对坐标(x 向右,y 向前)
  const targets = []
  ppl.forEach((p) => {
    const dx = p.x - s.x
    const dy = p.y - s.y
    const dist = Math.hypot(dx, dy)
    let ang = Math.atan2(dy, dx) - s.a
    ang = Math.atan2(Math.sin(ang), Math.cos(ang))
    if (dist > S.range || Math.abs(ang) > (S.fov * Math.PI) / 180) return
    const fwd = Math.cos(ang) * dist
    const side = Math.sin(ang) * dist
    targets.push({ id: p.id, x: Math.round(side), y: Math.round(fwd), moving: p.moving, wx: p.x, wy: p.y })
  })
  return { targets }
}

export function drawRoom(ctx, colors) {
  ctx.fillStyle = colors.floor
  ctx.fillRect(0, 0, ROOM.w, ROOM.h)
  ctx.strokeStyle = colors.grid
  ctx.lineWidth = 1
  for (let x = 50; x < ROOM.w; x += 50) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ROOM.h); ctx.stroke() }
  for (let y = 50; y < ROOM.h; y += 50) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(ROOM.w, y); ctx.stroke() }
  ctx.fillStyle = colors.obstacle
  OBSTACLES.forEach((o) => {
    ctx.beginPath()
    if (o.type === 'rect') ctx.roundRect(o.x, o.y, o.w, o.h, 4)
    else ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2)
    ctx.fill()
  })
}

export function drawPerson(ctx, p, color, label = true) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.font = '700 13px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if (label) ctx.fillText(p.id, p.x, p.y + 1)
}

export function palette() {
  const dark = window.matchMedia('(prefers-color-scheme: dark)').matches
  return dark
    ? { floor: '#1d1e21', grid: '#2a2c30', obstacle: '#55585f', ghost: 'rgba(255,255,255,.08)', beam: 'rgba(157,192,151,.28)', point: '#ff6a4d', person: '#7AA8D4', target: '#E8A866', car: '#2a62c9', text: '#e8e6df' }
    : { floor: '#f6f2e8', grid: '#e7e0cf', obstacle: '#8b8275', ghost: 'rgba(26,20,16,.06)', beam: 'rgba(127,163,120,.3)', point: '#d8402a', person: '#5C88B0', target: '#BA8651', car: '#2a62c9', text: '#1A1410' }
}
