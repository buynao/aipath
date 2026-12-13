import { useEffect, useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, Slider, StepNav } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Stage3D from '../components/Stage3D.jsx'
import { createBoardScene } from '../three/scenes/boardScene.js'

const RED = 0xff5a3c
const YEL = 0xffc530
const STEPS = [
  { title: '还没插电', v: '0 V', text: '板子静静地躺着,所有地方的电压都是 0。两颗 LED 都是灭的。现在把 USB 线插上——', focus: null, nets: [], pwr: 0, run: false },
  { title: '① USB 口:5 V 进门', v: '5.0 V', text: 'USB 线里有四根主要的线:5 V 电源、地(GND)和一对数据线。红色高亮的是 5 V 电源线从 USB 口引出的那一段,行话叫 VBUS。注意它比旁边的信号线粗——电源线要走大电流。', focus: 'J1', nets: [{ net: 'VBUS', color: RED }], pwr: 0, run: false },
  { title: '② 防反二极管:只进不出', v: '4.7 V', text: '5 V 先过一颗二极管 D1。它像单向阀:电可以从 USB 流进板子,但不能倒流回电脑。代价是电压被「吃掉」约 0.3 V。', focus: 'D1', nets: [{ net: 'VBUS', color: RED }, { net: '5V', color: RED }], pwr: 0, run: false },
  { title: '③ 大电容:先蓄一池水', v: '4.7 V', text: '5 V 分出一路接到电解电容 C1。USB 线又长又细,瞬间要大电流时它来不及供——C1 提前存好电,随时补上,让稳压芯片的输入端电压不抖。', focus: 'C1', nets: [{ net: 'VBUS', color: RED }, { net: '5V', color: RED }], pwr: 0, run: false },
  { title: '④ 稳压芯片:5 V 变 3.3 V', v: '3.3 V', text: '红色的 5 V 进入稳压芯片 U2 的输入脚,黄色的 3.3 V 从输出脚出来。不管输入有点高有点低、负载忽大忽小,它都把输出稳稳地钉在 3.3 V。多余的电压变成了热。', focus: 'U2', nets: [{ net: '5V', color: RED }, { net: '3V3', color: YEL }], pwr: 0, run: false },
  { title: '⑤ 3.3 V 分发到全板', v: '3.3 V', text: '黄色的 3.3 V 沿着粗走线送往单片机,途中钻过一个过孔到背面(半透明的那段),绕到板子右边点亮电源指示灯,还引到了排针上的 3V3 脚——你外接的传感器就从那里取电。', focus: null, nets: [{ net: '3V3', color: YEL }, { net: 'PWRLED', color: YEL }], pwr: 1, run: false },
  { title: '⑥ 单片机醒来', v: '3.3 V', text: '3.3 V 到达单片机 U1 的电源脚。晶振开始起振,单片机从程序的第一行开始执行。如果里面烧的是「闪灯」程序,板载 LED 就开始一闪一闪了。', focus: 'U1', nets: [{ net: '3V3', color: YEL }], pwr: 1, run: true },
  { title: '⑦ 回家的路:GND', v: '0 V', text: '电流不会凭空消失:从电源正极出发,流过每个零件干完活,必须回到电源负极,形成一个闭合的圈。这条「回家的路」就是 GND(地)。板子上那一大片铺铜全是它——所以你看不到单独的地线。', focus: null, nets: [{ net: 'VBUS', color: RED }, { net: '5V', color: RED }, { net: '3V3', color: YEL }, { net: 'PWRLED', color: YEL }], pwr: 1, run: true },
]

function PowerDemo() {
  const [scene, setScene] = useState(null)
  const [step, setStep] = useState(0)
  const s = STEPS[step]
  useEffect(() => {
    if (!scene) return undefined
    scene.focus(s.focus, { dist: 46 })
    scene.setNets(s.nets)
    scene.setLed('D2', s.pwr)
    if (!s.run) { scene.setLed('D3', 0); return undefined }
    let on = false
    const id = setInterval(() => { on = !on; scene.setLed('D3', on ? 1 : 0) }, 500)
    return () => clearInterval(id)
  }, [scene, s])
  return (
    <Demo title="给板子通电:跟着电流走" tip="一步步往下点。红色 = 5 V,黄色 = 3.3 V,流动的光点是电流方向。">
      <Stage3D create={createBoardScene} onReady={setScene} height={470} label="开发板电源路径" hint="拖动旋转 · 半透明的线在板子背面">
        <div className="stage-hud">
          <span className="stage-badge">这一步的电压:<strong>{s.v}</strong></span>
          <span className="stage-badge" style={{ color: '#d8442a' }}>━ 5 V</span>
          <span className="stage-badge" style={{ color: '#b98700' }}>━ 3.3 V</span>
        </div>
      </Stage3D>
      <div className="info-panel step-card" key={step} aria-live="polite">
        <h4 className="fade-in">{s.title}</h4>
        <p className="fade-in">{s.text}</p>
      </div>
      <StepNav step={step} total={STEPS.length} onChange={setStep} labels={STEPS.map((x) => x.title)} />
    </Demo>
  )
}

// 稳压芯片发热:P = (Vin − Vout) × I
function LdoHeat() {
  const [mA, setMA] = useState(100)
  const [vin, setVin] = useState(5)
  const watt = (vin - 3.3) * (mA / 1000)
  const temp = 25 + watt * 90 // SOT-223 贴在板上,热阻按 90°C/W 估
  const state = temp > 125 ? 'bad' : temp > 70 ? 'warn' : 'ok'
  const eff = (3.3 / vin) * 100
  return (
    <Demo title="稳压芯片有多烫?" tip="线性稳压的原理很「笨」:把多出来的电压直接变成热。输入越高、电流越大,它越烫。">
      <Slider label="输入电压" value={vin} min={4} max={12} step={0.5} onChange={setVin} format={(v) => `${v} V`} />
      <Slider label="负载电流" value={mA} min={10} max={800} step={10} onChange={setMA} format={(v) => `${v} mA`} />
      <div className="readout">
        <div><div className="r-label">变成热的功率 = ({vin} − 3.3) × {mA / 1000}</div><div className={`r-value ${state}`}>{watt.toFixed(2)} W</div></div>
        <div><div className="r-label">芯片温度(估算)</div><div className={`r-value ${state}`}>{Math.round(temp)} °C</div></div>
        <div><div className="r-label">效率</div><div className="r-value">{eff.toFixed(0)} %</div></div>
      </div>
      <p className="footnote" style={{ marginTop: 10 }}>
        {state === 'ok' ? '摸上去温热,正常。USB 5 V 供电、只带单片机和几颗 LED 时就是这个状态。' : state === 'warn' ? '已经烫手了。能工作,但别长时间这样用。' : '超过芯片的极限温度,它会启动过热保护、自动关断——板子会莫名其妙地重启。'}
      </p>
    </Demo>
  )
}

function Ladder() {
  const pts = [['USB 口', 5.0, 'var(--terracotta)'], ['二极管后', 4.7, 'var(--terracotta)'], ['稳压输出', 3.3, 'var(--amber)'], ['LED 两端', 2.0, 'var(--sage)'], ['GND', 0, 'var(--fg-2)']]
  return (
    <svg viewBox="0 0 640 200" className="svg-fig block" role="img" aria-label="电压阶梯:5 伏、4.7 伏、3.3 伏、2 伏、0 伏">
      <line x1="40" y1="170" x2="610" y2="170" stroke="var(--hairline-strong)" />
      {pts.map(([name, v, color], i) => {
        const h = v * 28
        const x = 60 + i * 112
        return (
          <g key={name}>
            <rect x={x} y={170 - h} width="78" height={Math.max(h, 2)} rx="5" fill={color} opacity="0.8" />
            <text x={x + 39} y={160 - h} textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--fg-0)">{v.toFixed(1)} V</text>
            <text x={x + 39} y="190" textAnchor="middle" fontSize="12.5" fill="var(--fg-1)">{name}</text>
          </g>
        )
      })}
    </svg>
  )
}

export default function Power() {
  return (
    <>
      <Section title="插上 USB 的那一瞬间">
        <P>
          认识了板子的结构和上面的零件,现在让它「活」过来。电从 USB 口进来之后,并不是直接冲向单片机——
          它要先过几道关,被整理成干净、稳定、电压合适的电。这一段电路叫<strong>电源电路</strong>,是每块板子的生命线。
        </P>
        <PowerDemo />
        <Analogy>
          电源电路就像<strong>自来水系统</strong>:水厂送来的高压水(USB 5 V)不能直接进你家水龙头——
          要先过止回阀(二极管)、进小区水箱缓冲(电容)、再过减压阀(稳压芯片),变成稳定的家用水压(3.3 V),
          最后用完的水全部经下水道(GND)流回去。
        </Analogy>
      </Section>

      <Section title="电压是一级一级降下来的">
        <P>把刚才路上每一站的电压排在一起看,就是一道下行的阶梯。<strong>电压只会沿着电流方向越来越低</strong>,直到 GND 归零:</P>
        <Ladder />
        <Table
          heads={['名字', '是什么', '在板子上哪里能找到']}
          rows={[
            ['VBUS / 5V', 'USB 直接送来的 5 V', 'USB 口后面、排针的「5V」脚'],
            ['3V3 / VCC / VDD', '稳压之后给芯片用的电压', '稳压芯片输出、每颗芯片的电源脚、排针的「3V3」脚'],
            ['GND / VSS', '地,所有电压的参考零点,电流的回路', '大片铺铜、排针的「GND」脚、USB 外壳'],
            ['VIN', '外接电源的输入(比如电池)', '排针的「VIN」脚'],
          ]}
        />
        <Note kind="info" title="为什么单片机不直接用 5 V?">
          有的可以(经典的 Arduino Uno 就是 5 V 系统)。但现在的芯片为了省电、提速,工作电压越来越低:3.3 V 是主流,
          还有 1.8 V、1.2 V 的。所以绝大多数新板子上都有这颗把 5 V 降到 3.3 V 的稳压芯片。
        </Note>
      </Section>

      <Section title="稳压芯片:为什么它总是最烫的">
        <P>
          板子上这种三只脚加一片散热片的稳压芯片叫<strong>线性稳压器</strong>(LDO)。它便宜、简单、输出干净,
          但有个天生的缺点:输入和输出之间的电压差,全部变成热量白白浪费掉。
        </P>
        <LdoHeat />
        <Note kind="trap" title="用 12 V 给开发板供电,板子烫得吓人">
          新手常干的事:找个 12 V 电源接到 VIN,想着「电压高点更有劲」。结果稳压芯片要把 12 − 3.3 = 8.7 V 全变成热,
          稍微带点负载就烫到过热保护。<strong>输入电压只要比输出高 1–2 V 就够了</strong>,多出来的全是浪费。
          需要从高电压降压时,该用效率 90% 以上的「开关电源」(DC-DC)模块。
        </Note>
      </Section>

      <Section title="GND:最容易被忽略的半条回路">
        <P>
          新手接线,往往只记得接「正极那根线」。但电流必须<strong>有去有回</strong>:从正极出发,经过零件,回到负极。
          只接一根线,等于只修了去程的路,车开不出去。
        </P>
        <ul className="plain">
          <li><strong>所有零件的地都连在一起。</strong>板子上每颗芯片、每个模块都有 GND 脚,它们通过铺铜连成一片。</li>
          <li><strong>电压是「相对于 GND」说的。</strong>说某点是 3.3 V,意思是它比 GND 高 3.3 V。所以万用表量电压时,黑表笔总是接 GND。</li>
          <li><strong>两块板子要通信,必须「共地」。</strong>开发板接一个外部模块,除了信号线,一定要把两边的 GND 连起来——否则双方对「0 V 在哪」没有共识,信号就是乱的。</li>
        </ul>
        <Note kind="warn" title="短路:电流抄了近道">
          如果电源正极和 GND 被直接碰在一起(比如一坨焊锡连住了相邻的两只脚),电流不经过任何零件就直接回家——
          电阻近乎为零,电流瞬间巨大。轻则 USB 口保护断电、板子发烫,重则烧毁走线。这就是<strong>短路</strong>,第 16 课会教你怎么查。
        </Note>
        <Quiz
          question={'插上 USB 后,电源指示灯(PWR)不亮。按照电流的路径,下面哪种情况「不可能」是原因?'}
          options={[
            { text: 'USB 线坏了,5 V 没送过来' },
            { text: '稳压芯片 U2 虚焊,没有输出 3.3 V' },
            { text: '晶振 Y1 坏了', correct: true },
            { text: '电源灯 D2 焊反了' },
          ]}
          explain="电源灯直接接在 3.3 V 和 GND 之间,只要 3.3 V 正常它就亮,跟单片机、晶振完全无关。晶振坏了的表现是「电源灯亮、但程序不跑」。学会按路径排除,是查故障的基本功。"
        />
      </Section>
    </>
  )
}
