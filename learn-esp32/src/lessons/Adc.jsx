import { useRef, useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, Chips, Slider } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Code from '../components/Code.jsx'

// 经典 ESP32 ADC 的典型传输曲线(教学近似):低端有死区,高端被压缩并饱和
const ATTEN = {
  0: { name: '0 dB', lo: 0.08, hi: 0.95, label: '约 0.1 – 0.95 V' },
  2.5: { name: '2.5 dB', lo: 0.1, hi: 1.25, label: '约 0.1 – 1.25 V' },
  6: { name: '6 dB', lo: 0.12, hi: 1.75, label: '约 0.15 – 1.75 V' },
  11: { name: '11 dB(默认)', lo: 0.14, hi: 3.1, label: '约 0.15 – 2.45 V 较准,最高约 3.1 V' },
}
function adcRaw(v, a) {
  const { lo, hi } = ATTEN[a]
  if (v <= lo) return 0
  const x = Math.min(1, (v - lo) / (hi - lo))
  // 高端压缩:越接近上限,每伏对应的读数越少
  let y = x
  if (a === 11) {
    const y72 = 0.72 * (1.08 - 0.08 * 0.72)
    y = x <= 0.72 ? x * (1.08 - 0.08 * x) : y72 + (1 - y72) * Math.pow((x - 0.72) / 0.28, 1.6)
  }
  return Math.max(0, Math.min(4095, Math.round(y * 4095)))
}

function Knob({ value, onChange }) {
  const ref = useRef(null)
  const angle = -135 + value * 270
  const set = (e) => {
    const r = ref.current.getBoundingClientRect()
    const a = (Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180) / Math.PI
    onChange(Math.max(0, Math.min(1, (a + 135) / 270)))
  }
  return (
    <svg ref={ref} viewBox="0 0 140 140" width="130" height="130" role="slider" aria-label="电位器" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100} tabIndex={0}
      style={{ cursor: 'grab', touchAction: 'none', flex: 'none' }}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); set(e) }}
      onPointerMove={(e) => { if (e.buttons) set(e) }}
      onKeyDown={(e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowUp') onChange(Math.min(1, value + 0.02)); if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') onChange(Math.max(0, value - 0.02)) }}>
      <circle cx="70" cy="70" r="58" fill="#2a62c9" />
      <circle cx="70" cy="70" r="40" fill="#d8dade" stroke="#9aa0a6" strokeWidth="2" />
      {Array.from({ length: 18 }, (_, i) => {
        const r = ((i * 20) * Math.PI) / 180
        return <line key={i} x1={70 + Math.sin(r) * 40} y1={70 - Math.cos(r) * 40} x2={70 + Math.sin(r) * 44} y2={70 - Math.cos(r) * 44} stroke="#9aa0a6" strokeWidth="3" />
      })}
      <g transform={`rotate(${angle} 70 70)`}><rect x="66" y="34" width="8" height="26" rx="3" fill="#1A1410" /></g>
    </svg>
  )
}

function AdcLab() {
  const [pos, setPos] = useState(0.4)
  const [att, setAtt] = useState(11)
  const v = pos * 3.3
  const raw = adcRaw(v, att)
  const naive = (raw / 4095) * 3.3
  const err = naive - v
  // 曲线
  const W = 520, H = 170, X0 = 50, Y0 = 190
  const pts = Array.from({ length: 101 }, (_, i) => { const x = (i / 100) * 3.3; return `${X0 + (x / 3.3) * W},${Y0 - (adcRaw(x, att) / 4095) * H}` }).join(' ')
  return (
    <Demo title="电位器 → 电压 → 数字" tip="拖动旋钮(或用方向键)。看看理想的直线和 ESP32 实际的曲线差在哪里;再换个衰减档试试。">
      <div className="demo-row" style={{ alignItems: 'center', gap: 20 }}>
        <Knob value={pos} onChange={setPos} />
        <div className="readout" style={{ flex: 1, marginTop: 0 }}>
          <div><div className="r-label">引脚上的真实电压</div><div className="r-value">{v.toFixed(2)} V</div></div>
          <div><div className="r-label">analogRead()</div><div className="r-value mono">{raw}</div></div>
          <div><div className="r-label">raw ÷ 4095 × 3.3 算出来</div><div className={`r-value ${Math.abs(err) > 0.12 ? 'bad' : Math.abs(err) > 0.05 ? 'warn' : 'ok'}`}>{naive.toFixed(2)} V</div></div>
          <div><div className="r-label">analogReadMilliVolts()</div><div className="r-value ok">{raw === 0 ? '≈ 0–' + Math.round(ATTEN[att].lo * 1000) : raw === 4095 ? `≥ ${Math.round(ATTEN[att].hi * 1000)}` : Math.round(v * 1000)} mV</div></div>
        </div>
      </div>
      <svg viewBox="0 0 600 220" className="svg-fig" role="img" aria-label="ADC 传输曲线">
        <rect x={X0} y={Y0 - H} width={W} height={H} fill="var(--bg-inset)" />
        <line x1={X0} y1={Y0} x2={X0 + W} y2={Y0 - H} stroke="var(--fg-2)" strokeDasharray="5 5" />
        <polyline points={pts} fill="none" stroke="var(--sky)" strokeWidth="2.5" />
        <circle cx={X0 + (v / 3.3) * W} cy={Y0 - (raw / 4095) * H} r="6" fill="var(--amber)" stroke="#fff" strokeWidth="2" />
        <text x={X0 - 6} y={Y0 - H + 4} textAnchor="end" fontSize="11" fill="var(--fg-2)">4095</text>
        <text x={X0 - 6} y={Y0 + 4} textAnchor="end" fontSize="11" fill="var(--fg-2)">0</text>
        {[0, 1, 2, 3].map((x) => <text key={x} x={X0 + (x / 3.3) * W} y={Y0 + 16} textAnchor="middle" fontSize="11" fill="var(--fg-2)">{x} V</text>)}
        <text x={X0 + W - 4} y={Y0 - H + 16} textAnchor="end" fontSize="11" fill="var(--fg-2)">虚线:理想 · 蓝线:ESP32 实际(示意)</text>
      </svg>
      <div className="demo-row">
        <span className="footnote">衰减档:</span>
        <Chips value={att} onChange={setAtt} label="衰减" options={Object.entries(ATTEN).map(([k, a]) => ({ value: Number(k), label: a.name }))} />
        <span className="footnote">量程 {ATTEN[att].label}</span>
      </div>
    </Demo>
  )
}

function Divider() {
  const [vin, setVin] = useState(4.2)
  const [r1, setR1] = useState(100)
  const r2 = 100
  const vout = (vin * r2) / (r1 + r2)
  const ok = vout <= 3.0
  return (
    <Demo title="分压:读一个比 3.3 V 高的电压" tip="两颗电阻串起来,中间的电压按比例缩小。调整上面那颗电阻,把锂电池的 4.2 V 缩到 ADC 能安全读取的范围。">
      <svg viewBox="0 0 640 170" className="svg-fig" role="img" aria-label={`输入 ${vin} 伏,分压后 ${vout.toFixed(2)} 伏`}>
        <rect x="40" y="40" width="70" height="90" rx="6" fill="#3a3f47" />
        <text x="75" y="90" textAnchor="middle" fontSize="14" fontWeight="700" fill="#fff">{vin} V</text>
        <text x="75" y="30" textAnchor="middle" fontSize="11" fill="var(--fg-2)">锂电池</text>
        <path d="M110 60 H260 V40 M260 140 V160 H110 V130 M260 100 H420" stroke="var(--fg-2)" strokeWidth="2.5" fill="none" />
        <rect x="245" y="40" width="30" height="50" rx="3" fill="#d9bd82" stroke="#8a7a55" />
        <text x="290" y="70" fontSize="12" fill="var(--fg-1)">R1 = {r1} kΩ</text>
        <rect x="245" y="110" width="30" height="40" rx="3" fill="#d9bd82" stroke="#8a7a55" />
        <text x="290" y="135" fontSize="12" fill="var(--fg-1)">R2 = {r2} kΩ</text>
        <circle cx="260" cy="100" r="5" fill="var(--fg-1)" />
        <rect x="420" y="70" width="160" height="60" rx="8" fill="#1b1c20" />
        <text x="500" y="96" textAnchor="middle" fontSize="12" fill="#e8e6df">ESP32 GPIO34</text>
        <text x="500" y="117" textAnchor="middle" fontSize="15" fontWeight="700" fill={ok ? '#8fd39b' : '#ff7a6a'}>{vout.toFixed(2)} V</text>
      </svg>
      <Slider label="电池电压" value={vin} min={3.0} max={4.2} step={0.05} onChange={setVin} format={(v) => `${v.toFixed(2)} V`} />
      <Slider label="R1" value={r1} min={0} max={300} step={10} onChange={setR1} format={(v) => `${v} kΩ`} />
      <p className="footnote" style={{ marginTop: 8 }}>
        分压后 = 输入 × R2 ÷ (R1 + R2) = {vin} × {r2} ÷ {r1 + r2} = {vout.toFixed(2)} V。{ok ? '安全,程序里把读数乘回 ' + ((r1 + r2) / r2).toFixed(2) + ' 倍就是电池电压。' : '超过 3 V 了:读数会饱和,甚至损坏引脚。把 R1 调大一点。'}
      </p>
    </Demo>
  )
}

export default function Adc() {
  return (
    <>
      <Section title="从电压到数字">
        <P>
          姊妹课程第 11 课提过 ADC:把一个连续的电压,换算成一个整数。ESP32 的 ADC 是 <strong>12 位</strong>的,读数范围 <C>0 ~ 4095</C>。
          最典型的用法是读电位器(旋钮):两端接 3.3 V 和 GND,中间的滑动端接到 ADC 引脚,转动旋钮,电压在 0 ~ 3.3 V 之间变化。
        </P>
        <AdcLab />
        <Code title="读电位器" code={`const int PIN_POT = 34;           // ADC1,开 Wi-Fi 也能读

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);        // 默认就是 12 位
}

void loop() {
  int raw = analogRead(PIN_POT);              // 0 ~ 4095
  int mv  = analogReadMilliVolts(PIN_POT);    // 已按芯片出厂校准换算成毫伏
  Serial.printf("raw=%d  电压=%d mV\\n", raw, mv);
  delay(200);
}`} lines={[9]} />
        <Note kind="trap" title="ESP32 的 ADC 不算准">
          经典款 ESP32 的 ADC 是出了名的「将就」:接近 0 V 时读成 0(死区),接近上限时被压缩,中间也有几十毫伏的偏差。
          做旋钮、亮度、粗略的电池电量完全够用;要精确测量电压,请用 <C>analogReadMilliVolts()</C>(用了芯片里的校准数据),或者外接一颗专门的 ADC 芯片(比如 ADS1115)。
        </Note>
      </Section>

      <Section title="衰减:换个量程">
        <P>
          ADC 内部能直接测的电压其实只有 1 V 左右。为了测更高的电压,ESP32 在前面加了一个可调的<strong>衰减器</strong>——
          默认的 11 dB 档让你能测到约 3.1 V,代价是精度略低。测很小的信号(比如某些传感器只输出 0 ~ 0.8 V)时,换成 0 dB 档能读得更细。
        </P>
        <Table
          heads={['衰减', '大致量程', '用 analogSetPinAttenuation(pin, ...) 设置']}
          rows={[
            ['0 dB', '0.1 – 0.95 V', 'ADC_0db'],
            ['2.5 dB', '0.1 – 1.25 V', 'ADC_2_5db'],
            ['6 dB', '0.15 – 1.75 V', 'ADC_6db'],
            ['11 dB(默认)', '0.15 – 约 3.1 V', 'ADC_11db'],
          ]}
          mono={[2]}
        />
      </Section>

      <Section title="测量高于 3.3 V 的电压:分压">
        <P>
          ADC 引脚最多只能接 3.3 V。要测锂电池(满电 4.2 V)、5 V 电源这类更高的电压,用两颗电阻<strong>分压</strong>:
          电压按电阻比例被缩小,读到之后在程序里再乘回去。这是小车「显示电量」的标准做法。
        </P>
        <Divider />
        <Analogy>
          分压像<strong>用比例尺看地图</strong>:真实距离太长画不下,就按 1:2 缩小了画;量出图上的长度,乘以 2 就是真实距离。
        </Analogy>
        <Note kind="warn" title="分压电阻要选大一点">
          这两颗电阻会一直从电池里漏电。用 100 kΩ 级别的电阻,漏电只有几十微安;用 1 kΩ 则是几毫安,电池会被悄悄耗光。
          阻值太大(几兆欧)又会让 ADC 读数不稳,可以在 ADC 引脚和 GND 之间并一颗 0.1 µF 电容。
        </Note>
        <Quiz
          question={'用 100 kΩ + 100 kΩ 分压测一个电池,analogReadMilliVolts 读到 1850 mV。电池电压大约是?'}
          options={[
            { text: '1.85 V' },
            { text: '3.7 V', correct: true },
            { text: '0.93 V' },
            { text: '5.5 V' },
          ]}
          explain="两颗相同的电阻把电压对半分,ADC 引脚上看到的是电池电压的一半。1850 mV × 2 = 3700 mV,也就是 3.7 V——一节锂电池的典型电压。"
        />
      </Section>
    </>
  )
}
