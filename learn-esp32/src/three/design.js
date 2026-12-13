// 「PCB·ONE」教学开发板的设计数据:板框、器件摆位、封装焊盘、走线、过孔。
// 这一份数据同时喂给 2D 贴图绘制(textures.js)和 3D 器件摆放(board.js),保证两边对得上。
// 坐标系:俯视图,x 向右、y 向下(对应 three 世界坐标的 x / z),单位毫米,原点在板中心。

export const BOARD = { w: 80, h: 54, t: 1.6, r: 3 }
export const HOLE_R = 1.6
export const HOLES = [[-36, -22.5], [36, -22.5], [-36, 22.5], [36, 22.5]]

const hx = (i) => -14 + i * 2.54
export const TOP_LABELS = ['TX', 'RX', 'GND', 'AREF', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11']
export const BOT_LABELS = ['VIN', 'GND', '5V', '3V3', 'RST', 'REF', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'SDA', 'SCL']

const H = Math.PI / 2

export const PARTS = [
  { id: 'J1', type: 'usbc', x: -36.2, y: 0, rot: 0 },
  { id: 'D1', type: 'diode', x: -26.5, y: 6, rot: 0 },
  { id: 'C1', type: 'ecap', x: -30, y: 13, rot: Math.PI, mark: '100' },
  { id: 'U2', type: 'sot223', x: -20, y: 13, rot: Math.PI, mark: ['AMS1117', '3.3'] },
  { id: 'C2', type: 'cap', x: -13, y: 11, rot: H },
  { id: 'U3', type: 'soic16', x: -22, y: -12, rot: 0, mark: ['CH340G', '2431'] },
  { id: 'C7', type: 'cap', x: -23, y: -6.5, rot: 0 },
  { id: 'U1', type: 'qfp32', x: 4, y: 0, rot: 0, mark: ['MEGA328P', 'AU 2440'] },
  { id: 'Y1', type: 'xtal', x: -7.5, y: -1, rot: H, mark: '16.000' },
  { id: 'C3', type: 'cap', x: -12, y: -2.9, rot: 0 },
  { id: 'C4', type: 'cap', x: -12, y: 0.9, rot: 0 },
  { id: 'C5', type: 'cap', x: 13, y: 7.5, rot: 0 },
  { id: 'C6', type: 'cap', x: -4, y: 9.3, rot: H },
  { id: 'D2', type: 'led', x: 22, y: 5, rot: 0, color: 0x35e06a, silk: 'PWR' },
  { id: 'R1', type: 'res', x: 27, y: 5, rot: 0, mark: '102' },
  { id: 'D3', type: 'led', x: 22, y: 10, rot: 0, color: 0xffa21f, silk: 'L' },
  { id: 'R2', type: 'res', x: 27, y: 10, rot: 0, mark: '331' },
  { id: 'SW1', type: 'button', x: 29, y: -11, rot: 0 },
  { id: 'J2', type: 'header', x: hx(6.5), y: -24, rot: 0, n: 14 },
  { id: 'J3', type: 'header', x: hx(6.5), y: 24, rot: 0, n: 14 },
]

// 每种封装的外形尺寸(丝印框用)与焊盘(局部坐标,未旋转)
const range = (n) => Array.from({ length: n }, (_, i) => i)
const FOOTPRINTS = {
  qfp32: () => ({
    box: [7.6, 7.6],
    pads: [
      ...range(8).map((i) => ({ name: `T${i}`, x: (i - 3.5) * 0.8, y: -4.2, w: 0.45, h: 1.5 })),
      ...range(8).map((i) => ({ name: `B${i}`, x: (i - 3.5) * 0.8, y: 4.2, w: 0.45, h: 1.5 })),
      ...range(8).map((i) => ({ name: `L${i}`, x: -4.2, y: (i - 3.5) * 0.8, w: 1.5, h: 0.45 })),
      ...range(8).map((i) => ({ name: `R${i}`, x: 4.2, y: (i - 3.5) * 0.8, w: 1.5, h: 0.45 })),
    ],
  }),
  soic16: () => ({
    box: [10.4, 3.4],
    pads: [
      ...range(8).map((i) => ({ name: `T${i}`, x: (i - 3.5) * 1.27, y: -2.7, w: 0.65, h: 1.7 })),
      ...range(8).map((i) => ({ name: `B${i}`, x: (i - 3.5) * 1.27, y: 2.7, w: 0.65, h: 1.7 })),
    ],
  }),
  sot223: () => ({
    box: [6.9, 3.0],
    pads: [
      { name: '1', x: -2.3, y: 3.1, w: 1.1, h: 1.9 },
      { name: '2', x: 0, y: 3.1, w: 1.1, h: 1.9 },
      { name: '3', x: 2.3, y: 3.1, w: 1.1, h: 1.9 },
      { name: 'TAB', x: 0, y: -3.1, w: 3.4, h: 1.9 },
    ],
  }),
  cap: () => chip(),
  res: () => chip(),
  led: () => chip(),
  diode: () => ({
    box: [5.9, 3.0],
    pads: [
      { name: 'A', x: -2.1, y: 0, w: 1.6, h: 2.0 },
      { name: 'K', x: 2.1, y: 0, w: 1.6, h: 2.0 },
    ],
  }),
  ecap: () => ({
    box: [5.9, 5.9],
    pads: [
      { name: '+', x: -2.2, y: 0, w: 2.4, h: 1.6 },
      { name: '-', x: 2.2, y: 0, w: 2.4, h: 1.6 },
    ],
  }),
  xtal: () => ({
    box: [5.8, 3.9],
    pads: [
      { name: 'A', x: -1.9, y: 0, w: 1.6, h: 2.4 },
      { name: 'B', x: 1.9, y: 0, w: 1.6, h: 2.4 },
    ],
  }),
  button: () => ({
    box: [6.4, 6.4],
    pads: [
      { name: '1', x: -3.9, y: -2.25, w: 1.6, h: 1.2 },
      { name: '2', x: 3.9, y: -2.25, w: 1.6, h: 1.2 },
      { name: '3', x: -3.9, y: 2.25, w: 1.6, h: 1.2 },
      { name: '4', x: 3.9, y: 2.25, w: 1.6, h: 1.2 },
    ],
  }),
  usbc: () => ({
    box: null,
    pads: [
      ...range(8).map((i) => ({ name: `P${i}`, x: 3.6, y: (i - 3.5) * 0.9, w: 1.3, h: 0.5 })),
      { name: 'S1', x: -1.4, y: -4.6, w: 2.2, h: 1.2, slot: true },
      { name: 'S2', x: -1.4, y: 4.6, w: 2.2, h: 1.2, slot: true },
      { name: 'S3', x: 2.0, y: -4.6, w: 1.8, h: 1.2, slot: true },
      { name: 'S4', x: 2.0, y: 4.6, w: 1.8, h: 1.2, slot: true },
    ],
  }),
  header: (p) => ({
    box: [p.n * 2.54 + 0.3, 2.84],
    pads: range(p.n).map((i) => ({ name: `${i}`, x: (i - (p.n - 1) / 2) * 2.54, y: 0, r: 0.9, hole: 0.5, square: i === 0 })),
  }),
}
function chip() {
  return {
    box: [3.6, 1.9],
    pads: [
      { name: 'A', x: -0.95, y: 0, w: 0.9, h: 1.3 },
      { name: 'B', x: 0.95, y: 0, w: 0.9, h: 1.3 },
    ],
  }
}

function xf(part, x, y) {
  const c = Math.cos(part.rot || 0)
  const s = Math.sin(part.rot || 0)
  return [part.x + c * x - s * y, part.y + s * x + c * y]
}
const quarter = (part) => Math.abs(Math.round((part.rot || 0) / H)) % 2 === 1

// 某个器件的全部焊盘(世界坐标)
export function padsOf(part) {
  const fp = FOOTPRINTS[part.type](part)
  const swap = quarter(part)
  return fp.pads.map((p) => {
    const [x, y] = xf(part, p.x, p.y)
    return { ...p, part: part.id, x, y, w: swap ? p.h : p.w, h: swap ? p.w : p.h }
  })
}
// 丝印外框(世界坐标,中心 + 宽高)
export function outlineOf(part) {
  const fp = FOOTPRINTS[part.type](part)
  if (!fp.box) return null
  const swap = quarter(part)
  return { x: part.x, y: part.y, w: swap ? fp.box[1] : fp.box[0], h: swap ? fp.box[0] : fp.box[1] }
}
export const partById = (id) => PARTS.find((p) => p.id === id)
export function pin(id, name) {
  const p = padsOf(partById(id)).find((q) => q.name === name)
  return [p.x, p.y]
}

// 扇出走线:一排细间距引脚 → 一排排针,先直走、再 45° 斜走、最后直走进焊盘。
// 同方向的线让外侧先拐,保证平行不打架。
function fan(net, srcs, dsts, dirY, eLeft = 0.8, eRight = 0.8) {
  const n = srcs.length
  const left = range(n).filter((i) => dsts[i][0] - srcs[i][0] < -0.01)
  const right = range(n).filter((i) => dsts[i][0] - srcs[i][0] > 0.01)
  return range(n).map((i) => {
    const [x, y] = srcs[i]
    const [X, Y] = dsts[i]
    const dx = X - x
    let e = 0.8
    if (dx < -0.01) e = eLeft + left.indexOf(i) * 0.5
    else if (dx > 0.01) e = eRight + (right.length - 1 - right.indexOf(i)) * 0.5
    const y1 = y + dirY * e
    const y2 = y1 + dirY * Math.abs(dx)
    return { net: `${net}${i}`, w: 0.3, layer: 'top', pts: [[x, y], [x, y1], [X, y2], [X, Y]] }
  })
}

const U1T = range(8).map((i) => pin('U1', `T${i}`))
const U1B = range(6).map((i) => pin('U1', `B${i + 2}`))

export const TRACES = [
  // —— 电源:USB 5V → 防反二极管 → 稳压器 → 3.3V ——
  { net: 'VBUS', w: 0.8, layer: 'top', pts: [pin('J1', 'P6'), [-30.6, 2.25], [-28.6, 4.25], pin('D1', 'A')] },
  { net: '5V', w: 0.8, layer: 'top', pts: [pin('D1', 'K'), [-23.3, 6], [-22.3, 7], pin('U2', '3')] },
  { net: '5V', w: 0.8, layer: 'top', pts: [pin('D1', 'K'), [-24.4, 9.6], pin('C1', '+')] },
  { net: '3V3', w: 0.8, layer: 'top', pts: [pin('U2', '2'), [-20, 8.5], [-18.5, 7], [-0.3, 7], [1.2, 5.5], pin('U1', 'B0')] },
  { net: '3V3', w: 0.6, layer: 'top', pts: [[-13, 7], pin('C2', 'A')] },
  { net: '3V3', w: 0.6, layer: 'top', pts: [[-4, 7], pin('C6', 'A')] },
  { net: '3V3', w: 0.5, layer: 'top', pts: [[31, 5], pin('R1', 'B')] },
  { net: 'PWRLED', w: 0.3, layer: 'top', pts: [pin('R1', 'A'), pin('D2', 'B')] },
  // —— USB 数据线 → USB 转串口芯片 → 单片机 ——
  { net: 'USB_DM', w: 0.3, layer: 'top', pts: [pin('J1', 'P3'), [-30.5, -0.45], [-26.45, -4.5], pin('U3', 'B0')] },
  { net: 'USB_DP', w: 0.3, layer: 'top', pts: [pin('J1', 'P4'), [-29.63, 0.45], [-25.18, -4.0], pin('U3', 'B1')] },
  { net: 'UART_A', w: 0.3, layer: 'top', pts: [pin('U1', 'L0'), [-2.5, -2.8], [-6.5, -6.8], [-16.55, -6.8], [-17.55, -7.8], pin('U3', 'B7')] },
  { net: 'UART_B', w: 0.3, layer: 'top', pts: [pin('U1', 'L1'), [-2.6, -2.0], [-6.6, -6.0], [-17.8, -6.0], [-18.8, -7.0], pin('U3', 'B6')] },
  { net: 'TX', w: 0.3, layer: 'top', pts: [pin('U3', 'T6'), [-18.8, -16.1], [-14, -20.9], pin('J2', '0')] },
  { net: 'RX', w: 0.3, layer: 'top', pts: [pin('U3', 'T7'), [-17.55, -15.3], [-11.46, -21.39], pin('J2', '1')] },
  // —— 晶振 ——
  { net: 'XTAL1', w: 0.3, layer: 'top', pts: [pin('U1', 'L2'), [-3, -1.2], [-4.7, -2.9], pin('Y1', 'A')] },
  { net: 'XTAL2', w: 0.3, layer: 'top', pts: [pin('U1', 'L3'), [-4.5, -0.4], [-5.8, 0.9], pin('Y1', 'B')] },
  { net: 'XTAL1', w: 0.3, layer: 'top', pts: [pin('Y1', 'A'), pin('C3', 'B')] },
  { net: 'XTAL2', w: 0.3, layer: 'top', pts: [pin('Y1', 'B'), pin('C4', 'B')] },
  // —— 板载 LED(D13) ——
  { net: 'D13', w: 0.3, layer: 'top', pts: [pin('U1', 'R7'), [12, 2.8], [19.2, 10], pin('D3', 'A')] },
  { net: 'LED_K', w: 0.3, layer: 'top', pts: [pin('D3', 'B'), pin('R2', 'A')] },
  { net: 'GND', w: 0.4, layer: 'top', pts: [pin('R2', 'B'), [30, 10]] },
  // —— 复位按键与右侧引脚 ——
  { net: 'RST', w: 0.3, layer: 'top', pts: [pin('U1', 'R2'), [14.5, -1.2], [22.05, -8.75], pin('SW1', '3')] },
  { net: 'D11', w: 0.3, layer: 'top', pts: [pin('U1', 'R1'), [12, -2.0], [19.02, -9.02], pin('J2', '13')] },
  { net: 'D10', w: 0.3, layer: 'top', pts: [pin('U1', 'R0'), [9.5, -2.8], [16.48, -9.78], pin('J2', '12')] },
  { net: 'SDA', w: 0.3, layer: 'top', pts: [pin('U1', 'R6'), [10.2, 2.0]] },
  { net: 'SCL', w: 0.3, layer: 'top', pts: [pin('U1', 'R5'), [11.4, 1.2]] },
  // —— 单片机上下两排引脚扇出到排针 ——
  ...fan('D', U1T, range(8).map((i) => pin('J2', `${i + 4}`)), -1),
  ...fan('A', U1B, range(6).map((i) => pin('J3', `${i + 6}`)), 1, 2.0, 0.8),
  // —— 底层走线(通过过孔换层) ——
  { net: '3V3', w: 0.6, layer: 'bottom', pts: [[-9, 7], [-9, -9], [-3, -15], [17, -15], [31, -1], [31, 5]] },
  { net: '3V3', w: 0.6, layer: 'bottom', pts: [[-9, 7], [-9, 21.38], pin('J3', '3')] },
  { net: '5V', w: 0.6, layer: 'bottom', pts: [[-24.4, 8.2], [-24.4, 14.5], [-19.4, 19.5], [-13.42, 19.5], pin('J3', '2')] },
  { net: 'SDA', w: 0.3, layer: 'bottom', pts: [[10.2, 2.0], [10.2, 17.72], pin('J3', '12')] },
  { net: 'SCL', w: 0.3, layer: 'bottom', pts: [[11.4, 1.2], [11.4, 16.38], pin('J3', '13')] },
]

// 过孔:前 6 个是有网络的换层孔,其余是地孔(把上下两层的地铜缝在一起)
export const VIAS = [
  [-9, 7], [31, 5], [-24.4, 8.2], [10.2, 2.0], [11.4, 1.2], [30, 10],
  [-33, -18], [-27, -19.5], [-8, -17], [-33, 19], [-16, 21], [2, 14], [18, 15.5], [24, 18.5],
  [33, 15], [34, -3], [22, -17.5], [-1, -9.5], [-15, 1.5], [-29, -4.5], [15, -14], [8.5, -8.5],
  [36, 8], [-2.5, 19.5], [9, 12],
]

// 丝印文字(位号由器件自动生成,这里是额外的)
export const SILK_TEXT = [
  { t: 'PCB·ONE', x: 26.5, y: 16.2, size: 3.0, bold: true },
  { t: 'learn-pcb  rev A', x: 26.5, y: 19.3, size: 1.25 },
  { t: 'RESET', x: 29, y: -16.2, size: 1.3 },
  { t: 'USB', x: -29.2, y: -1.2, size: 1.3, rot: -H },
  { t: '5V→3V3', x: -20, y: 18.3, size: 1.15 },
  { t: '16MHz', x: -9.6, y: -5.2, size: 1.0 },
  { t: 'PWR', x: 17.7, y: 5, size: 1.1 },
  { t: 'L', x: 18.6, y: 10, size: 1.1 },
]
// 位号的摆放位置:相对器件中心的偏移
export const REF_OFFSET = {
  J1: null, J2: null, J3: null,
  U1: [5.6, 5.4], U2: [4.9, 3.5], U3: [7, 2.9], D1: [0, -2.4], C1: [0, 3.9], C2: [2.1, 0.2], C7: [3.4, 0],
  Y1: [-3.2, 3.6], C3: [-3.2, 0], C4: [-3.2, 0], C5: [0, 1.9], C6: [-2.1, 0.5], D2: [0, -1.75], R1: [0, -1.75],
  D3: [0, 1.85], R2: [0, 1.85], SW1: [0, 4.3],
}

// 课程里要讲解的部件:id → 中文名、一句话、详细说明。导览与电源等课共用。
export const PART_INFO = {
  J1: { name: 'USB-C 接口', role: '供电 + 传数据的大门', color: 'sky' },
  D1: { name: '防反二极管', role: '只许电流单向通过的「单行道」', color: 'amber' },
  C1: { name: '电解电容', role: '大水库:稳住输入电压', color: 'sky' },
  U2: { name: '稳压芯片', role: '把 5V 降成稳定的 3.3V', color: 'terracotta' },
  U3: { name: 'USB 转串口芯片', role: '电脑和单片机之间的翻译官', color: 'sage' },
  U1: { name: '单片机(MCU)', role: '整块板子的大脑', color: 'terracotta' },
  Y1: { name: '晶振', role: '给大脑打拍子的节拍器', color: 'amber' },
  C2: { name: '贴片电容', role: '小水池:就近滤波', color: 'sky' },
  D2: { name: '电源指示灯', role: '亮了 = 板子有电', color: 'sage' },
  D3: { name: '板载 LED', role: '接在 D13 脚上,练手第一灯', color: 'amber' },
  R2: { name: '贴片电阻', role: '给 LED 限流的「水阀」', color: 'amber' },
  SW1: { name: '复位按键', role: '让程序从头再来', color: 'sky' },
  J2: { name: '排针', role: '把引脚请到板边,方便接线', color: 'sage' },
}
