import { useEffect, useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, Chips, Slider, StepNav } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Stage3D from '../components/Stage3D.jsx'
import { createViaScene } from '../three/scenes/via.js'

const STEPS = [
  { id: 'all', title: '一小块被切开的板子', text: '这是把板子沿着一条走线「一刀切开」后的样子。米黄色是基材,橙色是铜,半透明的绿色是阻焊。发光的小点是电流——跟着它走一遍。' },
  { id: 'pad', title: '① 贴片焊盘:零件的「脚垫」', text: '电流的起点是一块露出来的金色方块——焊盘。贴片电阻的一端就焊在它上面。焊盘周围的阻焊被开了窗,所以你能直接看到金属。' },
  { id: 'trace', title: '② 走线:铜做的导线', text: '从焊盘引出一条细细的铜线,这就是走线。它被绿色的阻焊盖着,只有 0.035 mm 厚(图里放大了)。电流沿着它向右走。' },
  { id: 'block', title: '③ 前面有线挡路', text: '走着走着,前面横着一条别的走线。两条铜线一旦碰上就是短路——同一层上,线和线绝对不能交叉。怎么办?' },
  { id: 'via', title: '④ 过孔:钻到背面去', text: '答案是打一个孔。这个孔的内壁被镀上了一层铜,把正面和背面的铜连在一起。电流顺着孔壁「下楼」,到了背面。这个小孔就叫过孔(Via)。' },
  { id: 'bottom', title: '⑤ 底层走线:从底下绕过去', text: '到了背面,就可以从刚才那条挡路的线正下方穿过去了——中间隔着 1.5 mm 的绝缘基材,互不干扰。转到板子下面看看。' },
  { id: 'th', title: '⑥ 通孔焊盘:穿过板子的引脚', text: '终点是一个更大的孔,一根金色的引脚从里面穿过。孔壁同样镀了铜,银色的是焊锡——它把引脚和焊盘牢牢「粘」在一起。这种焊盘叫通孔焊盘。' },
]
const LABELS = [
  { id: 'pad', text: '贴片焊盘' }, { id: 'trace', text: '顶层走线' }, { id: 'block', text: '挡路的线' }, { id: 'via', text: '过孔' },
  { id: 'bottom', text: '底层走线' }, { id: 'th', text: '通孔焊盘' }, { id: 'mask', text: '阻焊' }, { id: 'core', text: '基材 FR-4' },
]

function ViaDemo() {
  const [scene, setScene] = useState(null)
  const [step, setStep] = useState(0)
  const [xray, setXray] = useState(false)
  const s = STEPS[step]
  useEffect(() => {
    if (!scene) return
    scene.setLabels(LABELS, s.id)
    scene.view(s.id)
  }, [scene, s.id])
  useEffect(() => { scene?.setXray(xray) }, [scene, xray])
  return (
    <Demo title="跟着电流,从正面走到背面" tip="点「下一步」跟着电流走。随时可以拖动旋转、放大,或者打开透视看板子内部。">
      <Stage3D create={createViaScene} onReady={setScene} height={440} label="走线与过孔剖面" hint="拖动旋转 · 铜箔厚度为示意放大">
        <div className="stage-hud">
          <button type="button" className={`stage-badge${xray ? ' on' : ''}`} style={{ cursor: 'pointer' }} aria-pressed={xray} onClick={() => setXray(!xray)}>
            {xray ? '◉ 透视已开' : '○ 透视基材'}
          </button>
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

// 线宽 vs 电流:IPC-2221 外层走线的经验公式(1oz 铜)
const K = 0.048
const THICK_MIL = 1.378
function tempRise(amps, widthMm) {
  const area = (widthMm / 0.0254) * THICK_MIL // 截面积,平方密耳
  return Math.pow(amps / (K * Math.pow(area, 0.725)), 1 / 0.44)
}
function TraceWidthDemo() {
  const [w, setW] = useState(0.25)
  const [amps, setAmps] = useState(0.5)
  const rise = tempRise(amps, w)
  const temp = 25 + rise
  const state = temp > 130 ? 'bad' : temp > 60 ? 'warn' : 'ok'
  const heat = Math.min(1, Math.max(0, (temp - 35) / 110))
  const color = `color-mix(in srgb, #ff3b1f ${Math.round(heat * 100)}%, #C8793A)`
  const px = Math.max(2, w * 22)
  const dots = Math.min(14, Math.max(2, Math.round(amps * 3)))
  return (
    <Demo title="线该画多宽?" tip="选一个线宽,再拖动电流。线太细、电流太大,铜线就会发热——严重时会像保险丝一样烧断。">
      <svg viewBox="0 0 640 150" className="svg-fig" style={{ marginTop: 12 }} role="img" aria-label={`线宽 ${w} 毫米,电流 ${amps} 安,温度约 ${Math.round(temp)} 度`}>
        <rect x="10" y="10" width="620" height="130" rx="14" fill="#0c6b35" />
        <rect x="40" y="52" width="46" height="46" rx="4" fill="#E2B354" />
        <rect x="554" y="52" width="46" height="46" rx="4" fill="#E2B354" />
        {temp > 130 ? (
          <>
            <line x1="86" y1="75" x2="300" y2="75" stroke="#3b2a20" strokeWidth={px} strokeLinecap="round" />
            <line x1="340" y1="75" x2="554" y2="75" stroke="#3b2a20" strokeWidth={px} strokeLinecap="round" />
            <text x="320" y="62" textAnchor="middle" fontSize="26">💥</text>
          </>
        ) : (
          <line x1="86" y1="75" x2="554" y2="75" stroke={color} strokeWidth={px} style={{ filter: heat > 0.3 ? `drop-shadow(0 0 ${heat * 10}px #ff5a2a)` : 'none', transition: 'stroke .2s' }} />
        )}
        {temp <= 130 && Array.from({ length: dots }, (_, i) => (
          <circle key={`${i}-${dots}`} r="3.2" cy="75" fill="#fff6c8">
            <animate attributeName="cx" from="86" to="554" dur="2.2s" begin={`${(-i * 2.2) / dots}s`} repeatCount="indefinite" />
          </circle>
        ))}
        <text x="63" y="122" textAnchor="middle" fontSize="12" fill="#cfe9d6">电源</text>
        <text x="577" y="122" textAnchor="middle" fontSize="12" fill="#cfe9d6">负载</text>
      </svg>
      <div className="demo-row">
        <span className="footnote">线宽:</span>
        <Chips value={w} onChange={setW} label="线宽" options={[0.15, 0.25, 0.5, 1, 2].map((v) => ({ value: v, label: `${v} mm` }))} />
      </div>
      <Slider label="电流" value={amps} min={0.1} max={6} step={0.1} onChange={setAmps} format={(v) => `${v.toFixed(1)} A`} />
      <div className="readout">
        <div><div className="r-label">走线温度(室温 25°C)</div><div className={`r-value ${state}`}>{temp > 300 ? '> 300' : Math.round(temp)} °C</div></div>
        <div><div className="r-label">结论</div><div className={`r-value ${state}`} style={{ fontSize: 16, lineHeight: 1.6 }}>{state === 'ok' ? '安全,温升很小' : state === 'warn' ? '偏热,该加宽了' : '烧断!线太细'}</div></div>
        <div><div className="r-label">参考</div><div className="r-value" style={{ fontSize: 14, lineHeight: 1.7, fontWeight: 500, color: 'var(--fg-1)' }}>LED 约 0.02 A · 单片机约 0.05 A · 小电机 0.5–2 A</div></div>
      </div>
    </Demo>
  )
}

export default function Traces() {
  return (
    <>
      <Section title="板子上只有三种图形">
        <P>
          上一课说过,铜是板子上唯一导电的东西。而铜在板子上,翻来覆去只有三种形状:
          <strong>走线</strong>(细长的线)、<strong>焊盘</strong>(露出来的小方块或圆环)、<strong>过孔</strong>(打穿板子的小孔)。
          再复杂的主板,也是这三样东西的排列组合。
        </P>
        <ViaDemo />
        <Analogy>
          把板子想成一座<strong>两层的立交桥</strong>:走线是车道,焊盘是停车位(零件停在上面),
          过孔是连接上下两层的<strong>匝道</strong>。同一层的两条车道不能平面交叉,要交叉就得有一条先下匝道、从另一层过去。
        </Analogy>
      </Section>

      <Section title="走线:为什么有粗有细">
        <P>
          回头看开发板:从 USB 口到稳压芯片的那几条线明显更粗,而从单片机散开的线都很细。这不是随意画的——
          <strong>走线的宽度取决于它要通过多大的电流</strong>。铜线有电阻,电流流过会发热;线越细、电流越大,热得越厉害。
        </P>
        <TraceWidthDemo />
        <Table
          heads={['线的种类', '常见宽度', '为什么']}
          rows={[
            ['信号线(引脚到引脚)', '0.15 – 0.25 mm', '电流只有几毫安,细线足够,还省地方'],
            ['电源线(5V、3.3V)', '0.5 – 1 mm', '所有零件的电都从这里过,要宽'],
            ['大电流(电机、灯带)', '2 mm 以上,或直接铺一大片铜', '几安培的电流,窄了会发烫'],
          ]}
        />
        <Note kind="info" title="走线为什么拐 45° 而不是直角?">
          你会发现板子上的线几乎都是 45° 拐弯。早年是因为直角的尖角在腐蚀工艺中容易被多蚀掉一点;
          现在工艺早就不怕了,但 45° 走线更短、更省空间、看着也整齐,就成了行业习惯。
        </Note>
      </Section>

      <Section title="焊盘:贴片的和通孔的">
        <P>
          焊盘是走线的「终点站」——零件的引脚就焊在上面。它是板子上少数没有被阻焊盖住的铜,所以看起来是金色或银色的。
          按零件的安装方式,焊盘分两种:
        </P>
        <Table
          heads={['', '贴片焊盘(SMD)', '通孔焊盘(THT)']}
          rows={[
            ['长什么样', '平的小方块,没有孔', '中间有孔的圆环,两面都有'],
            ['零件怎么装', '零件「趴」在焊盘上,只占一面', '引脚穿过孔,从另一面焊'],
            ['这块板上的例子', '电阻、电容、所有芯片', '两排排针'],
            ['特点', '小、省地方、适合机器贴装', '结实、好焊、适合经常插拔受力的零件'],
          ]}
        />
        <Note kind="trap" title="过孔和通孔焊盘长得像,但不是一回事">
          两者都是「镀了铜的孔」。区别在于用途:<strong>通孔焊盘</strong>的孔是用来插零件引脚的,孔大、焊盘露着;
          <strong>过孔</strong>只负责让电换层,孔很小(0.3 mm 左右)、通常被阻焊盖住。别试图往过孔里插东西。
        </Note>
      </Section>

      <Section title="铺铜:那一大片是什么">
        <P>
          仔细看开发板的表面:走线之间的空地并不是「空」的,而是被一大片铜填满了,只在走线和焊盘周围留出一圈深色的隔离带。
          这片铜叫<strong>铺铜</strong>,它几乎总是连接到电路的「地」(<C>GND</C>)。
        </P>
        <ul className="plain">
          <li><strong>给电流修一条最宽的回家路。</strong>所有零件用完的电都要流回电源负极,铺铜让这条回路又短又宽。</li>
          <li><strong>屏蔽干扰。</strong>一大片接地的铜像盾牌一样,挡在敏感的信号线旁边。</li>
          <li><strong>帮忙散热,也省药水。</strong>铜留得多,工厂需要腐蚀掉的就少。</li>
        </ul>
        <P>板子上那些零零散散、没有连任何走线的小过孔,就是把正面和背面的两片地铜「缝」在一起的<strong>地过孔</strong>。</P>
        <Quiz
          question={'设计师在正面画一条线,走到一半发现被另一条线拦住了。最常见的解决办法是?'}
          options={[
            { text: '直接跨过去,两条线交叉一下没关系' },
            { text: '在拦路的线前面打一个过孔,换到背面走,绕过去之后需要的话再打孔回来', correct: true },
            { text: '把线画细一点,从缝里挤过去' },
            { text: '换一块更厚的板子' },
          ]}
          explain="同一层的两条铜线一旦接触就连通了(短路),所以绝不能交叉。过孔就是为这个场景而生的:换一层走,用基材把两条线隔开。这也是为什么线越多的板子,层数越多。"
        />
      </Section>
    </>
  )
}
