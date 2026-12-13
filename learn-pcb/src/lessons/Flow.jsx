import { useEffect, useRef, useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, StepNav } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Stage3D from '../components/Stage3D.jsx'
import { createBoardScene } from '../three/scenes/boardScene.js'
import { makeFabCanvas } from '../three/textures.js'

const PARTS = {
  J1: ['J1 · USB-C 接口', '原理图上只是一个方框加几根引出线;实物是板边那个金属壳。'],
  D1: ['D1 · 防反二极管', '三角形加一竖:箭头方向就是允许电流通过的方向。'],
  C1: ['C1 · 电解电容', '两条平行线,其中一条带「+」:表示有极性。一头接 5 V,一头接地。'],
  U2: ['U2 · 稳压芯片', '芯片在原理图上永远是一个方框,引脚按「好画、好读」排列,和实物的引脚位置无关。'],
  C2: ['C2 · 贴片电容', '两条平行线,没有「+」:无极性。紧挨着稳压输出。'],
  U3: ['U3 · USB 转串口', '左边连 USB 的两根数据线,右边连单片机的串口。'],
  U1: ['U1 · 单片机', '原理图里它只是个方框,只画出了用到的几只脚;实物上是那颗 32 只脚的芯片。'],
  Y1: ['Y1 · 晶振', '两条短线夹一个小方块。接在单片机的两只时钟脚上。'],
  R1: ['R1 · 限流电阻', '一个小长方形(也有画成锯齿线的)。和电源灯串联。'],
  D2: ['D2 · 电源指示灯', '二极管符号旁边多两个向外的小箭头,表示「发光」。'],
  D3: ['D3 · 板载 LED', '接在单片机 D13 引脚和地之间。'],
  R2: ['R2 · 限流电阻', '和 D3 串联。串联的两个零件谁前谁后都一样。'],
  SW1: ['SW1 · 复位按键', '两个触点加一个「桥」:按下时把复位脚接到地。'],
}

function Sym({ id, cur, pick, children, hit }) {
  return (
    <g className={`sym${cur === id ? ' on' : ''}`} onClick={() => pick(id)} onMouseEnter={() => pick(id, true)} role="button" tabIndex={0} aria-label={PARTS[id][0]} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(id) } }}>
      {children}
      <rect className="hit" x={hit[0]} y={hit[1]} width={hit[2]} height={hit[3]} />
    </g>
  )
}
// 竖着放的小符号
const Res = ({ x, y }) => <rect className="shape" x={x - 6} y={y} width="12" height="26" rx="2" />
const Cap = ({ x, y, polar }) => (
  <>
    <line className="line" x1={x - 10} y1={y} x2={x + 10} y2={y} />
    <line className="line" x1={x - 10} y1={y + 7} x2={x + 10} y2={y + 7} />
    {polar && <text x={x + 13} y={y - 1}>+</text>}
  </>
)
const Led = ({ x, y }) => (
  <>
    <path className="shape" d={`M${x - 9} ${y} H${x + 9} L${x} ${y + 15} Z`} />
    <line className="line" x1={x - 9} y1={y + 15} x2={x + 9} y2={y + 15} />
    <path className="line" d={`M${x + 12} ${y + 3} l7 -5 M${x + 13} ${y + 10} l7 -5`} />
  </>
)

function Schematic({ cur, pick }) {
  const s = { cur, pick }
  return (
    <svg viewBox="0 0 700 290" className="svg-fig sch" role="group" aria-label="开发板原理图(简化)">
      {/* 导线 */}
      <path className="wire" d="M70 130 H112 M148 130 H215 M285 130 H650 M185 130 V170 M185 177 V250 M310 130 V170 M310 177 V250 M250 150 V250 M430 130 V150 M650 130 V146 M650 172 V184 M650 199 V250 M40 250 H670 M45 200 V250" />
      <path className="wire" d="M70 162 H84 V203 H100 M70 174 H77 V217 H100 M160 203 H380 M160 217 H380" />
      <path className="wire" d="M380 165 H345 V169 M380 185 H345 V180" />
      <path className="wire" d="M480 175 H570 V184 M570 199 V206 M570 232 V250 M480 222 H525 V226 M525 242 V250" />
      {[[185, 130], [310, 130], [430, 130], [185, 250], [250, 250], [310, 250], [570, 250], [525, 250]].map(([x, y]) => <circle key={`${x}-${y}`} className="dot" cx={x} cy={y} r="3" />)}
      <path className="wire" d="M340 250 v8 M330 258 h20 M334 263 h12 M338 268 h4" />
      <text className="net-label" x="72" y="122">VBUS</text>
      <text className="net-label" x="168" y="122">5V</text>
      <text className="net-label" x="340" y="122">3V3</text>
      <text className="net-label" x="352" y="282">GND</text>
      <text className="net-label" x="500" y="169">D13</text>
      <text className="net-label" x="486" y="216">RST</text>
      <text x="262" y="198" fontSize="10" fill="var(--fg-2)">TX</text>
      <text x="262" y="230" fontSize="10" fill="var(--fg-2)">RX</text>

      <Sym id="J1" {...s} hit={[20, 100, 50, 100]}><rect className="shape" x="20" y="100" width="50" height="100" rx="4" /><text x="45" y="92" textAnchor="middle">J1</text><text x="45" y="154" textAnchor="middle">USB</text></Sym>
      <Sym id="D1" {...s} hit={[106, 112, 48, 36]}><path className="shape" d="M112 118 V142 L140 130 Z" /><line className="line" x1="142" y1="117" x2="142" y2="143" /><line className="line" x1="142" y1="130" x2="148" y2="130" /><text x="130" y="108" textAnchor="middle">D1</text></Sym>
      <Sym id="C1" {...s} hit={[168, 158, 40, 32]}><Cap x={185} y={170} polar /><text x="160" y="178" textAnchor="end">C1</text></Sym>
      <Sym id="U2" {...s} hit={[215, 108, 70, 44]}><rect className="shape" x="215" y="110" width="70" height="40" rx="3" /><text x="250" y="127" textAnchor="middle">U2</text><text x="250" y="141" textAnchor="middle">稳压 3.3V</text></Sym>
      <Sym id="C2" {...s} hit={[294, 158, 40, 32]}><Cap x={310} y={170} /><text x="296" y="178" textAnchor="end">C2</text></Sym>
      <Sym id="U3" {...s} hit={[100, 190, 60, 40]}><rect className="shape" x="100" y="192" width="60" height="36" rx="3" /><text x="130" y="207" textAnchor="middle">U3</text><text x="130" y="221" textAnchor="middle">CH340</text></Sym>
      <Sym id="U1" {...s} hit={[380, 150, 100, 90]}><rect className="shape" x="380" y="150" width="100" height="90" rx="4" /><text x="430" y="190" textAnchor="middle">U1</text><text x="430" y="206" textAnchor="middle">单片机</text></Sym>
      <Sym id="Y1" {...s} hit={[328, 158, 34, 34]}><rect className="shape" x="338" y="170" width="14" height="9" /><line className="line" x1="336" y1="168" x2="354" y2="168" /><line className="line" x1="336" y1="181" x2="354" y2="181" /><text x="345" y="161" textAnchor="middle">Y1</text></Sym>
      <Sym id="R1" {...s} hit={[634, 142, 46, 32]}><Res x={650} y={146} /><text x="662" y="163">R1</text></Sym>
      <Sym id="D2" {...s} hit={[634, 180, 50, 24]}><Led x={650} y={184} /><text x="674" y="198">D2</text></Sym>
      <Sym id="D3" {...s} hit={[554, 180, 50, 24]}><Led x={570} y={184} /><text x="594" y="198">D3</text></Sym>
      <Sym id="R2" {...s} hit={[554, 204, 46, 30]}><Res x={570} y={206} /><text x="582" y="223">R2</text></Sym>
      <Sym id="SW1" {...s} hit={[504, 222, 44, 24]}><circle className="shape" cx="525" cy="227" r="2.5" /><circle className="shape" cx="525" cy="241" r="2.5" /><path className="line" d="M533 224 V244 M533 234 H541" /><text x="545" y="238">SW1</text></Sym>
    </svg>
  )
}

function LinkDemo() {
  const [scene, setScene] = useState(null)
  const [cur, setCur] = useState(null)
  const locked = useRef(false)
  const pick = (id, hover) => {
    if (hover && locked.current) return
    if (!hover) locked.current = true
    setCur(id)
  }
  useEffect(() => {
    if (!scene) return
    scene.setLed('D2', 1)
    scene.onPick((id) => { if (id && PARTS[id]) { locked.current = true; setCur(id) } }, Object.keys(PARTS))
  }, [scene])
  useEffect(() => { scene?.focus(cur, { fly: true, dist: 48 }) }, [scene, cur])
  return (
    <Demo title="原理图 ⇄ 实物:一一对应" tip="上面是这块开发板的(简化)原理图,下面是实物。点原理图上的符号,看它在板子上是哪个零件;也可以反过来点板子上的零件。">
      <Schematic cur={cur} pick={pick} />
      <div className="info-panel" style={{ marginTop: 12, minHeight: 0 }} aria-live="polite">
        {cur ? <div key={cur} className="fade-in"><h4 style={{ marginTop: 0 }}>{PARTS[cur][0]}</h4><p>{PARTS[cur][1]}</p></div> : <p style={{ marginTop: 0 }}>原理图只表达<strong>「谁和谁相连」</strong>,不表达大小、形状和位置。两条线交叉处有<strong>圆点</strong>才算连在一起;没有圆点,只是图上路过。</p>}
      </div>
      <Stage3D create={createBoardScene} onReady={setScene} height={400} label="开发板实物" hint="点零件反查原理图" />
    </Demo>
  )
}

const FAB = [
  { title: '① 覆铜板', text: '起点是一整块「覆铜板」:FR-4 基材的两面各压着一层完整的铜箔。此时它就是一块亮闪闪的铜色板子。' },
  { title: '② 钻孔 + 孔壁镀铜', text: '数控钻床按照钻孔文件打出所有的孔:过孔、通孔焊盘、安装孔。然后把整块板泡进药水,在孔壁上长出一层铜——上下两层铜从此连通。' },
  { title: '③ 图形转移 + 蚀刻', text: '把线路图案曝光到板面的感光膜上,需要保留的铜被保护住。再用蚀刻液把没被保护的铜全部腐蚀掉——走线、焊盘和铺铜就这样「刻」了出来,露出米黄色的基材。' },
  { title: '④ 印阻焊', text: '整面刷上绿色的阻焊油墨,再次曝光显影,只在焊盘的位置开窗。现在除了焊盘,铜都被盖住了。' },
  { title: '⑤ 表面处理', text: '露着的铜焊盘很快会氧化。这里做的是「沉金」:在焊盘上化学沉积一层薄薄的镍和金,好焊又耐放。便宜的做法是喷锡,焊盘是银白色的。' },
  { title: '⑥ 印丝印 → 测试 → 切割', text: '最后印上白色的文字。然后用「飞针」逐个测试每条线路的通断,合格的板子从大板上铣下来、包装发货。从下单到收货,打样通常只要 2 – 5 天。' },
]
function FabDemo() {
  const [step, setStep] = useState(0)
  const ref = useRef(null)
  useEffect(() => {
    const c = makeFabCanvas(step, 14)
    c.className = 'fab-canvas fade-in'
    ref.current.replaceChildren(c)
  }, [step])
  return (
    <Demo title="工厂里:一块覆铜板变成 PCB" tip="还是我们这块板子的正面。点「下一步」看它在工厂里经历的 6 道主要工序。">
      <div ref={ref} style={{ marginTop: 14 }} role="img" aria-label={FAB[step].title} />
      <div className="info-panel step-card" key={step}><h4 className="fade-in">{FAB[step].title}</h4><p className="fade-in">{FAB[step].text}</p></div>
      <StepNav step={step} total={FAB.length} onChange={setStep} labels={FAB.map((f) => f.title)} />
    </Demo>
  )
}

export default function Flow() {
  return (
    <>
      <Section title="从一个想法,到手里的板子">
        <P>
          到这里你已经能看懂一块现成的板子了。最后两课换个视角:<strong>如果这块板子是你自己设计的,它要经过哪些步骤才能到你手上?</strong>
          现在做一块板子的门槛低得惊人——免费的设计软件,几十块钱的打样费,一周之内快递到家。
        </P>
        <Table
          heads={['阶段', '你在做什么', '产出', '常用工具']}
          rows={[
            ['① 画原理图', '决定用哪些零件、谁和谁相连', '原理图(.sch)', '嘉立创 EDA、KiCad'],
            ['② 画 PCB', '决定每个零件放在哪、线怎么走', 'PCB 文件(.pcb)', '同上'],
            ['③ 导出生产文件', '把设计翻译成工厂机器能读的格式', 'Gerber + 钻孔文件 + BOM', '软件一键导出'],
            ['④ 打样', '工厂把板子做出来', '光板(PCB)', '嘉立创、捷配等板厂'],
            ['⑤ 焊接', '把零件装上去', '成品板(PCBA)', '烙铁,或工厂贴片(SMT)'],
            ['⑥ 调试', '上电、测试、找问题、改设计', '能用的板子,或下一版', '万用表、示波器'],
          ]}
        />
        <Analogy>
          很像<strong>盖房子</strong>:原理图是「户型功能图」(哪个房间通哪个房间),PCB 是「施工图」(墙砌在哪、水管电线怎么走),
          Gerber 是交给施工队的<strong>图纸包</strong>,打样是施工,焊接是装修,调试是验房。
        </Analogy>
      </Section>

      <Section title="原理图:只管「谁连谁」">
        <P>
          原理图用一套约定俗成的<strong>符号</strong>代表零件,用线代表连接。它故意不管零件长什么样、放在哪——
          这样设计者可以先专心把「电路对不对」想清楚。
        </P>
        <LinkDemo />
        <Table
          heads={['原理图里', '是什么意思']}
          rows={[
            ['线交叉处有圆点', '这几条线连在一起'],
            ['线交叉处没有圆点', '只是画的时候路过,互不相连'],
            ['两处写着同一个名字(如 3V3、GND)', '它们是连在一起的,只是省略了连线——这叫「网络标号」'],
            ['GND 符号(三条横线)', '接地。图上会出现很多个,全都连在一起'],
            ['芯片方框上的引脚顺序', '为了好读而排的,和实物引脚的物理位置无关'],
          ]}
        />
        <Note kind="trap" title="原理图上挨着的,板子上不一定挨着">
          原理图上 C2 画在稳压芯片旁边,实物也确实在旁边——那是因为设计师<strong>特意</strong>这样摆的(去耦电容必须就近)。
          但 D2 电源灯在原理图上离稳压芯片也很近,实物却在板子另一头。原理图的位置不代表任何物理关系。
        </Note>
      </Section>

      <Section title="PCB 设计:布局与布线">
        <P>原理图画完,软件会把所有零件的<strong>封装</strong>(第 8 课)倒进一块空白板框里,零件之间用细细的「飞线」提示谁该连谁。接下来是两件事:</P>
        <ul className="plain">
          <li><strong>布局</strong>:把零件摆到合适的位置。接口放板边、去耦电容贴着芯片、晶振紧挨单片机、发热的稳压芯片周围留空。布局占了一块板子好坏的七成。</li>
          <li><strong>布线</strong>:把飞线一条条画成真正的铜走线。电源线画粗、信号线走短、同层不能交叉、走不通就打过孔换层(第 4 课)。</li>
          <li><strong>规则检查(DRC)</strong>:软件自动检查有没有线没连、线距太近、孔太小等工厂做不出来的地方。DRC 没过不要下单。</li>
        </ul>
        <P>
          设计完成后导出 <C>Gerber</C> 文件——每一层一个文件(顶层铜、底层铜、顶层阻焊、顶层丝印、板框……),正好对应第 3 课你拉开看的那 7 层,
          外加一个钻孔文件。板厂只认它。
        </P>
      </Section>

      <Section title="打样:工厂里发生了什么">
        <FabDemo />
        <Note kind="info" title="第一次打样的实用建议">
          <ul style={{ margin: '4px 0 0 18px', lineHeight: 1.9 }}>
            <li>板子尺寸控制在 <strong>10 cm × 10 cm</strong> 以内,双层板——这是各家板厂最便宜的档位,5 片常常只要几块到几十块钱。</li>
            <li>线宽线距别低于 0.2 mm,孔别小于 0.3 mm,任何板厂都能做。</li>
            <li>记得在丝印上写<strong>版本号和日期</strong>。你一定会做第二版的。</li>
            <li>贴片零件多的话,可以让板厂代贴(SMT),自己只焊接插件。</li>
          </ul>
        </Note>
        <Note kind="warn" title="硬件没有「撤销」">
          软件写错了改一行重新运行;板子画错了,只能刮线、飞线补救,或者改图重新打一版再等几天。
          所以下单前把原理图对着数据手册<strong>逐个引脚核对一遍</strong>,尤其是电源和地、芯片的引脚顺序、封装的尺寸。
        </Note>
        <Quiz
          question={'原理图上有两根线十字交叉,交叉处没有圆点。它们在电气上是什么关系?'}
          options={[
            { text: '连在一起,因为它们相交了' },
            { text: '不相连,只是图上交叉经过', correct: true },
            { text: '短路,这是个设计错误' },
            { text: '取决于 PCB 上是否也交叉' },
          ]}
          explain="原理图的约定:只有画了圆点(结点)的交叉才表示相连。没有圆点的交叉只是画图时避不开的「路过」。而在 PCB 上,这两条线会被安排在不同的层,或者绕开走——同一层的铜是绝不能交叉的。"
        />
      </Section>
    </>
  )
}
