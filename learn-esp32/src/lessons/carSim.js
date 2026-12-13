// 避障小车的 2D 模拟(单位:厘米)。纯逻辑 + canvas 绘制,框架无关。
export const ROOM = { w: 600, h: 360 }
export const OBSTACLES = [
  { type: 'rect', x: 150, y: 90, w: 70, h: 40 },     // 箱子
  { type: 'rect', x: 380, y: 0, w: 24, h: 140 },     // 隔墙
  { type: 'circle', x: 300, y: 250, r: 34 },         // 椅子
  { type: 'rect', x: 470, y: 230, w: 80, h: 60 },    // 柜子
  { type: 'circle', x: 90, y: 280, r: 22 },          // 花盆
]
export const CAR_R = 13

function rayRect(ox, oy, dx, dy, r) {
  let tmin = -Infinity
  let tmax = Infinity
  for (const [o, d, lo, hi] of [[ox, dx, r.x, r.x + r.w], [oy, dy, r.y, r.y + r.h]]) {
    if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return Infinity; continue }
    let t1 = (lo - o) / d
    let t2 = (hi - o) / d
    if (t1 > t2) [t1, t2] = [t2, t1]
    tmin = Math.max(tmin, t1)
    tmax = Math.min(tmax, t2)
  }
  return tmax >= Math.max(tmin, 0) && tmin > 0 ? tmin : Infinity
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
function rayWalls(ox, oy, dx, dy) {
  let t = Infinity
  if (dx > 0) t = Math.min(t, (ROOM.w - ox) / dx)
  if (dx < 0) t = Math.min(t, -ox / dx)
  if (dy > 0) t = Math.min(t, (ROOM.h - oy) / dy)
  if (dy < 0) t = Math.min(t, -oy / dy)
  return t
}
export function castRay(x, y, a) {
  const dx = Math.cos(a)
  const dy = Math.sin(a)
  let t = rayWalls(x, y, dx, dy)
  OBSTACLES.forEach((o) => { t = Math.min(t, o.type === 'rect' ? rayRect(x, y, dx, dy, o) : rayCircle(x, y, dx, dy, o)) })
  return t
}
// HC-SR04 的波束大约 ±15°,取扇形里最近的回波
export function sonar(x, y, a, max = 200) {
  let d = Infinity
  for (let k = -2; k <= 2; k++) d = Math.min(d, castRay(x, y, a + (k * 7.5 * Math.PI) / 180))
  d -= CAR_R
  return Math.min(max, Math.max(2, d))
}
export function collides(x, y) {
  if (x < CAR_R || y < CAR_R || x > ROOM.w - CAR_R || y > ROOM.h - CAR_R) return true
  return OBSTACLES.some((o) => {
    if (o.type === 'circle') return Math.hypot(x - o.x, y - o.y) < o.r + CAR_R
    const cx = Math.max(o.x, Math.min(x, o.x + o.w))
    const cy = Math.max(o.y, Math.min(y, o.y + o.h))
    return Math.hypot(x - cx, y - cy) < CAR_R
  })
}

// 状态机:和课文里的 C++ 代码一一对应
export function createCar() {
  return { x: 70, y: 60, a: 0.25, state: 'FORWARD', since: 0, dist: 200, turnDir: 1, bumps: 0, meters: 0, look: null, trail: [] }
}
export function step(car, p, dt, t) {
  const v = 25 + (p.speed / 100) * 55          // 厘米 / 秒
  const omega = 3.2                              // 原地转向的角速度(弧度 / 秒)
  car.dist = sonar(car.x, car.y, car.a)
  const go = (s) => { car.state = s; car.since = t }
  const move = (sign) => {
    const nx = car.x + Math.cos(car.a) * v * sign * dt
    const ny = car.y + Math.sin(car.a) * v * sign * dt
    if (collides(nx, ny)) {
      if (car.state === 'FORWARD') { car.bumps++; go('BACK') }
      return
    }
    car.meters += Math.hypot(nx - car.x, ny - car.y) / 100
    car.x = nx
    car.y = ny
  }
  switch (car.state) {
    case 'FORWARD':
      move(1)
      if (car.dist < p.threshold) go('BACK')
      break
    case 'BACK':
      move(-0.7)
      if (t - car.since > 0.45) {
        if (p.smart) {
          // 聪明策略:舵机把超声波转向左右各看一眼,往空的那边转
          const l = sonar(car.x, car.y, car.a - Math.PI / 2.4)
          const r = sonar(car.x, car.y, car.a + Math.PI / 2.4)
          car.look = { l, r, until: t + 0.5 }
          car.turnDir = r >= l ? 1 : -1
          go('LOOK')
        } else {
          car.turnDir = Math.random() < 0.5 ? -1 : 1
          go('TURN')
        }
      }
      break
    case 'LOOK':
      if (t - car.since > 0.5) go('TURN')
      break
    case 'TURN':
      car.a += car.turnDir * omega * dt
      if (t - car.since > p.turnMs / 1000) go('FORWARD')
      break
    default:
  }
  if (!car.trail.length || Math.hypot(car.trail[car.trail.length - 1][0] - car.x, car.trail[car.trail.length - 1][1] - car.y) > 4) {
    car.trail.push([car.x, car.y])
    if (car.trail.length > 400) car.trail.shift()
  }
}

export function draw(ctx, car, scale, colors, t) {
  const S = scale
  ctx.save()
  ctx.scale(S, S)
  ctx.fillStyle = colors.floor
  ctx.fillRect(0, 0, ROOM.w, ROOM.h)
  // 地板格子
  ctx.strokeStyle = colors.grid
  ctx.lineWidth = 1 / S
  for (let x = 50; x < ROOM.w; x += 50) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ROOM.h); ctx.stroke() }
  for (let y = 50; y < ROOM.h; y += 50) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(ROOM.w, y); ctx.stroke() }
  // 障碍物
  ctx.fillStyle = colors.obstacle
  OBSTACLES.forEach((o) => {
    ctx.beginPath()
    if (o.type === 'rect') ctx.roundRect(o.x, o.y, o.w, o.h, 4)
    else ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2)
    ctx.fill()
  })
  // 轨迹
  ctx.strokeStyle = colors.trail
  ctx.lineWidth = 2
  ctx.beginPath()
  car.trail.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.stroke()
  // 超声波扇区
  const beam = (a, d, col) => {
    ctx.fillStyle = col
    ctx.beginPath()
    ctx.moveTo(car.x, car.y)
    ctx.arc(car.x, car.y, d + CAR_R, a - 0.26, a + 0.26)
    ctx.closePath()
    ctx.fill()
  }
  beam(car.a, car.dist, colors.beam)
  if (car.look && t < car.look.until) {
    beam(car.a - Math.PI / 2.4, car.look.l, colors.look)
    beam(car.a + Math.PI / 2.4, car.look.r, colors.look)
  }
  // 车身
  ctx.translate(car.x, car.y)
  ctx.rotate(car.a)
  ctx.fillStyle = '#222'
  ctx.fillRect(-9, -CAR_R - 3, 14, 5)
  ctx.fillRect(-9, CAR_R - 2, 14, 5)
  ctx.fillStyle = car.state === 'FORWARD' ? colors.car : car.state === 'BACK' ? '#c4473f' : '#d39a2f'
  ctx.beginPath()
  ctx.roundRect(-CAR_R, -CAR_R + 2, CAR_R * 2, CAR_R * 2 - 4, 5)
  ctx.fill()
  ctx.fillStyle = '#c9ccd0'
  ctx.fillRect(CAR_R - 4, -6, 5, 4)
  ctx.fillRect(CAR_R - 4, 2, 5, 4)
  ctx.restore()
}
