import { useEffect, useRef, useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, Chips } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Code, { Serial } from '../components/Code.jsx'

// ---------- 一句话的旅程 ----------
const UTTER = {
  time: { said: '现在几点了?', asr: '现在几点了', tool: null, reply: '现在是下午三点二十分。' },
  move: { said: '往前走一点,然后左转', asr: '往前走一点然后左转', tool: ['move(dir="forward", speed=50, ms=800)', 'turn(deg=-90)'], reply: '好的,我往前走一点,然后左转。' },
  look: { said: '你前面有东西吗?', asr: '你前面有东西吗', tool: ['read_distance()  →  42 cm'], reply: '前面 42 厘米处有个障碍物,要我绕过去吗?' },
}
function stages(brain) {
  return [
    { id: 'wake', name: '唤醒词', where: '本地 · ESP32-S3', ms: 300, text: '芯片一直在本地听「你好小智」这类唤醒词(乐鑫的 ESP-SR / WakeNet)。没听到唤醒词之前,声音不会上传。' },
    { id: 'rec', name: '录音', where: '本地 · I²S 麦克风', ms: 1200, text: '麦克风以每秒 16000 次采样,把你说的话变成数字。检测到你停止说话(VAD,语音活动检测)就结束录音。' },
    { id: 'up', name: '上传', where: 'Wi-Fi', ms: 120, text: '音频压缩成 Opus 格式,通过 WebSocket 发给服务器。一秒钟的语音压缩后只有几 KB。' },
    { id: 'asr', name: '语音识别', where: brain === 'cloud' ? '云端' : '树莓派', ms: brain === 'cloud' ? 250 : 900, text: '把声音变成文字(ASR)。' },
    { id: 'llm', name: '大模型思考', where: brain === 'cloud' ? '云端大模型' : '树莓派上的小模型', ms: brain === 'cloud' ? 700 : 2600, text: '理解意思,决定是直接回答,还是调用工具让身体动起来。' },
    { id: 'tts', name: '语音合成', where: brain === 'cloud' ? '云端' : '树莓派', ms: brain === 'cloud' ? 300 : 800, text: '把回答的文字变成声音(TTS),一边生成一边往回发。' },
    { id: 'play', name: '播放 + 执行', where: '本地 · I²S 功放', ms: 1500, text: '功放推动喇叭说话;如果有工具调用,ESP32 同时执行动作(就是第 14 课的指令)。' },
  ]
}
function Journey() {
  const [utt, setUtt] = useState('move')
  const [brain, setBrain] = useState('cloud')
  const [cur, setCur] = useState(-1)
  const [log, setLog] = useState([])
  const timers = useRef([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const S = stages(brain)
  const u = UTTER[utt]
  const total = S.reduce((a, s) => a + s.ms, 0)
  // 说完话之后:上传 + 识别 + 思考 + 合成
  const toFirstSound = S.slice(2, 6).reduce((a, s) => a + s.ms, 0)
  function run() {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setLog([])
    let t = 0
    S.forEach((s, i) => {
      timers.current.push(setTimeout(() => {
        setCur(i)
        if (s.id === 'wake') setLog(['[唤醒] 检测到唤醒词'])
        if (s.id === 'rec') setLog((l) => [...l, `[录音] 🎤 "${u.said}"`])
        if (s.id === 'asr') setLog((l) => [...l, `[识别] ${u.asr}`])
        if (s.id === 'llm') setLog((l) => [...l, ...(u.tool ? u.tool.map((x) => `[工具调用] ${x}`) : ['[大模型] 不需要工具,直接回答'])])
        if (s.id === 'tts') setLog((l) => [...l, `[回答] ${u.reply}`])
        if (s.id === 'play') setLog((l) => [...l, `[播放] 🔊${u.tool && u.tool[0].startsWith('move') ? '   [ESP32] 小车开始动作' : ''}`])
      }, t / 2))
      t += s.ms
    })
    timers.current.push(setTimeout(() => setCur(S.length), t / 2))
  }
  return (
    <Demo title="一句话的旅程" tip="选一句话,点「说出来」,看它从你的嘴到小车的轮子经过了哪些站。动画按真实耗时的一半速度播放。">
      <div className="demo-row">
        <Chips value={utt} onChange={setUtt} label="说什么" options={Object.entries(UTTER).map(([value, x]) => ({ value, label: `「${x.said}」` }))} />
      </div>
      <div className="demo-row">
        <Chips value={brain} onChange={setBrain} label="大脑在哪" options={[{ value: 'cloud', label: '大脑在云端' }, { value: 'pi', label: '大脑在树莓派(本地)' }]} />
        <button type="button" className="runner-btn" onClick={run}>🎤 说出来</button>
      </div>
      <div className="journey">
        {S.map((s, i) => (
          <div key={s.id} className={`jstep${i === cur ? ' on' : i < cur ? ' done' : ''}${s.where.startsWith('本地') ? ' local' : ''}`} style={{ flexGrow: Math.max(1, s.ms / 300) }}>
            <b>{s.name}</b>
            <span>{s.where}</span>
            <span className="mono">{s.ms} ms</span>
          </div>
        ))}
      </div>
      <div className="info-panel" style={{ marginTop: 12, minHeight: 0 }} aria-live="polite">
        {cur >= 0 && cur < S.length ? <p style={{ marginTop: 0 }}><strong>{S[cur].name}:</strong>{S[cur].text}</p> : <p style={{ marginTop: 0 }}>从说完话到听见第一个字,大约 <strong>{(toFirstSound / 1000).toFixed(1)} 秒</strong>;整个过程约 {(total / 1000).toFixed(1)} 秒。{brain === 'pi' ? '本地小模型更私密、不依赖网络,但树莓派算力有限,明显更慢。' : '云端模型又快又聪明,代价是要联网、按调用付费。'}</p>}
      </div>
      <Serial title="设备日志" lines={log} />
    </Demo>
  )
}

// ---------- 采样率 ----------
function Sampling() {
  const [rate, setRate] = useState(16000)
  // 一段「语音」:几个频率的叠加(横轴 5 ms)
  const sig = (t) => 0.55 * Math.sin(2 * Math.PI * 300 * t) + 0.3 * Math.sin(2 * Math.PI * 1200 * t + 1) + 0.18 * Math.sin(2 * Math.PI * 3400 * t + 2)
  const W = 560, X0 = 40, T = 0.005
  const sx = (t) => X0 + (t / T) * W
  const sy = (v) => 90 - v * 70
  const truth = Array.from({ length: 400 }, (_, i) => { const t = (i / 399) * T; return `${i ? 'L' : 'M'}${sx(t).toFixed(1)} ${sy(sig(t)).toFixed(1)}` }).join(' ')
  const n = Math.floor(T * rate)
  const samples = Array.from({ length: n + 1 }, (_, i) => i / rate)
  const stair = samples.map((t, i) => `${i ? 'L' : 'M'}${sx(t).toFixed(1)} ${sy(sig(t)).toFixed(1)} H${sx(Math.min(T, t + 1 / rate)).toFixed(1)}`).join(' ')
  const kbps = (rate * 16) / 8 / 1024
  return (
    <Demo title="把声音变成数字:采样率" tip="灰线是真实的声波(5 毫秒),点是 ESP32 采样的时刻,橙色阶梯是数字化之后的样子。换不同的采样率看看。">
      <svg viewBox="0 0 640 180" className="svg-fig" style={{ marginTop: 10 }} role="img" aria-label={`采样率 ${rate} 赫兹`}>
        <path d={truth} fill="none" stroke="var(--fg-2)" strokeWidth="1.5" />
        <path d={stair} fill="none" stroke="var(--amber)" strokeWidth="2" />
        {n < 120 && samples.map((t) => <circle key={t} cx={sx(t)} cy={sy(sig(t))} r="3" fill="var(--amber)" />)}
        <text x={X0} y="172" fontSize="11" fill="var(--fg-2)">0 ms</text>
        <text x={X0 + W} y="172" textAnchor="end" fontSize="11" fill="var(--fg-2)">5 ms</text>
      </svg>
      <div className="demo-row">
        <Chips value={rate} onChange={setRate} label="采样率" options={[[4000, '4 kHz'], [8000, '8 kHz(电话)'], [16000, '16 kHz(语音识别)'], [44100, '44.1 kHz(CD)']].map(([value, label]) => ({ value, label }))} />
      </div>
      <div className="readout">
        <div><div className="r-label">5 ms 里采样</div><div className="r-value">{n} 次</div></div>
        <div><div className="r-label">原始数据量(16 位)</div><div className="r-value">{kbps.toFixed(0)} KB/s</div></div>
        <div><div className="r-label">听起来</div><div className="r-value" style={{ fontSize: 15, lineHeight: 1.6 }}>{rate < 8000 ? '闷,高音全丢了' : rate < 16000 ? '能听懂,像打电话' : rate < 44100 ? '清晰,识别够用' : '音乐级,但语音用不着'}</div></div>
      </div>
    </Demo>
  )
}

export default function Voice() {
  return (
    <>
      <Section title="为什么换成 ESP32-S3">
        <P>
          第 14 课让大模型通过工具调用开车,但前提是大脑「听得到你说话」。给机器人加上耳朵和嘴巴,最省事的办法是换一块 <strong>ESP32-S3</strong>:
          它和经典 ESP32 写法几乎一样,但多了几样做语音和视觉必需的东西。
        </P>
        <Table
          heads={['', '经典 ESP32', 'ESP32-S3']}
          rows={[
            ['CPU', '双核 240 MHz', '双核 240 MHz,带向量指令(给 AI 运算加速)'],
            ['PSRAM(外扩内存)', '部分模组有', '常见 8 MB:存音频缓冲、摄像头画面、本地模型都靠它'],
            ['USB', '要靠 USB 转串口芯片', '芯片原生 USB,能直接当键盘、U 盘'],
            ['摄像头接口', '有,但资源紧张', '有专门的接口,OV2640 / OV3660 即插即用'],
            ['本地唤醒词', '勉强', '乐鑫 ESP-SR 官方支持'],
            ['蓝牙', '经典蓝牙 + BLE', '只有 BLE'],
          ]}
        />
        <Note kind="trap" title="买 S3 要认准「N16R8」">
          S3 开发板型号里的 N16R8 表示 16 MB Flash + 8 MB PSRAM。做语音助手和摄像头,PSRAM 几乎是必需的;
          便宜的 N8 或无 PSRAM 版本会在加载语音模型或拍照时内存不足。
        </Note>
      </Section>

      <Section title="耳朵和嘴巴:I²S 麦克风与功放">
        <P>
          声音进出芯片用的是 <strong>I²S</strong>:一种专门传音频的数字总线。它不经过 ADC,麦克风模块自己把声音数字化,直接送出一串串数字——抗干扰、音质好。
        </P>
        <Sampling />
        <Table
          heads={['模块', '作用', '引脚(以小智面包板接法为例)']}
          rows={[
            ['INMP441 数字麦克风', '耳朵:把声音变成 I²S 数字信号', 'SCK → GPIO5,WS → GPIO4,SD → GPIO6,L/R → GND'],
            ['MAX98357A I²S 功放', '嘴巴:把数字音频放大推动喇叭', 'BCLK → GPIO15,LRC → GPIO16,DIN → GPIO7'],
            ['4 Ω / 8 Ω 小喇叭(3 W 左右)', '发声', '接功放的 + / −'],
          ]}
        />
        <Note kind="warn" title="引脚以你用的固件 / 板子为准">
          S3 的 I²S 引脚可以任意指定,不同项目、不同开发板的默认接法不一样。照着某个项目做时,严格按那个项目文档里的接线表来。
          另外,喇叭离麦克风太近会产生回声和啸叫,尽量拉开距离。
        </Note>
      </Section>

      <Section title="一句话从嘴到轮子">
        <P>
          ESP32-S3 自己跑不动大模型。它在整个链路里负责「本地能做的部分」:听唤醒词、录音、播放、执行动作;
          中间最费算力的识别、思考、合成交给大脑(云端,或者你的树莓派)。
        </P>
        <Journey />
        <Analogy>
          这像一位<strong>前台接待员</strong>(ESP32-S3)和<strong>后台专家</strong>(大模型):前台一直在听有没有人叫他,听到了就把问题记下来传给后台;
          后台想好答案传回来,前台再说给你听——如果答案是「帮我把门打开」,前台还会顺手去开门。
        </Analogy>
      </Section>

      <Section title="捷径:小智 AI">
        <P>
          上面整条链路,开源项目 <strong>小智 AI(xiaozhi-esp32)</strong>已经做好了:唤醒、录音、Opus 压缩、WebSocket、播放全在固件里,
          服务端可以用官方的,也可以自己部署。它在国内 ESP32 圈子里资料最多,是给机器人加上「语音大脑」最快的路。
        </P>
        <ol className="plain">
          <li><strong>备料:</strong>ESP32-S3-DevKitC(N16R8)、INMP441、MAX98357A、小喇叭、面包板(或直接买现成的小智开发板)。</li>
          <li><strong>接线并烧录:</strong>按项目文档的接线表接好,用官方的烧录工具或 esptool 写入对应板型的固件。</li>
          <li><strong>配网与绑定:</strong>首次启动它会开一个热点让你填 Wi-Fi(第 9 课的 AP 模式),然后按语音提示在控制台用验证码绑定设备。</li>
          <li><strong>接上身体:</strong>小智支持 MCP 协议——在固件里把 <C>move</C>、<C>turn</C>、<C>read_distance</C> 注册成工具,
            大模型就能像第 14 课那样调用它们。也可以让 S3 只管语音,通过串口把指令转给负责电机的另一块 ESP32。</li>
        </ol>
        <Note kind="info" title="摄像头:让它也能「看」">
          ESP32-S3 接一个 OV2640 摄像头模块(很多 S3 开发板自带接口),用 esp32-camera 库拍一张 JPEG,通过 HTTP 发给支持视觉的大模型,
          就能问「你面前是什么」。S3 本地也能跑一些很小的视觉模型(人脸检测、简单分类,用乐鑫的 ESP-DL),但识别万物还是要靠大脑那边。
        </Note>
        <Note kind="safe" title="隐私">
          一个带麦克风和摄像头、连着云端的设备放在家里,要想清楚数据去了哪里。唤醒词在本地检测、不唤醒不上传,是基本的隐私设计;
          对隐私敏感的场景,考虑把大脑放在自己的树莓派或电脑上。
        </Note>
        <Quiz
          question={'在「语音控制小车」这条链路里,下面哪件事最适合留在 ESP32-S3 本地做?'}
          options={[
            { text: '把语音识别成文字' },
            { text: '理解「往前走一点然后左转」是什么意思' },
            { text: '检测唤醒词,以及前方有障碍时立刻刹车', correct: true },
            { text: '生成回答的语音' },
          ]}
          explain="唤醒词检测需要一直在线、低延迟、保护隐私——适合本地;紧急刹车是安全反射,更不能等网络往返。识别、理解、合成都需要大量算力,交给云端或树莓派上的大脑。这和第 14 课的大脑 / 小脑分工是同一个思路。"
        />
      </Section>
    </>
  )
}
