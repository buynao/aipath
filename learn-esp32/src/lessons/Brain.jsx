import { useEffect, useRef, useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Code, { Serial } from '../components/Code.jsx'
import { ROOM, createCar, draw, sonar, collides } from './carSim.js'

// 小脑这边的指令校验:和课文里的固件逻辑一致
const LIMITS = { speed: [0, 100], ms: [0, 3000], deg: [-180, 180], angle: [0, 180] }
function validate(c) {
  if (typeof c !== 'object' || !c) return '不是一个 JSON 对象'
  const inRange = (k) => typeof c[k] === 'number' && c[k] >= LIMITS[k][0] && c[k] <= LIMITS[k][1]
  switch (c.cmd) {
    case 'move':
      if (!['forward', 'back'].includes(c.dir)) return 'dir 只能是 forward 或 back'
      if (!inRange('speed')) return 'speed 必须在 0–100 之间'
      if (!inRange('ms')) return 'ms 必须在 0–3000 之间(单条指令最多动 3 秒)'
      return null
    case 'turn': return inRange('deg') ? null : 'deg 必须在 −180 到 180 之间'
    case 'stop': return null
    case 'look': return inRange('angle') ? null : 'angle 必须在 0–180 之间'
    default: return `未知指令 "${c.cmd}"`
  }
}
const EXAMPLES = {
  square: '{"cmd":"move","dir":"forward","speed":60,"ms":1200}\n{"cmd":"turn","deg":90}\n{"cmd":"move","dir":"forward","speed":60,"ms":1200}\n{"cmd":"turn","deg":90}\n{"cmd":"move","dir":"forward","speed":60,"ms":1200}\n{"cmd":"turn","deg":90}\n{"cmd":"move","dir":"forward","speed":60,"ms":1200}\n{"cmd":"turn","deg":90}',
  look: '{"cmd":"look","angle":30}\n{"cmd":"look","angle":150}\n{"cmd":"look","angle":90}\n{"cmd":"move","dir":"forward","speed":40,"ms":800}',
  bad: '{"cmd":"move","dir":"forward","speed":300,"ms":1000}\n{"cmd":"fly","height":2}\n{"cmd":"move","dir":"left","speed":50,"ms":500}',
  wall: '{"cmd":"turn","deg":-20}\n{"cmd":"move","dir":"forward","speed":100,"ms":3000}\n{"cmd":"move","dir":"forward","speed":100,"ms":3000}',
}

function Playground() {
  const canvas = useRef(null)
  const car = useRef(createCar())
  const queue = useRef([])
  const [text, setText] = useState(EXAMPLES.square)
  const [log, setLog] = useState(['小脑就绪,等待指令…'])
  const push = (l) => setLog((x) => [...x, l].slice(-40))
  useEffect(() => {
    const el = canvas.current
    const ctx = el.getContext('2d')
    let raf = 0
    let last = performance.now()
    let t = 0
    let visible = true
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
    io.observe(el)
    const dark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const colors = dark
      ? { floor: '#1d1e21', grid: '#2a2c30', obstacle: '#55585f', trail: 'rgba(122,168,212,.5)', beam: 'rgba(157,192,151,.22)', look: 'rgba(232,168,102,.3)', car: '#2a62c9' }
      : { floor: '#f6f2e8', grid: '#e7e0cf', obstacle: '#8b8275', trail: 'rgba(92,136,176,.5)', beam: 'rgba(127,163,120,.25)', look: 'rgba(186,134,81,.3)', car: '#2a62c9' }
    let cur = null
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      if (!visible) return
      t += dt
      const c = car.current
      if (!cur && queue.current.length) {
        cur = { ...queue.current.shift(), start: t, done: 0 }
        if (cur.cmd === 'turn') cur.target = c.a + (cur.deg * Math.PI) / 180
      }
      c.dist = sonar(c.x, c.y, c.a)
      c.look = null
      c.state = 'FORWARD'
      if (cur) {
        const el2 = t - cur.start
        if (cur.cmd === 'move') {
          const sign = cur.dir === 'forward' ? 1 : -1
          // 安全规则:前方 15 cm 内有障碍,小脑拒绝继续前进
          if (sign > 0 && c.dist < 15) {
            push(`{"ok":false,"err":"obstacle","dist":${Math.round(c.dist)}}   ← 小脑自己刹车了`)
            queue.current = []
            cur = null
          } else {
            const v = (25 + cur.speed * 0.55) * sign
            const nx = c.x + Math.cos(c.a) * v * dt
            const ny = c.y + Math.sin(c.a) * v * dt
            if (!collides(nx, ny)) { c.x = nx; c.y = ny }
            c.state = sign > 0 ? 'FORWARD' : 'BACK'
            if (el2 * 1000 >= cur.ms) { push('{"ok":true}'); cur = null }
          }
        } else if (cur.cmd === 'turn') {
          const d = cur.target - c.a
          const s = Math.sign(d) * Math.min(Math.abs(d), 3 * dt)
          c.a += s
          c.state = 'TURN'
          if (Math.abs(d) < 1e-3) { push('{"ok":true}'); cur = null }
        } else if (cur.cmd === 'look') {
          const a = c.a + ((cur.angle - 90) * Math.PI) / 180
          const d = sonar(c.x, c.y, a)
          c.look = { l: d, r: d, until: t + 1 }
          c.state = 'LOOK'
          if (el2 > 0.6) { push(`{"ok":true,"dist":${Math.round(d)}}`); cur = null }
        } else {
          push('{"ok":true}')
          queue.current = []
          cur = null
        }
      }
      const w = el.clientWidth
      if (el.width !== Math.round(w * devicePixelRatio)) {
        el.width = Math.round(w * devicePixelRatio)
        el.height = Math.round((w * ROOM.h / ROOM.w) * devicePixelRatio)
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      // look 指令:只画一个方向的扇区
      if (c.look) {
        const a = c.a + ((cur ? cur.angle - 90 : 0) * Math.PI) / 180
        draw(ctx, { ...c, look: null, a, dist: c.look.l }, el.width / ROOM.w, colors, t)
      } else draw(ctx, c, el.width / ROOM.w, colors, t)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); io.disconnect() }
  }, [])
  function send() {
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
    lines.forEach((l) => {
      let c
      try { c = JSON.parse(l) } catch { push(`> ${l}`); push('{"ok":false,"err":"bad json"}'); return }
      push(`> ${l}`)
      const err = validate(c)
      if (err) push(`{"ok":false,"err":"${err}"}   ← 拒绝执行`)
      else queue.current.push(c)
    })
  }
  return (
    <Demo title="指令协议游乐场" tip="左边是「大脑」发给「小脑」的指令,一行一条 JSON。点发送,小车按顺序执行;不合规的指令会被小脑拒绝。试试几个预设,尤其是「越界指令」和「冲向墙」。">
      <div className="demo-row">
        {[['square', '走个正方形'], ['look', '左右看看再走'], ['bad', '越界指令'], ['wall', '冲向墙']].map(([k, l]) => (
          <button key={k} type="button" className="preset-chip" onClick={() => setText(EXAMPLES[k])}>{l}</button>
        ))}
      </div>
      <div className="demo-grid" style={{ gridTemplateColumns: '1fr 1.2fr' }}>
        <div>
          <textarea className="cmd-input mono" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} aria-label="指令" rows={9} />
          <div className="demo-row" style={{ marginTop: 8 }}>
            <button type="button" className="runner-btn" onClick={send}>发送给小脑 →</button>
            <button type="button" className="runner-btn ghost" onClick={() => { queue.current = [{ cmd: 'stop' }]; push('> {"cmd":"stop"}') }}>急停</button>
            <button type="button" className="runner-btn ghost" onClick={() => { car.current = createCar(); queue.current = [] }}>放回起点</button>
          </div>
        </div>
        <div className="stage" style={{ height: 'auto', boxShadow: 'none', maxHeight: 'none' }}>
          <canvas ref={canvas} style={{ display: 'block', width: '100%' }} aria-label="小车执行指令的俯视图" />
        </div>
      </div>
      <Serial title="小脑的回复(串口)" lines={log} />
    </Demo>
  )
}

function Arch() {
  return (
    <svg viewBox="0 0 680 250" className="svg-fig block" role="img" aria-label="大脑与小脑分工架构">
      <rect x="20" y="20" width="220" height="210" rx="12" fill="var(--sky-bg)" stroke="var(--sky)" />
      <text x="130" y="46" textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--sky)">大脑</text>
      <text x="130" y="66" textAnchor="middle" fontSize="11.5" fill="var(--fg-1)">树莓派 / 电脑 / 手机 / 云端</text>
      {['🎤 听懂人话(语音识别)', '👁 看懂画面(视觉模型)', '🧠 想清楚怎么做(大模型)', '🔧 输出工具调用 → 指令'].map((t, i) => (
        <text key={t} x="40" y={98 + i * 30} fontSize="12.5" fill="var(--fg-0)">{t}</text>
      ))}
      <rect x="440" y="20" width="220" height="210" rx="12" fill="var(--amber-bg)" stroke="var(--amber)" />
      <text x="550" y="46" textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--amber)">小脑</text>
      <text x="550" y="66" textAnchor="middle" fontSize="11.5" fill="var(--fg-1)">ESP32</text>
      {['⚡ 毫秒级控制电机、舵机', '📏 不停读传感器', '🛡 校验指令、限速限时', '🛑 有障碍立刻自己刹车'].map((t, i) => (
        <text key={t} x="460" y={98 + i * 30} fontSize="12.5" fill="var(--fg-0)">{t}</text>
      ))}
      <path d="M244 105 H436" stroke="var(--fg-1)" strokeWidth="2.5" markerEnd="url(#arr)" />
      <path d="M436 165 H244" stroke="var(--fg-1)" strokeWidth="2.5" markerEnd="url(#arr)" />
      <text x="340" y="96" textAnchor="middle" fontSize="12" fill="var(--fg-0)">指令(JSON)</text>
      <text x="340" y="122" textAnchor="middle" fontSize="11" fill="var(--fg-2)">{'{"cmd":"move", ...}'}</text>
      <text x="340" y="156" textAnchor="middle" fontSize="12" fill="var(--fg-0)">状态 / 传感器读数</text>
      <text x="340" y="184" textAnchor="middle" fontSize="11" fill="var(--fg-2)">串口 / Wi-Fi / BLE</text>
      <text x="130" y="220" textAnchor="middle" fontSize="11" fill="var(--fg-2)">慢,但聪明:一秒想几次</text>
      <text x="550" y="220" textAnchor="middle" fontSize="11" fill="var(--fg-2)">快,但简单:一秒反应上千次</text>
      <defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--fg-1)" /></marker></defs>
    </svg>
  )
}

export default function Brain() {
  return (
    <>
      <Section title="大脑和小脑:具身 AI 的基本分工">
        <P>
          你的最终目标是一个<strong>具身 AI</strong> 小机器人:能听懂「去看看桌子底下有什么」,然后自己动起来。
          大模型很聪明,但它<strong>慢</strong>(一次思考零点几秒到几秒)、<strong>偶尔会胡说</strong>、而且跑不进 ESP32。
          电机和传感器则需要<strong>毫秒级</strong>、<strong>绝对可靠</strong>的控制。所以几乎所有机器人都采用同一种分工:
        </P>
        <Arch />
        <Analogy>
          就像人:大脑决定「去拿桌上那杯水」,但手臂每一块肌肉怎么发力、碰到烫的东西为什么会<strong>不经思考地缩回来</strong>,是小脑和脊髓的反射在管。
          你永远不会让大脑去逐毫秒控制每根肌肉纤维——机器人也一样。
        </Analogy>
        <Table
          heads={['', '大脑', '小脑(ESP32)']}
          rows={[
            ['负责', '理解、规划、对话、识别物体', '执行动作、读传感器、安全兜底'],
            ['反应速度', '0.3 – 3 秒', '1 – 10 毫秒'],
            ['出错时', '可能误解、胡编', '必须拒绝不合理的指令'],
            ['可选的硬件', '树莓派 5、旧手机、电脑、云端 API', 'ESP32、ESP32-S3'],
          ]}
        />
      </Section>

      <Section title="设计一套指令协议">
        <P>
          大脑和小脑之间要约定一种「语言」。最简单可靠的做法:<strong>一行一条 JSON</strong>,通过串口(树莓派直连)或 Wi-Fi(WebSocket / MQTT)发送。
          小脑执行完回一行结果。协议设计有几条原则,它们决定了你的机器人会不会「失控」:
        </P>
        <ul className="plain">
          <li><strong>每条动作都有时长或目标。</strong>「前进 800 毫秒」,而不是「开始前进」。万一大脑卡住、断线,小车也会自己停下来。</li>
          <li><strong>参数都有上下限。</strong>速度 0–100、单次最多 3 秒。超出范围直接拒绝,不要「尽量执行」。</li>
          <li><strong>小脑保留否决权。</strong>前方有障碍、电量过低、倾倒,小脑自己刹车,并把原因报告给大脑。</li>
          <li><strong>急停永远有效。</strong><C>{'{"cmd":"stop"}'}</C> 清空所有待执行的指令,优先级最高。</li>
        </ul>
        <Playground />
        <Code title="小脑这边:解析一行 JSON 指令(用 ArduinoJson 库)" code={`#include <ArduinoJson.h>

void handleLine(const String& line) {
  JsonDocument cmd;
  if (deserializeJson(cmd, line)) { reply(false, "bad json"); return; }

  const char* c = cmd["cmd"] | "";
  if (strcmp(c, "move") == 0) {
    int speed = cmd["speed"] | -1, ms = cmd["ms"] | -1;
    if (speed < 0 || speed > 100 || ms < 0 || ms > 3000) { reply(false, "out of range"); return; }
    startMove(cmd["dir"] == "forward" ? speed : -speed, ms);   // 非阻塞:交给状态机去执行
  } else if (strcmp(c, "stop") == 0) {
    stopAll();                                                // 急停:清空队列
  } else {
    reply(false, "unknown cmd");
  }
}

void loop() {
  if (Serial2.available()) handleLine(Serial2.readStringUntil('\\n'));
  if (state == MOVING && distanceCm < 15) { stopAll(); reply(false, "obstacle"); }  // 小脑的否决权
  updateStateMachine();
}`} lines={[9, 20]} />
      </Section>

      <Section title="让大模型来开车:工具调用">
        <P>
          现在的大模型(Claude、GPT、通义、DeepSeek 等)都支持<strong>工具调用</strong>(Tool Use / Function Calling):你用 JSON 描述有哪些「工具」可以用、
          每个参数是什么,模型在需要时就会输出一个结构化的调用,而不是一段话。大脑这边的程序只需要把这个调用<strong>原样转成上面的指令</strong>发给 ESP32。
        </P>
        <Code title="告诉大模型:你有一个「移动」工具" code={`{
  "name": "move",
  "description": "让小车前进或后退一段时间。单次最多 3000 毫秒。",
  "input_schema": {
    "type": "object",
    "properties": {
      "dir":   { "type": "string", "enum": ["forward", "back"] },
      "speed": { "type": "integer", "minimum": 0, "maximum": 100 },
      "ms":    { "type": "integer", "minimum": 0, "maximum": 3000 }
    },
    "required": ["dir", "speed", "ms"]
  }
}`} />
        <Table
          heads={['步骤', '发生了什么']}
          rows={[
            ['① 你说', '「往前走一点,然后看看左边有没有东西」'],
            ['② 大模型返回工具调用', 'move(forward, 50, 800),然后 look(angle=30)'],
            ['③ 大脑程序转发', '两行 JSON 通过串口发给 ESP32'],
            ['④ 小脑执行并回报', '{"ok":true},{"ok":true,"dist":42}'],
            ['⑤ 大脑把结果交回模型', '模型说:「左边 42 厘米处有个障碍物,要绕过去吗?」'],
          ]}
        />
        <Note kind="trap" title="不要让大模型直接控制 PWM">
          很多人第一反应是让模型输出「左轮 PWM 180、右轮 PWM 175」。模型一秒只能想几次,电机却需要每秒调整上百次;模型还可能输出离谱的值。
          给它的工具要是<strong>高层的、有边界的动作</strong>(走多远、转多少度、看哪边),细节交给小脑。
        </Note>
        <Note kind="info" title="下一步可以玩什么">
          <strong>ESP32-S3 + 麦克风 + 喇叭</strong>:跑通开源的「小智 AI」(xiaozhi-esp32),它已经把语音唤醒、接大模型、工具调用(MCP)做好了,
          你可以把这一课的 move / turn / look 注册成它的工具。<strong>树莓派 + 摄像头</strong>:让视觉模型看图,再用工具调用驱动小车,就是一个最小的具身 AI 闭环。
          更进一步可以看 Hugging Face 的 LeRobot 和 SO-101 机械臂,学习「模仿学习」。
        </Note>
        <Quiz
          question={'大脑发来 {"cmd":"move","dir":"forward","speed":80,"ms":3000},执行到一半前方 10 cm 出现了障碍。小脑应该怎么做?'}
          options={[
            { text: '继续执行,这是大脑的命令' },
            { text: '立刻停下,并回报 {"ok":false,"err":"obstacle"},等大脑重新决定', correct: true },
            { text: '自己想办法绕过去' },
            { text: '停下,什么也不说' },
          ]}
          explain="安全相关的反射必须在小脑里完成——等大脑反应过来可能已经撞上了。但小脑只负责「停」和「报告」,怎么绕开是大脑的事:它有更多信息(摄像头、任务目标)来做决定。这就是分层控制的核心。"
        />
      </Section>
    </>
  )
}
