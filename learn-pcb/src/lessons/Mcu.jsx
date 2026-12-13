import { useEffect, useRef, useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, Chips, Slider } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Stage3D from '../components/Stage3D.jsx'
import { createBoardScene } from '../three/scenes/boardScene.js'

const BLOCKS = [
  { id: 'cpu', name: 'CPU', sub: '运算核心', wide: true, text: '一条一条地取出程序指令并执行:做加减法、比较大小、决定下一步跳到哪。这颗 8 位单片机每秒能执行约 1600 万条最简单的指令——比你的手机慢几千倍,但控制一盏灯、一个电机绰绰有余。' },
  { id: 'flash', name: 'Flash', sub: '32 KB · 存程序', text: '相当于电脑的硬盘。你写的程序通过 USB 下载后就存在这里,断电也不会丢。32 KB 听着很小,但能装下几千行 C 代码。' },
  { id: 'ram', name: 'RAM', sub: '2 KB · 运行内存', text: '程序运行时存放变量的地方,断电清空。只有 2 KB——在单片机上写程序,每个字节都要省着用。' },
  { id: 'gpio', name: 'GPIO', sub: '23 个通用引脚', wide: true, text: '通用输入输出口,单片机的「手」和「眼」。每个引脚都能由程序设成输出(主动输出高 / 低电平,去点灯、驱动别的芯片)或输入(读取外面给它的是高还是低,比如按键有没有按下)。' },
  { id: 'timer', name: '定时器', sub: '数拍子', text: '跟着晶振的节拍计数。delay(500) 能精确停半秒、PWM 能精确控制亮度,全靠它。' },
  { id: 'uart', name: '串口 UART', sub: '对外说话', text: '按固定节奏一位一位收发数据的接口。下载程序、往电脑打印调试信息,都通过它(再经 U3 转成 USB)。' },
  { id: 'adc', name: 'ADC', sub: '量电压', text: '模数转换器:把引脚上 0 ~ 3.3 V 之间的任意电压,换算成一个 0 ~ 1023 的数字。有了它,单片机才能读电位器、光敏电阻、温度传感器这些「模拟」的东西。' },
  { id: 'osc', name: '时钟', sub: '接晶振', text: '把外面晶振送来的 16 MHz 节拍分发给 CPU 和所有外设。整颗芯片的每一个动作,都踩在这个拍子上。' },
]

function Inside() {
  const [cur, setCur] = useState('gpio')
  const b = BLOCKS.find((x) => x.id === cur)
  return (
    <Demo title="拆开单片机:一颗芯片里的小电脑" tip="点每个模块,看看它相当于电脑里的什么。">
      <div className="block-grid">
        {BLOCKS.map((x) => (
          <button key={x.id} type="button" className={`block-btn${x.wide ? ' wide' : ''}${cur === x.id ? ' on' : ''}`} aria-pressed={cur === x.id} onClick={() => setCur(x.id)}>
            {x.name}<small>{x.sub}</small>
          </button>
        ))}
      </div>
      <div className="info-panel" style={{ marginTop: 14, minHeight: 0 }} aria-live="polite">
        <div key={cur} className="fade-in"><h4 style={{ marginTop: 0 }}>{b.name} · {b.sub}</h4><p>{b.text}</p></div>
      </div>
    </Demo>
  )
}

// 点灯程序:每一行对应一个动作和停留时间
function program(onMs, offMs) {
  return [
    { html: '<span class="kw">void</span> setup() {', skip: true },
    { html: '  pinMode(<span class="nu">13</span>, OUTPUT);      <span class="cm">// 把 13 号引脚设为输出</span>', ms: 500 },
    { html: '}', skip: true },
    { html: '', skip: true },
    { html: '<span class="kw">void</span> loop() {               <span class="cm">// 下面的代码永远循环</span>', skip: true },
    { html: '  digitalWrite(<span class="nu">13</span>, HIGH);   <span class="cm">// 引脚输出高电平 → 灯亮</span>', ms: 140, pin: 1 },
    { html: `  delay(<span class="nu">${onMs}</span>);${' '.repeat(Math.max(1, 19 - String(onMs).length))}<span class="cm">// 什么都不做,等 ${onMs} 毫秒</span>`, ms: onMs },
    { html: '  digitalWrite(<span class="nu">13</span>, LOW);    <span class="cm">// 引脚输出低电平 → 灯灭</span>', ms: 140, pin: 0 },
    { html: `  delay(<span class="nu">${offMs}</span>);${' '.repeat(Math.max(1, 19 - String(offMs).length))}<span class="cm">// 再等 ${offMs} 毫秒</span>`, ms: offMs },
    { html: '}', skip: true },
  ]
}

function BlinkLab() {
  const [scene, setScene] = useState(null)
  const [mode, setMode] = useState('manual')
  const [pin, setPin] = useState(0)
  const [onMs, setOnMs] = useState(500)
  const [offMs, setOffMs] = useState(500)
  const [pc, setPc] = useState(1)
  const [resetTick, setResetTick] = useState(0)
  const [pressing, setPressing] = useState(false)
  const lines = program(onMs, offMs)
  const live = useRef({ onMs, offMs })
  live.current = { onMs, offMs }

  useEffect(() => {
    if (!scene) return
    scene.setLed('D2', 1)
    scene.setNets([{ net: 'D13', color: 0xffb320 }, { net: 'LED_K', color: 0xffb320 }, { net: 'GND', color: 0xffb320 }])
    scene.onPick((id) => { if (id === 'SW1') doReset() }, ['SW1'])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene])

  useEffect(() => {
    if (!scene) return
    scene.setLed('D3', pin)
    scene.showNets(!!pin)
  }, [scene, pin])

  // 自动运行:按行执行
  useEffect(() => {
    if (mode !== 'auto' || pressing) return undefined
    let cancelled = false
    let timer = 0
    let i = 1
    const step = () => {
      if (cancelled) return
      const prog = program(live.current.onMs, live.current.offMs)
      const line = prog[i]
      setPc(i)
      if (line.pin !== undefined) setPin(line.pin)
      timer = setTimeout(() => {
        // setup 跑完进入 loop;loop 跑到底回到 loop 开头
        i = i === 1 ? 5 : i === 8 ? 5 : i + 1
        step()
      }, line.ms)
    }
    setPin(0)
    step()
    return () => { cancelled = true; clearTimeout(timer) }
  }, [mode, resetTick, pressing])

  function doReset() {
    setPressing(true)
    setPin(0)
    setPc(1)
    scene?.pressButton(1)
    setTimeout(() => {
      scene?.pressButton(0)
      setPressing(false)
      setResetTick((t) => t + 1)
    }, 420)
  }

  return (
    <Demo title="点灯模拟器" tip="先用「手动」体会高低电平;再切到「运行程序」,看代码一行行执行、板子上的 LED 跟着闪。">
      <div className="demo-row">
        <Chips value={mode} onChange={(m) => { setMode(m); setPin(0) }} label="模式" options={[{ value: 'manual', label: '手动控制引脚' }, { value: 'auto', label: '运行程序' }]} />
        <button type="button" className="runner-btn ghost" onClick={doReset}>按复位键</button>
      </div>
      <Stage3D create={createBoardScene} opts={{ pos: [14, 50, 46], target: [14, 0, 4], minDist: 20 }} onReady={setScene} height={360} label="开发板 LED 特写" hint="拖动旋转 · 也可以直接点板上的复位键" />
      <div className="info-panel" style={{ minHeight: 0, marginTop: 14 }}>
        <span className="pin-state"><span className={`pin-led${pin ? ' on' : ''}`} />13 号引脚:{pin ? 'HIGH · 3.3 V' : 'LOW · 0 V'}</span>
        <p style={{ fontSize: 13.5 }}>{pressing ? '复位中:单片机停下一切,准备从第一行重新开始……' : pin ? '引脚内部接到了 3.3 V。电流:引脚 → 走线 → LED → 电阻 R2 → GND。灯亮。' : '引脚内部接到了 GND。LED 两端没有电压差,没有电流。灯灭。'}</p>
      </div>
      {mode === 'manual' ? (
        <div className="demo-row">
          <button type="button" className={`runner-btn${pin ? '' : ' ghost'}`} onClick={() => setPin(1)}>写 HIGH(灯亮)</button>
          <button type="button" className={`runner-btn${pin ? ' ghost' : ''}`} onClick={() => setPin(0)}>写 LOW(灯灭)</button>
        </div>
      ) : (
        <>
          <div className="codebox" style={{ marginTop: 12 }} aria-label="点灯程序">
            {lines.map((l, i) => <span key={i} className={`cl${i === pc && !pressing ? ' on' : ''}`} dangerouslySetInnerHTML={{ __html: l.html || ' ' }} />)}
          </div>
          <Slider label="亮多久" value={onMs} min={50} max={1500} step={50} onChange={setOnMs} format={(v) => `${v} ms`} />
          <Slider label="灭多久" value={offMs} min={50} max={1500} step={50} onChange={setOffMs} format={(v) => `${v} ms`} />
        </>
      )}
    </Demo>
  )
}

export default function Mcu() {
  return (
    <>
      <Section title="单片机:一颗芯片就是一台电脑">
        <P>
          板子正中间那颗四面都是脚的芯片,是<strong>单片机</strong>(MCU,Microcontroller Unit,微控制器)。
          名字的意思是「做在<strong>单</strong>个芯<strong>片</strong>上的计算<strong>机</strong>」:CPU、内存、硬盘、各种接口,
          电脑主板上要一大堆芯片才能凑齐的东西,它全塞进了一颗 7 mm 见方的芯片里。
        </P>
        <Inside />
        <Table
          heads={['', '你的电脑 / 手机', '这颗单片机(ATmega328P)']}
          rows={[
            ['主频', '3 000 MHz 以上,多核', '16 MHz,单核'],
            ['内存', '8 ~ 16 GB', '2 KB(少了约 500 万倍)'],
            ['存储', '256 GB 以上', '32 KB'],
            ['操作系统', 'Windows / macOS / Android', '没有。上电就直接跑你写的那一个程序'],
            ['价格 / 功耗', '几千元 / 几十瓦', '几块钱 / 约 0.05 瓦,一节电池能跑几个月'],
          ]}
        />
        <Analogy>
          电脑是<strong>全能的大学教授</strong>:什么都会,但请一次很贵,还得供着。单片机是<strong>只会一件事的值班员</strong>:
          你把任务写在纸上交给他(下载程序),他就在岗位上不知疲倦地重复执行,又便宜又省电。洗衣机、遥控器、电动牙刷里蹲着的,都是这种值班员。
        </Analogy>
      </Section>

      <Section title="GPIO:高电平与低电平">
        <P>
          单片机跟外界打交道,靠的是它的<strong>引脚</strong>。其中大部分是 <C>GPIO</C>(通用输入输出口)——
          程序可以随时命令某个引脚「输出高电平」或「输出低电平」:
        </P>
        <Table
          heads={['程序里写', '引脚上的电压', '芯片内部在干什么', '数字世界里叫']}
          rows={[
            ['digitalWrite(13, HIGH)', '3.3 V(等于电源电压)', '把引脚接到电源', '1 / 高 / 真'],
            ['digitalWrite(13, LOW)', '0 V', '把引脚接到地', '0 / 低 / 假'],
          ]}
        />
        <P>
          就这么简单:引脚内部是两个开关,一个通向电源、一个通向地,程序决定合上哪个。
          我们的板载 LED 一头接 13 号引脚、另一头经电阻接地——引脚为高,LED 两端有了电压差,就亮了。
        </P>
        <BlinkLab />
        <Note kind="info" title="程序为什么要写成「死循环」?">
          电脑上的程序跑完就退出,回到桌面。单片机没有桌面可回——<C>loop()</C> 里的代码执行到底就立刻从头再来,永不停歇。
          只要板子有电,它就一直在跑。按复位键、或者断电重来,才会回到 <C>setup()</C>。
        </Note>
        <Note kind="trap" title="引脚不是电源,带不动大家伙">
          一个 GPIO 引脚最多只能输出约 20 mA——点一颗 LED 刚好,驱动电机、继电器、一长串灯带就会把引脚烧坏。
          大电流的东西要用第 7 课的三极管 / MOS 管当「中间人」:引脚只负责发号施令。
        </Note>
      </Section>

      <Section title="输入:让单片机「看见」外面">
        <P>
          GPIO 反过来也能当<strong>输入</strong>:程序读取引脚上的电压,高于大约一半电源电压算 <C>HIGH</C>,否则算 <C>LOW</C>。
          接一个按键,就能知道有没有人按;接一个人体感应模块,就能知道有没有人经过。
        </P>
        <div className="codebox block">
          <span className="cl"><span className="kw">if</span> (digitalRead(<span className="nu">2</span>) == LOW) {'{'}      <span className="cm">// 2 号引脚被按键拉到了地?</span></span>
          <span className="cl">  digitalWrite(<span className="nu">13</span>, HIGH);        <span className="cm">// 是 → 开灯</span></span>
          <span className="cl">{'}'} <span className="kw">else</span> {'{'}</span>
          <span className="cl">  digitalWrite(<span className="nu">13</span>, LOW);         <span className="cm">// 否 → 关灯</span></span>
          <span className="cl">{'}'}</span>
        </div>
        <P>「读输入 → 做判断 → 写输出」,再套上一个永不停止的循环——世界上几乎所有的嵌入式设备,骨架都是这三步。</P>
        <Table
          heads={['还需要知道的三个配角', '作用', '少了它会怎样']}
          rows={[
            ['晶振 Y1', '提供 16 MHz 的节拍,所有计时的基准', '程序不跑,或者 delay 的时间不准'],
            ['复位键 SW1', '把复位脚拉到地,程序从头开始', '程序卡死时只能拔电'],
            ['去耦电容 C5 / C6', '紧贴电源脚,稳住芯片的供电', '偶发的莫名重启、死机'],
          ]}
        />
        <Note kind="warn" title="悬空的输入脚会「乱跳」">
          一个什么都没接的输入引脚,既不是高也不是低——它像天线一样感应周围的干扰,读出来忽高忽低。
          所以按键电路总要配一颗<strong>上拉电阻</strong>(把引脚默认拉到高),按下时才被按键拉到低。大多数单片机内部自带,程序里写 <C>INPUT_PULLUP</C> 就能开启。
        </Note>
        <Quiz
          question={'把点灯程序里两个 delay 都从 500 改成 5,会看到什么?'}
          options={[
            { text: 'LED 闪得非常快,能明显看出在闪' },
            { text: 'LED 看起来一直亮着,只是比常亮暗一些', correct: true },
            { text: 'LED 完全不亮' },
            { text: '程序报错,无法运行' },
          ]}
          explain="亮 5 ms、灭 5 ms,一秒闪 100 次——人眼跟不上,只能看到「平均亮度」:一半时间亮,所以看起来是半亮。这正是下一课要讲的 PWM 调光的原理。"
        />
      </Section>
    </>
  )
}
