import { useEffect, useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, Chips, Slider } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Stage3D from '../components/Stage3D.jsx'
import { createSolderScene, MELT, FLOW, HOT } from '../three/scenes/solderSim.js'

const EMPTY = { active: -1, touching: false, feeding: false, blob: 0, pads: Array.from({ length: 4 }, () => ({ temp: 25, s: 0, grade: null, touched: false, burn: 0 })) }

// 根据当前状态,给出「五步法」里现在该做的那一步
function coach(st, setTemp) {
  if (setTemp < MELT) return { no: '!', cls: 'warn', text: `烙铁才 ${setTemp}°C,低于焊锡熔点 ${MELT}°C——锡根本化不了。把温度调高。` }
  const p = st.pads[st.active]
  if (st.blob > 0.25 && !st.touching) return { no: '!', cls: 'warn', text: '锡熔在烙铁头上了!助焊剂几秒就烧光。记住:锡要送到「被加热的焊盘」上,而不是烙铁头上。' }
  if (!p || !st.touching) {
    const done = st.pads.filter((x) => x.grade).length
    if (done === 4) return { no: '✓', cls: 'ok', text: '四个焊点都焊完了,看看下面的成绩单。不满意可以重新加热补救,或者点「全部重来」。' }
    return { no: '1', cls: '', text: '把烙铁头移到一个焊盘上:让它同时贴住「金色焊盘」和「引脚」。' }
  }
  if (p.temp > HOT) return { no: '!', cls: 'warn', text: '太久了!焊盘正在过热,马上移开烙铁。' }
  if (st.feeding && p.temp < FLOW) return { no: '!', cls: 'warn', text: '焊盘还没热透就送锡了——这样会冷焊。先松开,等温度条进入绿色。' }
  if (st.feeding) return p.s > 0.85 ? { no: '4', cls: 'ok', text: '锡量够了,松手撤走焊锡丝。' } : { no: '3', cls: '', text: '送锡中……看着锡沿着焊盘铺开、爬上引脚。' }
  if (p.temp < FLOW) return { no: '2', cls: '', text: p.s > 0 ? '重新加热中……等锡再次熔化、变亮。' : '保持不动,数「一、二」——等焊盘热起来(温度条进入绿色)。' }
  if (p.s < 0.5) return { no: '3', cls: '', text: '够热了!现在送锡:按住鼠标(或空格 / 下方按钮)。' }
  return { no: '5', cls: 'ok', text: '好了,移开烙铁。让焊点自己冷却,别吹、别碰。' }
}

function Thermo({ temp }) {
  const k = Math.min(1, Math.max(0, (temp - 25) / (450 - 25)))
  return (
    <>
      <div className="thermo"><div className="thermo-mask" style={{ left: `${k * 100}%` }} /></div>
      <div className="thermo-scale"><span>冷</span><span>可送锡</span><span>过热</span></div>
    </>
  )
}

function SolderLab() {
  const [scene, setScene] = useState(null)
  const [st, setSt] = useState(EMPTY)
  const [temp, setTemp] = useState(350)
  const [view, setView] = useState('front')
  useEffect(() => { scene?.onState(setSt) }, [scene])
  useEffect(() => { scene?.setTemp(temp) }, [scene, temp])
  useEffect(() => { scene?.view(view) }, [scene, view])
  const c = coach(st, temp)
  const graded = st.pads.filter((p) => p.grade)
  const good = graded.filter((p) => p.grade.ok).length
  const cur = st.pads[st.active]
  const feed = (v) => (e) => { e.preventDefault(); scene?.setFeeding(v) }
  return (
    <Demo title="焊接模拟器:焊好 4 个焊点" tip="移动鼠标(或手指)= 移动烙铁;按住鼠标左键 / 空格 / 「送锡」按钮 = 送焊锡丝。右手烙铁、左手焊锡,和真的一样。">
      <Stage3D create={createSolderScene} onReady={setScene} height={470} label="焊接模拟器" hint="移动 = 烙铁 · 按住 = 送锡" tools={false}>
        <div className="stage-gauge" aria-live="off">
          <div>烙铁设定 <b>{temp}</b>°C</div>
          <div>{cur && st.touching ? <>当前焊盘 <b>{Math.round(cur.temp)}</b>°C</> : '烙铁悬空'}</div>
        </div>
      </Stage3D>
      <div className={`coach ${c.cls}`} role="status"><span className="coach-no">{c.no}</span><span>{c.text}</span></div>
      <div className="pad-cards">
        {st.pads.map((p, i) => (
          <div key={i} className={`pad-card${st.active === i && st.touching ? ' active' : ''}`}>
            <h5>
              <span>焊点 {i + 1}</span>
              {p.grade ? <span className={`pill ${p.grade.ok ? 'pill-sage' : 'pill-terracotta'}`}>{p.grade.ok ? '✓ ' : '✕ '}{p.grade.label}</span> : <span className="pill pill-ink">{p.s > 0.05 ? '冷却中' : '未焊'}</span>}
            </h5>
            <Thermo temp={p.temp} />
            <p className="why">{p.grade ? p.grade.why : `${Math.round(p.temp)}°C`}</p>
          </div>
        ))}
      </div>
      <div className="demo-row">
        <button type="button" className={`feed-btn${st.feeding ? ' on' : ''}`} onPointerDown={feed(true)} onPointerUp={feed(false)} onPointerLeave={feed(false)} onPointerCancel={feed(false)} onContextMenu={(e) => e.preventDefault()}>
          {st.feeding ? '送锡中…' : '按住送锡'}
        </button>
        <button type="button" className="runner-btn ghost" onClick={() => scene?.reset()}>全部重来(吸掉所有锡)</button>
        <Chips value={view} onChange={setView} label="视角" options={[{ value: 'front', label: '正面' }, { value: 'close', label: '特写' }, { value: 'top', label: '俯视' }]} />
      </div>
      <Slider label="烙铁温度" value={temp} min={180} max={450} step={10} onChange={setTemp} format={(v) => `${v} °C`} />
      {graded.length === 4 && (
        <div className={`coach ${good === 4 ? 'ok' : ''}`} role="status">
          <span className="coach-no">{good}</span>
          <span>{good === 4 ? '4 个全部合格!你已经掌握了手工焊接最核心的节奏。' : `4 个里合格 ${good} 个。看看不合格的原因,把烙铁放回去重新熔一下试试——大多数坏焊点都能救。`}</span>
        </div>
      )}
    </Demo>
  )
}

export default function Solder() {
  return (
    <>
      <Section title="焊接到底在做什么">
        <P>
          焊接不是「用热把两块金属熔在一起」——那是电焊。电子焊接(锡焊)是用一种熔点很低的合金(<strong>焊锡</strong>)当「金属胶水」:
          把它加热熔化,让它流进引脚和焊盘之间,冷却后把两者粘牢,同时导电。
        </P>
        <P>
          这里面最关键、也最反直觉的一点是:<strong>要加热的不是焊锡,而是被焊的东西</strong>(焊盘和引脚)。
          只有它们足够热,熔化的焊锡才会像水渗进纸巾一样「铺开」,和金属表面真正结合——这个现象叫<strong>润湿</strong>。
        </P>
        <Analogy>
          想想往<strong>煎饼锅</strong>上放黄油:锅够热,黄油一碰就化开、均匀铺满;锅是冷的,你把融化的黄油倒上去,
          它只会凝成一坨、一碰就掉。焊盘就是锅,焊锡就是黄油。
        </Analogy>
      </Section>

      <Section title="五步法:所有焊点都是这个节奏">
        <Table
          heads={['步骤', '动作', '大约多久', '要点']}
          rows={[
            ['① 准备', '烙铁头擦干净、挂一点点锡;焊锡丝拿在另一只手', '—', '烙铁头要亮,发黑就不传热'],
            ['② 加热', '烙铁头同时贴住焊盘和引脚', '1 – 2 秒', '两样都要碰到,只碰一个就会虚焊'],
            ['③ 送锡', '把焊锡丝送到焊盘上(烙铁的对面),不是送到烙铁头上', '1 – 2 秒', '锡碰到热焊盘会自己熔化、铺开'],
            ['④ 撤锡', '锡量够了,先拿走焊锡丝', '—', '看到锡铺满焊盘、爬上引脚就够了'],
            ['⑤ 撤烙铁', '再拿走烙铁,让焊点自然冷却', '冷却 1 – 2 秒', '冷却时别吹、别晃'],
          ]}
        />
        <P>整个过程 <strong>3 到 5 秒</strong>。太快,焊盘没热透(冷焊);太慢,焊盘被烫坏(过热)。下面在模拟器里找找这个节奏。</P>
        <SolderLab />
        <Note kind="info" title="模拟器里的温度是怎么回事">
          无铅焊锡的熔点约 {MELT}°C。但焊盘刚到熔点时锡还「懒得动」,要到约 {FLOW}°C 以上才会痛快地铺开——
          所以烙铁要设得比熔点高 100°C 以上(常用 330 – 370°C),才能在一两秒内把焊盘带到这个温度。
          试试把烙铁调到 250°C,再调到 450°C,感受一下区别。
        </Note>
      </Section>

      <Section title="三个最常见的错误动作">
        <Table
          heads={['错误动作', '结果', '为什么']}
          rows={[
            ['先把锡熔在烙铁头上,再「抹」到焊盘上', '冷焊、虚焊', '焊锡丝芯里的助焊剂几秒就在烙铁头上烧光了,而焊盘还是冷的,锡无法润湿'],
            ['烙铁只碰引脚,没碰焊盘(或反过来)', '锡只粘在一边', '没被加热的那一边,锡不会爬上去'],
            ['怕焊不牢,烙铁按着不走、锡一直加', '过热、锡球、焊盘脱落', '助焊剂烧尽后锡表面氧化发乌;焊盘下的胶受热失效,铜皮会翘起来'],
          ]}
        />
        <Note kind="trap" title="「用力按」没有用">
          新手觉得焊不上时,本能反应是把烙铁用力往下压。传热靠的是<strong>接触面积</strong>和烙铁头上那一点点熔化的锡(它像导热硅脂一样填满缝隙),
          不是压力。用力只会压弯引脚、戳伤焊盘。正确做法:换个角度让烙铁头的斜面贴上去,或者在烙铁头上先挂一点新锡。
        </Note>
        <Note kind="safe" title="真动手之前">
          烙铁头有 350°C,碰到皮肤就是一个水泡。焊接时:戴护目镜(剪引脚时会弹飞、熔锡偶尔会溅)、
          不用的时候烙铁<strong>一定放回烙铁架</strong>、别用手接掉下去的烙铁、焊完洗手、保持通风别对着烟吸气。
        </Note>
      </Section>

      <Section title="焊完之后:剪脚与检查">
        <P>
          直插件焊完,背面会留下长长的引脚。用斜口钳贴着焊点顶部剪掉多余的部分(排针不用剪)。
          然后逐个检查:好焊点是一座<strong>光亮、内凹的小火山</strong>,下一课会把它和各种坏焊点摆在一起对比。
        </P>
        <ul className="plain">
          <li><strong>先焊矮的,后焊高的。</strong>电阻、芯片座先焊,电解电容、排针最后焊——否则板子翻过来放不平。</li>
          <li><strong>多脚的零件先焊一只脚定位。</strong>焊住一个角,看看有没有歪;歪了重新熔一下那只脚、扶正,再焊其余的。</li>
          <li><strong>排针要垂直。</strong>把排针插在面包板上再把板子扣上去焊,是让它保持笔直的经典技巧。</li>
        </ul>
        <Quiz
          question={'焊接时,焊锡丝应该送到哪里?'}
          options={[
            { text: '送到烙铁头上,让它熔化后滴到焊盘上' },
            { text: '送到已经被烙铁加热的焊盘和引脚的交界处', correct: true },
            { text: '先在焊盘上放一小段,再用烙铁去熔它' },
            { text: '哪里都行,只要熔化了就能焊上' },
          ]}
          explain="焊锡要由「被焊物」的热量来熔化,这样才能确认焊盘和引脚已经足够热,锡才会真正润湿它们。送到烙铁头上,锡熔得很欢,但助焊剂立刻烧光,焊盘却还是冷的——这是虚焊的头号成因。"
        />
      </Section>
    </>
  )
}
