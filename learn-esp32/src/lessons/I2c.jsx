import { useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Code, { Serial } from '../components/Code.jsx'

const DEVICES = [
  { id: 'oled', name: 'OLED 屏 0.96"', addr: 0x3c, color: '#2a62c9' },
  { id: 'mpu', name: 'MPU6050 姿态', addr: 0x68, color: '#2f7d4f' },
  { id: 'bme', name: 'BME280 温湿度', addr: 0x76, color: '#7a3fa0' },
  { id: 'oled2', name: '第二块 OLED 屏', addr: 0x3c, color: '#2a62c9' },
]
const hex = (n) => `0x${n.toString(16).toUpperCase().padStart(2, '0')}`

function scan(on, pullup, swap) {
  const out = ['I2C 扫描开始...']
  if (swap) { out.push('没有找到任何设备。'); return { out, ok: false, why: 'SDA 和 SCL 接反了:时钟线上跑的是数据,谁也听不懂。把两根线对调。' } }
  if (!pullup) { out.push('没有找到任何设备。'); return { out, ok: false, why: '总线上没有上拉电阻:I²C 的设备只会把线「拉低」,没人把它拉回高电平,信号永远是低的。大多数模块自带上拉;用裸芯片时要自己加 4.7 kΩ。' } }
  const list = DEVICES.filter((d) => on[d.id])
  if (!list.length) { out.push('没有找到任何设备。'); return { out, ok: false, why: '总线上一个设备都没接。' } }
  const seen = new Map()
  list.forEach((d) => seen.set(d.addr, [...(seen.get(d.addr) || []), d]))
  seen.forEach((ds, a) => out.push(`发现设备,地址 ${hex(a)}${ds.length > 1 ? '   ← 两个设备抢同一个地址!' : ''}`))
  out.push(`扫描完成,共 ${seen.size} 个地址。`)
  const clash = [...seen.values()].some((ds) => ds.length > 1)
  return { out, ok: !clash, why: clash ? '两块 OLED 地址都是 0x3C。扫描只能看到一个地址,往这个地址发的命令两块屏会同时执行、同时回话,数据互相打架。解决:有的模块背面有焊盘可以把地址改成 0x3D;或者把其中一块接到 ESP32 的第二条 I²C 总线(Wire1)上。' : '一切正常:每个设备有自己的地址,ESP32 按地址点名,谁被点到谁回答。' }
}

function BusLab() {
  const [on, setOn] = useState({ oled: true, mpu: true, bme: false, oled2: false })
  const [pullup, setPullup] = useState(true)
  const [swap, setSwap] = useState(false)
  const [res, setRes] = useState(null)
  const toggle = (id) => { setOn((o) => ({ ...o, [id]: !o[id] })); setRes(null) }
  const xs = [250, 360, 470, 580]
  return (
    <Demo title="I²C 总线实验台" tip="点模块把它接上 / 拔下,再点「运行扫描」。也试试拔掉上拉电阻、把 SDA 和 SCL 接反,或者接上两块同样的屏。">
      <svg viewBox="0 0 660 230" className="svg-fig" role="img" aria-label="I2C 总线连接图">
        <rect x="20" y="40" width="130" height="140" rx="10" fill="#1b1c20" />
        <text x="85" y="72" textAnchor="middle" fontSize="13" fontWeight="700" fill="#e8e6df">ESP32</text>
        <text x="140" y="104" textAnchor="end" fontSize="11.5" fill="#cfcfc8">GPIO21 SDA</text>
        <text x="140" y="146" textAnchor="end" fontSize="11.5" fill="#cfcfc8">GPIO22 SCL</text>
        {/* 两根总线 */}
        <path d={`M150 100 ${swap ? 'C 175 100, 175 142, 200 142' : 'H200'} H630`} stroke="#d0802a" strokeWidth="3.5" fill="none" />
        <path d={`M150 142 ${swap ? 'C 175 142, 175 100, 200 100' : 'H200'} H630`} stroke="#3b7dd8" strokeWidth="3.5" fill="none" />
        <text x="636" y="104" fontSize="11" fill="#d0802a">SDA</text>
        <text x="636" y="146" fontSize="11" fill="#3b7dd8">SCL</text>
        {/* 上拉电阻 */}
        <g onClick={() => { setPullup(!pullup); setRes(null) }} style={{ cursor: 'pointer' }} opacity={pullup ? 1 : 0.25}>
          <path d="M190 30 H220 M200 30 V44 M214 30 V44 M200 70 V100 M214 70 V142" stroke="var(--fg-2)" strokeWidth="2" fill="none" />
          <rect x="195" y="44" width="10" height="26" fill="#d9bd82" stroke="#8a7a55" />
          <rect x="209" y="44" width="10" height="26" fill="#d9bd82" stroke="#8a7a55" />
          <text x="205" y="22" textAnchor="middle" fontSize="11" fill="var(--fg-1)">3.3V · 上拉 4.7kΩ</text>
        </g>
        {DEVICES.map((d, i) => {
          const x = xs[i]
          const c = on[d.id]
          return (
            <g key={d.id} onClick={() => toggle(d.id)} style={{ cursor: 'pointer' }} role="button" aria-pressed={c} aria-label={d.name}>
              {c && <path d={`M${x - 14} 100 V178 M${x + 14} 142 V178`} stroke="var(--fg-2)" strokeWidth="2" />}
              <rect x={x - 46} y={c ? 176 : 188} width="92" height="44" rx="6" fill={d.color} opacity={c ? 1 : 0.28} stroke={c ? 'none' : 'var(--fg-2)'} strokeDasharray={c ? 'none' : '4 3'} />
              <text x={x} y={c ? 194 : 206} textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff" opacity={c ? 1 : 0.7}>{d.name}</text>
              <text x={x} y={c ? 210 : 222} textAnchor="middle" fontSize="11" fill="#e8eefb" opacity={c ? 1 : 0.7}>地址 {hex(d.addr)}</text>
            </g>
          )
        })}
      </svg>
      <div className="demo-row">
        <button type="button" className="runner-btn" onClick={() => setRes(scan(on, pullup, swap))}>▶ 运行扫描</button>
        <button type="button" className={`preset-chip${pullup ? ' on' : ''}`} aria-pressed={pullup} onClick={() => { setPullup(!pullup); setRes(null) }}>上拉电阻 {pullup ? '已接' : '没接'}</button>
        <button type="button" className={`preset-chip${swap ? ' on' : ''}`} aria-pressed={swap} onClick={() => { setSwap(!swap); setRes(null) }}>{swap ? 'SDA / SCL 接反了' : 'SDA / SCL 接对了'}</button>
      </div>
      <Serial lines={res ? res.out : ['点「运行扫描」']} />
      {res && <div className={`coach ${res.ok ? 'ok' : 'warn'}`} role="status" style={{ fontWeight: 500, fontSize: 14.5, alignItems: 'flex-start' }}><span className="coach-no">{res.ok ? '✓' : '!'}</span><span>{res.why}</span></div>}
    </Demo>
  )
}

// 一帧 I²C:起始 + 7 位地址 + 读写位 + 应答
function Frame() {
  const addr = 0x3c
  const bits = [...Array.from({ length: 7 }, (_, i) => (addr >> (6 - i)) & 1), 0, 0]
  const labels = ['A6', 'A5', 'A4', 'A3', 'A2', 'A1', 'A0', 'W', 'ACK']
  const X0 = 90, bw = 52
  let sda = `M40 40 H${X0 - 20} V100`
  let scl = `M40 140 H${X0 + 10}`
  bits.forEach((b, i) => {
    const x = X0 + i * bw
    const y = b ? 40 : 100
    sda += ` H${x} V${y} H${x + bw}`
    scl += ` V180 H${x + 16} V140 H${x + 36} V180 H${x + bw + 10}`
  })
  sda += ` V100 H${X0 + 9 * bw + 20} V40 H640`
  scl += ` V140 H640`
  return (
    <svg viewBox="0 0 660 230" className="svg-fig block" role="img" aria-label="向地址 0x3C 写数据的 I2C 帧">
      <text x="10" y="74" fontSize="12" fontWeight="700" fill="#d0802a">SDA</text>
      <text x="10" y="164" fontSize="12" fontWeight="700" fill="#3b7dd8">SCL</text>
      <path d={sda} fill="none" stroke="#d0802a" strokeWidth="2.5" />
      <path d={scl} fill="none" stroke="#3b7dd8" strokeWidth="2.5" />
      <text x={X0 - 30} y="28" fontSize="11" fill="var(--terracotta)">起始</text>
      {bits.map((b, i) => (
        <g key={i}>
          <text x={X0 + i * bw + bw / 2} y="124" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--fg-0)">{b}</text>
          <text x={X0 + i * bw + bw / 2} y="212" textAnchor="middle" fontSize="11" fill={i === 8 ? 'var(--sage)' : i === 7 ? 'var(--amber)' : 'var(--fg-2)'}>{labels[i]}</text>
        </g>
      ))}
      <text x={X0 + 3.5 * bw} y="28" textAnchor="middle" fontSize="11" fill="var(--fg-2)">地址 0x3C = 0111100</text>
      <text x={X0 + 9 * bw + 40} y="28" fontSize="11" fill="var(--terracotta)">停止</text>
    </svg>
  )
}

export default function I2c() {
  return (
    <>
      <Section title="两根线,挂一串设备">
        <P>
          屏幕、姿态传感器、温湿度计、实时时钟……大部分小模块都用同一种方式和单片机说话:<strong>I²C</strong>(读作 I-squared-C,也写作 IIC)。
          它只需要两根信号线:<strong>SDA</strong>(数据)和 <strong>SCL</strong>(时钟)。所有设备都并联挂在这两根线上,
          每个设备有一个出厂设定的<strong>地址</strong>,ESP32 按地址点名,被点到的才回答。
        </P>
        <BusLab />
        <Analogy>
          I²C 像<strong>教室里点名</strong>:老师(ESP32)是唯一能先开口的人,喊「0x3C!」,只有学号是 0x3C 的同学(OLED 屏)会站起来回答。
          两个同学学号一样,就会同时站起来、同时说话——谁的话也听不清。
        </Analogy>
        <Table
          heads={['常见模块', '默认地址', '能不能改']}
          rows={[
            ['SSD1306 OLED 屏', '0x3C(少数 0x3D)', '背面焊盘可改'],
            ['MPU6050 加速度 + 陀螺仪', '0x68', 'AD0 脚接高电平变 0x69'],
            ['BME280 / BMP280 温湿度气压', '0x76', 'SDO 接高变 0x77'],
            ['PCA9685 16 路舵机驱动', '0x40', '6 个地址焊盘,可接 62 块'],
            ['VL53L0X 激光测距', '0x29', '只能用程序改,每次上电要重设'],
          ]}
        />
      </Section>

      <Section title="点名的过程长什么样">
        <P>
          每次通信,ESP32 先发一个<strong>起始信号</strong>(SCL 为高时 SDA 被拉低),然后在 SCL 的每个时钟里送出一位:7 位地址 + 1 位「读还是写」。
          被点到的设备在第 9 个时钟把 SDA 拉低,表示「我在」——这就是 <strong>ACK(应答)</strong>。扫描器的原理就是把 0x01 到 0x7F 挨个喊一遍,看谁应答。
        </P>
        <Frame />
        <Code title="I²C 扫描器:接新模块时先跑它" code={`#include <Wire.h>

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);                  // SDA = 21, SCL = 22(ESP32 默认值)
  Serial.println("I2C 扫描开始...");
  for (byte addr = 1; addr < 127; addr++) {
    Wire.beginTransmission(addr);
    if (Wire.endTransmission() == 0) {   // 0 = 有设备应答(ACK)
      Serial.printf("发现设备,地址 0x%02X\\n", addr);
    }
  }
}

void loop() {}`} lines={[8]} />
        <Note kind="trap" title="扫不到设备?按这个顺序查">
          ① 模块的 VCC 和 GND 接了吗(有的模块要 5 V,有的只能 3.3 V,看清丝印);② SDA / SCL 是不是接反了;
          ③ 总线上有没有上拉电阻(模块上通常有,一排 4.7 kΩ 或 10 kΩ 的贴片电阻);④ 杜邦线是不是接触不良——I²C 对烂线很敏感,线也别超过 30 厘米。
        </Note>
      </Section>

      <Section title="接一个真东西:MPU6050 读姿态">
        <P>
          机器人要知道自己是不是歪了、是不是在转,靠的就是 <strong>IMU</strong>(惯性测量单元)。最便宜常用的是 MPU6050:三轴加速度 + 三轴陀螺仪。
          接法就是 I²C 的四根线:VCC、GND、SDA → 21、SCL → 22。剩下的交给库(比如 Adafruit MPU6050):
        </P>
        <Code code={`#include <Adafruit_MPU6050.h>
Adafruit_MPU6050 mpu;

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);
  if (!mpu.begin(0x68)) { Serial.println("找不到 MPU6050"); while (true) delay(10); }
}

void loop() {
  sensors_event_t a, g, t;
  mpu.getEvent(&a, &g, &t);
  // 静止平放时,z 轴加速度约 9.8(重力),倾斜后会分到 x、y 轴上
  Serial.printf("加速度 x=%.2f y=%.2f z=%.2f\\n", a.acceleration.x, a.acceleration.y, a.acceleration.z);
  delay(100);
}`} />
        <Note kind="info" title="一条总线能接多少个">
          理论上 7 位地址有 112 个可用,实际受限于线长和总电容,一般挂五六个模块没问题。ESP32 有<strong>两条</strong>硬件 I²C(Wire 和 Wire1),
          引脚可以任意指定——地址冲突、或者某个设备特别慢时,把它挪到第二条总线上。
        </Note>
        <Quiz
          question={'I²C 总线上的设备是怎么区分「这条消息是发给谁的」?'}
          options={[
            { text: '每个设备单独接一根片选线' },
            { text: '每个设备有自己的 7 位地址,ESP32 每次通信先发地址', correct: true },
            { text: '按照接在线上的先后顺序' },
            { text: '靠不同的电压' },
          ]}
          explain="I²C 靠地址寻址:每一帧都先送出 7 位地址,只有地址匹配的设备会应答并参与后续通信。「每个设备一根片选线」是下一课 SPI 的做法。"
        />
      </Section>
    </>
  )
}
