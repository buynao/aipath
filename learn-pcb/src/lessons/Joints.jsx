import { useEffect, useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, StepNav } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Stage3D from '../components/Stage3D.jsx'
import { createJointsScene, JOINTS } from '../three/scenes/joints.js'

const INFO = {
  good: { name: '合格焊点', ok: true, look: '光亮、表面内凹,像一座小火山;锡盖满整个焊盘,顺着引脚爬上去,引脚的轮廓清晰可见。', why: '焊盘和引脚都被充分加热,锡量适中,3 – 5 秒内完成。', fix: '不用修。切开看:锡不仅在表面,还流进了孔里,把引脚四周包得严严实实。' },
  cold: { name: '冷焊', ok: false, look: '表面灰暗、粗糙,像一颗没化开的球「坐」在焊盘上,和焊盘之间有一圈明显的缝。', why: '焊盘没热透就送锡,或者锡是从烙铁头上「抹」过去的。锡没有润湿焊盘,只是搭在上面。', fix: '补一点助焊剂,烙铁同时贴住焊盘和引脚,等锡重新熔化、塌下去变亮再撤。切开看:锡根本没进孔。' },
  less: { name: '锡太少', ok: false, look: '焊盘还露着一大圈金色,锡只有薄薄一点围着引脚。', why: '送锡时间太短,或者焊锡丝太细、送得太慢。', fix: '重新加热,再补一点锡,直到盖满焊盘。它现在可能是通的,但一受力就会裂。' },
  more: { name: '锡太多', ok: false, look: '鼓成一个圆球,把引脚都埋住了,看不到内凹的弧面。', why: '怕焊不牢,一直送锡。', fix: '用吸锡器或吸锡带吸掉多余的锡。锡多本身不一定不通,但它会掩盖下面的虚焊,还容易和旁边连在一起。' },
  nowet: { name: '虚焊(引脚没上锡)', ok: false, look: '锡在焊盘上铺得挺好,但引脚四周有一圈黑缝——锡没有爬上引脚。', why: '烙铁只碰到了焊盘、没碰到引脚;或者引脚表面氧化、太脏。', fix: '加助焊剂,让烙铁头贴紧引脚重新加热。虚焊最阴险:看着像焊上了,时通时不通,是最难查的故障。' },
  bridge: { name: '连锡(桥接)', ok: false, look: '相邻两个焊点被一团锡连在了一起。', why: '锡太多,或者撤烙铁时把锡带到了旁边。引脚越密越容易出现。', fix: '加助焊剂,用干净的烙铁头从两点之间划过去,把多余的锡带走;带不走就用吸锡带。连锡 = 短路,上电前必须清掉。' },
  burnt: { name: '过热(焊盘翘起)', ok: false, look: '焊点发乌发黄,周围的板子变色,焊盘从板子上翘了起来。', why: '烙铁温度太高,或者在同一个点上停留太久、反复修补。粘住铜箔的胶被烫失效了。', fix: '很难完美修复:翘起的焊盘只能用胶固定,或者飞一根线到别的连接点。预防:温度别超 380°C,每个点别超过 5 秒。' },
}
const LABELS = { good: '合格', cold: '冷焊', less: '锡太少', more: '锡太多', nowet: '虚焊', bridge: '连锡', burnt: '过热' }

function JointsDemo() {
  const [scene, setScene] = useState(null)
  const [cur, setCur] = useState(null)
  const [section, setSection] = useState(false)
  useEffect(() => {
    if (!scene) return
    scene.setLabels(LABELS)
    scene.onSelect((id) => setCur((c) => (c === id ? null : id)))
  }, [scene])
  useEffect(() => { scene?.focus(cur) }, [scene, cur])
  useEffect(() => { scene?.setSection(section) }, [scene, section])
  const info = cur && INFO[cur]
  const idx = JOINTS.findIndex((j) => j.id === cur)
  const go = (d) => setCur(JOINTS[(idx + d + JOINTS.length) % JOINTS.length].id)
  return (
    <Demo title="焊点标本:1 个好的,6 个坏的" tip="点标签凑近看每个焊点,拖动旋转从各个角度观察。打开「剖面」把板子一刀切开,看锡在里面的样子。">
      <Stage3D create={createJointsScene} onReady={setScene} height={440} label="焊点标本" hint="点标签凑近看 · 拖动旋转">
        <div className="stage-hud">
          <button type="button" className="stage-badge" style={{ cursor: 'pointer' }} aria-pressed={section} onClick={() => setSection(!section)}>
            {section ? '◉ 剖面已开' : '○ 切开看剖面'}
          </button>
        </div>
      </Stage3D>
      <div className="info-panel" style={{ marginTop: 14 }} aria-live="polite">
        {info ? (
          <div key={cur} className="fade-in">
            <span className={`pill ${info.ok ? 'pill-sage' : 'pill-terracotta'}`}>{info.ok ? '✓ 合格' : '✕ 不合格'}</span>
            <h4>{info.name}</h4>
            <dl className="kv">
              <dt>长相</dt><dd>{info.look}</dd>
              <dt>成因</dt><dd>{info.why}</dd>
              <dt>{info.ok ? '剖面' : '补救'}</dt><dd>{info.fix}</dd>
            </dl>
          </div>
        ) : (
          <div><h4>先整体看一眼,能认出哪个是好的吗?</h4><p>提示:好焊点的特征是「亮、凹、满」——表面光亮、弧面内凹、盖满焊盘。从左到右一个个点开,对照着记住每种坏焊点的样子。</p></div>
        )}
      </div>
      <div className="stepnav">
        <button type="button" className="runner-btn ghost" onClick={() => go(-1)}>← 上一个</button>
        <button type="button" className="runner-btn ghost" disabled={!cur} onClick={() => setCur(null)}>看全景</button>
        <button type="button" className="runner-btn" onClick={() => (cur ? go(1) : setCur(JOINTS[0].id))}>下一个 →</button>
      </div>
    </Demo>
  )
}

// 贴片阻容的手焊四步
const SMD = [
  { title: '① 先给一个焊盘上锡', text: '只在其中一个焊盘上熔一点点锡。右撇子选右边的焊盘。', tin: [1, 0], part: 0, iron: 1 },
  { title: '② 熔开这点锡,把零件滑进去', text: '左手用镊子夹住零件,右手烙铁把那点锡重新熔化,把零件平着推进熔锡里,对正之后先撤烙铁,等一秒锡凝固了再松镊子。', tin: [1, 0], part: 1, iron: 1, tweezers: true },
  { title: '③ 焊另一端', text: '零件已经被固定住了。烙铁贴住另一端的焊盘和零件端头,送锡,撤锡,撤烙铁——和焊直插件完全一样的节奏。', tin: [1, 1], part: 1, iron: -1 },
  { title: '④ 回头补第一端', text: '第一端的锡里已经没有助焊剂了,通常不够漂亮。回去补一点新锡,让它也变成光亮的弧面。完成。', tin: [2, 1], part: 1, iron: 1 },
]
function SmdSteps() {
  const [step, setStep] = useState(0)
  const s = SMD[step]
  const fillet = (side, lvl) => {
    if (!lvl) return null
    const x0 = side > 0 ? 372 : 268
    const x1 = side > 0 ? 432 : 208
    const top = s.part ? (lvl === 2 ? 74 : 86) : 112
    return <path d={s.part ? `M${x0} ${top} Q ${x0 + side * 14} 112 ${x1} 124 L${x0} 124 Z` : `M${x1 - side * 10} 124 Q ${(x0 + x1) / 2 + side * 10} ${top - 14} ${x0 + side * 14} 124 Z`} fill={lvl === 2 ? '#e3e6e9' : '#b9bcc0'} stroke="#8d9094" />
  }
  return (
    <Demo title="贴片电阻怎么焊:四步" tip="侧面看一颗 0805。贴片没有引脚穿过板子,关键是先用一个焊盘把它「粘」住。">
      <svg viewBox="0 0 640 190" className="svg-fig" style={{ marginTop: 10 }} role="img" aria-label={s.title}>
        <rect x="80" y="124" width="480" height="40" rx="4" fill="#0c6b35" />
        <rect x="200" y="118" width="78" height="8" rx="2" fill="#E2B354" />
        <rect x="362" y="118" width="78" height="8" rx="2" fill="#E2B354" />
        {fillet(1, s.tin[0])}
        {fillet(-1, s.tin[1])}
        {s.part ? (
          <g className="fade-in" key={`p${step > 0}`}>
            <rect x="262" y="74" width="116" height="44" rx="3" fill="#ece8dd" />
            <rect x="286" y="70" width="68" height="8" rx="2" fill="#15151a" />
            <rect x="262" y="72" width="22" height="48" rx="3" fill="#c9ccd0" />
            <rect x="356" y="72" width="22" height="48" rx="3" fill="#c9ccd0" />
            <text x="320" y="103" textAnchor="middle" fontSize="15" fontWeight="700" fill="#333">103</text>
          </g>
        ) : null}
        {s.tweezers && <path d="M300 70 L250 0 M340 70 L290 0" stroke="#aeb2b7" strokeWidth="7" strokeLinecap="round" />}
        {/* 烙铁头 */}
        <g key={`i${step}`} className="fade-in" transform={s.iron > 0 ? 'translate(432 112) rotate(35)' : 'translate(208 112) rotate(-35)'}>
          <path d="M0 0 L-7 -34 L-9 -110 L9 -110 L7 -34 Z" fill="#9a9da1" stroke="#6d7074" />
          <path d="M0 0 L-5 -22 L5 -22 Z" fill="#e6e8ea" />
        </g>
        <text x="320" y="182" textAnchor="middle" fontSize="12" fill="var(--fg-2)">绿色:板子 · 金色:焊盘 · 银灰色:焊锡</text>
      </svg>
      <div className="info-panel step-card" key={step}><h4 className="fade-in">{s.title}</h4><p className="fade-in">{s.text}</p></div>
      <StepNav step={step} total={SMD.length} onChange={setStep} labels={SMD.map((x) => x.title)} />
    </Demo>
  )
}

export default function Joints() {
  return (
    <>
      <Section title="焊完了,怎么知道焊得好不好?">
        <P>
          焊点不会告诉你它有没有焊牢——有些坏焊点通电后一切正常,过几天、晃一下才出问题。
          所以焊完必须<strong>用眼睛检查</strong>。好消息是,好焊点和坏焊点的长相差别很明显,看过一次就忘不掉。
        </P>
        <JointsDemo />
        <Analogy>
          看焊点像看<strong>水滴落在不同表面上</strong>:落在干净玻璃上,它会铺开成一片薄薄的水膜(润湿 = 好焊点);
          落在荷叶上,它缩成一颗滚圆的水珠(不润湿 = 冷焊)。锡「愿意铺开」,说明它和金属真的结合了。
        </Analogy>
      </Section>

      <Section title="好焊点三个字:亮、凹、满">
        <Table
          heads={['看什么', '好焊点', '有问题的信号']}
          rows={[
            ['光泽', '光亮(无铅焊锡会略带哑光,但表面是平滑的)', '灰暗、发乌、表面像砂糖一样粗糙'],
            ['形状', '内凹的弧面,像小火山 / 帐篷', '外凸的球、不规则的一坨、带尖刺'],
            ['范围', '盖满整个焊盘,顺着引脚爬上去', '焊盘露着一圈;或锡和焊盘 / 引脚之间有缝'],
            ['轮廓', '能看出引脚的形状', '引脚被完全埋住'],
          ]}
        />
        <Note kind="info" title="几乎所有坏焊点,都是同一个办法救">
          <strong>加一点助焊剂 → 烙铁贴住焊盘和引脚 → 等锡完全熔化、变亮、自己塌成弧面 → 撤烙铁。</strong>
          冷焊、虚焊、拉尖、表面粗糙,都能这样解决。锡太多就先吸掉一些。只有「过热把焊盘烫掉」是救不回来的——所以宁可多修几次,也别一次烫太久。
        </Note>
        <Note kind="trap" title="焊点有个小尖尖(拉尖)">
          撤烙铁时带出一根「小尾巴」,是因为助焊剂已经烧完、锡变黏了,通常是加热太久。
          补一点助焊剂或新锡,重新熔一下,<strong>沿着引脚方向向上</strong>快速撤走烙铁即可。
        </Note>
      </Section>

      <Section title="贴片怎么焊">
        <P>
          贴片零件没有脚可以插进孔里固定,一碰就跑。诀窍是<strong>先用一个焊盘把它粘住</strong>,再从容地焊其余的。
          0805 的电阻电容、SOT-23、SOIC 芯片都是这个思路(芯片就是先焊对角的两只脚定位)。
        </P>
        <SmdSteps />
        <Note kind="info" title="引脚很密的芯片:拖焊">
          像板子上那颗 0.8 mm 脚距的单片机,不可能一只脚一只脚焊。做法是:对齐后焊住对角两只脚 → 整排引脚涂满助焊剂 →
          烙铁头带一团锡,沿着这排引脚<strong>匀速拖过去</strong>。助焊剂会让锡只留在引脚和焊盘上,不留在中间。连锡了就再涂助焊剂、用干净的烙铁头带走。
        </Note>
      </Section>

      <Section title="焊错了:怎么拆下来">
        <Table
          heads={['情况', '工具', '做法']}
          rows={[
            ['直插件、排针', '吸锡器', '熔化焊点 → 吸嘴凑上去按按钮 → 每个脚吸干净后,零件能直接拔出来'],
            ['多余的锡、连锡', '吸锡带', '把铜编织带压在锡上,烙铁压在带子上,锡被吸进带子里'],
            ['两只脚的贴片件', '烙铁(或两把)', '在两端都多加点锡,烙铁在两端快速来回加热,两边同时熔化时用镊子拨走'],
            ['多脚贴片芯片', '热风枪', '整颗芯片均匀吹到所有焊点同时熔化,用镊子夹起'],
          ]}
        />
        <Note kind="warn" title="拆比焊更伤板子">
          拆焊意味着同一个焊盘被反复加热。动作要快;一次没吸干净,就<strong>重新加点新锡</strong>再吸(新锡带来新的助焊剂和更好的导热),
          而不是干烧着硬撬——硬撬的结果就是标本里最右边那个:焊盘跟着零件一起被拔了起来。
        </Note>
        <Quiz
          question={'一个焊点看起来像一颗灰暗的小圆球坐在焊盘上,和焊盘之间有一圈缝。它是什么问题,怎么修?'}
          options={[
            { text: '锡太多,用吸锡器吸掉就行' },
            { text: '冷焊:锡没有润湿焊盘。加助焊剂,重新充分加热焊盘和引脚,让锡熔透塌下去', correct: true },
            { text: '连锡,用刀片割开' },
            { text: '这是正常的焊点,不用处理' },
          ]}
          explain="「球状 + 灰暗 + 和焊盘之间有缝」是冷焊的典型长相:锡只是凝固在上面,没有和焊盘结合。它可能暂时导通,但随时会断。重新加热到锡完全熔化并铺开即可——这也是你在模拟器里可以亲手验证的。"
        />
      </Section>
    </>
  )
}
