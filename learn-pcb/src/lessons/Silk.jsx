import { useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, Chips } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import BoardFlat, { at } from '../components/BoardFlat.jsx'

const SPOTS = [
  { id: 'ref', x: 9.6, y: 5.4, title: '位号:U1', kind: '位号', text: '每个零件都有一个独一无二的编号,叫位号。U 表示「芯片」,1 表示它是这块板上的第 1 颗芯片。有了它,原理图、物料清单和实物才能一一对上——「U1 坏了」比「中间那个黑方块坏了」精确得多。' },
  { id: 'pin1', x: -1.3, y: -5.3, title: '1 脚标记:小圆点', kind: '方向', text: '芯片有几十只脚,装反了轻则不工作、重则烧毁。丝印上的小圆点(或缺口、斜角)标出 1 号引脚的位置,它要和芯片表面的小圆坑对齐。其余引脚从 1 脚开始逆时针依次编号。' },
  { id: 'plus', x: -26.6, y: 10.8, title: '正极标记:+', kind: '极性', text: '电解电容有正负极,丝印用一个「+」标出正极那一侧。焊反的电解电容通电后会发热、鼓包,甚至「嘭」地炸开——这是新手最常见的事故之一。' },
  { id: 'diode', x: -23.5, y: 6, title: '二极管的负极线', kind: '极性', text: '二极管只让电流朝一个方向走。丝印框上那条加粗的竖线,对应二极管本体上的那条色带,标的是负极(阴极)。电流从没有线的一端流向有线的一端。' },
  { id: 'led', x: 23.8, y: 10, title: 'LED 的负极线', kind: '极性', text: 'LED 也是二极管,同样有方向。贴片 LED 的丝印通常用粗线、缺角或一个小三角标出负极。装反了它不会坏,只是不亮。' },
  { id: 'pinname', x: -11.46, y: 20.4, title: '引脚名:GND', kind: '引脚名', text: '排针旁边的字是每根针的名字。GND 是「地」(电源负极);5V、3V3 是电源输出;D 开头是数字引脚,A 开头是能读模拟电压的引脚。接线时全靠它们。' },
  { id: 'sq', x: -14, y: -24, title: '方形焊盘 = 1 脚', kind: '方向', text: '一排圆形焊盘里唯独有一个是方的——这是通孔接插件标记「第 1 脚」的惯例。排针、排座、插座都用这个办法告诉你从哪头数起。' },
  { id: 'func', x: 29, y: -16.2, title: '功能说明:RESET', kind: '说明', text: '除了位号,设计师还会直接写上「这是干什么的」:RESET(复位)、PWR(电源灯)、USB、BOOT……这些字是纯粹的好心,看到就偷着乐吧。' },
  { id: 'net', x: -20, y: 18.3, title: '电压标注:5V→3V3', kind: '说明', text: '在稳压芯片旁边标出「5V 进、3.3V 出」。板子出问题时,它直接告诉你拿万用表该量到多少伏。' },
  { id: 'rev', x: 26.5, y: 19.3, title: '板名与版本号', kind: '说明', text: '板子的名字和版本(rev A)。硬件不像软件能随时更新:发现错误只能改图重新做一版,版本号用来区分你手上这块是哪一版。' },
]
const PREFIX = {
  R: ['电阻', 'Resistor', '限制电流、分压'], C: ['电容', 'Capacitor', '储能、滤波'], L: ['电感', 'Inductor', '储能、滤波(开关电源里常见)'],
  D: ['二极管 / LED', 'Diode', '单向导电 / 发光'], Q: ['三极管 / MOS 管', 'Transistor', '电控开关、放大'], U: ['芯片(集成电路)', '来自 Unit', '各种功能'],
  J: ['接插件', 'Jack', 'USB 口、排针、端子'], SW: ['开关 / 按键', 'Switch', '人手操作的通断'], Y: ['晶振', '来自 crYstal', '提供时钟节拍'],
  F: ['保险丝', 'Fuse', '过流时断开保护'], TP: ['测试点', 'Test Point', '专门留给万用表 / 示波器测量'], FB: ['磁珠', 'Ferrite Bead', '滤除高频干扰'],
  K: ['继电器', '来自德语 Kontakt', '用小电流控制大电流的机械开关'], BT: ['电池', 'Battery', '供电'], P: ['接插件', 'Plug', '同 J'], X: ['晶振', 'crystal', '同 Y'], IC: ['芯片', 'Integrated Circuit', '同 U'],
  LED: ['发光二极管', 'LED', '指示灯'], S: ['开关', 'Switch', '同 SW'], T: ['变压器', 'Transformer', '变换电压'],
}

function decode(raw) {
  const m = raw.trim().toUpperCase().match(/^([A-Z]+)(\d+)$/)
  if (!m) return null
  const hit = PREFIX[m[1]]
  return { prefix: m[1], n: Number(m[2]), hit }
}

function SilkDemo() {
  const [cur, setCur] = useState(null)
  const [seen, setSeen] = useState(() => new Set())
  const spot = SPOTS.find((s) => s.id === cur)
  const pick = (id) => {
    setCur(id)
    setSeen((s) => new Set(s).add(id))
  }
  return (
    <Demo title="读一读这块光板" tip="这是还没焊零件的开发板正面。点上面闪动的圆圈,看看每一处白色标记在说什么。">
      <BoardFlat>
        {SPOTS.map((s) => (
          <button key={s.id} type="button" className={`flat-spot${cur === s.id ? ' on' : seen.has(s.id) ? ' seen' : ''}`} style={at(s.x, s.y)} aria-label={s.title} onClick={() => pick(s.id)} />
        ))}
      </BoardFlat>
      <div className="info-panel" style={{ marginTop: 14 }} aria-live="polite">
        {spot ? (
          <div key={spot.id} className="fade-in">
            <span className="pill pill-amber">{spot.kind}</span>
            <h4>{spot.title}</h4>
            <p>{spot.text}</p>
          </div>
        ) : (
          <div><h4>丝印 = 印在板子上的说明书</h4><p>一共 {SPOTS.length} 处标记,分四类:位号、方向 / 极性、引脚名、文字说明。已看 {seen.size} / {SPOTS.length}。</p></div>
        )}
      </div>
      <p className="footnote" style={{ marginTop: 10 }}>已看 {seen.size} / {SPOTS.length}</p>
    </Demo>
  )
}

function RefDecoder() {
  const [val, setVal] = useState('R12')
  const d = decode(val)
  return (
    <Demo title="位号翻译器" tip="输入任意位号(字母 + 数字),或者点下面的例子。">
      <div className="demo-row">
        <input className="text-input mono" value={val} maxLength={6} onChange={(e) => setVal(e.target.value)} aria-label="位号" />
        <Chips value={val.toUpperCase()} onChange={setVal} label="例子" options={['R12', 'C3', 'U1', 'D5', 'Q2', 'J1', 'SW1', 'Y1', 'TP4', 'L1']} />
      </div>
      <div className="info-panel" style={{ marginTop: 14, minHeight: 0 }} aria-live="polite">
        {d && d.hit ? (
          <p style={{ marginTop: 0 }}><strong style={{ fontSize: 17 }}>{d.prefix}{d.n}</strong> = 这块板上的<strong>第 {d.n} 个{d.hit[0]}</strong>。
            前缀 <C>{d.prefix}</C> 来自 {d.hit[1]},这类零件的作用:{d.hit[2]}。</p>
        ) : d ? (
          <p style={{ marginTop: 0 }}>前缀 <C>{d.prefix}</C> 不在常见列表里。位号没有强制标准,设计师偶尔会自创——这时候去查这块板子的原理图最可靠。</p>
        ) : (
          <p style={{ marginTop: 0 }}>位号的格式是「字母前缀 + 序号」,比如 R12、U3。</p>
        )}
      </div>
    </Demo>
  )
}

export default function Silk() {
  return (
    <>
      <Section title="板子上的白字,是写给人看的">
        <P>
          电路本身不需要任何文字就能工作。但人需要——组装的工人要知道哪个零件放哪里,维修的人要知道哪个零件坏了,
          你接线时要知道哪根针是 5V。于是板子最上面印了一层白色的字和符号,叫<strong>丝印</strong>(早年用丝网印刷,故名)。
        </P>
        <SilkDemo />
        <Analogy>
          丝印就像<strong>宜家家具板子上印的字母和箭头</strong>:A 板、B 板、「此面朝上」。家具本身不需要这些字,
          但没有它们,你对着一堆板子根本无从下手。
        </Analogy>
      </Section>

      <Section title="位号:每个零件的「工号」">
        <P>
          丝印上出现最多的就是<strong>位号</strong>:一两个字母加一个数字。字母告诉你这是哪一类零件,数字是流水号。
          记住下面这张表里的前六七个,你就能读懂市面上九成的板子。
        </P>
        <RefDecoder />
        <Table
          heads={['前缀', '零件', '在本课板子上']}
          rows={[
            ['R', '电阻', 'R1、R2(LED 旁边的黑色小方块)'],
            ['C', '电容', 'C1(大圆筒)、C2 ~ C7(土黄色小方块)'],
            ['D', '二极管 / LED', 'D1(防反)、D2、D3(两颗灯)'],
            ['U', '芯片', 'U1 单片机、U2 稳压、U3 USB 转串口'],
            ['J', '接插件', 'J1 USB 口、J2 / J3 排针'],
            ['SW', '开关 / 按键', 'SW1 复位键'],
            ['Y', '晶振', 'Y1'],
            ['Q / L / F', '三极管 / 电感 / 保险丝', '这块板上没有,但很常见'],
          ]}
        />
        <Note kind="info" title="位号怎么用?">
          每块板子都配有一份<strong>物料清单</strong>(BOM),写着「R1 = 1kΩ 电阻,R2 = 330Ω 电阻……」。
          焊接时照着位号一个个对号入座;出了问题,别人告诉你「量一下 C1 两端的电压」,你也能立刻找到是哪个。
        </Note>
      </Section>

      <Section title="方向标记:装反了会出事的零件">
        <P>
          电阻、小的陶瓷电容不分方向,怎么焊都行。但下面这几类零件<strong>有方向</strong>,丝印一定会给出标记,焊之前必须对上:
        </P>
        <Table
          heads={['零件', '丝印上的标记', '零件本体上的标记', '装反的后果']}
          rows={[
            ['电解电容', '「+」号,或半边涂白', '负极一侧有色带 / 涂黑', '发热、鼓包、爆裂'],
            ['二极管', '一端有粗线', '同一端有一圈色带(负极)', '电路不通,或失去保护'],
            ['LED', '粗线、缺角或小三角', '负极一侧有绿点 / 缺角;直插的短脚是负极', '不亮(一般不会坏)'],
            ['芯片', '圆点、缺口、斜角', '表面一个小圆坑,或一端有半圆缺口', '不工作,多半直接烧毁'],
            ['接插件', '方形焊盘、小三角', '外壳上的「1」或小三角', '线序全错'],
          ]}
        />
        <Note kind="trap" title="「+」和负极线,标的不是同一头">
          电解电容的丝印习惯标<strong>正极</strong>(+),但电容本体上的色带标的是<strong>负极</strong>;
          二极管和 LED 的丝印粗线则标的是<strong>负极</strong>。别想当然,焊之前看清楚这块板子用的是哪种标法——
          拿不准就查原理图,或者对照旁边已经焊好的同类零件。
        </Note>
        <Note kind="warn" title="丝印也会被挡住">
          零件焊上去之后,正下方的丝印就看不见了。所以位号通常印在零件<strong>旁边</strong>;板子太挤印不下时,
          设计师会干脆省略,这时只能对照图纸。
        </Note>
        <Quiz
          question={'你在一块陌生的板子上看到 Q3 旁边有一个三只脚的小黑块,C15 旁边是一个带「+」号的圆筒。它们分别是?'}
          options={[
            { text: 'Q3 是晶振,C15 是芯片' },
            { text: 'Q3 是三极管(或 MOS 管),C15 是有极性的电解电容', correct: true },
            { text: 'Q3 是电阻,C15 是电容' },
            { text: 'Q3 是二极管,C15 是连接器' },
          ]}
          explain="Q 是三极管 / MOS 管的前缀(三只脚也吻合),C 是电容。带「+」号说明这颗电容有正负极——焊接时正极要对准加号那一侧。"
        />
      </Section>
    </>
  )
}
