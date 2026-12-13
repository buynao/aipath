import { useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, Chips } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Code from '../components/Code.jsx'
import { TOP, BOT } from '../data/pins.js'

const LEVEL = { ok: '放心用', care: '有条件', no: '别用', power: '电源' }
const FILTERS = [
  { value: 'all', label: '全部' }, { value: 'pwm', label: 'PWM 输出' }, { value: 'adc1', label: '模拟输入(开 Wi-Fi 也行)' }, { value: 'adc2', label: 'ADC2(Wi-Fi 时不行)' },
  { value: 'touch', label: '触摸' }, { value: 'i2c', label: 'I²C' }, { value: 'spi', label: 'SPI' }, { value: 'uart', label: '串口' }, { value: 'inonly', label: '只能输入' }, { value: 'strap', label: '启动脚' }, { value: 'no', label: '别碰' },
]
const STRAP = [0, 2, 5, 12, 15]
function match(p, f) {
  if (f === 'all') return true
  if (f === 'inonly') return p.gpio >= 34 && p.gpio <= 39
  if (f === 'strap') return STRAP.includes(p.gpio)
  if (f === 'no') return p.level === 'no'
  return p.caps.includes(f)
}

const TASKS = [
  { q: '接一个按键(另一端接 GND,想用内部上拉,不想额外加电阻)', check: (p) => {
    if (p.level === 'no') return ['bad', '这是 Flash 脚,碰了直接死机。']
    if (p.gpio >= 34 && p.gpio <= 39) return ['bad', '34–39 只能输入,这一点没问题——但它们没有内部上拉!按键松开时引脚悬空,读数乱跳。要用就得自己加一颗 10 kΩ 上拉电阻。']
    if (p.gpio === null) return ['bad', '这是电源 / 控制脚,不是 GPIO。']
    if (p.gpio === 1 || p.gpio === 3) return ['bad', '这是 USB 串口的线,占用后串口监视器和下载都会出问题。']
    if (p.gpio === 0) return ['ok', '可以!GPIO0 上本来就接着 BOOT 键——板子自带一个现成的按键。只要别在上电时一直按着就行。']
    if (STRAP.includes(p.gpio)) return ['warn', '能用,但它是启动脚:万一上电时按键正好被按着,板子可能启动异常。有更好的选择。']
    return ['ok', '完美。普通 IO,有内部上拉,pinMode(pin, INPUT_PULLUP) 即可。']
  } },
  { q: '读一个电位器的模拟电压,同时程序开着 Wi-Fi', check: (p) => {
    if (p.caps.includes('adc1')) return ['ok', `对!GPIO${p.gpio} 属于 ADC1,Wi-Fi 开着也能正常读。`]
    if (p.caps.includes('adc2')) return ['bad', '它确实有 ADC,但属于 ADC2——Wi-Fi 一启动,ADC2 就被射频占用了,analogRead 会失败。']
    return ['bad', '这个脚根本没有 ADC 功能。']
  } },
  { q: '控制一个舵机(需要 PWM 输出),而且上电时舵机不能乱抖', check: (p) => {
    if (p.level === 'no') return ['bad', 'Flash 脚,别用。']
    if (!p.caps.includes('pwm')) return ['bad', p.gpio >= 34 ? '34–39 只能输入,输出不了 PWM。' : '这个脚不能输出 PWM。']
    if (p.gpio === 14 || p.gpio === 5) return ['warn', '能输出 PWM,但这个脚在上电瞬间自己会冒出一段 PWM 波——舵机会抽一下。换一个。']
    if (STRAP.includes(p.gpio)) return ['warn', '能用,但启动脚尽量留着,别给自己埋雷。']
    return ['ok', '很好,普通 IO,上电安静,LEDC 可以输出任意 PWM。']
  } },
]

function PinMap() {
  const [cur, setCur] = useState(null)
  const [filter, setFilter] = useState('all')
  const [mode, setMode] = useState('explore')
  const [task, setTask] = useState(0)
  const [result, setResult] = useState(null)
  const pin = cur && [...TOP, ...BOT].find((p) => p.key === cur)
  const pick = (p, key) => {
    setCur(key)
    if (mode === 'quiz') setResult(TASKS[task].check(p))
  }
  const W = 700, X0 = 70, X1 = 630
  const px = (i) => X1 - 14 - i * ((X1 - X0 - 28) / 18)
  const row = (pins, y, labelY, side) => pins.map((p, i) => {
    const key = `${side}${i}`
    const on = cur === key
    const dim = mode === 'explore' && !match(p, filter)
    return (
      <g key={key} className={`pin${on ? ' on' : ''}${dim ? ' dim' : ''}`} role="button" tabIndex={0} aria-label={`${p.name} ${p.gpio !== null ? `GPIO${p.gpio}` : ''} ${LEVEL[p.level]}`}
        onClick={() => pick(p, key)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(p, key) } }}>
        <circle cx={px(i)} cy={y} r={on ? 12 : 10} className={`lv-${p.level}`} />
        <text x={px(i)} y={labelY} textAnchor="middle" transform={`rotate(-50 ${px(i)} ${labelY})`}>{p.name}</text>
      </g>
    )
  })
  TOP.forEach((p, i) => { p.key = `t${i}` })
  BOT.forEach((p, i) => { p.key = `b${i}` })
  return (
    <Demo title="ESP32-DevKitC 引脚地图" tip="和上一课的 3D 板子同一个摆法:USB 在左,天线在右。点任意引脚看说明;用筛选按钮找出某类功能的脚。">
      <div className="demo-row">
        <Chips value={mode} onChange={(m) => { setMode(m); setResult(null); setCur(null) }} label="模式" options={[{ value: 'explore', label: '自由查看' }, { value: 'quiz', label: '选引脚挑战' }]} />
      </div>
      {mode === 'explore' ? (
        <div className="demo-row"><Chips value={filter} onChange={setFilter} label="按功能筛选" options={FILTERS} /></div>
      ) : (
        <div className="coach" role="status"><span className="coach-no">{task + 1}</span><span>任务:{TASKS[task].q}。在图上点你选的引脚。</span></div>
      )}
      <svg viewBox={`0 0 ${W} 300`} className="svg-fig pinmap" role="group" aria-label="引脚图">
        <rect x={X0 - 22} y="70" width={X1 - X0 + 44} height="160" rx="8" fill="#1b1c20" />
        <rect x="438" y="106" width="180" height="88" rx="4" fill="#c7cacf" />
        <text x="528" y="146" textAnchor="middle" fontSize="13" fontWeight="700" fill="#4b4f55">ESP32-WROOM</text>
        <text x="528" y="164" textAnchor="middle" fontSize="11" fill="#5e636a">天线 →</text>
        <rect x={X0 - 40} y="128" width="36" height="44" rx="6" fill="#c9ccd0" />
        <text x={X0 - 22} y="190" textAnchor="middle" fontSize="11" fill="var(--fg-2)">USB</text>
        <text x="190" y="155" textAnchor="middle" fontSize="12" fill="#bdbdb6">ESP32-DevKitC</text>
        {row(TOP, 88, 52, 't')}
        {row(BOT, 212, 262, 'b')}
      </svg>
      <div className="pin-legend">
        {Object.entries(LEVEL).map(([k, v]) => <span key={k}><i className={`lv-${k}`} style={{ background: { ok: '#4f9a5b', care: '#d39a2f', no: '#c4473f', power: '#7d7f86' }[k] }} />{v}</span>)}
      </div>
      <div className="info-panel" style={{ marginTop: 12 }} aria-live="polite">
        {mode === 'quiz' && result ? (
          <div className="fade-in" key={`${cur}-${task}`}>
            <span className={`pill ${result[0] === 'ok' ? 'pill-sage' : result[0] === 'warn' ? 'pill-amber' : 'pill-terracotta'}`}>{result[0] === 'ok' ? '✓ 好选择' : result[0] === 'warn' ? '△ 能用,但不推荐' : '✕ 不行'}</span>
            <h4>{pin.name}{pin.gpio !== null && pin.name !== String(pin.gpio) ? `(GPIO${pin.gpio})` : ''}</h4>
            <p>{result[1]}</p>
            {result[0] === 'ok' && <button type="button" className="runner-btn" style={{ marginTop: 10 }} onClick={() => { setTask((task + 1) % TASKS.length); setResult(null); setCur(null) }}>{task < TASKS.length - 1 ? '下一个任务 →' : '再玩一轮'}</button>}
          </div>
        ) : pin ? (
          <div className="fade-in" key={cur}>
            <span className={`pill ${{ ok: 'pill-sage', care: 'pill-amber', no: 'pill-terracotta', power: 'pill-ink' }[pin.level]}`}>{LEVEL[pin.level]}</span>
            <h4>{pin.name}{pin.gpio !== null && pin.name !== String(pin.gpio) ? `(GPIO${pin.gpio})` : ''}</h4>
            <p>{pin.note}</p>
          </div>
        ) : (
          <div><h4>绿色放心用,黄色看条件,红色别碰</h4><p>38 个引脚里,真正「什么都能干、什么都不用操心」的绿色脚大约 15 个——做一般的小项目完全够用。</p></div>
        )}
      </div>
    </Demo>
  )
}

export default function Pins() {
  return (
    <>
      <Section title="引脚编号:看 GPIO,不看位置">
        <P>
          ESP32 的程序里只认一种编号:<strong>GPIO 号</strong>。板子丝印上的 <C>13</C>、<C>25</C> 就是 GPIO13、GPIO25,
          写 <C>digitalWrite(25, HIGH)</C> 就是在操作丝印为 25 的那根针。它和引脚在排针上的<strong>物理位置</strong>没有关系——
          第 9 根针并不是 GPIO9。
        </P>
        <P>
          ESP32 有个让新手很头疼的特点:引脚虽多,但<strong>并不是每个都一样</strong>。有的只能输入,有的启动时有特殊用途,有的被内部 Flash 占了。
          下面这张图把它们分成了四类。
        </P>
        <PinMap />
        <Analogy>
          引脚就像一栋楼的房间:绿色是空房,随便住;黄色是「有条件出租」——比如楼道里的应急通道(启动脚),平时能放东西,但火灾时必须让出来;
          红色是锅炉房(Flash),闲人免进。
        </Analogy>
      </Section>

      <Section title="四个必须记住的坑">
        <Table
          heads={['坑', '涉及的引脚', '后果', '怎么办']}
          rows={[
            ['Flash 脚', 'GPIO 6 – 11(丝印 CLK、D0–D3、CMD)', '程序直接崩溃重启', '永远别用'],
            ['只能输入', 'GPIO 34、35、36(VP)、39(VN)', '设成输出没反应;没有内部上拉', '接传感器输出、电位器;接按键要外加上拉电阻'],
            ['启动脚', 'GPIO 0、2、5、12、15', '上电时被外部电路拉错电平,板子起不来或进不了下载模式', '能不用就先不用;用的话确保上电时不被拉高 / 拉低'],
            ['ADC2 与 Wi-Fi 冲突', 'GPIO 0、2、4、12–15、25–27', '开了 Wi-Fi 后 analogRead 读不出来', '模拟输入一律用 ADC1:GPIO 32–39'],
          ]}
        />
        <Note kind="trap" title="ESP32 的引脚只认 3.3 V,不耐 5 V">
          Arduino Uno 是 5 V 系统,网上很多模块(比如 HC-SR04 超声波)的输出也是 5 V。直接接到 ESP32 引脚上,可能当时能用,
          但长期会损坏芯片。5 V 的信号要经过<strong>电阻分压</strong>或<strong>电平转换模块</strong>降到 3.3 V 再接进来(第 13 课小车里就有一处)。
        </Note>
        <Note kind="warn" title="一个引脚最多带 20 mA 左右">
          点一颗 LED 没问题。直接驱动电机、继电器、一长串灯带会烧坏引脚——它们要通过三极管、MOS 管或驱动模块(姊妹课程第 7 课)。
        </Note>
      </Section>

      <Section title="新手的「默认引脚表」">
        <P>与其每次都对着引脚图纠结,不如记一张自己的默认表。下面是一份不会踩坑的分配,这门课后面的例子都按它来:</P>
        <Table
          heads={['用途', '推荐引脚', '理由']}
          rows={[
            ['LED、继电器等数字输出', '13、16、17、23、25、26、27、32、33', '普通 IO,上电安静'],
            ['按键', '4、13、27、32、33(或直接用板载 BOOT = 0)', '有内部上拉'],
            ['模拟输入(电位器、光敏、电池电压)', '32、33、34、35、36、39', 'ADC1,不怕 Wi-Fi'],
            ['I²C(屏幕、传感器)', 'SDA 21、SCL 22', 'Wire 库默认值'],
            ['SPI', 'MOSI 23、MISO 19、SCK 18、CS 5', '默认 VSPI'],
            ['第二个串口(接模块 / 树莓派)', 'RX 16、TX 17', 'Serial2 常用脚'],
            ['PWM(舵机、电机调速)', '25、26、27、32、33、13', '任何能输出的脚都行,这些最稳'],
          ]}
        />
        <Code title="在代码开头给引脚起名字" code={`// 好习惯:引脚号集中定义,换板子只改这里
const int PIN_LED    = 25;
const int PIN_BUTTON = 4;
const int PIN_POT    = 34;   // ADC1,开 Wi-Fi 也能读

void setup() {
  pinMode(PIN_LED, OUTPUT);
  pinMode(PIN_BUTTON, INPUT_PULLUP);
}`} />
        <Quiz
          question={'你的程序开了 Wi-Fi,想读一个光敏电阻的电压,把它接到了 GPIO4,结果读数一直不对。原因是?'}
          options={[
            { text: 'GPIO4 不能当输入' },
            { text: 'GPIO4 属于 ADC2,Wi-Fi 工作时 ADC2 被占用', correct: true },
            { text: '光敏电阻需要 5 V' },
            { text: 'GPIO4 是 Flash 脚' },
          ]}
          explain="ESP32 有两组 ADC。ADC2 和 Wi-Fi 射频共用硬件,Wi-Fi 一开它就读不了。凡是要和 Wi-Fi 同时用的模拟输入,都接到 ADC1(GPIO 32–39)上。"
        />
      </Section>
    </>
  )
}
