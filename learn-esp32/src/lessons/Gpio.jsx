import { useRef, useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, Slider } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Code from '../components/Code.jsx'

// 接线示意:GPIO25 → 电阻 → LED → GND;GPIO4 → 按键 → GND
function Wiring({ led, pressed }) {
  return (
    <svg viewBox="0 0 640 190" className="svg-fig" role="img" aria-label="LED 和按键的接线">
      <rect x="30" y="30" width="150" height="130" rx="10" fill="#1b1c20" />
      <text x="105" y="62" textAnchor="middle" fontSize="13" fontWeight="700" fill="#e8e6df">ESP32</text>
      <text x="170" y="92" textAnchor="end" fontSize="12" fill="#cfcfc8">GPIO25</text>
      <text x="170" y="136" textAnchor="end" fontSize="12" fill="#cfcfc8">GPIO4</text>
      <circle cx="180" cy="88" r="5" fill="#E2B354" />
      <circle cx="180" cy="132" r="5" fill="#E2B354" />
      <path d="M180 88 H260" stroke={led ? 'var(--amber)' : 'var(--fg-2)'} strokeWidth="3" fill="none" />
      <rect x="260" y="78" width="60" height="20" rx="4" fill="#d9bd82" stroke="#8a7a55" />
      <text x="290" y="70" textAnchor="middle" fontSize="11" fill="var(--fg-2)">220 Ω</text>
      <path d="M320 88 H380" stroke={led ? 'var(--amber)' : 'var(--fg-2)'} strokeWidth="3" fill="none" />
      <circle cx="398" cy="88" r={led ? 30 : 0} fill="#ff4a3d" opacity="0.3" />
      <circle cx="398" cy="88" r="16" fill={led ? '#ff5a4d' : '#6b3a36'} stroke="#fff" strokeWidth="2" />
      <text x="398" y="124" textAnchor="middle" fontSize="11" fill="var(--fg-2)">LED</text>
      <path d="M414 88 H560 V170 M180 132 H260" stroke="var(--fg-2)" strokeWidth="3" fill="none" />
      {/* 按键 */}
      <circle cx="262" cy="132" r="4" fill="var(--fg-0)" />
      <circle cx="318" cy="132" r="4" fill="var(--fg-0)" />
      <line x1={262} y1={pressed ? 132 : 132} x2={318} y2={pressed ? 132 : 112} stroke="var(--fg-0)" strokeWidth="4" strokeLinecap="round" style={{ transition: 'all .06s' }} />
      <text x="290" y="160" textAnchor="middle" fontSize="11" fill="var(--fg-2)">按键</text>
      <path d="M318 132 H470 V170 M470 170 H600" stroke="var(--fg-2)" strokeWidth="3" fill="none" />
      <path d="M560 170 v6 M548 176 h24 M552 181 h16 M557 186 h6" stroke="var(--fg-1)" strokeWidth="2" />
      <text x="600" y="164" textAnchor="end" fontSize="11" fill="var(--fg-2)">GND</text>
    </svg>
  )
}

// 一次按下/松开产生的抖动:返回 [{t(ms), level}] 的边沿序列
function bounceEdges(t0, down) {
  const edges = []
  let t = t0
  const n = 3 + Math.floor(Math.random() * 5)
  for (let i = 0; i < n; i++) {
    t += 0.2 + Math.random() * (1.4 - i * 0.12)
    edges.push({ t, level: (i % 2 === 0) === down ? 0 : 1 })
  }
  edges.push({ t: t + 0.3, level: down ? 0 : 1 })
  return edges
}

function BounceLab() {
  const [deb, setDeb] = useState(0)
  const [edges, setEdges] = useState([])
  const [raw, setRaw] = useState(0)
  const [clean, setClean] = useState(0)
  const [led, setLed] = useState(false)
  const [pressed, setPressed] = useState(false)
  const st = useRef({ last: -1e9, level: 1, acc: 1, t: 0, led: false })

  // 把真实时间映射成「模拟时间」:每次动作只展示最近 30 ms 的波形
  function act(down) {
    setPressed(down)
    const s = st.current
    s.t += 200 // 两次动作之间相隔很久
    const ev = bounceEdges(s.t, down)
    let r = 0
    let c = 0
    let l = s.led
    let level = s.level
    ev.forEach((e) => {
      if (e.level === level) return
      level = e.level
      if (level === 0) r++
      if (deb === 0) {
        // 不消抖:每个下降沿都当成一次按下(松开时的弹跳也会被误判)
        if (level === 0) { c++; l = !l }
        return
      }
      // 消抖:距离上次「认可的变化」超过 deb 毫秒,才认可这次电平变化
      if (e.t - s.last >= deb && e.level !== s.acc) {
        s.acc = e.level
        s.last = e.t
        if (e.level === 0) { c++; l = !l }
      }
    })
    s.level = level
    s.led = l
    setEdges(ev.map((e) => ({ ...e, t: e.t - s.t })))
    setRaw((x) => x + r)
    setClean((x) => x + c)
    setLed(l)
  }
  const W = 560, X0 = 60
  const sx = (t) => X0 + ((t + 2) / 16) * W
  let d = `M${X0} ${pressed ? 45 : 125}`
  let lvl = pressed ? 1 : 0
  if (edges.length) {
    lvl = edges[0].level === 0 ? 1 : 0
    d = `M${X0} ${lvl ? 45 : 125}`
    edges.forEach((e) => { d += ` H${sx(e.t)} V${e.level ? 45 : 125}` })
    d += ` H${X0 + W}`
  }
  const handlers = {
    onPointerDown: (e) => { e.preventDefault(); act(true) },
    onPointerUp: () => act(false),
    onPointerLeave: () => { if (pressed) act(false) },
    onKeyDown: (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); act(true) } },
    onKeyUp: (e) => { if (e.key === ' ' || e.key === 'Enter') act(false) },
  }
  return (
    <Demo title="按键抖动示波器" tip="按下再松开下面的大按钮,每按一次,LED 应该切换一次。先不消抖(0 ms)多按几次,看看会发生什么。">
      <Wiring led={led} pressed={pressed} />
      <svg viewBox="0 0 640 170" className="svg-fig" role="img" aria-label="GPIO4 电平波形">
        <rect x={X0} y="30" width={W} height="110" fill="var(--bg-inset)" rx="6" />
        <text x={X0 - 8} y="49" textAnchor="end" fontSize="11" fill="var(--fg-2)">HIGH</text>
        <text x={X0 - 8} y="129" textAnchor="end" fontSize="11" fill="var(--fg-2)">LOW</text>
        {deb > 0 && edges.length > 0 && pressed && <rect x={sx(edges[0].t)} y="30" width={Math.min(W, (deb / 16) * W)} height="110" fill="var(--sage-bg)" />}
        <path d={d} fill="none" stroke="var(--amber)" strokeWidth="2.5" />
        {[0, 4, 8, 12].map((t) => <text key={t} x={sx(t)} y="158" textAnchor="middle" fontSize="10.5" fill="var(--fg-2)">{t} ms</text>)}
        <text x={X0 + W} y="22" textAnchor="end" fontSize="11" fill="var(--fg-2)">{pressed ? '按下的瞬间(放大 1000 倍看)' : edges.length ? '松开的瞬间' : '等待按键…'}</text>
      </svg>
      <div className="demo-row">
        <button type="button" className={`feed-btn${pressed ? ' on' : ''}`} {...handlers} onContextMenu={(e) => e.preventDefault()}>{pressed ? '按住中' : '按下按键'}</button>
        <button type="button" className="runner-btn ghost" onClick={() => { setRaw(0); setClean(0); setLed(false); st.current = { last: -1e9, level: 1, acc: 1, t: 0, led: false }; setEdges([]) }}>清零</button>
      </div>
      <Slider label="消抖时间" value={deb} min={0} max={30} step={1} onChange={setDeb} format={(v) => (v ? `${v} ms` : '不消抖')} />
      <div className="readout">
        <div><div className="r-label">程序认为你按了几次</div><div className="r-value">{clean}</div></div>
        <div><div className="r-label">波形里一共出现的下降沿</div><div className="r-value">{raw}</div></div>
        <div><div className="r-label">LED 状态</div><div className="r-value">{led ? '亮' : '灭'}</div></div>
      </div>
    </Demo>
  )
}

export default function Gpio() {
  return (
    <>
      <Section title="输出:让 LED 听你的">
        <P>
          姊妹课程第 10 课讲过高低电平:引脚设为输出后,<C>HIGH</C> 就是 3.3 V,<C>LOW</C> 就是 0 V。在 ESP32 上写法和 Arduino 完全一样。
          第一个电路:GPIO25 → 220 Ω 电阻 → LED → GND。
        </P>
        <Code title="闪烁 LED" code={`const int PIN_LED = 25;

void setup() {
  pinMode(PIN_LED, OUTPUT);       // 设成输出
}

void loop() {
  digitalWrite(PIN_LED, HIGH);    // 3.3 V → 灯亮
  delay(500);
  digitalWrite(PIN_LED, LOW);     // 0 V → 灯灭
  delay(500);
}`} />
        <Note kind="info" title="面包板怎么插">
          LED 长脚(正极)朝 GPIO 方向,短脚接电阻再到 GND 也可以——电阻放在 LED 前面还是后面都一样,串联就行。
          38 针的 DevKitC 插上标准面包板后只剩一边能插线,可以只用一侧的引脚,或者用两块面包板拼宽。
        </Note>
      </Section>

      <Section title="输入:读一个按键">
        <P>
          按键最省事的接法:<strong>一端接 GPIO4,另一端接 GND</strong>,再打开芯片内部的<strong>上拉电阻</strong>(<C>INPUT_PULLUP</C>)。
          平时上拉电阻把引脚拉到 3.3 V,读到 <C>HIGH</C>;按下时引脚被直接接到地,读到 <C>LOW</C>。
        </P>
        <Table
          heads={['接法', 'pinMode', '没按时读到', '按下时读到']}
          rows={[
            ['按键接 GND(推荐)', 'INPUT_PULLUP', 'HIGH', 'LOW'],
            ['按键接 3.3 V', 'INPUT_PULLDOWN', 'LOW', 'HIGH'],
            ['什么上下拉都不开', 'INPUT', '乱跳(悬空)', 'LOW'],
          ]}
        />
        <Note kind="trap" title="「按下 = LOW」是反直觉的,但这是行业惯例">
          新手常写 <C>if (digitalRead(4) == HIGH)</C> 判断按下,结果逻辑全反了。用上拉接法时,<strong>LOW 才代表按下</strong>。
          可以定义一个函数 <C>bool pressed() {'{'} return digitalRead(PIN_BTN) == LOW; {'}'}</C>,之后就不用再想了。
        </Note>
      </Section>

      <Section title="按键抖动:按一下,芯片看到好几下">
        <P>
          机械按键里是两片金属触点。按下的瞬间它们会像弹簧一样<strong>弹跳</strong>好几次,持续几毫秒——人感觉不到,
          但 ESP32 一秒能检查几百万次,每一次弹跳它都看得清清楚楚。如果程序是「每检测到一次按下就切换 LED」,按一下灯可能切换 3 次、5 次,最后亮不亮全凭运气。
        </P>
        <BounceLab />
        <P>解决办法叫<strong>消抖</strong>:检测到按下之后,在接下来的一小段时间(比如 20 ms)里不再理会任何变化。</P>
        <Code title="带消抖的「按一下切换一次」" code={`const int PIN_LED = 25;
const int PIN_BTN = 4;
bool ledOn = false;
int lastLevel = HIGH;
unsigned long lastChange = 0;

void setup() {
  pinMode(PIN_LED, OUTPUT);
  pinMode(PIN_BTN, INPUT_PULLUP);
}

void loop() {
  int level = digitalRead(PIN_BTN);
  if (level != lastLevel && millis() - lastChange > 20) {  // 距离上次变化超过 20 ms 才认
    lastChange = millis();
    lastLevel = level;
    if (level == LOW) {          // 按下(不是松开)
      ledOn = !ledOn;
      digitalWrite(PIN_LED, ledOn);
    }
  }
}`} lines={[13]} />
        <Analogy>
          消抖像<strong>门铃的冷却时间</strong>:有人按了门铃,你听到了;接下来几秒内再响,你知道是同一个人手抖,不会再跑去开一次门。
        </Analogy>
        <Note kind="warn" title="不想自己写?用库">
          Bounce2、OneButton 这类库已经把消抖、长按、双击都处理好了。理解原理之后,项目里直接用库更省心。
        </Note>
        <Quiz
          question={'按键接在 GPIO4 和 GND 之间,pinMode 写的是 INPUT(没开上拉)。会出现什么问题?'}
          options={[
            { text: '按下时读不到 LOW' },
            { text: '没按的时候引脚悬空,读数随机跳变', correct: true },
            { text: 'ESP32 会烧坏' },
            { text: '没有任何问题' },
          ]}
          explain="按下时引脚接地,能稳定读到 LOW;但松开时引脚什么都没接(悬空),就像一根天线,读到的电平取决于周围的干扰。所以必须有上拉(或下拉)电阻给它一个默认状态——内部的 INPUT_PULLUP 就是为此准备的。注意 GPIO34–39 没有内部上拉,只能外接电阻。"
        />
      </Section>
    </>
  )
}
