import { useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, Chips, Slider } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'

// ---------- 二极管:单行道 ----------
function DiodeDemo() {
  const [fwd, setFwd] = useState(true)
  const on = fwd
  return (
    <Demo title="二极管:电流的单行道" tip="把电池调个头,看看电流还能不能通过。">
      <svg viewBox="0 0 640 190" className="svg-fig" style={{ marginTop: 10 }} role="img" aria-label={on ? '正向:电流通过,灯亮' : '反向:电流被挡住,灯灭'}>
        <rect x="40" y="60" width="70" height="90" rx="6" fill="#3a3f47" />
        <text x="75" y="100" textAnchor="middle" fontSize="20" fontWeight="700" fill="#fff">{fwd ? '+' : '−'}</text>
        <text x="75" y="136" textAnchor="middle" fontSize="20" fontWeight="700" fill="#fff">{fwd ? '−' : '+'}</text>
        <text x="75" y="48" textAnchor="middle" fontSize="12" fill="var(--fg-2)">电池</text>
        <path d="M110 80 H250 M330 80 H500 M110 140 H560 V118" fill="none" stroke={on ? 'var(--amber)' : 'var(--hairline-strong)'} strokeWidth="4" strokeDasharray={on ? '9 7' : 'none'}>
          {on && <animate attributeName="stroke-dashoffset" from="16" to="0" dur="0.45s" repeatCount="indefinite" />}
        </path>
        {/* 二极管符号 */}
        <path d="M250 80 H270 M310 80 H330" stroke="var(--fg-0)" strokeWidth="4" />
        <path d="M270 58 L310 80 L270 102 Z" fill={on ? 'var(--sage)' : 'var(--terracotta)'} />
        <line x1="310" y1="56" x2="310" y2="104" stroke="var(--fg-0)" strokeWidth="5" />
        <text x="290" y="44" textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--fg-0)">二极管</text>
        <text x="290" y="126" textAnchor="middle" fontSize="12" fill="var(--fg-2)">箭头方向 = 允许通过的方向</text>
        {!on && <text x="230" y="72" textAnchor="middle" fontSize="20">🚫</text>}
        {/* 灯 */}
        <path d="M500 80 H530" stroke={on ? 'var(--amber)' : 'var(--hairline-strong)'} strokeWidth="4" />
        <circle cx="560" cy="88" r={on ? 46 : 0} fill="#ffcf4d" opacity="0.28" />
        <circle cx="560" cy="88" r="28" fill={on ? '#ffd45c' : 'var(--bg-inset)'} stroke="var(--fg-2)" strokeWidth="2" />
        <text x="560" y="93" textAnchor="middle" fontSize="13" fontWeight="600" fill={on ? '#5a3d00' : 'var(--fg-2)'}>{on ? '亮' : '灭'}</text>
      </svg>
      <div className="demo-row">
        <button type="button" className="runner-btn" onClick={() => setFwd(!fwd)}>⇅ 把电池反过来</button>
        <span className={`pill ${on ? 'pill-sage' : 'pill-terracotta'}`}>{on ? '正向:导通' : '反向:截止,一点电流都过不去'}</span>
      </div>
    </Demo>
  )
}

// ---------- LED 限流实验 ----------
const LEDS = {
  red: { name: '红', vf: 2.0, hex: '#ff4a3d' },
  green: { name: '绿', vf: 2.2, hex: '#3fdc6b' },
  blue: { name: '蓝', vf: 3.0, hex: '#4d8dff' },
  white: { name: '白', vf: 3.1, hex: '#f4f6ff' },
}
function LedLab() {
  const [vcc, setVcc] = useState(5)
  const [r, setR] = useState(330)
  const [kind, setKind] = useState('red')
  const [dead, setDead] = useState(false)
  const led = LEDS[kind]
  const mA = dead ? 0 : Math.max(0, ((vcc - led.vf) / Math.max(r, 1.5)) * 1000)
  const burn = mA > 40
  if (burn && !dead) setDead(true)
  const level = dead ? 0 : Math.min(1, mA / 20)
  const state = dead ? 'bad' : mA < 1 ? 'warn' : mA > 25 ? 'warn' : 'ok'
  const verdict = dead ? '烧毁了!电流超过了 LED 的极限' : vcc <= led.vf ? `电压不够:低于它的导通电压 ${led.vf} V,不亮` : mA < 1 ? '太暗:电阻太大了' : mA > 25 ? '很亮,但已超过额定 20 mA,寿命会变短' : mA > 12 ? '很亮,安全' : '正常亮度,安全'
  const change = (fn) => (v) => { setDead(false); fn(v) }
  return (
    <Demo title="LED 限流实验:亲手烧一颗" tip="把电阻往小了调,看 LED 越来越亮……直到烧毁。然后试试 12 V 电源配 330 Ω 会怎样。">
      <svg viewBox="0 0 640 200" className="svg-fig" style={{ marginTop: 10 }} role="img" aria-label={`电流 ${mA.toFixed(1)} 毫安,${verdict}`}>
        <rect x="40" y="60" width="70" height="100" rx="6" fill="#3a3f47" />
        <text x="75" y="116" textAnchor="middle" fontSize="15" fontWeight="700" fill="#fff">{vcc} V</text>
        <path d="M110 80 H220 M320 80 H470 M110 150 H520 V128" fill="none" stroke={mA > 0.5 ? 'var(--amber)' : 'var(--hairline-strong)'} strokeWidth="4" strokeDasharray={mA > 0.5 ? '9 7' : 'none'}>
          {mA > 0.5 && <animate attributeName="stroke-dashoffset" from="16" to="0" dur={`${Math.max(0.15, Math.min(2, 8 / mA))}s`} repeatCount="indefinite" />}
        </path>
        {/* 电阻 */}
        <rect x="220" y="64" width="100" height="32" rx="6" fill="#d9bd82" stroke="#8a7a55" strokeWidth="1.5" />
        <text x="270" y="85" textAnchor="middle" fontSize="13" fontWeight="700" fill="#3b2f14">{r} Ω</text>
        <text x="270" y="52" textAnchor="middle" fontSize="12" fill="var(--fg-2)">限流电阻</text>
        {/* LED */}
        <circle cx="520" cy="90" r={30 + level * 50} fill={led.hex} opacity={level * 0.3} />
        <circle cx="520" cy="90" r={30 + level * 22} fill={led.hex} opacity={level * 0.35} />
        <path d="M494 104 V84 a26 26 0 0 1 52 0 V104 Z" fill={dead ? '#4a3a36' : `color-mix(in srgb, ${led.hex} ${Math.round(30 + level * 70)}%, #5a5450)`} stroke="var(--fg-2)" strokeWidth="1.5" />
        <rect x="488" y="104" width="64" height="8" rx="2" fill={dead ? '#3a2e2a' : 'var(--fg-2)'} />
        {dead && <text x="520" y="56" textAnchor="middle" fontSize="30">💨</text>}
        {dead && <text x="520" y="96" textAnchor="middle" fontSize="18">✕</text>}
        <text x="520" y="182" textAnchor="middle" fontSize="12" fill="var(--fg-2)">{led.name}色 LED · 导通电压约 {led.vf} V</text>
      </svg>
      <div className="demo-row">
        <span className="footnote">电源:</span>
        <Chips value={vcc} onChange={change(setVcc)} label="电源电压" options={[3.3, 5, 9, 12].map((v) => ({ value: v, label: `${v} V` }))} />
        <span className="footnote">LED:</span>
        <Chips value={kind} onChange={change(setKind)} label="LED 颜色" options={Object.entries(LEDS).map(([value, l]) => ({ value, label: l.name }))} />
      </div>
      <Slider label="电阻 R" value={r} min={0} max={1000} step={10} onChange={change(setR)} format={(v) => (v === 0 ? '0 Ω(直连)' : `${v} Ω`)} />
      <div className="readout">
        <div><div className="r-label">电流 = (电源 − LED 压降) ÷ 电阻</div><div className={`r-value ${state}`}>{dead ? '—' : `${mA.toFixed(1)} mA`}</div></div>
        <div><div className="r-label">结论</div><div className={`r-value ${state}`} style={{ fontSize: 15, lineHeight: 1.6 }}>{verdict}</div></div>
      </div>
      {dead && <div className="demo-row"><button type="button" className="runner-btn" onClick={() => { setDead(false); setR(330) }}>换一颗新的 LED(电阻回到 330 Ω)</button></div>}
    </Demo>
  )
}

// ---------- 三极管当开关 ----------
function SwitchDemo() {
  const [on, setOn] = useState(false)
  return (
    <Demo title="三极管 / MOS 管:用小信号控制大电流" tip="单片机的引脚只能输出很小的电流,带不动电机。让它去「按」一个电控开关就行了。">
      <svg viewBox="0 0 640 210" className="svg-fig" style={{ marginTop: 10 }} role="img" aria-label={on ? '引脚输出高电平,开关导通,电机转动' : '引脚输出低电平,开关断开,电机停止'}>
        <rect x="30" y="80" width="120" height="70" rx="8" fill="#18181a" />
        <text x="90" y="112" textAnchor="middle" fontSize="13" fontWeight="600" fill="#ddd">单片机引脚</text>
        <text x="90" y="134" textAnchor="middle" fontSize="13" fontWeight="700" fill={on ? '#7ee08f' : '#888'}>{on ? 'HIGH 3.3V' : 'LOW 0V'}</text>
        <path d="M150 115 H290" stroke={on ? 'var(--sage)' : 'var(--hairline-strong)'} strokeWidth="3" strokeDasharray="5 5">
          {on && <animate attributeName="stroke-dashoffset" from="10" to="0" dur="0.6s" repeatCount="indefinite" />}
        </path>
        <text x="220" y="104" textAnchor="middle" fontSize="12" fill="var(--fg-2)">微弱的控制信号</text>
        {/* 大电流回路 */}
        <path d="M320 30 H520 M320 30 V78 M320 152 V190 H600 V30 H590" fill="none" stroke={on ? 'var(--amber)' : 'var(--hairline-strong)'} strokeWidth="6" strokeDasharray={on ? '12 8' : 'none'}>
          {on && <animate attributeName="stroke-dashoffset" from="20" to="0" dur="0.35s" repeatCount="indefinite" />}
        </path>
        <text x="420" y="22" textAnchor="middle" fontSize="12" fill="var(--fg-2)">12 V 大电流回路</text>
        {/* 开关 */}
        <circle cx="320" cy="115" r="36" fill="var(--bg-inset)" stroke="var(--fg-2)" strokeWidth="2" />
        <circle cx="320" cy="84" r="5" fill="var(--fg-0)" />
        <circle cx="320" cy="146" r="5" fill="var(--fg-0)" />
        <line x1="320" y1="146" x2={on ? 320 : 345} y2={on ? 84 : 92} stroke="var(--fg-0)" strokeWidth="5" strokeLinecap="round" style={{ transition: 'all .2s ease' }} />
        <text x="368" y="120" fontSize="12" fill="var(--fg-2)">三极管</text>
        {/* 电机 */}
        <circle cx="555" cy="30" r="34" fill="#c9ccd0" stroke="#777" strokeWidth="2" />
        <g style={{ transformOrigin: '555px 30px', animation: on ? 'spin 0.5s linear infinite' : 'none' }}>
          <path d="M555 30 L555 4 M555 30 L578 43 M555 30 L532 43" stroke="#444" strokeWidth="7" strokeLinecap="round" />
        </g>
        <text x="555" y="86" textAnchor="middle" fontSize="12" fill="var(--fg-2)">电机 {on ? '转' : '停'}</text>
      </svg>
      <div className="demo-row">
        <button type="button" className="runner-btn" onClick={() => setOn(!on)}>{on ? '引脚输出 LOW' : '引脚输出 HIGH'}</button>
        <span className="footnote">控制端只流过约 1 mA,被控制的回路可以是 1 A 以上——放大了上千倍。</span>
      </div>
    </Demo>
  )
}

export default function Semis() {
  return (
    <>
      <Section title="半导体:会「看方向」「听指挥」的零件">
        <P>
          上一课的电阻电容不管电往哪边流,反应都一样。这一课的零件不同:它们由<strong>半导体</strong>(主要是硅)做成,
          能做到「只让电往一个方向走」「让小电流指挥大电流」。正是这两个本事,撑起了从收音机到手机的全部电子产品。
        </P>
        <DiodeDemo />
        <P>
          <strong>二极管</strong>是最简单的半导体器件:两只脚,电流只能从<strong>正极</strong>(阳极)流向<strong>负极</strong>(阴极)。
          开发板上 USB 口后面那颗 D1 就是它:防止电流从板子倒灌回电脑。
        </P>
        <Note kind="info" title="二极管会「吃掉」一点电压">
          电流通过二极管时要付「过路费」:硅二极管约 0.7 V,肖特基二极管约 0.3 V。
          所以 USB 的 5 V 过了 D1 之后,其实只剩 4.7 V 左右——这是正常的。
        </Note>
      </Section>

      <Section title="LED:会发光的二极管">
        <P>
          LED(发光二极管)在电流通过时会发光,颜色由材料决定。它依然是二极管:<strong>有方向</strong>,反着接不亮;
          而且它有个要命的特性——一旦导通,几乎不限制电流。所以<strong>LED 必须串一颗电阻</strong>,把电流限制在 20 mA 以内。
        </P>
        <LedLab />
        <P>电阻怎么选?把刚才的公式倒过来就行:</P>
        <div className="inset-block block mono" style={{ fontSize: 14.5 }}>
          电阻 R = (电源电压 − LED 导通电压) ÷ 想要的电流<br />
          例:(5 V − 2 V) ÷ 0.01 A = 300 Ω → 选最接近的常用值 330 Ω
        </div>
        <Note kind="trap" title="「我没串电阻也没烧啊」">
          用 3.3 V 的单片机引脚直接点红色 LED 往往「看起来没事」——那是因为引脚本身带不动太大电流,在硬撑。
          长期这样会缩短引脚和 LED 的寿命。养成习惯:<strong>每颗 LED 配一颗电阻</strong>,阻值在 220 Ω ~ 1 kΩ 之间随便选都安全。
        </Note>
        <Table
          heads={['颜色', '导通电压', '直插 LED 怎么认正负', '贴片 LED 怎么认正负']}
          rows={[
            ['红 / 黄', '约 1.8 – 2.2 V', '长脚是正极,短脚是负极', '背面有「T」或三角,指向负极'],
            ['绿', '约 2.0 – 3.2 V', '壳体被削平的一侧是负极', '正面有绿点 / 缺角的一侧是负极'],
            ['蓝 / 白', '约 2.8 – 3.4 V', '里面大的那片金属是负极', '拿不准就用万用表二极管档点一下'],
          ]}
        />
      </Section>

      <Section title="三极管与 MOS 管:电控开关">
        <P>
          二极管是两只脚,再加一只「控制脚」就成了<strong>三极管</strong>(以及它的近亲 <strong>MOS 管</strong>)。
          给控制脚一个很小的信号,另外两只脚之间就像开关一样接通,能通过大得多的电流。
        </P>
        <SwitchDemo />
        <Analogy>
          三极管像一个<strong>水龙头</strong>:你用一根手指(小信号)轻轻拧阀门,水管里就能流过很大的水流(大电流)。
          拧到底就是「开关」;只拧一点点、让水流跟着手指的力度变化,就是「放大」。
        </Analogy>
        <P>在开发板的世界里,它几乎只当开关用:驱动电机、继电器、大功率 LED 灯带,都要靠它。位号前缀是 <C>Q</C>。</P>
      </Section>

      <Section title="芯片:把几十亿个开关塞进一粒米">
        <P>
          一个三极管是一个开关。把两个开关按特定方式连起来,就能做「与」「或」「非」这样的逻辑判断;
          把几千个连起来,就能做加法;把<strong>几十亿个</strong>连起来,刻在一片指甲盖大的硅片上——这就是<strong>芯片</strong>(集成电路,IC)。
        </P>
        <div className="card-grid block">
          <div className="mini-card"><h4>黑色外壳不是芯片本体</h4><p>真正的硅片只有芝麻到米粒大,藏在黑色塑料(环氧树脂)里面。外壳是为了保护它、并把细如发丝的连线引到外面的金属引脚上。</p></div>
          <div className="mini-card"><h4>看型号,不看长相</h4><p>长得一模一样的两颗芯片,功能可能天差地别。唯一的身份证是表面印的型号——比如 <C>MEGA328P</C>、<C>CH340G</C>。</p></div>
          <div className="mini-card"><h4>查数据手册</h4><p>每颗芯片都有一份厂家写的说明书(datasheet):每只脚是干什么的、要多少伏、最多带多大电流,全在里面。</p></div>
        </div>
        <Table
          heads={['这块板上的芯片', '型号', '里面大概有什么', '位号']}
          rows={[
            ['单片机', 'ATmega328P', 'CPU + 存储器 + 定时器 + 各种接口', 'U1'],
            ['稳压芯片', 'AMS1117-3.3', '一个大功率三极管 + 自动调节它的反馈电路', 'U2'],
            ['USB 转串口', 'CH340G', 'USB 协议处理 + 串口收发', 'U3'],
          ]}
        />
        <Note kind="warn" title="芯片怕静电、怕接反、怕过压">
          芯片内部的线宽只有纳米级,非常脆弱。电源正负接反、电压超过标称值(比如把 5 V 接到只能承受 3.3 V 的引脚上),
          通常瞬间就坏,而且外观上看不出来。上电之前多检查一遍电源,是硬件人最重要的习惯。
        </Note>
        <Quiz
          question={'电源 5 V,要点亮一颗导通电压 2 V 的红色 LED,希望电流约 10 mA。电阻选多大最合适?'}
          options={[
            { text: '不需要电阻,直接接' },
            { text: '30 Ω' },
            { text: '330 Ω', correct: true },
            { text: '33 kΩ' },
          ]}
          explain="(5 V − 2 V) ÷ 0.01 A = 300 Ω,最接近的常用阻值是 330 Ω。30 Ω 会让电流冲到 100 mA 把 LED 烧掉;33 kΩ 则只有 0.09 mA,几乎看不出亮。"
        />
      </Section>
    </>
  )
}
