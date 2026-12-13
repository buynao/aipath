import { useEffect, useRef, useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, Chips } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Code, { Serial } from '../components/Code.jsx'

// 手机网页 → 路由器 → ESP32 的一次请求动画
function RemoteLab() {
  const [mode, setMode] = useState('sta')
  const [led, setLed] = useState(false)
  const [bright, setBright] = useState(128)
  const [log, setLog] = useState(['WiFi 连接中....', 'WiFi 已连接,IP 地址: 192.168.1.42', 'HTTP 服务器已启动'])
  const [packet, setPacket] = useState(null) // { id, path, back }
  const timers = useRef([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const ip = mode === 'sta' ? '192.168.1.42' : '192.168.4.1'
  useEffect(() => {
    setLog(mode === 'sta'
      ? ['WiFi 连接中....', 'WiFi 已连接,IP 地址: 192.168.1.42', 'HTTP 服务器已启动']
      : ['开启热点: ESP32-Car  密码: 12345678', '热点 IP 地址: 192.168.4.1', 'HTTP 服务器已启动'])
  }, [mode])
  function send(path, apply) {
    const id = Date.now()
    setPacket({ id, path, back: false })
    timers.current.push(setTimeout(() => {
      apply()
      setLog((l) => [...l, `收到请求 GET ${path}`].slice(-8))
      setPacket({ id, path: '200 OK', back: true })
    }, 900))
    timers.current.push(setTimeout(() => setPacket((p) => (p && p.id === id ? null : p)), 1800))
  }
  const route = mode === 'sta' ? 'M150 140 C 230 60, 290 60, 320 80 C 360 60, 430 60, 500 120' : 'M150 140 C 260 70, 400 70, 500 120'
  return (
    <Demo title="用手机网页遥控 ESP32" tip="点手机上的按钮,看一次 HTTP 请求怎么从手机飞到 ESP32、ESP32 又怎么回话。切换 AP 模式看看没有路由器时的样子。">
      <div className="demo-row">
        <Chips value={mode} onChange={setMode} label="联网模式" options={[{ value: 'sta', label: 'STA:连家里的路由器' }, { value: 'ap', label: 'AP:ESP32 自己开热点' }]} />
      </div>
      <div className="wifi-lab">
        <div className="phone" role="group" aria-label="手机浏览器">
          <div className="phone-bar">http://{ip}/</div>
          <div className="phone-page">
            <h5>ESP32 遥控器</h5>
            <button type="button" className={`phone-btn${led ? ' on' : ''}`} onClick={() => send(led ? '/led?on=0' : '/led?on=1', () => setLed(!led))}>{led ? '关灯' : '开灯'}</button>
            <label className="phone-slider">亮度 {bright}
              <input type="range" min={0} max={255} value={bright} onChange={(e) => setBright(Number(e.target.value))} onPointerUp={(e) => { const v = Number(e.target.value); send(`/bright?v=${v}`, () => {}) }} onKeyUp={(e) => { const v = Number(e.target.value); send(`/bright?v=${v}`, () => {}) }} />
            </label>
          </div>
        </div>
        <svg viewBox="0 0 640 220" className="svg-fig" role="img" aria-label="请求路径">
          {mode === 'sta' && (
            <g>
              <rect x="285" y="70" width="70" height="36" rx="6" fill="#5b5f66" />
              <path d="M300 70 l-8 -18 M340 70 l8 -18" stroke="#5b5f66" strokeWidth="3" />
              <text x="320" y="93" textAnchor="middle" fontSize="11" fill="#fff">路由器</text>
            </g>
          )}
          <path d={route} fill="none" stroke="var(--hairline-strong)" strokeWidth="2" strokeDasharray="6 6" />
          {packet && (
            <g key={packet.id + (packet.back ? 'b' : 'f')}>
              <rect width="120" height="24" rx="12" x="-60" y="-12" fill={packet.back ? 'var(--sage)' : 'var(--amber)'} />
              <text textAnchor="middle" y="4" fontSize="11" fontWeight="700" fill="#1A1410">{packet.back ? '200 OK + 网页' : `GET ${packet.path}`}</text>
              <animateMotion dur="0.85s" fill="freeze" path={route} keyPoints={packet.back ? '1;0' : '0;1'} keyTimes="0;1" calcMode="linear" />
            </g>
          )}
          <text x="150" y="170" textAnchor="middle" fontSize="11" fill="var(--fg-2)">手机</text>
          <rect x="470" y="120" width="120" height="80" rx="8" fill="#1b1c20" />
          <text x="530" y="146" textAnchor="middle" fontSize="12" fontWeight="700" fill="#e8e6df">ESP32</text>
          <text x="530" y="162" textAnchor="middle" fontSize="10" fill="#b8b8b0">{ip}</text>
          <circle cx="530" cy="182" r={led ? 16 : 0} fill="#ffb01f" opacity={0.25 + (bright / 255) * 0.3} />
          <circle cx="530" cy="182" r="8" fill={led ? `color-mix(in srgb, #ffb01f ${30 + Math.round((bright / 255) * 70)}%, #4a3a20)` : '#4a3a20'} />
        </svg>
      </div>
      <Serial lines={log} />
    </Demo>
  )
}

export default function Wifi() {
  return (
    <>
      <Section title="ESP32 的看家本领">
        <P>
          前面学的东西,换一块 Arduino 也能做。ESP32 真正的杀手锏是<strong>内置 Wi-Fi</strong>:不用加任何模块,一块板子就能连上网络、开一个网页、
          让手机直接控制它。这一课做一个最经典的东西:<strong>手机打开一个网址,点按钮,开关 ESP32 上的灯</strong>——下一步把灯换成电机,就是遥控小车。
        </P>
        <Table
          heads={['模式', '是什么', '手机怎么连', '适合']}
          rows={[
            ['STA(站点)', 'ESP32 像手机一样连上你家的路由器', '手机也连同一个 Wi-Fi,浏览器输入 ESP32 的 IP', '在家里用、需要上网(调大模型 API)'],
            ['AP(热点)', 'ESP32 自己开一个 Wi-Fi 热点', '手机连上这个热点,访问 192.168.4.1', '户外、没有路由器、玩具即开即用'],
            ['STA + AP', '两个同时开', '两种都行', '先用热点配网,再连路由器'],
          ]}
        />
        <RemoteLab />
        <Analogy>
          ESP32 开网页服务器,就像在家门口开了一家<strong>只卖一样东西的小卖部</strong>。手机浏览器是顾客,走过去说「我要 /led?on=1」(发 HTTP 请求);
          店员(处理函数)听到后去把灯打开,再递回一张小票(返回的网页)。IP 地址就是小卖部的门牌号。
        </Analogy>
      </Section>

      <Section title="代码:四十行的遥控器">
        <Code title="Wi-Fi 网页开关灯(STA 模式)" code={`#include <WiFi.h>
#include <WebServer.h>

const char* SSID = "你家的WiFi";
const char* PASS = "WiFi密码";
const int PIN_LED = 25;
WebServer server(80);                       // 80 端口:浏览器默认访问的端口

void handleRoot() {                         // 访问 http://IP/ 时返回的网页
  server.send(200, "text/html",
    "<meta name=viewport content='width=device-width'>"
    "<h3>ESP32 遥控器</h3>"
    "<a href='/led?on=1'><button>开灯</button></a> "
    "<a href='/led?on=0'><button>关灯</button></a>");
}

void handleLed() {                          // 访问 /led?on=1 时执行
  bool on = server.arg("on") == "1";
  digitalWrite(PIN_LED, on);
  Serial.printf("收到请求 GET /led?on=%d\\n", on);
  handleRoot();                             // 再把按钮页面发回去
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_LED, OUTPUT);
  WiFi.begin(SSID, PASS);
  while (WiFi.status() != WL_CONNECTED) { delay(300); Serial.print("."); }
  Serial.print("\\nIP 地址: ");
  Serial.println(WiFi.localIP());           // 手机浏览器访问这个地址
  server.on("/", handleRoot);
  server.on("/led", handleLed);
  server.begin();
}

void loop() {
  server.handleClient();                    // 不停地看有没有新请求——不能被 delay 卡住
}`} lines={[17, 18, 36]} />
        <P>想用 AP 模式,只需把 <C>WiFi.begin(...)</C> 和等待连接的那几行换成 <C>WiFi.softAP("ESP32-Car", "12345678");</C>,IP 固定是 <C>192.168.4.1</C>。</P>
        <Note kind="trap" title="ESP32 只支持 2.4 GHz Wi-Fi">
          很多家用路由器同时有 2.4 GHz 和 5 GHz 两个网络,名字可能一样。ESP32(经典款)只能连 2.4 GHz——连不上时,先去路由器后台确认 2.4 GHz 开着,
          或者给它单独起个名字。另外,公司 / 学校那种需要网页登录的 Wi-Fi,ESP32 也连不上。
        </Note>
        <Note kind="warn" title="loop 里别放 delay">
          网页服务器靠 <C>server.handleClient()</C> 不停地检查新请求。你在 loop 里写一个 <C>delay(2000)</C>,手机点按钮就要等两秒才有反应。
          这是第 11 课「非阻塞」要解决的问题。
        </Note>
        <Note kind="info" title="更进一步">
          按钮页面每点一次都要刷新,不够顺滑。进阶做法是 <strong>WebSocket</strong>:手机和 ESP32 之间保持一条长连接,摇杆的位置每秒能发几十次——遥控小车用它手感好得多。
          库可以用 ESPAsyncWebServer 或 WebSockets。
        </Note>
        <Quiz
          question={'ESP32 用 STA 模式连上了家里的 Wi-Fi,串口打印出 IP 地址 192.168.1.42。手机要访问它的网页,需要满足什么条件?'}
          options={[
            { text: '手机必须用 4G 流量' },
            { text: '手机连在同一个路由器的 Wi-Fi 下,浏览器访问 http://192.168.1.42', correct: true },
            { text: '手机必须先连 ESP32 的热点' },
            { text: '手机要安装专门的 App' },
          ]}
          explain="192.168.x.x 是局域网地址,只有在同一个路由器下面的设备才能访问到。用 4G 是访问不到的(那需要内网穿透或云服务器)。只有 AP 模式下才需要连 ESP32 自己的热点。"
        />
      </Section>
    </>
  )
}
