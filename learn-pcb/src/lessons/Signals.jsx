import { useEffect, useRef, useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, Chips, Slider } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'

// ---------- 数字 vs 模拟 ----------
function AnalogDigital() {
  const [v, setV] = useState(1.2)
  const hi = v >= 1.98
  const lo = v <= 0.99
  const y = 150 - (v / 3.3) * 120
  return (
    <Demo title="同一个电压,两种读法" tip="拖动滑块改变引脚上的电压。数字读法只关心「高还是低」,模拟读法能读出具体数值。">
      <svg viewBox="0 0 640 180" className="svg-fig" style={{ marginTop: 8 }} role="img" aria-label={`电压 ${v.toFixed(2)} 伏`}>
        <rect x="60" y="30" width="520" height="41" fill="var(--sage-bg)" />
        <rect x="60" y="71" width="520" height="43" fill="var(--amber-bg)" />
        <rect x="60" y="114" width="520" height="36" fill="var(--sky-bg)" />
        <text x="70" y="54" fontSize="12.5" fill="var(--sage)" fontWeight="600">高电平区(≥ 约 2 V)→ 读作 1</text>
        <text x="70" y="97" fontSize="12.5" fill="var(--amber)" fontWeight="600">不确定区 → 可能读成 0 也可能读成 1,要避开</text>
        <text x="70" y="137" fontSize="12.5" fill="var(--sky)" fontWeight="600">低电平区(≤ 约 1 V)→ 读作 0</text>
        <text x="52" y="34" textAnchor="end" fontSize="11" fill="var(--fg-2)">3.3V</text>
        <text x="52" y="154" textAnchor="end" fontSize="11" fill="var(--fg-2)">0V</text>
        <line x1="60" y1={y} x2="580" y2={y} stroke="var(--fg-0)" strokeWidth="3" style={{ transition: 'all .12s' }} />
        <circle cx="580" cy={y} r="6" fill="var(--fg-0)" style={{ transition: 'all .12s' }} />
        <text x="592" y={y + 4} fontSize="12" fontWeight="700" fill="var(--fg-0)">{v.toFixed(2)}V</text>
      </svg>
      <Slider label="引脚电压" value={v} min={0} max={3.3} step={0.01} onChange={setV} format={(x) => `${x.toFixed(2)} V`} />
      <div className="readout">
        <div><div className="r-label">digitalRead() 数字读法</div><div className={`r-value ${hi ? 'ok' : lo ? '' : 'warn'}`}>{hi ? 'HIGH(1)' : lo ? 'LOW(0)' : '不确定 ⚠'}</div></div>
        <div><div className="r-label">analogRead() 模拟读法(0 – 1023)</div><div className="r-value">{Math.round((v / 3.3) * 1023)}</div></div>
      </div>
    </Demo>
  )
}

// ---------- PWM ----------
function Pwm() {
  const [duty, setDuty] = useState(50)
  const [freq, setFreq] = useState(2)
  const [lit, setLit] = useState(true)
  const box = useRef(null)
  const slow = freq <= 10
  useEffect(() => {
    if (!slow) return undefined
    let raf = 0
    let visible = true
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
    io.observe(box.current)
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      if (!visible) return
      const phase = ((now / 1000) * freq) % 1
      setLit(phase < duty / 100)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); io.disconnect() }
  }, [slow, freq, duty])
  const level = slow ? (lit ? 1 : 0) : duty / 100
  // 波形:画 4 个周期
  const W = 520, X0 = 60, per = W / 4
  let d = `M${X0} 120`
  for (let i = 0; i < 4; i++) {
    const x = X0 + i * per
    const on = per * (duty / 100)
    if (duty > 0) d += ` L${x} 40 L${x + on} 40`
    if (duty < 100) d += ` L${x + on} 120 L${x + per} 120`
  }
  return (
    <Demo title="PWM:用「开关的快慢」假装出亮度" tip="先把频率调到 2 Hz,看清它只是在一亮一灭;再切到 500 Hz,拖动占空比——LED 就像被调光了一样。">
      <div ref={box}>
        <svg viewBox="0 0 640 170" className="svg-fig" style={{ marginTop: 8 }} role="img" aria-label={`占空比 ${duty}%,频率 ${freq} 赫兹`}>
          <line x1="60" y1="120" x2="580" y2="120" stroke="var(--hairline-strong)" />
          <text x="52" y="44" textAnchor="end" fontSize="11" fill="var(--fg-2)">3.3V</text>
          <text x="52" y="124" textAnchor="end" fontSize="11" fill="var(--fg-2)">0V</text>
          <path d={d} fill="none" stroke="var(--amber)" strokeWidth="3" strokeLinejoin="round" />
          <line x1="60" y1={120 - 80 * (duty / 100)} x2="580" y2={120 - 80 * (duty / 100)} stroke="var(--sky)" strokeWidth="1.5" strokeDasharray="5 5" />
          <text x="60" y="150" fontSize="12" fill="var(--sky)">┄ 平均电压 {(3.3 * duty / 100).toFixed(2)} V</text>
          <text x={60 + per / 2} y="30" textAnchor="middle" fontSize="11" fill="var(--fg-2)">← 一个周期 {(1000 / freq).toFixed(freq > 10 ? 1 : 0)} ms →</text>
          <circle cx="612" cy="80" r={10 + level * 22} fill="#ffb01f" opacity={level * 0.4} />
          <circle cx="612" cy="80" r="11" fill={`color-mix(in srgb, #ffb01f ${Math.round(level * 100)}%, #4a3a20)`} stroke="var(--fg-2)" />
        </svg>
      </div>
      <Slider label="占空比" value={duty} min={0} max={100} step={1} onChange={setDuty} format={(v) => `${v}%`} />
      <div className="demo-row">
        <span className="footnote">频率:</span>
        <Chips value={freq} onChange={setFreq} label="频率" options={[{ value: 1, label: '1 Hz' }, { value: 2, label: '2 Hz' }, { value: 10, label: '10 Hz' }, { value: 500, label: '500 Hz(人眼看不出闪)' }]} />
      </div>
      <p className="footnote" style={{ marginTop: 10 }}>
        {slow ? `每秒开关 ${freq} 次:你能清楚地看到它在闪,每个周期里有 ${duty}% 的时间是亮的。` : `每秒开关 500 次:太快了,眼睛只能感受到平均效果——看起来就是 ${duty}% 的亮度。引脚自始至终只输出过 0 V 和 3.3 V 两种电压。`}
      </p>
    </Demo>
  )
}

// ---------- 串口 UART ----------
function frameBits(code) {
  const data = Array.from({ length: 8 }, (_, i) => (code >> i) & 1) // 低位先发
  return [1, 0, ...data, 1, 1] // 空闲 + 起始位 + 8 数据位 + 停止位 + 空闲
}
function decodeWith(bits, ratio) {
  // 接收方以自己的节拍采样:从起始位的下降沿算起,每隔 ratio 个发送位宽采一次
  const at = (t) => bits[Math.min(bits.length - 1, 1 + Math.floor(t))] ?? 1
  let code = 0
  for (let i = 0; i < 8; i++) code |= at((1.5 + i) * ratio) << i
  return code
}
const show = (code) => (code >= 33 && code < 127 ? String.fromCharCode(code) : code === 32 ? '␣' : '�')
function Uart() {
  const [ch, setCh] = useState('A')
  const [rx, setRx] = useState(1)
  const code = (ch || 'A').charCodeAt(0) & 0xff
  const bits = frameBits(code)
  const got = decodeWith(bits, rx)
  const bw = 520 / bits.length
  let d = ''
  bits.forEach((b, i) => {
    const x = 60 + i * bw
    const y = b ? 40 : 110
    d += `${i === 0 ? 'M' : 'L'}${x} ${y} L${x + bw} ${y} `
  })
  const labels = ['空闲', '起始', ...Array.from({ length: 8 }, (_, i) => `D${i}`), '停止', '空闲']
  return (
    <Demo title="串口:把一个字符拆成一串高低电平" tip="输入任意一个英文字符或数字,看它在导线上长什么样。再把接收方的波特率调错,看看会收到什么。">
      <div className="demo-row">
        <span className="footnote">要发送的字符:</span>
        <input className="text-input mono" style={{ width: 64, textAlign: 'center', textTransform: 'none' }} value={ch} maxLength={1} onChange={(e) => setCh(e.target.value.slice(-1))} aria-label="要发送的字符" />
        <Chips value={ch} onChange={setCh} label="例子" options={['A', 'a', '0', '7', 'Z', '?']} />
      </div>
      <svg viewBox="0 0 640 170" className="svg-fig" style={{ marginTop: 10 }} role="img" aria-label={`字符 ${ch} 的串口波形`}>
        {bits.map((b, i) => (
          <g key={i}>
            <rect x={60 + i * bw} y="30" width={bw} height="90" fill={i === 1 ? 'var(--terracotta-bg)' : i === 10 ? 'var(--sage-bg)' : i >= 2 && i <= 9 ? (i % 2 ? 'var(--bg-inset)' : 'transparent') : 'transparent'} />
            <text x={60 + (i + 0.5) * bw} y="140" textAnchor="middle" fontSize="11" fill="var(--fg-2)">{labels[i]}</text>
            {i >= 1 && i <= 10 && <text x={60 + (i + 0.5) * bw} y="158" textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--fg-0)">{b}</text>}
          </g>
        ))}
        <path d={d} fill="none" stroke="var(--amber)" strokeWidth="3" strokeLinejoin="round" />
        {/* 接收方的采样点 */}
        {Array.from({ length: 8 }, (_, i) => {
          const t = (1.5 + i) * rx
          const x = 60 + (1 + t) * bw
          return x < 580 ? <line key={i} x1={x} y1="26" x2={x} y2="124" stroke={rx === 1 ? 'var(--sage)' : 'var(--terracotta)'} strokeWidth="1.5" strokeDasharray="3 3" /> : null
        })}
        <text x="52" y="44" textAnchor="end" fontSize="11" fill="var(--fg-2)">高</text>
        <text x="52" y="114" textAnchor="end" fontSize="11" fill="var(--fg-2)">低</text>
      </svg>
      <div className="demo-row">
        <span className="footnote">接收方的波特率:</span>
        <Chips value={rx} onChange={setRx} label="接收方波特率" options={[{ value: 1, label: '9600(和发送方一致)' }, { value: 0.5, label: '19200(快了一倍)' }, { value: 2, label: '4800(慢了一半)' }]} />
      </div>
      <div className="readout">
        <div><div className="r-label">发送的字符</div><div className="r-value">{ch || 'A'} <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--fg-2)' }}>编号 {code} = 二进制 {code.toString(2).padStart(8, '0')}</span></div></div>
        <div><div className="r-label">接收方收到(虚线是它采样的时刻)</div><div className={`r-value ${got === code ? 'ok' : 'bad'}`}>{show(got)} <span style={{ fontSize: 13, fontWeight: 500 }}>{got === code ? '正确' : `乱码(读成了 ${got})`}</span></div></div>
      </div>
    </Demo>
  )
}

export default function Signals() {
  return (
    <>
      <Section title="数字信号:只有两种状态">
        <P>
          上一课的 HIGH 和 LOW,就是<strong>数字信号</strong>的全部:导线上的电压只取「高」和「低」两种,分别代表 1 和 0。
          与之相对的是<strong>模拟信号</strong>:电压可以是范围内的任意值,连续变化——比如麦克风输出的声音、光敏电阻随光线变化的电压。
        </P>
        <AnalogDigital />
        <Analogy>
          数字信号像<strong>电灯开关</strong>,只有开和关;模拟信号像<strong>调光旋钮</strong>,可以停在任何位置。
          数字的好处是抗干扰:电压从 3.3 V 被干扰成 3.0 V,仍然是「高」,信息一点没丢。所以芯片和芯片之间说话,几乎全用数字信号。
        </Analogy>
      </Section>

      <Section title="PWM:只会开关,也能调光">
        <P>
          单片机的引脚只能输出高或低,没有「半高」。那怎么让 LED 半亮、让电机半速?
          答案是上一课末尾的那个现象:<strong>开关得足够快,人眼(和电机)只能感受到平均值</strong>。
          这种技术叫 <C>PWM</C>(脉冲宽度调制):固定开关的频率,改变每个周期里「开」的时间占比——<strong>占空比</strong>。
        </P>
        <Pwm />
        <Table
          heads={['占空比', '平均电压(3.3 V 系统)', 'LED 的样子', '程序里写(0–255)']}
          rows={[
            ['0%', '0 V', '灭', 'analogWrite(pin, 0)'],
            ['25%', '0.83 V', '微亮', 'analogWrite(pin, 64)'],
            ['50%', '1.65 V', '半亮', 'analogWrite(pin, 127)'],
            ['100%', '3.3 V', '全亮', 'analogWrite(pin, 255)'],
          ]}
          mono={[3]}
        />
        <Note kind="info" title="PWM 无处不在">
          手机屏幕调亮度、电脑风扇调转速、舵机转到指定角度、呼吸灯、电动车调速——背后全是 PWM。
          丝印上引脚名旁边带波浪号 <C>~</C> 的(如 ~D9),就是支持 PWM 输出的引脚。
        </Note>
        <Note kind="trap" title="analogWrite 输出的不是「模拟电压」">
          名字很有误导性。用万用表量 50% 占空比的引脚,读数确实约 1.65 V——但那是表帮你平均的结果。
          用示波器看,它始终是在 0 V 和 3.3 V 之间来回跳的方波。需要真正平滑的电压,得再加电阻电容滤波,或者用带 DAC 的芯片。
        </Note>
      </Section>

      <Section title="串口:两根线,一位一位地说">
        <P>
          芯片之间要传的不只是「亮 / 灭」,还有数字、文字。办法是把数据拆成一位一位的 0 和 1,按约定好的节奏依次送上导线。
          最古老也最常用的一种约定叫<strong>串口</strong>(UART):你在电脑上看到单片机打印的 <C>Hello</C>,就是这样一位位传过来的。
        </P>
        <Uart />
        <ul className="plain">
          <li><strong>空闲时保持高电平。</strong>线上一直是高,表示「没人说话」。</li>
          <li><strong>起始位:拉低一拍。</strong>告诉对方「注意,我要开始了」。</li>
          <li><strong>8 个数据位,低位先发。</strong>字符 A 的编号是 65,二进制 01000001,发出去的顺序是 1-0-0-0-0-0-1-0。</li>
          <li><strong>停止位:回到高电平。</strong>这一帧结束,可以发下一个字符了。</li>
        </ul>
        <P>
          串口没有专门的时钟线,收发双方必须<strong>事先约定好每一位持续多久</strong>——这就是<strong>波特率</strong>。
          9600 表示每秒 9600 位,每一位约 0.1 毫秒。两边不一致,接收方就会在错误的时刻采样,读出一堆乱码。
        </P>
        <Note kind="trap" title="TX 接 RX,RX 接 TX——要交叉">
          串口两根线:TX(发送)和 RX(接收)。我说的话要进你的耳朵,所以<strong>我的 TX 接你的 RX</strong>,反之亦然。
          新手最常见的错误是 TX 接 TX、RX 接 RX,然后奇怪为什么什么都收不到。另外别忘了第三根线:GND 要连在一起。
        </Note>
      </Section>

      <Section title="另外两种常见的「语言」">
        <P>串口之外,开发板的丝印上还常出现 SDA / SCL、MOSI / MISO / SCK 这些名字。它们属于另外两种通信方式,入门阶段知道它们存在就够了:</P>
        <Table
          heads={['', '串口 UART', 'I²C', 'SPI']}
          rows={[
            ['几根信号线', '2(TX、RX)', '2(SDA 数据、SCL 时钟)', '4(MOSI、MISO、SCK、CS)'],
            ['有时钟线吗', '没有,靠约定波特率', '有', '有'],
            ['能接几个设备', '一对一', '一条线上挂很多个,靠地址区分', '很多个,每个多占一根片选线'],
            ['速度', '慢', '中', '快'],
            ['常见设备', '电脑调试、GPS、蓝牙模块', '温湿度传感器、小 OLED 屏', '彩屏、SD 卡、Flash 存储'],
          ]}
        />
        <Note kind="info" title="想亲眼看波形?">
          这一课画出来的方波,用<strong>示波器</strong>或十几块钱的<strong>逻辑分析仪</strong>就能在真板子上看到。
          调试通信问题时,「把波形抓出来看一眼」往往比猜一下午管用。
        </Note>
        <Quiz
          question={'单片机通过串口发出字符 A,电脑上的串口软件却显示了一堆乱码。最可能的原因是?'}
          options={[
            { text: '字符 A 不能通过串口发送' },
            { text: '两边设置的波特率不一致', correct: true },
            { text: 'USB 线太长了' },
            { text: '单片机的 LED 坏了' },
          ]}
          explain="能收到东西(哪怕是乱码)说明线是通的。乱码几乎总是波特率不匹配:程序里写的是 Serial.begin(115200),串口软件却选了 9600。把两边改成一样就好了。完全收不到东西,才去查 TX/RX 是否接反。"
        />
      </Section>
    </>
  )
}
