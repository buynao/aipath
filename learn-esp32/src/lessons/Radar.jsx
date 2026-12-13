import { useEffect, useRef, useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, Chips } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Code from '../components/Code.jsx'
import { ROOM, SENSORS, people, readSensor, drawRoom, drawPerson, palette, hit } from './radarSim.js'

// 通用:一个跟着可见性暂停的 canvas 动画循环
function useCanvasLoop(ref, frame) {
  const fn = useRef(frame)
  fn.current = frame
  useEffect(() => {
    const el = ref.current
    const ctx = el.getContext('2d')
    let raf = 0
    let last = performance.now()
    let t = 0
    let visible = true
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
    io.observe(el)
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      if (!visible) return
      t += dt
      const w = el.clientWidth
      if (el.width !== Math.round(w * devicePixelRatio)) {
        el.width = Math.round(w * devicePixelRatio)
        el.height = Math.round(((w * ROOM.h) / ROOM.w) * devicePixelRatio)
      }
      ctx.setTransform(el.width / ROOM.w, 0, 0, el.width / ROOM.w, 0, 0)
      fn.current(ctx, t, dt)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); io.disconnect() }
  }, [ref])
}
const toRoom = (e, el) => {
  const r = el.getBoundingClientRect()
  return [((e.clientX - r.left) / r.width) * ROOM.w, ((e.clientY - r.top) / r.height) * ROOM.h]
}

// ---------- 四种传感器对比 ----------
function SensorLab() {
  const canvas = useRef(null)
  const [kind, setKind] = useState('lidar')
  const [god, setGod] = useState(true)
  const [read, setRead] = useState(null)
  const sensor = useRef({ x: 110, y: 200, a: 0 })
  const lidar = useRef({ pts: [], sweep: 0 })
  const since = useRef(0)
  const kindRef = useRef(kind)
  kindRef.current = kind
  useCanvasLoop(canvas, (ctx, t, dt) => {
    const col = palette()
    const s = sensor.current
    const ppl = people(t)
    const k = kindRef.current
    // 「上帝视角」:淡淡地画出真实的房间,方便对照
    drawRoom(ctx, col)
    if (!god) { ctx.fillStyle = col.floor; ctx.globalAlpha = 0.93; ctx.fillRect(0, 0, ROOM.w, ROOM.h); ctx.globalAlpha = 1 }
    if (god) ppl.forEach((p) => drawPerson(ctx, p, col.person))
    const r = readSensor(k, s, ppl, t)
    if (k === 'ultra' || k === 'tof') {
      const f = (SENSORS[k].fov * Math.PI) / 180
      ctx.fillStyle = col.beam
      ctx.beginPath()
      ctx.moveTo(s.x, s.y)
      ctx.arc(s.x, s.y, r.dist, s.a - Math.max(f, 0.012), s.a + Math.max(f, 0.012))
      ctx.closePath()
      ctx.fill()
      if (!r.out) {
        ctx.strokeStyle = col.point
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.arc(s.x, s.y, r.dist, s.a - Math.max(f, 0.03), s.a + Math.max(f, 0.03))
        ctx.stroke()
      }
    } else if (k === 'lidar') {
      // 激光雷达每秒转 10 圈;这里放慢到每秒 1 圈,看清扫描过程
      const L = lidar.current
      const prev = L.sweep
      L.sweep = (L.sweep + dt * 360) % 360
      const inSweep = (deg) => (prev <= L.sweep ? deg >= prev && deg < L.sweep : deg >= prev || deg < L.sweep)
      L.pts = L.pts.filter((p) => !inSweep(p.deg))
      r.pts.forEach(([x, y, who], i) => {
        const deg = Math.round((Math.atan2(y - s.y, x - s.x) * 180) / Math.PI + 360) % 360
        if (inSweep(deg)) L.pts.push({ x, y, who, deg })
      })
      ctx.fillStyle = col.point
      L.pts.forEach((p) => { ctx.beginPath(); ctx.arc(p.x, p.y, p.who ? 3 : 2.2, 0, Math.PI * 2); ctx.fill() })
      const a = (L.sweep * Math.PI) / 180
      const h = hit(s.x, s.y, a, ppl)
      ctx.strokeStyle = col.beam
      ctx.lineWidth = 2
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + Math.cos(a) * h.d, s.y + Math.sin(a) * h.d); ctx.stroke()
    } else {
      const f = (SENSORS.mmwave.fov * Math.PI) / 180
      ctx.fillStyle = col.ghost
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.arc(s.x, s.y, SENSORS.mmwave.range, s.a - f, s.a + f); ctx.closePath(); ctx.fill()
      r.targets.forEach((tg) => {
        const pulse = tg.moving ? 1 : 0.6 + 0.4 * Math.sin(t * 6)
        ctx.strokeStyle = col.target
        ctx.lineWidth = 3
        ctx.beginPath(); ctx.arc(tg.wx, tg.wy, 18 * pulse + 4, 0, Math.PI * 2); ctx.stroke()
        ctx.fillStyle = col.target
        ctx.font = '700 12px sans-serif'
        ctx.textAlign = 'left'
        ctx.fillText(`${tg.id} ${tg.moving ? '移动' : '静止'}`, tg.wx + 22, tg.wy - 10)
      })
    }
    // 传感器本体
    ctx.save()
    ctx.translate(s.x, s.y)
    ctx.rotate(s.a)
    ctx.fillStyle = col.car
    ctx.beginPath(); ctx.roundRect(-13, -11, 26, 22, 5); ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.fillRect(9, -4, 6, 8)
    ctx.restore()
    since.current += dt
    if (since.current > 0.15) { since.current = 0; setRead({ ...r, kind: k }) }
  })
  const onClick = (e) => {
    const [x, y] = toRoom(e, canvas.current)
    Object.assign(sensor.current, { x, y })
    lidar.current.pts = []
  }
  const turn = (d) => { sensor.current.a += (d * Math.PI) / 4; lidar.current.pts = [] }
  let text = ''
  if (read && read.kind === kind) {
    if (kind === 'ultra' || kind === 'tof') text = read.out ? '超出量程,没有回波' : `最近的东西在 ${Math.round(read.dist)} cm${read.who ? `(是人 ${read.who})` : ''}`
    else if (kind === 'lidar') text = `这一圈扫到 ${read.pts.length} 个点:墙、家具、人腿都在里面,但它不知道哪个是人`
    else text = read.targets.length ? read.targets.map((t) => `${t.id}:右 ${t.x} cm、前 ${t.y} cm,${t.moving ? '移动' : '静止(呼吸)'}`).join(';') : '扇区里没有人。墙和家具它根本看不见'
  }
  return (
    <Demo title="同一个房间,四双不同的眼睛" tip="选一种传感器看它「看到」了什么。点房间里任意位置把传感器挪过去,用按钮转向。关掉「上帝视角」,只看传感器眼里的世界。">
      <div className="demo-row">
        <Chips value={kind} onChange={(k) => { setKind(k); lidar.current.pts = [] }} label="传感器" options={Object.entries(SENSORS).map(([value, s]) => ({ value, label: s.name }))} />
      </div>
      <div className="stage" style={{ height: 'auto', boxShadow: 'none', marginTop: 12, maxHeight: 'none' }}>
        <canvas ref={canvas} style={{ display: 'block', width: '100%', cursor: 'crosshair' }} onClick={onClick} aria-label="传感器对比俯视图" />
        <div className="stage-hud">
          <button type="button" className="stage-badge" style={{ cursor: 'pointer' }} onClick={() => turn(-1)}>↺ 左转</button>
          <button type="button" className="stage-badge" style={{ cursor: 'pointer' }} onClick={() => turn(1)}>↻ 右转</button>
          <button type="button" className="stage-badge" style={{ cursor: 'pointer' }} aria-pressed={god} onClick={() => setGod(!god)}>{god ? '◉ 上帝视角' : '○ 只看传感器'}</button>
        </div>
      </div>
      <div className="info-panel" style={{ marginTop: 12, minHeight: 0 }} aria-live="polite">
        <span className="pill pill-amber">{SENSORS[kind].name}</span>
        <p>{text}</p>
      </div>
    </Demo>
  )
}

// ---------- 跟人走 ----------
function FollowLab() {
  const canvas = useRef(null)
  const person = useRef({ x: 380, y: 200 })
  const car = useRef({ x: 120, y: 180, a: 0, trail: [] })
  const [keep, setKeep] = useState(90)
  const [state, setState] = useState('跟随中')
  const keepRef = useRef(keep)
  keepRef.current = keep
  const dragging = useRef(false)
  const since = useRef(0)
  useCanvasLoop(canvas, (ctx, t, dt) => {
    const col = palette()
    const c = car.current
    const p = person.current
    ctx.fillStyle = col.floor
    ctx.fillRect(0, 0, ROOM.w, ROOM.h)
    ctx.strokeStyle = col.grid
    for (let x = 50; x < ROOM.w; x += 50) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ROOM.h); ctx.stroke() }
    for (let y = 50; y < ROOM.h; y += 50) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(ROOM.w, y); ctx.stroke() }
    // 雷达读数:人相对小车的坐标
    const dx = p.x - c.x
    const dy = p.y - c.y
    const dist = Math.hypot(dx, dy)
    let ang = Math.atan2(dy, dx) - c.a
    ang = Math.atan2(Math.sin(ang), Math.cos(ang))
    const seen = Math.abs(ang) < Math.PI / 3 && dist < 600
    let st
    if (!seen) {
      c.a += 1.2 * dt * (ang > 0 ? 1 : -1)     // 丢了:原地慢慢转着找
      st = '目标丢失,原地转圈寻找'
    } else {
      c.a += Math.max(-2.5, Math.min(2.5, ang * 3)) * dt              // 方向:角度误差 × 增益
      const v = Math.max(-40, Math.min(90, (dist - keepRef.current) * 1.4)) // 速度:距离误差 × 增益
      c.x += Math.cos(c.a) * v * dt
      c.y += Math.sin(c.a) * v * dt
      st = Math.abs(dist - keepRef.current) < 12 ? '保持距离,停住' : v > 0 ? '跟上去' : '太近了,后退'
    }
    c.x = Math.max(15, Math.min(ROOM.w - 15, c.x))
    c.y = Math.max(15, Math.min(ROOM.h - 15, c.y))
    if (!c.trail.length || Math.hypot(c.trail[c.trail.length - 1][0] - c.x, c.trail[c.trail.length - 1][1] - c.y) > 4) c.trail.push([c.x, c.y])
    if (c.trail.length > 300) c.trail.shift()
    ctx.strokeStyle = col.beam
    ctx.lineWidth = 2
    ctx.beginPath(); c.trail.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke()
    ctx.fillStyle = col.ghost
    ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.arc(c.x, c.y, 600, c.a - Math.PI / 3, c.a + Math.PI / 3); ctx.closePath(); ctx.fill()
    ctx.setLineDash([6, 6])
    ctx.strokeStyle = col.target
    ctx.beginPath(); ctx.arc(p.x, p.y, keepRef.current, 0, Math.PI * 2); ctx.stroke()
    ctx.setLineDash([])
    drawPerson(ctx, { ...p, r: 15, id: '你' }, col.person)
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.a)
    ctx.fillStyle = '#222'; ctx.fillRect(-9, -16, 14, 5); ctx.fillRect(-9, 11, 14, 5)
    ctx.fillStyle = col.car; ctx.beginPath(); ctx.roundRect(-13, -11, 26, 22, 5); ctx.fill()
    ctx.fillStyle = '#E8A866'; ctx.fillRect(9, -4, 6, 8)
    ctx.restore()
    since.current += dt
    if (since.current > 0.2) { since.current = 0; setState(st) }
  })
  const move = (e) => {
    if (!dragging.current) return
    const [x, y] = toRoom(e, canvas.current)
    person.current = { x: Math.max(15, Math.min(ROOM.w - 15, x)), y: Math.max(15, Math.min(ROOM.h - 15, y)) }
  }
  return (
    <Demo title="跟着人走的小车" tip="按住鼠标(或手指)在房间里拖动「你」,小车用毫米波雷达给出的坐标跟着你。走到它背后试试——超出雷达视野它会原地找你。">
      <div className="stage" style={{ height: 'auto', boxShadow: 'none', marginTop: 12, maxHeight: 'none' }}>
        <canvas ref={canvas} style={{ display: 'block', width: '100%', cursor: 'grab', touchAction: 'none' }} aria-label="跟随小车俯视图"
          onPointerDown={(e) => { dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId); move(e) }}
          onPointerMove={move} onPointerUp={() => { dragging.current = false }} />
        <div className="stage-hud"><span className="stage-badge">小车:{state}</span></div>
      </div>
      <div className="demo-row">
        <span className="footnote">跟随距离:</span>
        <Chips value={keep} onChange={setKeep} label="跟随距离" options={[60, 90, 150].map((v) => ({ value: v, label: `${v} cm` }))} />
      </div>
      <Code code={`void loop() {
  Target t;
  if (readNearestTarget(t)) {              // 从 LD2450 读出最近的人:x 向右、y 向前(厘米)
    float angle = atan2(t.x, t.y);         // 人偏离正前方多少弧度
    float err   = t.y - ${keep};               // 离理想跟随距离还差多少
    int turn  = constrain(angle * 150, -60, 60);
    int speed = constrain(err * 1.4, -40, 90);
    drive(speed + turn, speed - turn);     // 左右轮差速:既前进又转向
  } else {
    drive(30, -30);                        // 丢了目标:原地慢慢转着找
  }
}`} />
    </Demo>
  )
}

export default function Radar() {
  return (
    <>
      <Section title="「雷达」其实是好几种不同的东西">
        <P>
          第 13 课的小车只有一只超声波「眼睛」,只能看正前方一小块。想让机器人更聪明,第一步就是给它更好的感知。
          在 ESP32 圈子里说「加个雷达」,通常指下面几种之一,它们<strong>看到的世界完全不一样</strong>:
        </P>
        <SensorLab />
        <Table
          heads={['传感器', '原理', '看到什么', '看不到什么', '价格']}
          rows={[
            ['超声波 HC-SR04', '声波回声', '前方 ±15° 内最近的东西', '软的、斜的表面(声波被吸收或反射走)', '几元'],
            ['ToF VL53L1X', '激光飞行时间', '一个很窄的点,约 4 m', '旁边的东西;强阳光下变差', '十几元'],
            ['360° 激光雷达 LD06', '旋转的激光', '一圈几百个点,轮廓清晰,约 12 m', '玻璃、黑色吸光表面;它也分不清哪个是人', '一两百元'],
            ['毫米波 LD2410 / LD2450', '24 GHz 无线电波', '人:位置、在不在动,坐着不动也能发现', '墙和家具(被当作背景滤掉了)', '十几到几十元'],
          ]}
        />
        <Analogy>
          超声波是<strong>拿着手电筒照前面</strong>,ToF 是<strong>激光笔点一个点</strong>,360° 激光雷达是<strong>在黑屋子里转着圈撒一把荧光粉</strong>,
          轮廓全出来了;毫米波雷达则像一只<strong>只对活物敏感的蛇</strong>——家具它不在乎,但你哪怕坐着不动,它也知道你在那儿。
        </Analogy>
      </Section>

      <Section title="毫米波雷达:专门找人">
        <P>
          毫米波雷达发出 24 GHz(或 60 GHz)的无线电波,通过回波的频率和相位变化感知运动。它能感知到胸口随呼吸起伏的<strong>毫米级微动</strong>——
          这就是它比传统人体红外传感器(PIR)强的地方:PIR 只能发现走动的人,人一坐下看书,灯就灭了。
        </P>
        <Table
          heads={['型号', '输出', '典型用法']}
          rows={[
            ['LD2410 系列', '有没有人、运动 / 静止、距离', '人在灯亮;无人自动关空调、关屏幕'],
            ['LD2450', '最多 3 个人的 x / y 坐标和速度', '跟人走的小车;统计人数;画活动轨迹'],
            ['60 GHz 生命体征模块', '呼吸、心率、跌倒', '睡眠监测、老人跌倒报警(不用摄像头,隐私友好)'],
          ]}
        />
        <Code title="LD2410:人在不在(用 ld2410 库)" code={`#include <ld2410.h>
ld2410 radar;

void setup() {
  Serial.begin(115200);
  Serial2.begin(256000, SERIAL_8N1, 16, 17);   // LD2410 默认 256000 波特率
  radar.begin(Serial2);
}

void loop() {
  radar.read();                                // 不停地读,别用 delay 卡住
  if (radar.presenceDetected()) {
    if (radar.movingTargetDetected())     Serial.println("有人在走动");
    else if (radar.stationaryTargetDetected()) Serial.println("有人,但静止不动(在呼吸)");
  }
}`} lines={[5]} />
        <FollowLab />
        <Note kind="trap" title="毫米波雷达会穿透薄墙,也怕自己的振动">
          它对塑料、木板、布是半透明的,隔壁走动的人也可能被探测到,需要用配套 App 或命令调整灵敏度和距离门。
          装在小车上时,电机的振动和车身自己的运动会被当成「目标在动」——停车时读数最可靠,边走边测要做滤波。
        </Note>
      </Section>

      <Section title="激光雷达:让机器人画地图">
        <P>
          360° 激光雷达(LD06、LD19、RPLIDAR A1 等)每秒转十圈,每圈测几百个点,得到一张周围环境的「轮廓图」。
          它能干两件事:<strong>360° 无死角避障</strong>(ESP32 就够用),以及<strong>建图与自主导航</strong>(SLAM,需要树莓派)。
        </P>
        <Table
          heads={['任务', '谁来做', '怎么做']}
          rows={[
            ['读取点云、找最近的障碍、紧急刹车', 'ESP32(小脑)', '串口读雷达数据包(LD06 是 230400 波特率),只关心最近的几个点'],
            ['把一圈圈点云拼成房间地图', '树莓派(大脑)', 'ROS 2 + slam_toolbox,同时还需要轮子的里程计(第 17 课的编码器)'],
            ['在地图上规划路线、去指定房间', '树莓派(大脑)', 'ROS 2 Nav2 导航栈'],
            ['「去厨房看看」', '大模型 + 工具调用', '把「导航到某个地点」注册成工具(第 14 课)'],
          ]}
        />
        <Note kind="info" title="入门顺序建议">
          ① 用 VL53L1X 替换超声波(最便宜、改动最小,软的东西也测得到);② 用 LD2450 做「跟人走」(有具身智能的味道,不需要摄像头);
          ③ 学一点 Linux 和 ROS 2 之后,再上 360° 激光雷达 + 树莓派建图。
        </Note>
        <Note kind="warn" title="激光雷达的线别接错">
          LD06 这类雷达通常要 5 V 供电,电机部分电流较大,而数据线输出是 3.3 V 电平,可以直接接 ESP32 的 RX。
          先看清模块手册上的线序再通电——不同批次的线色可能不一样。
        </Note>
        <Quiz
          question={'你想做一个「人坐在书桌前时台灯常亮、离开 1 分钟后自动关」的装置,最合适的传感器是?'}
          options={[
            { text: '超声波 HC-SR04' },
            { text: '人体红外 PIR' },
            { text: '毫米波雷达 LD2410', correct: true },
            { text: '360° 激光雷达' },
          ]}
          explain="难点是「人坐着不动」。PIR 只对移动的热源敏感,看书时会误判为没人;超声波和激光雷达只知道那里有个东西,分不清是人还是椅子。毫米波雷达能感知呼吸的微动,能可靠地区分「有人静坐」和「没人」。"
        />
      </Section>
    </>
  )
}
