import { useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, Chips, Slider } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Code from '../components/Code.jsx'

function Servo({ angle }) {
  const a = angle - 90
  return (
    <svg viewBox="0 0 260 200" className="svg-fig" role="img" aria-label={`舵机角度 ${Math.round(angle)} 度`} style={{ maxWidth: 300 }}>
      {/* 刻度 */}
      {Array.from({ length: 7 }, (_, i) => i * 30).map((d) => {
        const r = ((d - 90) * Math.PI) / 180
        return <g key={d}>
          <line x1={130 + Math.sin(r) * 78} y1={110 - Math.cos(r) * 78} x2={130 + Math.sin(r) * 86} y2={110 - Math.cos(r) * 86} stroke="var(--fg-2)" strokeWidth="2" />
          <text x={130 + Math.sin(r) * 100} y={114 - Math.cos(r) * 100} textAnchor="middle" fontSize="11" fill="var(--fg-2)">{d}°</text>
        </g>
      })}
      {/* SG90 机身 */}
      <rect x="78" y="96" width="104" height="80" rx="6" fill="#2a62c9" />
      <rect x="58" y="120" width="144" height="10" rx="3" fill="#2a62c9" />
      <circle cx="66" cy="125" r="3" fill="#163b80" />
      <circle cx="194" cy="125" r="3" fill="#163b80" />
      <text x="130" y="160" textAnchor="middle" fontSize="12" fontWeight="700" fill="#dfe8fb">SG90</text>
      <circle cx="130" cy="110" r="14" fill="#e9e6dc" />
      {/* 舵盘 */}
      <g transform={`rotate(${a} 130 110)`} style={{ transition: 'transform .35s cubic-bezier(.3,1.3,.5,1)' }}>
        <path d="M122 110 L126 40 Q130 32 134 40 L138 110 Z" fill="#f4f2ea" stroke="#bdb8a8" />
        {[52, 64, 76, 88].map((y) => <circle key={y} cx="130" cy={y} r="2" fill="#bdb8a8" />)}
      </g>
      <circle cx="130" cy="110" r="5" fill="#bdb8a8" />
    </svg>
  )
}

function ServoLab() {
  const [us, setUs] = useState(1500)
  const [bits, setBits] = useState(14)
  const angle = Math.max(0, Math.min(180, ((us - 500) / 2000) * 180))
  const max = 2 ** bits
  const duty = Math.round((us / 20000) * max)
  const W = 520, X0 = 60
  // 画两个 20 ms 周期
  const per = W / 2
  const hi = (us / 20000) * per
  const d = `M${X0} 120 L${X0} 40 L${X0 + hi} 40 L${X0 + hi} 120 L${X0 + per} 120 L${X0 + per} 40 L${X0 + per + hi} 40 L${X0 + per + hi} 120 L${X0 + W} 120`
  return (
    <Demo title="舵机控制台" tip="拖动脉宽滑块,舵机跟着转。注意下面的波形:一个周期 20 ms,真正决定角度的只是开头那一小段高电平有多长。">
      <div className="demo-grid" style={{ gridTemplateColumns: '1fr 1.3fr', alignItems: 'center' }}>
        <Servo angle={angle} />
        <div>
          <svg viewBox="0 0 600 150" className="svg-fig" role="img" aria-label={`高电平 ${us} 微秒`}>
            <line x1={X0} y1="120" x2={X0 + W} y2="120" stroke="var(--hairline-strong)" />
            <path d={d} fill="none" stroke="var(--amber)" strokeWidth="2.5" />
            <text x={X0 + hi / 2} y="32" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--amber)">{(us / 1000).toFixed(2)} ms</text>
            <text x={X0 + per / 2 + 20} y="142" textAnchor="middle" fontSize="11" fill="var(--fg-2)">← 一个周期 20 ms(50 Hz)→</text>
          </svg>
          <div className="readout" style={{ marginTop: 6 }}>
            <div><div className="r-label">角度</div><div className="r-value">{Math.round(angle)}°</div></div>
            <div><div className="r-label">ledcWrite 写入值</div><div className="r-value mono">{duty}</div></div>
          </div>
        </div>
      </div>
      <Slider label="高电平脉宽" value={us} min={500} max={2500} step={10} onChange={setUs} format={(v) => `${v} µs`} />
      <div className="demo-row">
        <span className="footnote">PWM 分辨率:</span>
        <Chips value={bits} onChange={setBits} label="分辨率" options={[8, 10, 12, 14].map((b) => ({ value: b, label: `${b} 位(0–${2 ** b - 1})` }))} />
        {[[500, '0°'], [1500, '90°'], [2500, '180°']].map(([v, l]) => <button key={v} type="button" className="preset-chip" onClick={() => setUs(v)}>{l}</button>)}
      </div>
      <p className="footnote" style={{ marginTop: 10 }}>
        写入值 = 脉宽 ÷ 周期 × 2<sup>位数</sup> = {us} ÷ 20000 × {max} ≈ {duty}。
        {bits === 8 ? ' 8 位时整个 0–180° 只对应 6 到 32 这 26 个台阶,舵机只能一格一格地跳——所以舵机要用高分辨率。' : ''}
      </p>
      <Code code={`const int PIN_SERVO = 26;

void setup() {
  ledcAttach(PIN_SERVO, 50, ${bits});      // 引脚、50 Hz、${bits} 位分辨率
}

void loop() {
  ledcWrite(PIN_SERVO, ${duty});          // ${(us / 1000).toFixed(2)} ms 高电平 → ${Math.round(angle)}°
}`} lines={[7]} />
    </Demo>
  )
}

function LedFade() {
  const [duty, setDuty] = useState(64)
  const k = duty / 255
  return (
    <Demo title="LEDC 调光" tip="分辨率 8 位时,占空比是 0–255。拖动看看——注意人眼对亮度的感觉不是线性的。">
      <div className="demo-row" style={{ alignItems: 'center', gap: 24 }}>
        <svg viewBox="0 0 120 120" width="110" height="110" role="img" aria-label={`LED 亮度 ${duty}`}>
          <circle cx="60" cy="60" r={20 + k * 38} fill="#ffb01f" opacity={k * 0.35} />
          <circle cx="60" cy="60" r="22" fill={`color-mix(in srgb, #ffb01f ${Math.round(15 + k * 85)}%, #4a3a20)`} stroke="var(--fg-2)" />
        </svg>
        <div style={{ flex: 1, minWidth: 220 }}>
          <Slider label="ledcWrite" value={duty} min={0} max={255} onChange={setDuty} format={(v) => `${v} / 255`} />
          <p className="footnote" style={{ marginTop: 6 }}>占空比 {(k * 100).toFixed(0)}%。从 0 到 30 亮度变化最明显,200 以上几乎看不出差别——做「呼吸灯」时常用平方或指数曲线来补偿。</p>
        </div>
      </div>
      <Code code={`ledcAttach(25, 5000, 8);    // GPIO25,5 kHz,8 位
ledcWrite(25, ${duty});`} />
    </Demo>
  )
}

export default function Pwm() {
  return (
    <>
      <Section title="ESP32 的 PWM:LEDC 外设">
        <P>
          姊妹课程第 11 课讲过 PWM:快速开关,用「开」的时间占比来假装中间值。在 Arduino Uno 上写 <C>analogWrite</C>;
          ESP32 有一个专门的硬件外设叫 <strong>LEDC</strong>(本来是为 LED 调光设计的),最多 16 路,频率和分辨率都能自己定,而且<strong>几乎任何能输出的引脚都能用</strong>。
        </P>
        <LedFade />
        <Table
          heads={['参数', '含义', '常见取值']}
          rows={[
            ['频率', '每秒开关多少次', 'LED 5 kHz;舵机 50 Hz;电机驱动 1–20 kHz'],
            ['分辨率', '一个周期被分成多少份(2 的几次方)', '8 位 = 256 份;舵机常用 14 / 16 位'],
            ['占空比(写入值)', '高电平占几份', '0 ~ 2^分辨率 − 1'],
          ]}
        />
        <Note kind="trap" title="Arduino-ESP32 2.x 和 3.x 的写法不一样">
          网上大量教程是 2.x 写法:<C>ledcSetup(通道, 频率, 分辨率)</C> + <C>ledcAttachPin(引脚, 通道)</C> + <C>ledcWrite(通道, 值)</C>。
          3.x 改成了直接用引脚:<C>ledcAttach(引脚, 频率, 分辨率)</C> + <C>ledcWrite(引脚, 值)</C>。照着老教程报「ledcSetup was not declared」时,就是这个原因。
        </Note>
      </Section>

      <Section title="舵机:用脉冲宽度告诉它转多少度">
        <P>
          舵机(比如最常见的 SG90)里面有一个小电机、一组减速齿轮和一个检测角度的电位器。你不需要控制电机正反转——只要每 20 ms 给它一个脉冲,
          <strong>脉冲有多宽,它就转到多少度</strong>,并且一直保持在那里。这是机械臂、机器人关节、云台最常用的执行器。
        </P>
        <ServoLab />
        <Analogy>
          舵机像一个<strong>听口令的士兵</strong>:每隔 20 ms 你喊一次口令,口令拖得越长(脉宽越大),他就向右转得越多。
          只要你一直喊同样长度的口令,他就一直站在那个角度不动。
        </Analogy>
        <Note kind="warn" title="舵机不要用 ESP32 的 3.3 V 供电">
          SG90 转动时电流可达几百毫安,堵转时更大,会把 ESP32 的电压拉垮导致重启。舵机的红线接独立的 5 V 电源,棕线接 GND,
          橙色信号线接 ESP32 的引脚——<strong>两边的 GND 一定要连在一起</strong>。
        </Note>
        <Note kind="info" title="省事的办法:ESP32Servo 库">
          装上 ESP32Servo 库后可以直接 <C>servo.attach(26); servo.write(90);</C>,它在内部帮你算好了上面的占空比。
          但理解了原理,你就知道为什么有的舵机要把范围调成 500–2500 µs、有的是 1000–2000 µs——不同型号的脉宽范围不一样。
        </Note>
        <Quiz
          question={'用 ledcAttach(pin, 50, 14) 驱动舵机,想让它转到 90°(脉宽 1.5 ms),ledcWrite 应该写多少?'}
          options={[
            { text: '90' },
            { text: '1500' },
            { text: '约 1229', correct: true },
            { text: '8192' },
          ]}
          explain="周期 20 ms,1.5 ms 占 7.5%。14 位分辨率一共 16384 份,16384 × 0.075 ≈ 1229。8192 是 50% 占空比(10 ms 高电平),会让舵机远远超出范围。"
        />
      </Section>
    </>
  )
}
