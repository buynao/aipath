import * as THREE from 'three'
import {
  BOARD, HOLES, HOLE_R, PARTS, TRACES, VIAS, SILK_TEXT, REF_OFFSET, TOP_LABELS, BOT_LABELS,
  padsOf, outlineOf, partById,
} from './design.js'

// 用 2D canvas 把设计数据「印」成贴图:颜色 / 粗糙度+金属度 / 凹凸,三张图同一套画法。
// 真实 PCB 的观感来自两件事:阻焊下面有铜的地方颜色更浅(铺铜),走线四周有一圈深色间隙。

export const MASK_COLORS = {
  green: { name: '经典绿', pour: '#0c6b35', gap: '#06431f', silk: '#f3f3ec' },
  blue: { name: '深海蓝', pour: '#123f8c', gap: '#0a2759', silk: '#f3f3ec' },
  red: { name: '中国红', pour: '#9c1f1c', gap: '#640f0d', silk: '#f3f3ec' },
  black: { name: '哑光黑', pour: '#26272b', gap: '#131316', silk: '#f3f3ec' },
  purple: { name: '紫色', pour: '#4a2180', gap: '#2d1154', silk: '#f3f3ec' },
  white: { name: '白色', pour: '#e9e8e2', gap: '#cfcec6', silk: '#1b1b1b' },
}
export const GOLD = '#e2b354'
const FONT = '"Helvetica Neue", Arial, "PingFang SC", sans-serif'

function makeCanvas(S) {
  const c = document.createElement('canvas')
  c.width = Math.round(BOARD.w * S)
  c.height = Math.round(BOARD.h * S)
  const ctx = c.getContext('2d')
  ctx.setTransform(S, 0, 0, S, c.width / 2, c.height / 2)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  return [c, ctx]
}

function ink(ctx, color) {
  if (color === 'erase') {
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillStyle = ctx.strokeStyle = '#000'
  } else {
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = ctx.strokeStyle = color
  }
}

function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.roundRect(x - w / 2, y - h / 2, w, h, r)
}
function circle(ctx, x, y, r) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
}
function polyline(ctx, pts) {
  ctx.beginPath()
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
}
function padShape(ctx, p, grow = 0) {
  if (p.r) {
    if (p.square) rrect(ctx, p.x, p.y, (p.r + grow) * 2, (p.r + grow) * 2, 0.15)
    else circle(ctx, p.x, p.y, p.r + grow)
  } else {
    const r = p.slot ? Math.min(p.w, p.h) / 2 + grow : 0.08 + grow
    rrect(ctx, p.x, p.y, p.w + grow * 2, p.h + grow * 2, r)
  }
}

function allPads(side) {
  const pads = PARTS.flatMap(padsOf)
  // 底面只有通孔焊盘(排针孔、USB 外壳固定脚)能看到
  return side === 'top' ? pads : pads.filter((p) => p.r || p.slot)
}

// 铜层:铺铜 → 间隙 → 走线 → 焊盘 → 孔。style 的每一项是颜色、'erase' 或 null(跳过)
function paintCopper(ctx, side, c) {
  const pads = allPads(side)
  const traces = TRACES.filter((t) => t.layer === side)
  if (c.pour) {
    ink(ctx, c.pour)
    ctx.fillRect(-BOARD.w / 2, -BOARD.h / 2, BOARD.w, BOARD.h)
  }
  if (c.gap) {
    ink(ctx, c.gap)
    ctx.lineWidth = 1.0
    rrect(ctx, 0, 0, BOARD.w, BOARD.h, BOARD.r)
    ctx.stroke()
    traces.forEach((t) => {
      ctx.lineWidth = t.w + 0.56
      polyline(ctx, t.pts)
      ctx.stroke()
    })
    pads.forEach((p) => { padShape(ctx, p, 0.26); ctx.fill() })
    VIAS.forEach(([x, y], i) => { if (i < 6) { circle(ctx, x, y, 0.72); ctx.fill() } })
    HOLES.forEach(([x, y]) => { circle(ctx, x, y, 3.3); ctx.fill() })
  }
  if (c.trace) {
    ink(ctx, c.trace)
    traces.forEach((t) => {
      ctx.lineWidth = t.w
      polyline(ctx, t.pts)
      ctx.stroke()
    })
  }
  if (c.via) {
    ink(ctx, c.via)
    VIAS.forEach(([x, y]) => { circle(ctx, x, y, 0.46); ctx.fill() })
  }
  if (c.pad) {
    ink(ctx, c.pad)
    pads.forEach((p) => { padShape(ctx, p); ctx.fill() })
    HOLES.forEach(([x, y]) => { circle(ctx, x, y, 2.75); ctx.fill() })
  }
  if (c.hole) {
    ink(ctx, c.hole)
    pads.forEach((p) => {
      if (p.r) { circle(ctx, p.x, p.y, p.hole); ctx.fill() }
      if (p.slot) { rrect(ctx, p.x, p.y, p.w - 0.7, p.h - 0.7, 0.25); ctx.fill() }
    })
    VIAS.forEach(([x, y]) => { circle(ctx, x, y, 0.2); ctx.fill() })
    HOLES.forEach(([x, y]) => { circle(ctx, x, y, HOLE_R); ctx.fill() })
  }
  ink(ctx, '#000')
}

function text(ctx, t, x, y, size, { rot = 0, bold = false, align = 'center' } = {}) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.font = `${bold ? 800 : 600} ${size}px ${FONT}`
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.fillText(t, 0, 0)
  ctx.restore()
}

// 丝印:器件外框、位号、极性标记、排针标签
function paintSilk(ctx, side, color) {
  ink(ctx, color)
  ctx.lineWidth = 0.16
  if (side === 'bottom') {
    // 背面的字要镜像着画,翻过来看才是正的
    ctx.save()
    ctx.scale(-1, 1)
    text(ctx, 'PCB·ONE', 0, -3, 4.2, { bold: true })
    text(ctx, 'learn-pcb · 教学开发板 · rev A', 0, 2.2, 1.7)
    text(ctx, '2 层板 · FR-4 · 1.6mm · 沉金', 0, 5.4, 1.4)
    BOT_LABELS.forEach((l, i) => text(ctx, l, -(-14 + i * 2.54), 21.6, 1.0, { rot: -Math.PI / 2, align: 'left' }))
    TOP_LABELS.forEach((l, i) => text(ctx, l, -(-14 + i * 2.54), -21.6, 1.0, { rot: -Math.PI / 2, align: 'right' }))
    ctx.restore()
    return
  }
  PARTS.forEach((part) => {
    const o = outlineOf(part)
    if (!o) return
    if (part.type === 'qfp32' || part.type === 'soic16') {
      // 芯片:四角折线框 + 1 脚圆点
      const k = 1.0
      const x0 = o.x - o.w / 2, x1 = o.x + o.w / 2, y0 = o.y - o.h / 2, y1 = o.y + o.h / 2
      if (part.type === 'qfp32') {
        ;[[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]].forEach(([x, y, sx, sy]) => {
          polyline(ctx, [[x + sx * k, y], [x, y], [x, y + sy * k]])
          ctx.stroke()
        })
        circle(ctx, x0 - 1.5, y0 - 1.5, 0.32)
        ctx.fill()
      } else {
        polyline(ctx, [[x0, y0], [x0, y1]]); ctx.stroke()
        polyline(ctx, [[x1, y0], [x1, y1]]); ctx.stroke()
        circle(ctx, x0 - 0.3, y1 + 2.4, 0.32)
        ctx.fill()
      }
    } else if (part.type === 'header') {
      rrect(ctx, o.x, o.y, o.w, o.h, 0.2)
      ctx.stroke()
    } else if (part.type === 'ecap') {
      rrect(ctx, o.x, o.y, o.w, o.h, 0.6)
      ctx.stroke()
      const plus = padsOf(part).find((p) => p.name === '+')
      text(ctx, '+', plus.x + (plus.x > part.x ? 1.2 : -1.2), part.y - 2.2, 1.9, { bold: true })
    } else if (part.type === 'button' || part.type === 'xtal' || part.type === 'sot223') {
      rrect(ctx, o.x, o.y, o.w, o.h, 0.3)
      ctx.stroke()
    } else {
      // 贴片小件:两端的括号线
      const horizontal = o.w > o.h
      const a = horizontal ? o.w / 2 : o.h / 2
      const b = horizontal ? o.h / 2 : o.w / 2
      ;[-1, 1].forEach((s) => {
        const pts = [[-a + 0.5, s * b], [a - 0.5, s * b]].map(([u, v]) => (horizontal ? [o.x + u, o.y + v] : [o.x + v, o.y + u]))
        polyline(ctx, pts)
        ctx.stroke()
      })
      if (part.type === 'led' || part.type === 'diode') {
        // 负极(阴极)一侧加粗竖线
        const k = padsOf(part).find((p) => p.name === (part.type === 'led' ? 'B' : 'K'))
        const dx = k.x > part.x ? 1 : -1
        ctx.lineWidth = 0.3
        polyline(ctx, [[o.x + dx * (o.w / 2), o.y - o.h / 2], [o.x + dx * (o.w / 2), o.y + o.h / 2]])
        ctx.stroke()
        ctx.lineWidth = 0.16
      }
    }
    const off = REF_OFFSET[part.id]
    if (off) text(ctx, part.id, part.x + off[0], part.y + off[1], 1.05)
  })
  SILK_TEXT.forEach((s) => text(ctx, s.t, s.x, s.y, s.size, s))
  TOP_LABELS.forEach((l, i) => text(ctx, l, -14 + i * 2.54, -22.1, 1.0, { rot: -Math.PI / 2, align: 'right' }))
  BOT_LABELS.forEach((l, i) => text(ctx, l, -14 + i * 2.54, 22.1, 1.0, { rot: -Math.PI / 2, align: 'left' }))
  // USB 口旁的小箭头装饰线
  polyline(ctx, [[-31.2, -6.4], [-31.2, 6.4]])
  ctx.stroke()
  ink(ctx, '#000')
}

function tex(canvas, color = true) {
  const t = new THREE.CanvasTexture(canvas)
  if (color) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

// 只要正面的彩色图(一张普通 canvas),给 2D 的「读丝印」练习当底图
export function makeTopCanvas(maskKey = 'green', S = 16) {
  const m = MASK_COLORS[maskKey]
  const [c, ctx] = makeCanvas(S)
  paintCopper(ctx, 'top', { pour: m.pour, gap: m.gap, trace: m.pour, via: m.pour, pad: GOLD, hole: '#1a1410' })
  paintSilk(ctx, 'top', m.silk)
  return c
}

// 工厂制板的 6 个阶段(正面俯视),给「一块板是怎么造出来的」那一课用
export function makeFabCanvas(step, S = 12) {
  const m = MASK_COLORS.green
  const [c, ctx] = makeCanvas(S)
  const CU = '#c8793a'
  const FR4 = '#b9a868'
  if (step <= 1) {
    ink(ctx, CU)
    ctx.fillRect(-BOARD.w / 2, -BOARD.h / 2, BOARD.w, BOARD.h)
    if (step === 1) paintCopper(ctx, 'top', { hole: '#2a2114' })
  } else if (step === 2) {
    paintCopper(ctx, 'top', { pour: CU, gap: FR4, trace: CU, via: CU, pad: CU, hole: '#2a2114' })
  } else {
    paintCopper(ctx, 'top', { pour: m.pour, gap: m.gap, trace: m.pour, via: m.pour, pad: step === 3 ? CU : GOLD, hole: '#1a1410' })
    if (step >= 5) paintSilk(ctx, 'top', m.silk)
  }
  return c
}

// 成品板的三张贴图(某一面)
export function makeFaceTextures(side, maskKey = 'green', S = 20) {
  const m = MASK_COLORS[maskKey]
  const [c1, color] = makeCanvas(S)
  paintCopper(color, side, { pour: m.pour, gap: m.gap, trace: m.pour, via: m.pour, pad: GOLD, hole: '#1a1410' })
  paintSilk(color, side, m.silk)

  const [c2, orm] = makeCanvas(S)
  const maskORM = 'rgb(0,96,0)'
  paintCopper(orm, side, { pour: maskORM, pad: 'rgb(0,70,255)', hole: 'rgb(0,230,0)' })
  paintSilk(orm, side, 'rgb(0,215,0)')

  const [c3, bump] = makeCanvas(S)
  paintCopper(bump, side, { pour: '#8c8c8c', gap: '#5e5e5e', trace: '#8c8c8c', via: '#8c8c8c', pad: '#707070', hole: '#000' })
  paintSilk(bump, side, '#b4b4b4')

  return { map: tex(c1), orm: tex(c2, false), bump: tex(c3, false) }
}

// 分层贴图(带透明通道),给「把板子切开」那一课的爆炸图用
export function makeLayerTextures(side, maskKey = 'green', S = 16) {
  const m = MASK_COLORS[maskKey]
  const [cs, silk] = makeCanvas(S)
  paintSilk(silk, side, m.silk)

  // 阻焊:整面刷漆,只在焊盘处开窗。漆很薄,会透出下面铜的轮廓,所以沿用成品板的深浅两色
  const [cm, mask] = makeCanvas(S)
  paintCopper(mask, side, { pour: m.pour, gap: m.gap, trace: m.pour, via: m.pour })
  ink(mask, 'erase')
  allPads(side).forEach((p) => { padShape(mask, p, 0.07); mask.fill() })
  HOLES.forEach(([x, y]) => { circle(mask, x, y, 2.8); mask.fill() })
  paintCopper(mask, side, { hole: 'erase' })

  const [cc, cu] = makeCanvas(S)
  ink(cu, '#c8793a')
  cu.fillRect(-BOARD.w / 2, -BOARD.h / 2, BOARD.w, BOARD.h)
  paintCopper(cu, side, { gap: 'erase' })
  paintCopper(cu, side, { trace: '#d08444', via: '#d08444', pad: GOLD, hole: 'erase' })

  return { silk: tex(cs), mask: tex(cm), copper: tex(cc) }
}

// FR-4 基材:米黄色的玻纤板,带一点编织纹理和钻好的孔
export function makeCoreTexture(S = 12) {
  const [c, ctx] = makeCanvas(S)
  ink(ctx, '#b9a868')
  ctx.fillRect(-BOARD.w / 2, -BOARD.h / 2, BOARD.w, BOARD.h)
  ctx.globalAlpha = 0.1
  ctx.lineWidth = 0.12
  ink(ctx, '#6d5f2c')
  for (let x = -BOARD.w / 2; x < BOARD.w / 2; x += 0.6) { polyline(ctx, [[x, -BOARD.h / 2], [x, BOARD.h / 2]]); ctx.stroke() }
  for (let y = -BOARD.h / 2; y < BOARD.h / 2; y += 0.6) { polyline(ctx, [[-BOARD.w / 2, y], [BOARD.w / 2, y]]); ctx.stroke() }
  ctx.globalAlpha = 1
  paintCopper(ctx, 'top', { hole: '#40371f' })
  return tex(c)
}

// 芯片 / 器件顶面的激光打标
export function makeMarkTexture(lines, { w = 256, h = 256, color = '#b9b9b4', dot = 'bl', bg = null, size = 0.2 } = {}) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h) }
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const arr = Array.isArray(lines) ? lines : [lines]
  const fs = h * size
  ctx.font = `600 ${fs}px "Helvetica Neue", Arial, sans-serif`
  arr.forEach((l, i) => ctx.fillText(l, w / 2, h / 2 + (i - (arr.length - 1) / 2) * fs * 1.25, w * 0.9))
  if (dot) {
    // 1 脚标记:'tl' 左上 / 'bl' 左下
    ctx.globalAlpha = 0.55
    ctx.beginPath()
    ctx.arc(w * 0.12, dot === 'tl' ? h * 0.12 : h * 0.85, Math.min(w, h) * 0.05, 0, Math.PI * 2)
    ctx.fill()
  }
  return tex(c)
}

export { partById }
