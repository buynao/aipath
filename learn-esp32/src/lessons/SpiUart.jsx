import { useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, Chips } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Code from '../components/Code.jsx'

// ---------- 串口接线找错 ----------
const TARGETS = {
  pi: { name: '树莓派', volt: 3.3, pins: ['TX (GPIO14)', 'RX (GPIO15)', 'GND'] },
  uno: { name: 'Arduino Uno', volt: 5, pins: ['TX (D1)', 'RX (D0)', 'GND'] },
  gps: { name: 'GPS 模块', volt: 3.3, pins: ['TX', 'RX', 'GND'] },
}
const ESP_PINS = ['TX2 (GPIO17)', 'RX2 (GPIO16)', 'GND']
function UartLab() {
  const [target, setTarget] = useState('pi')
  const [wires, setWires] = useState([0, 1, 2]) // ESP_PINS[i] → 对方的第 wires[i] 个引脚
  const [divider, setDivider] = useState(false)
  const t = TARGETS[target]
  const crossed = wires[0] === 1 && wires[1] === 0 && wires[2] === 2
  const noGnd = wires[2] !== 2
  const needDiv = t.volt > 3.3
  let verdict
  if (noGnd) verdict = ['bad', 'GND 没有接到对方的 GND——两边对「0 V 在哪」没有共识,收到的全是乱码甚至什么都收不到。']
  else if (!crossed) verdict = ['bad', 'TX 接到了 TX:两边都在对着对方的「嘴」说话,没人在听。TX 必须接对方的 RX,RX 接对方的 TX。']
  else if (needDiv && !divider) verdict = ['warn', '能通信,但 Arduino Uno 的 TX 输出是 5 V,直接进 ESP32 的 RX(只耐 3.3 V)会慢慢损坏它。在这根线上加一个电阻分压(比如 1 kΩ + 2 kΩ)或电平转换模块。']
  else verdict = ['ok', `接对了!交叉连接 + 共地${needDiv ? ' + 5 V 信号已分压' : ',而且两边都是 3.3 V,可以直接连'}。两边程序里的波特率设成一样,就能互相收发。`]
  const ys = [70, 120, 170]
  return (
    <Demo title="串口接线找错" tip="ESP32 要和另一个设备用串口通信。点右边下拉框改接线,直到它显示「接对了」。">
      <div className="demo-row">
        <span className="footnote">对方是:</span>
        <Chips value={target} onChange={(v) => { setTarget(v); setDivider(false) }} label="通信对象" options={Object.entries(TARGETS).map(([value, x]) => ({ value, label: `${x.name}(${x.volt} V)` }))} />
      </div>
      <svg viewBox="0 0 640 220" className="svg-fig" style={{ marginTop: 10 }} role="img" aria-label="串口接线图">
        <rect x="30" y="40" width="160" height="160" rx="10" fill="#1b1c20" />
        <text x="110" y="62" textAnchor="middle" fontSize="13" fontWeight="700" fill="#e8e6df">ESP32</text>
        <rect x="450" y="40" width="160" height="160" rx="10" fill={target === 'pi' ? '#2f7d4f' : target === 'uno' ? '#1f6fa3' : '#5b5f66'} />
        <text x="530" y="62" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">{t.name}</text>
        {ESP_PINS.map((p, i) => <text key={p} x="180" y={ys[i] + 18} textAnchor="end" fontSize="12" fill="#cfcfc8">{p}</text>)}
        {t.pins.map((p, i) => <text key={p} x="460" y={ys[i] + 18} fontSize="12" fill="#fff">{p}</text>)}
        {wires.map((to, i) => {
          const ok = i === 2 ? to === 2 : (i === 0 ? to === 1 : to === 0)
          return <path key={i} d={`M190 ${ys[i] + 14} C 320 ${ys[i] + 14}, 320 ${ys[to] + 14}, 450 ${ys[to] + 14}`} stroke={ok ? 'var(--sage)' : 'var(--terracotta)'} strokeWidth="3" fill="none" />
        })}
        {needDiv && divider && <g><rect x="300" y={ys[0] + 4} width="40" height="20" rx="4" fill="#d9bd82" stroke="#8a7a55" /><text x="320" y={ys[0] - 2} textAnchor="middle" fontSize="11" fill="var(--fg-1)">分压</text></g>}
      </svg>
      <div className="demo-row">
        {ESP_PINS.map((p, i) => (
          <label key={p} className="footnote" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            {p} →
            <select className="text-input" style={{ width: 'auto', textTransform: 'none', fontSize: 14 }} value={wires[i]} onChange={(e) => setWires((w) => w.map((x, k) => (k === i ? Number(e.target.value) : x)))}>
              {t.pins.map((tp, k) => <option key={tp} value={k}>{tp}</option>)}
            </select>
          </label>
        ))}
        {needDiv && <button type="button" className={`preset-chip${divider ? ' on' : ''}`} onClick={() => setDivider(!divider)}>{divider ? '已加分压' : '加分压电阻'}</button>}
      </div>
      <div className={`coach ${verdict[0] === 'ok' ? 'ok' : 'warn'}`} role="status" style={{ fontWeight: 500, fontSize: 14.5, alignItems: 'flex-start' }}>
        <span className="coach-no">{verdict[0] === 'ok' ? '✓' : '!'}</span><span>{verdict[1]}</span>
      </div>
    </Demo>
  )
}

// ---------- SPI 片选 ----------
function SpiLab() {
  const [sel, setSel] = useState('tft')
  const devs = [{ id: 'tft', name: '彩屏', cs: 5, x: 330 }, { id: 'sd', name: 'SD 卡', cs: 15, x: 470 }]
  return (
    <Demo title="SPI:谁的片选被拉低,谁就在听" tip="点设备切换通信对象。三根共用的线(MOSI、MISO、SCK)大家都连着,只有 CS 是各自独占的。">
      <svg viewBox="0 0 640 230" className="svg-fig" role="img" aria-label="SPI 连接图">
        <rect x="20" y="30" width="150" height="180" rx="10" fill="#1b1c20" />
        <text x="95" y="54" textAnchor="middle" fontSize="13" fontWeight="700" fill="#e8e6df">ESP32</text>
        {[['MOSI 23', 80, '#d0802a'], ['MISO 19', 110, '#2f9e44'], ['SCK 18', 140, '#3b7dd8']].map(([n, y, c]) => (
          <g key={n}>
            <text x="160" y={y + 4} textAnchor="end" fontSize="11.5" fill="#cfcfc8">{n}</text>
            <path d={`M170 ${y} H560`} stroke={c} strokeWidth="3" />
          </g>
        ))}
        {devs.map((d, i) => {
          const active = sel === d.id
          const csY = 170 + i * 22
          return (
            <g key={d.id} onClick={() => setSel(d.id)} style={{ cursor: 'pointer' }} role="button" aria-pressed={active}>
              <text x="160" y={csY + 4} textAnchor="end" fontSize="11.5" fill="#cfcfc8">CS {d.cs}</text>
              <path d={`M170 ${csY} H${d.x - 16} V196`} stroke={active ? 'var(--terracotta)' : 'var(--fg-2)'} strokeWidth="3" fill="none" />
              {[80, 110, 140].map((y) => <path key={y} d={`M${d.x + (y - 110) / 3} ${y} V196`} stroke="var(--fg-2)" strokeWidth="1.5" />)}
              <rect x={d.x - 50} y="186" width="100" height="40" rx="6" fill={active ? '#c26a2a' : '#5b5f66'} />
              <text x={d.x} y="205" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">{d.name}</text>
              <text x={d.x} y="220" textAnchor="middle" fontSize="10.5" fill="#f0e4d8">CS = {active ? 'LOW · 在听' : 'HIGH · 忽略'}</text>
            </g>
          )
        })}
      </svg>
    </Demo>
  )
}

export default function SpiUart() {
  return (
    <>
      <Section title="串口:最老、最通用的连线">
        <P>
          姊妹课程第 11 课讲过串口的波形。在 ESP32 上,串口是它和<strong>其他「聪明」设备</strong>对话的主要方式:树莓派、电脑、另一块单片机、GPS、蓝牙模块、语音模块……
          做机器人时,「树莓派当大脑、ESP32 当小脑」两者之间最简单可靠的连接就是串口(第 14 课)。
        </P>
        <Table
          heads={['ESP32 串口', '默认引脚', '通常用途']}
          rows={[
            ['Serial(UART0)', 'TX 1 / RX 3', '连着 USB:下载程序、串口监视器打印。别占用'],
            ['Serial1(UART1)', '需要自己指定', '备用'],
            ['Serial2(UART2)', 'RX 16 / TX 17(常用)', '外接设备的首选'],
          ]}
        />
        <UartLab />
        <Code title="用 Serial2 和另一块板子收发" code={`void setup() {
  Serial.begin(115200);                        // 给电脑看的
  Serial2.begin(115200, SERIAL_8N1, 16, 17);   // RX=16, TX=17,接外部设备
}

void loop() {
  if (Serial2.available()) {
    String line = Serial2.readStringUntil('\\n');  // 一行一条消息
    Serial.println("收到: " + line);
  }
}`} lines={[2]} />
        <Note kind="trap" title="ESP32 和树莓派之间不需要电平转换,和 Uno 之间需要">
          树莓派和 ESP32 都是 3.3 V 逻辑,直接连就行。Arduino Uno / Nano 是 5 V 逻辑:它的 TX 输出 5 V,
          进入 ESP32 前必须分压;ESP32 的 3.3 V 输出进 Uno,一般能被识别成高电平,可以直连。
        </Note>
      </Section>

      <Section title="SPI:更快,但线更多">
        <P>
          I²C 两根线挂一串,方便但慢(通常 100 – 400 kHz)。需要大量数据的设备——彩色屏幕、SD 卡、高速 ADC——用 <strong>SPI</strong>:
          几十 MHz 的速度,代价是线多。三根线所有设备共用(MOSI 主机发、MISO 主机收、SCK 时钟),每个设备再单独占一根 <strong>CS(片选)</strong>线。
        </P>
        <SpiLab />
        <Analogy>
          SPI 像一间会议室配了一套广播系统:所有人都戴着耳机(共用的三根线),但只有<strong>举牌(CS 被拉低)</strong>的那个人会把听到的当回事、并且开口回答。
          要和谁说话,就让谁举牌。
        </Analogy>
        <Table
          heads={['', 'UART 串口', 'I²C', 'SPI']}
          rows={[
            ['线数', '2 + GND', '2 + GND', '3 + 每设备 1 根 CS + GND'],
            ['速度', '慢(常用 115200 bps)', '中(100 k – 1 MHz)', '快(可达几十 MHz)'],
            ['怎么选对象', '一对一', '地址', '片选线'],
            ['典型设备', '树莓派、GPS、语音模块', '传感器、OLED', '彩屏、SD 卡、LoRa'],
          ]}
        />
        <Note kind="info" title="接线多的时候,先画一张表">
          SPI 屏幕一接就是七八根线(还有 DC、RST、背光)。动手前把「模块引脚 → ESP32 引脚」写成一张表,接完照着表逐根核对,比对着图找错快得多。
        </Note>
        <Quiz
          question={'ESP32 用串口连树莓派,接了 ESP32 TX → 树莓派 TX、ESP32 RX → 树莓派 RX、GND → GND。结果双方都收不到数据,为什么?'}
          options={[
            { text: '树莓派是 5 V 的,需要电平转换' },
            { text: 'TX 和 RX 没有交叉:应该 TX 接对方 RX、RX 接对方 TX', correct: true },
            { text: 'GND 不应该连在一起' },
            { text: 'ESP32 不支持和树莓派通信' },
          ]}
          explain="串口的 TX 是「嘴」、RX 是「耳朵」。我的嘴要对着你的耳朵,所以必须交叉连接。树莓派的 GPIO 是 3.3 V,和 ESP32 可以直连;GND 必须相连。"
        />
      </Section>
    </>
  )
}
