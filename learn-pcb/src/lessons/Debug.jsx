import { useEffect, useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, Chips } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Stage3D from '../components/Stage3D.jsx'
import { createDebugScene, POINTS } from '../three/scenes/debug.js'

// 每块板子:各测试点的电压(通电)、哪些点对地短路(断电测通断)、电源灯亮不亮、正确答案
const BOARDS = [
  { id: 'ok', name: '参考:好板子', story: '这是一块完全正常的板子。先在它上面把每个点都量一遍,记住「正常」长什么样——排错的本质就是找出和正常不一样的地方。', volts: { usb: 5.02, d1k: 4.71, u2in: 4.71, u2out: 3.3, vcc: 3.3, hdr: 3.3, led: 3.3, led2: 2.05, gnd: 0 }, short: [], led: 1, answer: null },
  { id: 'a', name: '故障板 1', story: '症状:插上 USB,电源灯不亮,电脑也没有任何反应。板子摸上去是凉的。', volts: { usb: 5.02, d1k: 0, u2in: 0, u2out: 0, vcc: 0, hdr: 0, led: 0, led2: 0, gnd: 0 }, short: [], led: 0, answer: 'd1', why: 'A 点有 5 V,B 点却是 0 V——电压在二极管 D1 上「断」了。D1 焊反了(或虚焊),电流过不去。把它掉个头重新焊上即可。' },
  { id: 'b', name: '故障板 2', story: '症状:电源灯不亮。稳压芯片摸上去是凉的。', volts: { usb: 5.02, d1k: 4.71, u2in: 4.71, u2out: 0.02, vcc: 0.02, hdr: 0.02, led: 0.02, led2: 0.02, gnd: 0 }, short: [], led: 0, answer: 'u2', why: '稳压芯片输入脚 C 点有 4.7 V,输出 D 点却几乎是 0 V,而且输出端对地并没有短路——是稳压芯片 U2 自己不工作:引脚虚焊,或者芯片坏了。先重新焊一遍它的三只脚,不行就换芯片。' },
  { id: 'c', name: '故障板 3', story: '症状:电源灯不亮。插上没几秒,稳压芯片就烫得不敢摸,电脑提示「USB 设备电涌」。', volts: { usb: 4.31, d1k: 3.98, u2in: 3.98, u2out: 0.12, vcc: 0.11, hdr: 0.11, led: 0.11, led2: 0.1, gnd: 0 }, short: ['u2out', 'vcc', 'hdr'], led: 0, answer: 'short', why: '两个线索:① 连 USB 的 5 V 都被拉低到了 4.3 V,说明板子在吃很大的电流;② 断电后测通断,3.3 V 和 GND 之间「嘀——」地响了。这是 3.3 V 对地短路——多半是某颗电容或芯片引脚被焊锡连到了地。逐个检查 3.3 V 网络上的焊点,把连锡清掉。' },
  { id: 'd', name: '故障板 4', story: '症状:电源灯不亮,但电脑能识别到板子,程序也能下载、能跑。', volts: { usb: 5.02, d1k: 4.71, u2in: 4.71, u2out: 3.3, vcc: 3.3, hdr: 3.3, led: 3.3, led2: 3.3, gnd: 0 }, short: [], led: 0, answer: 'd2', why: '所有电源电压都正常,板子其实工作得好好的。关键在 H 点:好板子上这里约 2 V(LED 导通时两端的电压),这块却是 3.3 V——电阻 R1 上没有压降,说明根本没有电流流过 LED。电源灯 D2 焊反了(或坏了)。' },
]
const SUSPECTS = [
  { value: 'cable', label: 'USB 线 / 接口' }, { value: 'd1', label: '二极管 D1' }, { value: 'u2', label: '稳压芯片 U2' },
  { value: 'short', label: '3.3 V 对地短路' }, { value: 'd2', label: '电源灯 D2' }, { value: 'u1', label: '单片机 U1' },
]

function DebugLab() {
  const [scene, setScene] = useState(null)
  const [bi, setBi] = useState(0)
  const [mode, setMode] = useState('volt')   // volt | beep
  const [pt, setPt] = useState(null)
  const [log, setLog] = useState([])
  const [guess, setGuess] = useState(null)
  const [solved, setSolved] = useState(() => new Set())
  const board = BOARDS[bi]
  const point = POINTS.find((p) => p.id === pt)
  const powered = mode === 'volt'

  useEffect(() => { scene?.onProbe((id) => setPt(id)) }, [scene])
  useEffect(() => { scene?.probe(pt) }, [scene, pt])
  useEffect(() => {
    if (!scene) return
    scene.setLed('D2', powered ? board.led : 0)
    scene.setLed('D3', 0)
  }, [scene, board, powered])
  useEffect(() => {
    if (!pt) return
    const p = POINTS.find((q) => q.id === pt)
    const entry = mode === 'volt' ? `${board.volts[pt].toFixed(2)} V` : (board.short.includes(pt) ? '嘀——(通)' : '不响')
    setLog((l) => [{ k: `${p.label} ${p.name}`, v: entry, m: mode }, ...l.filter((x) => !(x.k === `${p.label} ${p.name}` && x.m === mode))].slice(0, 6))
  }, [pt, mode, board])

  const pickBoard = (i) => { setBi(i); setPt(null); setLog([]); setGuess(null); setMode('volt') }
  const answer = (v) => {
    setGuess(v)
    if (v === board.answer) setSolved((s) => new Set(s).add(board.id))
  }
  const beep = pt && board.short.includes(pt)
  const right = guess && guess === board.answer

  return (
    <Demo title="万用表排错:4 块不亮的板子" tip="黑表笔已经搭在 GND 上。点板子上的字母,把红表笔搭过去,看万用表读数。先量「好板子」,再去查故障板。">
      <div className="demo-row">
        <Chips value={bi} onChange={pickBoard} label="选择板子" options={BOARDS.map((b, i) => ({ value: i, label: `${solved.has(b.id) ? '✓ ' : ''}${b.name}` }))} />
      </div>
      <div className="inset-block" style={{ marginTop: 12, fontSize: 14.5, color: 'var(--fg-1)' }}>{board.story}</div>
      <Stage3D create={createDebugScene} onReady={setScene} height={440} label="开发板与万用表表笔" hint="点字母放红表笔 · 拖动旋转" />
      <div className="meter">
        <div className="meter-lcd" role="status" aria-live="polite">
          <div className="lcd-mode"><span>{mode === 'volt' ? 'DC V 直流电压' : '通断 🔔(已断电)'}</span><span>{point ? `红表笔 → ${point.label}` : '红表笔悬空'}</span></div>
          <div className="lcd-val">
            {!point ? '- - - -' : mode === 'volt' ? <>{board.volts[pt].toFixed(2)}<small>V</small></> : beep ? <>0.4<small>Ω</small></> : <>OL</>}
          </div>
          <div className="lcd-note">{!point ? '' : mode === 'volt' ? point.name : beep ? '🔊 嘀—— 这个点和 GND 是连通的!' : '不响:和 GND 之间不通(正常)'}</div>
        </div>
        <div className="meter-side">
          <Chips value={mode} onChange={setMode} label="万用表档位" options={[{ value: 'volt', label: 'V 电压档(通电)' }, { value: 'beep', label: '🔔 通断档(拔掉 USB)' }]} />
          <ul className="log" aria-label="测量记录">
            {log.length === 0 && <li><span>测量记录会出现在这里</span></li>}
            {log.map((l) => <li key={l.k + l.m}><span>{l.k}</span><b>{l.v}</b></li>)}
          </ul>
        </div>
      </div>
      {board.answer && (
        <>
          <div className="demo-row">
            <span className="footnote">你的诊断:</span>
            <Chips value={guess} onChange={answer} label="故障原因" options={SUSPECTS} />
          </div>
          {guess && (
            <div className={`coach ${right ? 'ok' : 'warn'}`} role="status" style={{ alignItems: 'flex-start', fontWeight: 500, fontSize: 14.5 }}>
              <span className="coach-no">{right ? '✓' : '✕'}</span>
              <span>{right ? <><strong>正确。</strong>{board.why}</> : '不对。顺着 A → B → C → D 的顺序量下去:电压在哪两个点之间突然「不对了」,问题就在那两点之间。短路的话记得切到通断档再量一遍。'}</span>
            </div>
          )}
        </>
      )}
    </Demo>
  )
}

export default function Debug() {
  return (
    <>
      <Section title="板子不亮,是常态">
        <P>
          第一次把自己焊的板子插上电,十次里有五次不会一下就亮。这不丢人——每个硬件工程师的桌上都躺着几块「不亮的板子」。
          区别只在于:新手会慌,把零件乱换一通;老手会拿起<strong>万用表</strong>,顺着电流的路径一步步量下去,十分钟找到问题。
        </P>
        <P>这一课就教你这套方法。它用到的全是前面学过的东西:第 9 课的电源路径、第 14 课的坏焊点。</P>
        <Analogy>
          排错像<strong>查水管哪里堵了</strong>:从总阀开始,一个龙头一个龙头地开——第 3 个有水、第 4 个没水,
          那堵的地方就在 3 和 4 之间。万用表就是让你「看见」每个位置有没有水压的工具。
        </Analogy>
      </Section>

      <Section title="万用表:只需要会两个档">
        <Table
          heads={['档位', '量什么', '板子的状态', '怎么用', '读数含义']}
          rows={[
            ['直流电压档(V⎓)', '某一点比 GND 高多少伏', '通电', '黑表笔搭 GND,红表笔点被测点', '和预期一致 = 电送到了这里'],
            ['通断档(🔔 / 二极管符号)', '两点之间是不是连通的', '必须断电!', '两支表笔分别搭两个点', '「嘀——」= 连通(电阻接近 0)'],
          ]}
        />
        <P>
          电压档用来回答「<strong>电到这儿了吗?</strong>」;通断档用来回答「<strong>这两个点是不是(不该)连在一起?</strong>」——
          查连锡短路、查线断没断,全靠它。
        </P>
        <DebugLab />
        <Note kind="trap" title="通电状态下千万别用通断档 / 电阻档">
          通断档和电阻档是万用表<strong>自己往外输出</strong>一个小电流来测量的。板子带着电去量,读数是乱的,还可能烧表或烧板子。
          口诀:<strong>量电压要通电,量通断先断电</strong>。
        </Note>
        <Note kind="warn" title="表笔别同时碰到两只脚">
          芯片引脚间距不到 1 毫米,表笔尖一滑就会把相邻两只脚短接——你本来在查故障,结果亲手制造了一个。
          尽量去量<strong>同一网络上更大的焊盘</strong>:电容的端头、排针、测试点。
        </Note>
      </Section>

      <Section title="一套可以复用的排查顺序">
        <ol className="plain">
          <li><strong>先看,不通电。</strong>对着光转着看:有没有连锡、漏焊、焊反的零件(电解电容、二极管、芯片的 1 脚)、掉落的锡珠。一半的问题在这一步就解决了。</li>
          <li><strong>断电测短路。</strong>通断档量一下电源和地之间(5V–GND、3V3–GND)。响了就是短路,<strong>绝对不要上电</strong>,先找到连锡的地方。</li>
          <li><strong>上电,手指待命。</strong>插上 USB 的头几秒,用手背轻轻靠近芯片:有烫手的立刻拔电。看电源灯亮不亮。</li>
          <li><strong>沿电源路径量电压。</strong>USB 5 V → 二极管后 → 稳压输入 → 稳压输出 3.3 V → 芯片电源脚。哪一站不对,问题就在它和上一站之间。</li>
          <li><strong>电源都对,再查「大脑」。</strong>晶振有没有焊好、复位脚是不是高电平、程序下载成功了吗。</li>
          <li><strong>最后才是信号。</strong>具体某个功能不对,再去量对应的引脚——这时往往需要示波器或逻辑分析仪。</li>
        </ol>
        <Table
          heads={['症状', '最常见的原因', '先查哪里']}
          rows={[
            ['完全没反应,电源灯不亮', 'USB 线是充电线 / 二极管焊反 / 电源路径上有虚焊', '沿电源路径量电压'],
            ['一上电芯片就烫', '电源对地短路,或芯片 / 电解电容焊反', '立刻断电,通断档测短路,检查方向'],
            ['电源灯亮,电脑不认', 'USB 数据线没焊好 / 转串口芯片虚焊 / 没装驱动', 'U3 的焊点,换根 USB 线'],
            ['能下载,但程序不跑 / 时好时坏', '晶振虚焊、去耦电容漏焊、某只引脚虚焊', '按压芯片看现象变不变,重新焊一遍'],
            ['只有某个功能不对', '对应引脚连锡 / 虚焊,或者程序里引脚号写错了', '那一路的焊点和代码'],
          ]}
        />
        <Note kind="info" title="「重新焊一遍」是正经的维修手段">
          找不到原因时,给可疑的芯片引脚涂上助焊剂、用烙铁重新拖一遍,能解决相当大比例的「玄学问题」——
          因为它们本来就是肉眼看不出的虚焊。这在行话里叫「补焊」。
        </Note>
      </Section>

      <Section title="你已经走完了全程">
        <P>
          回头看看这 16 课:你知道了 PCB 是什么、板子由哪几层组成、走线焊盘过孔各是什么;认识了电阻电容二极管芯片和它们的封装;
          跟着电流走过了电源电路、让单片机点亮了 LED、看过了信号的波形;学了焊接五步法、能分辨好坏焊点;
          最后知道了一块板子怎么造出来、不亮的时候怎么查。
        </P>
        <div className="card-grid block">
          <div className="mini-card"><h4>下一步 · 买</h4><p>一块 Arduino Nano 或 ESP32 开发板、一套「焊接练习套件」(几十元)、一把恒温烙铁、一台入门万用表。</p></div>
          <div className="mini-card"><h4>下一步 · 焊</h4><p>先焊练习板上的直插电阻和排针,对照第 14 课检查每个焊点。再挑战 0805 贴片。</p></div>
          <div className="mini-card"><h4>下一步 · 画</h4><p>用嘉立创 EDA 或 KiCad 照着画一块最简单的板子:USB 口 + 电阻 + LED。打样、焊接、点亮它。</p></div>
        </div>
        <Quiz
          question={'用电压档量到:稳压芯片输入脚 4.7 V,输出脚 0 V。断电后用通断档量输出脚和 GND,万用表不响。最合理的判断是?'}
          options={[
            { text: 'USB 线坏了' },
            { text: '3.3 V 对地短路了' },
            { text: '稳压芯片本身没工作:引脚虚焊,或芯片损坏', correct: true },
            { text: '单片机坏了' },
          ]}
          explain="输入有电 → USB 线、二极管都没问题。输出没电,而且输出对地不短路 → 不是后面的负载把它拉垮的。那么问题只能在稳压芯片自己身上。「有输入、无输出、不短路」= 这个器件(或它的焊接)有问题,这是排错里最常用的一条推理。"
        />
      </Section>
    </>
  )
}
