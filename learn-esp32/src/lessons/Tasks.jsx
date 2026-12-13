import { useEffect, useRef, useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Code from '../components/Code.jsx'

const WIN = 6000      // 时间轴显示最近 6 秒
const PRESS = 250     // 每次按键持续 250 ms
const PERIOD = 2000   // delay 版:亮 1 秒、灭 1 秒,一圈 2 秒才读一次按键

function Race() {
  const [now, setNow] = useState(0)
  const [presses, setPresses] = useState([])
  const t0 = useRef(performance.now())
  const box = useRef(null)
  useEffect(() => {
    let raf = 0
    let visible = true
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
    io.observe(box.current)
    const loop = (t) => {
      raf = requestAnimationFrame(loop)
      if (visible) setNow(t - t0.current)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); io.disconnect() }
  }, [])
  const press = () => setPresses((p) => [...p.slice(-12), now])
  // delay 版:只在每圈末尾(t = k·2000)读一次按键
  const caughtByDelay = (t) => {
    const k = Math.ceil(t / PERIOD) * PERIOD
    return k <= t + PRESS ? k : null
  }
  const W = 600, X0 = 90
  const x = (t) => X0 + ((t - (now - WIN)) / WIN) * (W - X0 + 30)
  const visible = (t) => t > now - WIN - 500
  const ledBars = (lane) => {
    const out = []
    const start = Math.floor((now - WIN) / 1000) * 1000
    for (let t = start; t < now; t += 1000) {
      if (((t / 1000) % 2 + 2) % 2 === 0) out.push(<rect key={`${lane}${t}`} x={x(Math.max(t, now - WIN))} y={lane + 6} width={Math.max(0, x(Math.min(t + 1000, now)) - x(Math.max(t, now - WIN)))} height="12" rx="3" fill="#ffb01f" />)
    }
    return out
  }
  const recent = presses.filter((p) => now - p > PRESS + 50).slice(-6).reverse()
  const ledOn = Math.floor(now / 1000) % 2 === 0
  return (
    <Demo title="同一个需求,两种写法" tip="两块「板子」都在每秒闪一次灯。随时点「按一下按键」(每次按 0.25 秒),看谁能接住你的每一次按键。">
      <div ref={box}>
        <svg viewBox="0 0 640 240" className="svg-fig" role="img" aria-label="delay 与 millis 两种写法的时间轴">
          {[[40, 'delay 写法'], [140, 'millis 写法']].map(([y, name], li) => (
            <g key={name}>
              <text x="10" y={y + 4} fontSize="12.5" fontWeight="700" fill="var(--fg-0)">{name}</text>
              <text x="10" y={y + 20} fontSize="10.5" fill="var(--fg-2)">LED</text>
              <text x="10" y={y + 44} fontSize="10.5" fill="var(--fg-2)">读按键</text>
              <rect x={X0} y={y + 8} width={W - X0 + 30} height="16" rx="3" fill="var(--bg-inset)" />
              <g>{ledBars(y + 2)}</g>
              <rect x={X0} y={y + 34} width={W - X0 + 30} height="16" rx="3" fill={li === 0 ? 'var(--bg-inset)' : 'var(--sage-bg)'} />
              {li === 0
                ? Array.from({ length: 5 }, (_, k) => Math.floor((now - WIN) / PERIOD) * PERIOD + (k + 1) * PERIOD).filter((t) => t <= now && t > now - WIN).map((t) => <rect key={t} x={x(t) - 2} y={y + 32} width="4" height="20" fill="var(--sage)" />)
                : <rect x={X0} y={y + 38} width={W - X0 + 30} height="8" fill="url(#hatch)" />}
              {li === 0 && <text x={X0} y={y + 66} fontSize="10.5" fill="var(--fg-2)">delay 期间什么都不做,只在每圈末尾看一眼按键</text>}
              {li === 1 && <text x={X0} y={y + 66} fontSize="10.5" fill="var(--sage)">每一圈只要几微秒,一秒检查上万次</text>}
            </g>
          ))}
          <defs>
            <pattern id="hatch" width="4" height="8" patternUnits="userSpaceOnUse"><rect width="2" height="8" fill="var(--sage)" opacity="0.6" /></pattern>
          </defs>
          {presses.filter(visible).map((p) => (
            <g key={p}>
              <rect x={x(p)} y="28" width={Math.max(2, x(p + PRESS) - x(p))} height="170" fill="var(--sky-bg)" />
              <text x={x(p)} y="214" fontSize="10" fill="var(--sky)">按</text>
              {now - p > PRESS && (
                <>
                  <text x={x(p) + 4} y="34" fontSize="13">{caughtByDelay(p) !== null ? '✅' : '❌'}</text>
                  <text x={x(p) + 4} y="134" fontSize="13">✅</text>
                </>
              )}
            </g>
          ))}
          <line x1={x(now)} y1="26" x2={x(now)} y2="200" stroke="var(--terracotta)" strokeWidth="1.5" />
          <text x={x(now) - 4} y="222" textAnchor="end" fontSize="10" fill="var(--terracotta)">现在</text>
          <circle cx="620" cy="16" r="7" fill={ledOn ? '#ffb01f' : '#4a3a20'} />
        </svg>
      </div>
      <div className="demo-row">
        <button type="button" className="feed-btn" onClick={press}>按一下按键</button>
        <button type="button" className="runner-btn ghost" onClick={() => setPresses([])}>清空</button>
      </div>
      <div className="readout">
        <div><div className="r-label">delay 写法接住了</div><div className={`r-value ${recent.some((p) => caughtByDelay(p) === null) ? 'bad' : ''}`}>{recent.filter((p) => caughtByDelay(p) !== null).length} / {recent.length}</div></div>
        <div><div className="r-label">millis 写法接住了</div><div className="r-value ok">{recent.length} / {recent.length}</div></div>
      </div>
    </Demo>
  )
}

export default function Tasks() {
  return (
    <>
      <Section title="delay 的问题:它让整个芯片睡着了">
        <P>
          到目前为止,我们写闪灯都用 <C>delay(1000)</C>。只做一件事时没问题;可一旦程序要<strong>同时</strong>做好几件事——闪灯、读按键、处理网页请求、测距——
          <C>delay</C> 就成了灾难:它的意思是「接下来一秒,什么都别干」,这一秒里按键按了、手机发了指令,芯片统统不知道。
        </P>
        <Race />
        <Analogy>
          delay 像<strong>烧水时站在灶台前盯着,一动不动等十分钟</strong>——这期间门铃响了你也听不见。
          millis 的写法像<strong>看一眼表</strong>:「水是 3 点放的,现在 3 点 05,还没到,先去干别的」——每隔一会儿回来看一眼表,门铃响了也能马上去开。
        </Analogy>
      </Section>

      <Section title="millis:看表,而不是等待">
        <P>
          <C>millis()</C> 返回开机以来经过的毫秒数。思路是:<strong>记下上次做某件事的时间,每次 loop 都看一眼「到时间了吗」</strong>,到了就做,没到就跳过。
          每件事都不阻塞,loop 一圈只要几微秒,一秒能转几万圈——按键、网页、传感器,谁都不会被冷落。
        </P>
        <Code title="同时闪灯 + 读按键 + 处理网页,互不耽误" code={`unsigned long lastBlink = 0;
bool ledOn = false;

void loop() {
  unsigned long now = millis();

  // 任务 1:每 1000 ms 切换一次 LED
  if (now - lastBlink >= 1000) {
    lastBlink = now;
    ledOn = !ledOn;
    digitalWrite(PIN_LED, ledOn);
  }

  // 任务 2:随时响应按键
  if (digitalRead(PIN_BTN) == LOW) {
    Serial.println("按键按下!");
  }

  // 任务 3:随时处理网页请求
  server.handleClient();
}`} lines={[7]} />
        <Note kind="trap" title="写成 now - last >= 间隔,不要写成 now >= last + 间隔">
          <C>millis()</C> 的返回值是 32 位无符号数,开机约 49.7 天后会归零重来。用减法 <C>now - last</C> 在归零时依然能算对(无符号数的回绕),
          而 <C>last + 间隔</C> 的写法会在那一刻出错。小车不会连续开 49 天,但养成正确的写法不吃亏。
        </Note>
        <Note kind="info" title="这就是「状态机」的雏形">
          当事情更复杂(比如小车:前进 → 发现障碍 → 后退 0.5 秒 → 转向 0.3 秒 → 再前进),就用一个变量记录「现在处于哪个状态、进入这个状态的时间」,
          每圈根据状态和时间决定做什么、要不要切到下一个状态。第 13 课的避障小车就是这么写的。
        </Note>
      </Section>

      <Section title="FreeRTOS:真正的多任务">
        <P>
          ESP32 的 Arduino 环境底下其实跑着一个小型操作系统 <strong>FreeRTOS</strong>,你写的 <C>loop()</C> 本身就是它的一个任务。
          你可以创建更多任务,每个任务写成独立的死循环、里面可以放心地用 <C>vTaskDelay</C>(只让<strong>这个任务</strong>休息,别的任务照常运行)。
          而且 ESP32 有<strong>两个核</strong>:默认 Wi-Fi 跑在核 0,你的 loop 跑在核 1。
        </P>
        <Code title="把测距放到独立任务里" code={`volatile float distanceCm = 0;   // 两个任务共享的数据

void sonarTask(void* arg) {
  for (;;) {
    distanceCm = measureDistance();   // 测一次距离(要几十毫秒)
    vTaskDelay(pdMS_TO_TICKS(60));    // 只有这个任务休息 60 ms
  }
}

void setup() {
  // 任务函数、名字、栈大小、参数、优先级、句柄、运行在哪个核
  xTaskCreatePinnedToCore(sonarTask, "sonar", 4096, NULL, 1, NULL, 1);
}

void loop() {
  if (distanceCm < 20) stopMotors();  // 主循环随时能拿到最新距离
  server.handleClient();
}`} lines={[11]} />
        <Table
          heads={['方法', '难度', '适合']}
          rows={[
            ['delay', '最简单', '只做一件事的小实验'],
            ['millis + 状态机', '中等', '绝大多数项目,包括这门课的小车'],
            ['FreeRTOS 任务', '较难', '有耗时操作(联网、测距、语音)又要保持实时响应'],
          ]}
        />
        <Note kind="warn" title="多任务的代价:共享数据要小心">
          两个任务同时读写同一个变量,可能读到「写了一半」的值。简单的数字加 <C>volatile</C> 一般够用;复杂的数据(结构体、字符串)要用 FreeRTOS 的队列(Queue)或互斥锁(Mutex)来传递。
          另外,任务的栈给小了会崩溃重启——报错里看到 <C>Stack canary watchpoint triggered</C>,就把 4096 调大。
        </Note>
        <Quiz
          question={'loop 里依次写了:digitalWrite 亮、delay(1000)、digitalWrite 灭、delay(1000)、检查按键。按键的响应会怎样?'}
          options={[
            { text: '按下立刻响应' },
            { text: '每 2 秒才检查一次,短按很可能被漏掉', correct: true },
            { text: '按键完全不起作用' },
            { text: 'ESP32 是双核的,所以没影响' },
          ]}
          explain="代码只在两个 delay 都结束后才执行到检查按键那一行,也就是每 2 秒看一次。这期间短促的按键会被完全错过。双核并不能自动解决这个问题——你的 loop 只跑在一个核上,而且被 delay 卡住了。"
        />
      </Section>
    </>
  )
}
