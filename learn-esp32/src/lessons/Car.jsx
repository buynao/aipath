import { useEffect, useRef, useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, Chips, Slider } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Code from '../components/Code.jsx'
import { ROOM, createCar, step, draw } from './carSim.js'

// ---------- 接线图 ----------
const GROUPS = {
  power: { name: '电源', color: '#c4473f', text: '2S 锂电池(7.4 V)直接给电机驱动的 VM 供电;同时经过 DC-DC 降压模块变成 5 V,接 ESP32 的 5V 脚,再给超声波模块供电。所有 GND 连成一片。' },
  motor: { name: '电机', color: '#2a62c9', text: 'TB6612 是双路电机驱动:每个电机用一个 PWM(调速)+ 两个方向脚(AIN1 / AIN2 一高一低决定正反转)。STBY 接 3.3 V 让芯片工作,VCC 是它自己的 3.3 V 逻辑电源。' },
  sonar: { name: '超声波', color: '#2f7d4f', text: 'HC-SR04 是 5 V 模块:Trig 由 ESP32 发一个 10 µs 的脉冲,Echo 回送一个高电平,宽度正比于距离。Echo 输出 5 V,必须经 1 kΩ + 2 kΩ 分压降到 3.3 V 再进 ESP32;接到只能输入的 GPIO34 正合适。' },
}
function Wiring() {
  const [g, setG] = useState('power')
  const w = (group) => ({ stroke: GROUPS[group].color, strokeWidth: g === group ? 3.5 : 1.6, opacity: g === group ? 1 : 0.22, fill: 'none', style: { transition: 'all .2s' } })
  const box = (x, y, wd, h, fill, title, sub) => (
    <g>
      <rect x={x} y={y} width={wd} height={h} rx="8" fill={fill} />
      <text x={x + wd / 2} y={y + 20} textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#fff">{title}</text>
      {sub && <text x={x + wd / 2} y={y + 36} textAnchor="middle" fontSize="10.5" fill="#e8e6df">{sub}</text>}
    </g>
  )
  const lab = (x, y, t, anchor = 'start') => <text key={`${x}-${y}-${t}`} x={x} y={y + 4} fontSize="10.5" fill="#d8d6cf" textAnchor={anchor}>{t}</text>
  return (
    <Demo title="小车接线图" tip="点上面的分组,高亮对应的那一组线。实物接线时,也建议按这个顺序一组一组地接、一组一组地测。">
      <div className="demo-row">
        <Chips value={g} onChange={setG} label="线路分组" options={Object.entries(GROUPS).map(([value, x]) => ({ value, label: `${x.name}` }))} />
      </div>
      <svg viewBox="0 0 720 380" className="svg-fig" style={{ marginTop: 10 }} role="img" aria-label={`小车接线图:${GROUPS[g].name}`}>
        {/* 电源线 */}
        <path d="M140 40 H180" {...w('power')} />
        <path d="M160 40 V12 H545 V150" {...w('power')} />
        <path d="M280 50 H290 V170 H300" {...w('power')} />
        <path d="M290 140 H200 V305 H180" {...w('power')} />
        <path d="M140 66 H152 V358 H600 V310 M285 190 H300 M285 190 V358 M180 344 H195 V358 M230 75 V358" {...w('power')} />
        {/* 电机控制线 */}
        {[170, 190, 210, 230, 250, 270].map((y) => <path key={y} d={`M440 ${y} H520`} {...w('motor')} />)}
        <path d="M440 290 H520" {...w('motor')} />
        <path d="M630 175 H660 V70 M630 195 H672 V70 M630 225 H660 V300 M630 245 H672 V300" {...w('motor')} />
        {/* 超声波 */}
        <path d="M180 318 H230 V250 H300" {...w('sonar')} />
        <path d="M180 331 H252 M272 331 H280 V275 H300" {...w('sonar')} />
        <rect x="252" y="324" width="20" height="14" rx="2" fill="#d9bd82" stroke="#8a7a55" opacity={g === 'sonar' ? 1 : 0.4} />
        <text x="262" y="318" textAnchor="middle" fontSize="9.5" fill="var(--fg-2)">分压</text>

        {box(20, 20, 120, 60, '#3a3f47', '2S 锂电池', '7.4 V')}
        {box(180, 25, 100, 50, '#5b5f66', 'DC-DC', '降压到 5 V')}
        {box(300, 150, 140, 160, '#1b1c20', 'ESP32')}
        {lab(306, 170, '5V')}{lab(306, 190, 'GND')}{lab(306, 250, 'GPIO4')}{lab(306, 275, 'GPIO34')}
        {[['25', 170], ['26', 190], ['27', 210], ['32', 230], ['33', 250], ['13', 270], ['3V3', 290]].map(([n, y]) => lab(434, y, n, 'end'))}
        {box(520, 150, 110, 160, '#b5302a', 'TB6612')}
        {[['PWMA', 170], ['AIN1', 190], ['AIN2', 210], ['PWMB', 230], ['BIN1', 250], ['BIN2', 270], ['VCC/STBY', 290]].map(([n, y]) => lab(526, y, n))}
        {lab(545, 140, 'VM', 'middle')}{lab(600, 300, 'GND', 'middle')}
        {[['AO1', 175], ['AO2', 195], ['BO1', 225], ['BO2', 245]].map(([n, y]) => lab(624, y, n, 'end'))}
        {box(636, 30, 72, 40, '#e0b23a', '左电机')}
        {box(636, 300, 72, 40, '#e0b23a', '右电机')}
        {box(20, 290, 160, 64, '#2a62c9', 'HC-SR04 超声波')}
        {[['VCC', 305], ['Trig', 318], ['Echo', 331], ['GND', 344]].map(([n, y]) => lab(174, y, n, 'end'))}
        <text x="380" y="372" textAnchor="middle" fontSize="10.5" fill="var(--fg-2)">GND 共地</text>
      </svg>
      <div className="info-panel" style={{ marginTop: 12, minHeight: 0 }} aria-live="polite">
        <h4 style={{ marginTop: 0, color: GROUPS[g].color }}>{GROUPS[g].name}</h4>
        <p>{GROUPS[g].text}</p>
      </div>
    </Demo>
  )
}

// ---------- 避障模拟 ----------
const STATE_NAME = { FORWARD: '前进', BACK: '后退', LOOK: '左右看', TURN: '转向' }
const STATE_LINE = { FORWARD: 5, BACK: 9, LOOK: 13, TURN: 16 }
function CarSim() {
  const canvas = useRef(null)
  const car = useRef(createCar())
  const params = useRef({})
  const [threshold, setThreshold] = useState(30)
  const [speed, setSpeed] = useState(60)
  const [turnMs, setTurnMs] = useState(500)
  const [smart, setSmart] = useState(false)
  const [running, setRunning] = useState(true)
  const [hud, setHud] = useState({ state: 'FORWARD', dist: 200, bumps: 0, meters: 0 })
  params.current = { threshold, speed, turnMs, smart }
  useEffect(() => {
    const el = canvas.current
    const ctx = el.getContext('2d')
    let raf = 0
    let last = performance.now()
    let t = 0
    let visible = true
    let since = 0
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
    io.observe(el)
    const dark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const colors = dark
      ? { floor: '#1d1e21', grid: '#2a2c30', obstacle: '#55585f', trail: 'rgba(122,168,212,.5)', beam: 'rgba(157,192,151,.22)', look: 'rgba(232,168,102,.25)', car: '#2a62c9' }
      : { floor: '#f6f2e8', grid: '#e7e0cf', obstacle: '#8b8275', trail: 'rgba(92,136,176,.5)', beam: 'rgba(127,163,120,.25)', look: 'rgba(186,134,81,.28)', car: '#2a62c9' }
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      if (!visible) return
      const w = el.clientWidth
      if (el.width !== Math.round(w * devicePixelRatio)) {
        el.width = Math.round(w * devicePixelRatio)
        el.height = Math.round((w * ROOM.h / ROOM.w) * devicePixelRatio)
      }
      if (runningRef.current) {
        t += dt
        step(car.current, params.current, dt, t)
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      draw(ctx, car.current, el.width / ROOM.w, colors, t)
      since += dt
      if (since > 0.1) {
        since = 0
        const c = car.current
        setHud({ state: c.state, dist: c.dist, bumps: c.bumps, meters: c.meters })
      }
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); io.disconnect() }
  }, [])
  const runningRef = useRef(running)
  runningRef.current = running
  const code = `void loop() {
  float d = readDistanceCm();          // 超声波测距(非阻塞版本)
  unsigned long now = millis();
  switch (state) {
    case FORWARD:
      drive(${speed}, ${speed});                 // 左右轮同速前进
      if (d < ${threshold}) goTo(BACK);
      break;
    case BACK:
      drive(-40, -40);
      if (now - since > 450) goTo(${smart ? 'LOOK' : 'TURN'});
      break;
    case LOOK:                         // 舵机把超声波转向左右各看一眼
      turnDir = (lookRight() > lookLeft()) ? 1 : -1;
      goTo(TURN); break;
    case TURN:
      drive(60 * turnDir, -60 * turnDir);  // 原地转
      if (now - since > ${turnMs}) goTo(FORWARD);
      break;
  }
  server.handleClient();               // 同时响应手机遥控
}`
  return (
    <Demo title="避障模拟:调参数,别撞墙" tip="小车在一个 6 m × 3.6 m 的房间里自己跑。调一调「多近算太近」、速度和转向时间,看撞墙次数的变化;再试试「先左右看再转」的聪明策略。">
      <div className="stage" style={{ height: 'auto', boxShadow: 'none', marginTop: 14, maxHeight: 'none' }}>
        <canvas ref={canvas} style={{ display: 'block', width: '100%' }} aria-label="避障小车俯视模拟" />
        <div className="stage-hud">
          <span className="stage-badge">状态:{STATE_NAME[hud.state]}</span>
          <span className="stage-badge">前方 {Math.round(hud.dist)} cm</span>
          <span className="stage-badge" style={{ color: hud.bumps ? 'var(--terracotta)' : 'inherit' }}>撞墙 {hud.bumps} 次</span>
          <span className="stage-badge">已行驶 {hud.meters.toFixed(1)} m</span>
        </div>
      </div>
      <Slider label="多近算太近" value={threshold} min={8} max={80} step={2} onChange={setThreshold} format={(v) => `${v} cm`} />
      <Slider label="速度" value={speed} min={10} max={100} step={5} onChange={setSpeed} format={(v) => `${v}%`} />
      <Slider label="转向时间" value={turnMs} min={150} max={1200} step={50} onChange={setTurnMs} format={(v) => `${v} ms`} />
      <div className="demo-row">
        <Chips value={smart} onChange={setSmart} label="转向策略" options={[{ value: false, label: '随机往一边转' }, { value: true, label: '先左右看,往空的一边转' }]} />
        <button type="button" className="runner-btn ghost" onClick={() => setRunning(!running)}>{running ? '暂停' : '继续'}</button>
        <button type="button" className="runner-btn ghost" onClick={() => { car.current = createCar() }}>放回起点</button>
      </div>
      <Code code={code} lines={[STATE_LINE[hud.state]]} />
    </Demo>
  )
}

export default function Car() {
  return (
    <>
      <Section title="把前面学的全部用上">
        <P>
          这一课做这门课的毕业作品:<strong>一辆会自己躲障碍、也能用手机遥控的小车</strong>。它用到了前面几乎每一课:
          PWM 调速(第 5 课)、超声波测距、电机驱动、分压(第 6 课)、Wi-Fi 网页(第 9 课)、非阻塞状态机(第 11 课)、分开供电(第 12 课)。
        </P>
        <Table
          heads={['零件', '作用', '参考价']}
          rows={[
            ['ESP32-DevKitC', '小脑:读传感器、控制电机、开网页', '20 – 30 元'],
            ['两轮小车底盘 + 2 个 TT 减速电机 + 万向轮', '身体和腿', '20 – 40 元'],
            ['TB6612FNG 电机驱动模块', '把 ESP32 的小信号放大成电机能用的大电流', '5 – 10 元'],
            ['HC-SR04 超声波模块', '眼睛:测前方距离(2 – 400 cm)', '3 – 5 元'],
            ['SG90 舵机(可选)', '脖子:带着超声波左右转头', '5 元'],
            ['2 节 18650 锂电池 + 电池盒(带保护)、DC-DC 降压模块', '心脏', '30 – 50 元'],
          ]}
        />
        <Wiring />
        <Note kind="trap" title="为什么不能把电机直接接在 ESP32 上">
          一个 TT 电机启动电流有好几百毫安,ESP32 一个引脚只能给 20 mA 左右——直接接,轻则带不动,重则烧引脚。
          而且电机是「感性负载」,断电瞬间会产生反向高压。电机驱动模块(TB6612、L298N、DRV8833)内部有大功率开关和保护电路,专门干这个活(姊妹课程第 7 课的「三极管当开关」就是它的原理)。
        </Note>
      </Section>

      <Section title="避障逻辑:一个四状态的状态机">
        <P>
          避障的思路很朴素:<strong>一直往前走 → 发现前面太近了 → 先退一点 → 转个方向 → 继续往前走</strong>。
          用第 11 课的状态机写法,每个状态只关心两件事:「现在该干嘛」和「什么时候切到下一个状态」——全程不用 delay,所以手机遥控、测距都不会被卡住。
        </P>
        <CarSim />
        <Analogy>
          这就是一只<strong>扫地机器人</strong>最原始的大脑:碰壁、后退、换个方向。真正的扫地机加了激光雷达、地图和路径规划,
          但底层的「状态 + 条件切换」骨架和这段代码一模一样。
        </Analogy>
        <Note kind="info" title="调参数时你会发现的规律">
          <strong>阈值太小</strong>:车停不住就撞上了(刹车距离 = 速度 × 反应时间,超声波测一次还要几十毫秒)。
          <strong>速度越快,阈值要越大</strong>。<strong>转向时间太短</strong>容易在墙角来回打转;<strong>太长</strong>会转过头又对着墙。
          「先左右看」的策略多花了半秒,但撞墙和卡死明显减少——这就是给机器人加一个舵机「脖子」的意义。
        </Note>
      </Section>

      <Section title="电机怎么控制">
        <Code title="TB6612 控制一个电机" code={`const int PWMA = 25, AIN1 = 26, AIN2 = 27;

void setup() {
  pinMode(AIN1, OUTPUT);
  pinMode(AIN2, OUTPUT);
  ledcAttach(PWMA, 20000, 8);      // 20 kHz:人耳听不见电机的啸叫
}

// speed: -100 ~ 100,负数倒转
void motorA(int speed) {
  digitalWrite(AIN1, speed > 0);   // 方向:AIN1 / AIN2 一高一低
  digitalWrite(AIN2, speed < 0);
  ledcWrite(PWMA, abs(speed) * 255 / 100);   // 大小:PWM 占空比
}`} lines={[10, 11, 12]} />
        <Table
          heads={['AIN1', 'AIN2', 'PWMA', '电机']}
          rows={[
            ['HIGH', 'LOW', '占空比 x', '正转,速度 x'],
            ['LOW', 'HIGH', '占空比 x', '反转,速度 x'],
            ['LOW', 'LOW', '任意', '停止(滑行)'],
            ['HIGH', 'HIGH', '任意', '刹车(短路制动)'],
          ]}
        />
        <Note kind="warn" title="两个电机永远不会一样快">
          同样的 PWM,两个便宜的 TT 电机转速可能差 10% 以上,所以小车总是走不直。入门阶段在代码里给快的那个打个折扣就行;
          想彻底解决,要用带<strong>编码器</strong>的电机测出实际转速,再用 <strong>PID</strong> 闭环修正——这是规划中的下一课。
        </Note>
        <Note kind="safe" title="第一次通电:把轮子架空">
          第一次给小车上电、测试电机方向时,把车身垫高让轮子悬空。程序写错让它全速冲下桌子,是每个人都会经历一次的事。
        </Note>
        <Quiz
          question={'HC-SR04 超声波模块的 Echo 引脚直接接到 ESP32 的 GPIO34,有什么问题?'}
          options={[
            { text: 'GPIO34 不能当输入' },
            { text: 'Echo 输出的是 5 V 高电平,超过 ESP32 引脚能承受的 3.3 V,要先分压', correct: true },
            { text: '超声波必须接在 ADC2 上' },
            { text: '没有问题' },
          ]}
          explain="HC-SR04 用 5 V 供电,Echo 的高电平也是 5 V。ESP32 的 GPIO 只能承受 3.3 V,长期接 5 V 信号会损坏。用 1 kΩ + 2 kΩ 分压(5 V × 2/3 ≈ 3.3 V)或买 3.3 V 兼容的版本(如 HC-SR04P / RCWL-1601)。GPIO34 只能输入,接 Echo 正合适。"
        />
      </Section>
    </>
  )
}
