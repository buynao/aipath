import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Section, P, C, Note, Analogy, Table, Demo } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Stage3D from '../components/Stage3D.jsx'
import { createBoardScene } from '../three/scenes/boardScene.js'

// 导览站点:按「电流进来 → 被处理 → 到达大脑 → 输出」的顺序排
const STOPS = [
  { id: 'J1', name: 'USB-C 接口', ref: 'J1', group: '供电入口', like: '大门 + 水电总管', does: '一根 USB 线同时干两件事:把电脑的 5V 电送进板子;在电脑和板子之间传数据(下载程序、打印调试信息)。', spot: '板边那个银色的金属壳,是整块板子上最大、最结实的零件——因为它要被反复插拔。', more: ['power', '第 9 课:电从哪来'] },
  { id: 'D1', name: '防反二极管', ref: 'D1', group: '电源处理', like: '单行道 / 止回阀', does: '只让电流从 USB 流向板子,不许倒着流回去。万一你同时从别处给板子供电,它保护电脑的 USB 口不被「反灌」。', spot: '黑色长方块,一端有一条灰白色的线——那条线标的是负极(阴极)。', more: ['semis', '第 7 课:二极管'] },
  { id: 'C1', name: '电解电容', ref: 'C1', group: '电源处理', like: '小区里的蓄水池', does: 'USB 送来的电并不平稳,负载一变电压就会抖。这颗大电容像水池一样先存着电,用电猛的时候补一把,让电压稳下来。', spot: '银色的小圆筒,顶上印着容量和耐压。顶部涂黑的那一侧是负极——它有正负之分,焊反会鼓包甚至炸开。', more: ['passives', '第 6 课:电容'] },
  { id: 'U2', name: '稳压芯片', ref: 'U2', group: '电源处理', like: '减压阀', does: '单片机吃的是 3.3V,USB 给的是 5V。这颗芯片(型号 AMS1117-3.3)把 5V 降成稳稳的 3.3V,多出来的能量变成热散掉——所以它带一大片金属散热片。', spot: '三只脚在一侧、对面一只又宽又大的脚(散热片)。板子上摸起来最烫的通常就是它。', more: ['power', '第 9 课:电从哪来'] },
  { id: 'U3', name: 'USB 转串口芯片', ref: 'U3', group: '通信', like: '翻译官', does: '电脑说的是「USB 语」,这颗单片机只会说简单的「串口语」。这颗芯片(CH340)在中间做翻译,你写的程序就是经过它一位一位送进单片机的。', spot: '两排脚的黑色长条芯片,位置一定在 USB 口附近。', more: ['signals', '第 11 课:串口波形'] },
  { id: 'U1', name: '单片机(MCU)', ref: 'U1', group: '大脑', like: '一台缩小到指甲盖的电脑', does: '整块板子的大脑。里面有 CPU、内存、存程序的闪存,还有几十个可以由程序控制的引脚。你写的代码最终就住在这颗芯片里、由它执行。其余所有零件,都是在伺候它。', spot: '板子上引脚最多的那颗芯片,通常在正中间,四条边都有脚,走线像蜘蛛网一样从它向四周散开。', more: ['mcu', '第 10 课:单片机与 GPIO'] },
  { id: 'Y1', name: '晶振', ref: 'Y1', group: '大脑', like: '乐队的节拍器', does: '单片机每做一步都要等一个「拍子」。晶振里是一片石英,通电后以极其精确的频率振动(这颗是每秒 1600 万次),给单片机提供稳定的节拍。没有它,延时 1 秒就不准。', spot: '银色金属壳的小方块,紧挨着单片机,壳上印着频率,比如 16.000。两旁通常陪着两颗小电容。', more: ['mcu', '第 10 课:单片机与 GPIO'] },
  { id: 'C2', name: '贴片电容', ref: 'C2 ~ C7', group: '电源处理', like: '每家每户门口的小水缸', does: '板子上那些米粒大的土黄色小方块都是它。芯片工作时用电忽大忽小,离电源远了来不及补——所以在每颗芯片的电源脚旁边都放一颗,就近供电、顺便滤掉杂波。', spot: '土黄色 / 浅棕色、没有任何字的小方块。数量最多的元件往往就是它。', more: ['passives', '第 6 课:电容'] },
  { id: 'D2', name: '电源指示灯', ref: 'D2 + R1', group: '人机交互', like: '电器上的「待机灯」', does: '只要 3.3V 电源正常,它就亮。别小看它:板子不工作时,第一眼先看这颗灯——不亮,说明问题出在供电这一段。', spot: '丝印标着 PWR 或 ON 的小灯,旁边一定跟着一颗黑色的电阻(R1)给它限流。', more: ['debug', '第 16 课:万用表排错'] },
  { id: 'D3', name: '板载 LED', ref: 'D3 + R2', group: '人机交互', like: '程序员的「Hello World」', does: '这颗灯接在单片机的 13 号引脚上,由你的程序控制亮灭。几乎每个人学单片机的第一个程序,都是让它一秒闪一下。', spot: '丝印标着 L 的小灯。同样带一颗限流电阻(R2,印着 331 = 330Ω)。', more: ['mcu', '第 10 课:点灯模拟器'] },
  { id: 'SW1', name: '复位按键', ref: 'SW1', group: '人机交互', like: '电脑的重启键', does: '按一下,单片机立刻停下手头的事,从程序的第一行重新开始跑。程序跑飞了、卡死了,按它。', spot: '方形金属壳 + 黑色圆柱按钮,旁边丝印写着 RESET 或 RST。', more: ['mcu', '第 10 课:单片机与 GPIO'] },
  { id: 'J2', name: '排针', ref: 'J2 / J3', group: '对外接口', like: '墙上的插座面板', does: '单片机的脚又细又密,根本没法直接接线。排针把每个引脚都引到板边,变成 2.54mm 间距的金色针脚——杜邦线一插就能连传感器、屏幕、电机。旁边的白字是每根针的名字。', spot: '两排金色的针,黑色塑料底座。数一数丝印:D 开头是数字引脚,A 开头是模拟引脚,还有 5V、3V3、GND。', more: ['silk', '第 5 课:读懂丝印'] },
]

const GROUP_PILL = { 供电入口: 'pill-sky', 电源处理: 'pill-terracotta', 通信: 'pill-sage', 大脑: 'pill-amber', 人机交互: 'pill-sky', 对外接口: 'pill-sage' }

function TourDemo() {
  const [scene, setScene] = useState(null)
  const [cur, setCur] = useState(null)
  const [seen, setSeen] = useState(() => new Set())
  const idx = STOPS.findIndex((s) => s.id === cur)
  const stop = STOPS[idx]

  useEffect(() => {
    if (!scene) return
    const go = (id) => setCur((c) => (c === id ? null : id))
    scene.setHotspots(STOPS.map((s, i) => ({ id: s.id, label: String(i + 1) })), go)
    scene.onPick((id) => { if (id && STOPS.some((s) => s.id === id)) setCur(id) }, STOPS.map((s) => s.id))
    scene.setLed('D2', 1)
  }, [scene])

  useEffect(() => {
    if (!scene) return
    scene.focus(cur)
    if (cur) setSeen((s) => (s.has(cur) ? s : new Set(s).add(cur)))
  }, [scene, cur])

  const step = (d) => setCur(STOPS[(idx + d + STOPS.length) % STOPS.length].id)

  return (
    <Demo title="开发板 3D 导览" tip="点板子上的编号(或直接点零件)。建议按 1 → 12 的顺序走一遍,这正好是电流和信号流过的顺序。">
      <Stage3D create={createBoardScene} onReady={setScene} height={470} label="开发板导览" hint="点编号查看 · 拖动旋转">
        <div className="stage-hud"><span className="stage-badge">已看 {seen.size} / {STOPS.length}</span></div>
      </Stage3D>
      <div className="info-panel" style={{ marginTop: 14 }} aria-live="polite">
        {stop ? (
          <div key={stop.id} className="fade-in">
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <span className={`pill ${GROUP_PILL[stop.group]}`}>{stop.group}</span>
              <span className="pill pill-ink">位号 {stop.ref}</span>
              <span className="footnote">{idx + 1} / {STOPS.length}</span>
            </div>
            <h4>{stop.name} <span style={{ color: 'var(--fg-2)', fontWeight: 500, fontSize: 14 }}>—— 像{stop.like}</span></h4>
            <p><strong>它干什么:</strong>{stop.does}</p>
            <p><strong>怎么认出它:</strong>{stop.spot}</p>
            <p className="footnote" style={{ marginTop: 10 }}>想深入 → <Link to={`/lesson/${stop.more[0]}`} style={{ color: 'inherit' }}>{stop.more[1]}</Link></p>
          </div>
        ) : (
          <div>
            <h4>还没有选中零件</h4>
            <p>点一下 3D 板子上的编号圆钮。每个零件会告诉你三件事:它像什么、它干什么、以后在别的板子上怎么认出它。</p>
          </div>
        )}
      </div>
      <div className="stepnav">
        <button type="button" className="runner-btn ghost" onClick={() => (cur ? step(-1) : setCur(STOPS[STOPS.length - 1].id))}>← 上一个</button>
        <button type="button" className="runner-btn ghost" onClick={() => setCur(null)} disabled={!cur}>看全景</button>
        <button type="button" className="runner-btn" onClick={() => (cur ? step(1) : setCur(STOPS[0].id))}>{cur ? '下一个 →' : '从 1 号开始 →'}</button>
      </div>
    </Demo>
  )
}

export default function Tour() {
  return (
    <>
      <Section title="先建立一张地图">
        <P>
          第一次看开发板,最大的感受是「东西好多、好乱」。其实它一点都不乱——所有开发板都按同一个套路组织:
          <strong>电从一头进来,被处理成芯片能吃的电压,送给大脑,大脑再通过灯、按键和引脚跟外界打交道</strong>。
          这一课不讲任何原理,只做一件事:带你把板子上的每个零件认一遍。
        </P>
        <TourDemo />
      </Section>

      <Section title="五段式:所有开发板的共同骨架">
        <P>把刚才的 12 个零件按功能归类,会得到五个区域。以后拿到任何陌生的开发板,都可以按这个顺序去找:</P>
        <Table
          heads={['区域', '这块板上是谁', '一句话职责']}
          rows={[
            ['① 供电入口', 'USB-C 接口 J1', '电和数据进来的门'],
            ['② 电源处理', '二极管 D1、电容 C1/C2、稳压芯片 U2', '把不稳定的 5V 变成干净的 3.3V'],
            ['③ 大脑', '单片机 U1、晶振 Y1', '运行你的程序'],
            ['④ 人机交互', '电源灯 D2、板载 LED D3、复位键 SW1', '让你看得到状态、能干预'],
            ['⑤ 对外接口', '排针 J2/J3、USB 转串口 U3', '连接电脑和外部模块'],
          ]}
        />
        <Analogy>
          把开发板想成一座小城:<strong>USB 口是城门</strong>,电源电路是自来水厂和变电站,
          <strong>单片机是市政府</strong>,晶振是报时的钟楼,LED 和按键是广场上的公告牌与信访窗口,
          <strong>排针是通往外地的一排公路出口</strong>。
        </Analogy>
        <Note kind="trap" title="最大的零件 ≠ 最重要的零件">
          新手常以为那个最显眼的银色 USB 口或大电容是「核心」。真正的核心是中间那颗不起眼的黑色方块——单片机。
          判断主控芯片的窍门:<strong>引脚最多、走线从它向四周发散</strong>的那颗就是。
        </Note>
      </Section>

      <Section title="换一块板子,你还认得吗?">
        <P>
          市面上的入门开发板长得五花八门,但零件清单惊人地相似。下面是三块最常见的板子和我们这块教学板的对照,
          型号不用记,重点是感受「换汤不换药」:
        </P>
        <Table
          heads={['', 'PCB·ONE(本课)', 'Arduino Uno', 'ESP32 开发板', 'STM32「蓝药丸」']}
          rows={[
            ['主控', 'ATmega328P', 'ATmega328P', 'ESP32(带 Wi-Fi)', 'STM32F103'],
            ['供电口', 'USB-C', 'USB-B / 圆孔电源', 'Micro-USB / USB-C', 'Micro-USB'],
            ['稳压', 'AMS1117-3.3', 'NCP1117-5', 'AMS1117-3.3', 'RT9193-3.3'],
            ['USB 转串口', 'CH340', 'ATmega16U2', 'CP2102 / CH340', '(芯片自带 USB)'],
            ['板载灯', 'D13', 'D13', 'GPIO2', 'PC13'],
          ]}
        />
        <Note kind="info" title="型号里的数字现在不用懂">
          <C>AMS1117-3.3</C> 里的 3.3 就是输出 3.3V;<C>CH340</C> 是国内最常见的 USB 转串口芯片。
          遇到不认识的芯片,把它表面印的字输进搜索引擎,加上「datasheet」(数据手册),就能查到它是干什么的——这是硬件工程师每天都在做的事。
        </Note>
        <Quiz
          question={'一块开发板插上 USB 后,电源指示灯亮了,但电脑上完全识别不到它。最该先怀疑哪个零件?'}
          options={[
            { text: '稳压芯片 U2' },
            { text: 'USB 转串口芯片 U3(或 USB 线只能充电不能传数据)', correct: true },
            { text: '晶振 Y1' },
            { text: '排针 J2' },
          ]}
          explain="电源灯亮说明供电这一段没问题。电脑认不到设备,问题在「通信」这一段:负责和电脑对话的是 USB 转串口芯片。现实中更常见的原因其实是——那根 USB 线是只有两根电源线的「充电线」。"
        />
      </Section>
    </>
  )
}
