import { useEffect, useRef, useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, Chips } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Code, { Serial } from '../components/Code.jsx'

const PHASES = ['编译', '连接', '写入 Flash', '复位运行']
const OK_LOG = [
  [0, 'Sketch uses 268437 bytes (20%) of program storage space. Maximum is 1310720 bytes.'],
  [1, 'esptool.py v4.6'],
  [1, 'Serial port /dev/cu.usbserial-0001'],
  [1, 'Connecting....'],
  [1, 'Chip is ESP32-D0WD-V3 (revision v3.1)'],
  [1, 'Features: WiFi, BT, Dual Core, 240MHz'],
  [1, 'Crystal is 40MHz'],
  [1, 'Uploading stub... Running stub... Stub running...'],
  [1, 'Changing baud rate to 921600'],
  [2, 'Compressed 268544 bytes to 150215...'],
  [2, 'Writing at 0x00010000... (10 %)'],
  [2, 'Writing at 0x0002a3b4... (40 %)'],
  [2, 'Writing at 0x0003f1c2... (70 %)'],
  [2, 'Writing at 0x00052a10... (100 %)'],
  [2, 'Wrote 268544 bytes (150215 compressed) at 0x00010000 in 2.4 seconds'],
  [2, 'Hash of data verified.'],
  [3, 'Leaving...'],
  [3, 'Hard resetting via RTS pin...'],
]

function Flasher() {
  const [auto, setAuto] = useState(true)
  const [log, setLog] = useState([])
  const [phase, setPhase] = useState(-1)
  const [state, setState] = useState('idle') // idle | running | waiting | done | fail
  const [serial, setSerial] = useState([])
  const boot = useRef(false)
  const timers = useRef([])
  const [holding, setHolding] = useState(false)
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = [] }
  useEffect(() => clear, [])
  const at = (ms, fn) => timers.current.push(setTimeout(fn, ms))

  function upload() {
    clear()
    setLog([])
    setSerial([])
    setState('running')
    let t = 0
    const push = (ph, line, gap = 160) => { t += gap; at(t, () => { setPhase(ph); setLog((l) => [...l, line]) }) }
    push(0, 'Compiling sketch...', 50)
    push(0, OK_LOG[0][1], 900)
    OK_LOG.slice(1, 3).forEach(([ph, l]) => push(ph, l))
    if (auto) {
      OK_LOG.slice(3).forEach(([ph, l]) => push(ph, l, l.startsWith('Writing') ? 420 : 200))
      t += 300
      at(t, finish)
      return
    }
    // 自动下载电路失效:一直 Connecting,除非用户按住 BOOT
    t += 200
    at(t, () => { setPhase(1); setState('waiting'); setLog((l) => [...l, 'Connecting...']) })
    let tries = 0
    const tick = () => {
      if (boot.current) {
        setLog((l) => [...l, '(检测到下载模式)', ...OK_LOG.slice(4).map((x) => x[1])])
        setState('running')
        setPhase(2)
        at(1400, finish)
        return
      }
      tries++
      setLog((l) => {
        const next = [...l]
        next[next.length - 1] = next[next.length - 1] + (tries % 6 === 0 ? '_____' : '.')
        return next
      })
      if (tries > 48) {
        setLog((l) => [...l, '', 'A fatal error occurred: Failed to connect to ESP32: Wrong boot mode detected (0x13)!', 'The chip needs to be in download mode.'])
        setState('fail')
        return
      }
      at(160, tick)
    }
    at(t + 200, tick)
  }
  function finish() {
    setPhase(3)
    setState('done')
    const boot1 = ['ets Jun  8 2016 00:22:57', '', 'rst:0x1 (POWERON_RESET),boot:0x13 (SPI_FAST_FLASH_BOOT)', '...', 'Hello, ESP32!']
    boot1.forEach((l, i) => at(200 + i * 120, () => setSerial((s) => [...s, l])))
    ;[1, 2, 3].forEach((n) => at(900 + n * 1000, () => setSerial((s) => [...s, `运行了 ${n} 秒`])))
  }
  const hold = (v) => () => { boot.current = v; setHolding(v) }

  return (
    <Demo title="烧录模拟器" tip="点「上传」看一次正常的烧录。再把「自动下载」关掉,模拟那种怎么都连不上的板子——这时你得在 Connecting 出现时按住 BOOT。">
      <div className="demo-row">
        <button type="button" className="runner-btn" onClick={upload} disabled={state === 'running' || state === 'waiting'}>→ 上传</button>
        <Chips value={auto} onChange={(v) => { setAuto(v); clear(); setState('idle'); setPhase(-1); setLog([]) }} label="自动下载" options={[{ value: true, label: '自动下载正常' }, { value: false, label: '自动下载失效' }]} />
        <button type="button" className={`feed-btn${holding ? ' on' : ''}`} style={{ minHeight: 38, fontSize: 14 }}
          onPointerDown={hold(true)} onPointerUp={hold(false)} onPointerLeave={hold(false)} onPointerCancel={hold(false)} onContextMenu={(e) => e.preventDefault()}>
          {holding ? 'BOOT 按住中…' : '按住 BOOT'}
        </button>
      </div>
      <div className="phase-bar">
        {PHASES.map((p, i) => <span key={p} className={`phase${i === phase ? ' on' : i < phase ? ' done' : ''}${state === 'fail' && i === 1 ? ' fail' : ''}`}>{p}</span>)}
      </div>
      <Serial title="输出窗口 · esptool" lines={log} />
      {state === 'done' && <Serial title="串口监视器 · 115200" lines={serial} />}
      {state === 'waiting' && <div className="coach warn" role="status"><span className="coach-no">!</span><span>卡在 Connecting 了。按住「按住 BOOT」不放,直到开始写入。</span></div>}
      {state === 'fail' && <div className="coach warn" role="status"><span className="coach-no">✕</span><span>超时失败。再点一次上传,这次在出现 Connecting 时按住 BOOT。</span></div>}
    </Demo>
  )
}

export default function Setup() {
  return (
    <>
      <Section title="选一个开发环境">
        <P>
          给 ESP32 写程序有好几条路,它们最终都会把你的代码编译成一个二进制<strong>固件</strong>,再烧进模组里的 Flash。区别在于你用什么语言、在哪个编辑器里写:
        </P>
        <Table
          heads={['环境', '语言', '优点', '缺点', '建议']}
          rows={[
            ['Arduino IDE 2', 'C++(Arduino 风格)', '安装最简单、教程和库最多', '大项目不好管理', '★ 这门课用它'],
            ['PlatformIO(VS Code 插件)', 'C++', '自动补全、库版本管理、适合大项目', '第一次配置稍复杂', '学完这门课后迁移过去'],
            ['ESP-IDF', 'C', '官方原生框架,功能最全', '门槛高', '做产品时再学'],
            ['MicroPython', 'Python', '不用编译,改完立刻运行,有交互命令行', '速度慢、实时性差、库少', '会 Python 想快速试验时'],
          ]}
        />
        <Note kind="info" title="Arduino IDE 里装 ESP32 支持(三步)">
          ① 安装 Arduino IDE 2;② 打开「开发板管理器」,搜索 <C>esp32</C>,安装 <strong>esp32 by Espressif Systems</strong>(3.x 版本);
          ③ 选择开发板 <C>ESP32 Dev Module</C>,选择端口(macOS 上形如 <C>/dev/cu.usbserial-…</C>,Windows 上是 <C>COM3</C> 这样)。
        </Note>
        <Code title="第一个程序:串口打印" code={`void setup() {
  Serial.begin(115200);          // 打开串口,波特率 115200
  Serial.println("Hello, ESP32!");
}

void loop() {
  static int n = 0;
  delay(1000);
  Serial.printf("运行了 %d 秒\\n", ++n);  // ESP32 的 Serial 支持 printf
}`} />
      </Section>

      <Section title="点下「上传」之后发生了什么">
        <P>
          上传按钮背后是四件事:<strong>编译</strong>(把 C++ 变成机器码)、<strong>连接</strong>(让 ESP32 进入下载模式)、
          <strong>写入</strong>(通过串口把固件写进 Flash)、<strong>复位</strong>(重启,开始运行新程序)。负责连接和写入的是一个叫 <C>esptool</C> 的工具。
        </P>
        <Flasher />
        <Analogy>
          ESP32 平时是「上班模式」:一通电就执行 Flash 里的旧程序。要换程序,得先让它进入「装修模式」(下载模式)才肯开门。
          进入装修模式的暗号是:<strong>复位的那一瞬间,GPIO0(BOOT 键)是低电平</strong>。开发板上的 USB 转串口芯片能自动对上这个暗号;对不上的时候,就靠你手动按住 BOOT。
        </Analogy>
        <Table
          heads={['报错 / 现象', '原因', '解决']}
          rows={[
            ['找不到端口', '充电线 / 没装驱动', '换数据线;装 CP210x 或 CH340 驱动'],
            ['Connecting......_____ 然后失败', '没进入下载模式', 'Connecting 出现时按住 BOOT;或在 GPIO0 和 GND 之间检查有没有别的电路'],
            ['Port is busy / Access denied', '串口被串口监视器或别的软件占着', '关掉占用端口的程序再上传'],
            ['上传成功,串口一堆乱码', '串口监视器波特率和程序不一致', '右下角改成和 Serial.begin 一样的数字'],
            ['上传成功但不停重启', '程序崩溃(看串口里的 Guru Meditation Error)或供电不足', '看报错信息;换 USB 口或加外部供电'],
          ]}
        />
        <Note kind="trap" title="外接电路能把 BOOT 搞坏">
          如果你在 GPIO0、2、12 上接了东西(上一课的启动脚),它们可能在上电时把电平拉错,导致板子进不了下载模式,或者干脆启动不了。
          遇到「拔掉外接线就好了」的情况,先怀疑启动脚。
        </Note>
        <Quiz
          question={'手动让 ESP32 进入下载模式,正确的按键顺序是?'}
          options={[
            { text: '按住 EN,按一下 BOOT' },
            { text: '按住 BOOT,按一下 EN(复位),然后松开 BOOT', correct: true },
            { text: '同时按住两个键 5 秒' },
            { text: '只按一下 BOOT' },
          ]}
          explain="芯片只在「复位那一刻」检查 GPIO0 的电平。所以要先把 GPIO0 拉低(按住 BOOT),再复位(按 EN),这时芯片看到 GPIO0 为低,进入下载模式;之后就可以松开 BOOT 了。实际操作中,在 Connecting 出现时按住 BOOT 也能成功,因为 esptool 会自己去触发复位。"
        />
      </Section>
    </>
  )
}
