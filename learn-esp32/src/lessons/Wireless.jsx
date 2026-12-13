import { useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, Chips } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Code from '../components/Code.jsx'

const QS = [
  { id: 'who', q: '谁在和 ESP32 通信?', opts: [['phone', '手机'], ['esp', '另一块 ESP32'], ['server', '电脑 / 服务器 / 智能家居'], ['many', '很多设备']] },
  { id: 'router', q: '使用的地方有路由器吗?', opts: [['yes', '有'], ['no', '没有 / 户外']] },
  { id: 'latency', q: '对延迟要求高吗(比如遥控小车)?', opts: [['high', '很高,要跟手'], ['low', '一般,几百毫秒无所谓']] },
  { id: 'battery', q: '设备用电池、要省电吗?', opts: [['yes', '要很省电'], ['no', '插电 / 大电池']] },
]
function recommend(a) {
  if (a.who === 'esp') return ['ESP-NOW', '两块 ESP32 之间直接对话,不需要路由器、不需要配对,延迟几毫秒,一包最多 250 字节。遥控手柄 → 小车、传感器节点 → 主控板,都是它的主场。']
  if (a.who === 'phone' && a.battery === 'yes') return ['BLE(低功耗蓝牙)', '手机直连、功耗低、不需要路由器。手机上用「nRF Connect」这类 App 就能调试,也可以写一个小程序 / Web Bluetooth 页面来控制。']
  if (a.who === 'phone' && a.router === 'no') return [a.latency === 'high' ? 'Wi-Fi AP + WebSocket' : 'Wi-Fi AP + 网页', 'ESP32 自己开热点,手机连上它打开网页。不需要装任何 App。遥控类应用用 WebSocket 保持长连接,手感接近实时。']
  if (a.who === 'phone') return [a.latency === 'high' ? 'Wi-Fi STA + WebSocket' : 'Wi-Fi STA + 网页', '连家里的路由器,手机在同一个 Wi-Fi 下访问它的 IP。想在外面也能控制,就需要 MQTT + 云服务器。']
  if (a.who === 'server' || a.who === 'many') return ['Wi-Fi + MQTT', '设备只和一个「消息中转站」(MQTT 服务器)打交道:发布传感器数据、订阅控制指令。Home Assistant、各种物联网平台都用它,一个服务器能管成百上千个设备。' + (a.battery === 'yes' ? '电池设备配合深度睡眠:醒来、连网、发一条消息、继续睡。' : '')]
  return ['Wi-Fi', '']
}

function Chooser() {
  const [a, setA] = useState({ who: 'phone', router: 'yes', latency: 'high', battery: 'no' })
  const [name, why] = recommend(a)
  return (
    <Demo title="无线方案选择器" tip="回答四个问题,看推荐的通信方式。多换几种组合,感受一下每种方案的适用场景。">
      {QS.map((q) => (
        <div key={q.id} style={{ marginTop: 12 }}>
          <div className="footnote" style={{ marginBottom: 6 }}>{q.q}</div>
          <Chips value={a[q.id]} onChange={(v) => setA((x) => ({ ...x, [q.id]: v }))} label={q.q} options={q.opts.map(([value, label]) => ({ value, label }))} />
        </div>
      ))}
      <div className="info-panel" style={{ marginTop: 16, minHeight: 0 }} aria-live="polite">
        <span className="pill pill-sage">推荐</span>
        <h4 key={name} className="fade-in">{name}</h4>
        <p>{why}</p>
      </div>
    </Demo>
  )
}

export default function Wireless() {
  return (
    <>
      <Section title="不止 Wi-Fi 一种无线">
        <P>
          上一课用了 Wi-Fi + 网页。但 ESP32 的天线还能说好几种「方言」,每种都有自己最擅长的场景。做一个小机器人时,你很可能会同时用到两三种:
          手机用网页遥控它、它用 ESP-NOW 接收手柄的指令、再用 MQTT 把电量报告给家里的服务器。
        </P>
        <Table
          heads={['方式', '需要路由器', '延迟', '功耗', '最擅长']}
          rows={[
            ['Wi-Fi + HTTP 网页', 'STA 要,AP 不要', '几十 – 几百 ms', '高', '手机打开网页控制、配置页面'],
            ['Wi-Fi + WebSocket', '同上', '几 – 几十 ms', '高', '实时遥控、数据曲线'],
            ['Wi-Fi + MQTT', '要(还要一个 MQTT 服务器)', '几十 ms', '高', '多设备、智能家居、远程控制'],
            ['BLE 低功耗蓝牙', '不要', '几十 ms', '低', '手机直连、电池设备、可穿戴'],
            ['ESP-NOW', '不要', '几 ms', '中', 'ESP32 和 ESP32 之间直连'],
          ]}
        />
        <Chooser />
      </Section>

      <Section title="ESP-NOW:两块 ESP32 的对讲机">
        <P>
          ESP-NOW 是乐鑫自家的协议:不连路由器、不握手,知道对方的 <strong>MAC 地址</strong>(每块板子独一无二的网卡号)就能直接发数据。
          它特别适合自己做遥控器:一块 ESP32 接摇杆当手柄,另一块装在小车上,延迟低到感觉不出来,空旷处能传一两百米。
        </P>
        <Code title="发送端(手柄)的核心几行" code={`#include <WiFi.h>
#include <esp_now.h>

uint8_t carMac[] = {0x24, 0x6F, 0x28, 0xAA, 0xBB, 0xCC};  // 小车那块板子的 MAC
struct Cmd { int8_t speed; int8_t turn; } cmd;

void setup() {
  WiFi.mode(WIFI_STA);
  esp_now_init();
  esp_now_peer_info_t peer = {};
  memcpy(peer.peer_addr, carMac, 6);
  esp_now_add_peer(&peer);
}

void loop() {
  cmd.speed = map(analogRead(34), 0, 4095, -100, 100);   // 摇杆 → 速度
  cmd.turn  = map(analogRead(35), 0, 4095, -100, 100);
  esp_now_send(carMac, (uint8_t*)&cmd, sizeof(cmd));
  delay(20);                                             // 每秒 50 次
}`} lines={[17]} />
        <Analogy>
          Wi-Fi 像<strong>打电话</strong>:先拨号、等对方接、建立通话,适合长时间交谈。ESP-NOW 像<strong>对讲机</strong>:按下就说,对方在频道上就能听到,
          没有建立连接的过程,所以特别快。
        </Analogy>
        <Note kind="info" title="怎么拿到 MAC 地址">
          在接收端跑一行 <C>Serial.println(WiFi.macAddress());</C>,把打印出来的 6 组十六进制数抄进发送端的代码就行。
        </Note>
      </Section>

      <Section title="MQTT:让设备接入「消息中心」">
        <P>
          当设备多起来——客厅一个温湿度计、卧室一个小夜灯、桌上一个小机器人——让手机挨个连它们的 IP 就不现实了。
          <strong>MQTT</strong> 的思路是:所有设备都连到同一个<strong>消息服务器</strong>(叫 Broker),按「话题」收发消息。
          小车发布 <C>car/battery</C> 的电量,订阅 <C>car/cmd</C> 的指令;谁想控制它,往 <C>car/cmd</C> 发一条消息即可,不需要知道它在哪。
        </P>
        <Table
          heads={['概念', '比喻', '例子']}
          rows={[
            ['Broker(服务器)', '邮局', '树莓派上装一个 Mosquitto,或用 Home Assistant 自带的'],
            ['Topic(话题)', '信箱的名字', 'home/livingroom/temp、car/cmd'],
            ['Publish(发布)', '往信箱里投信', '温湿度计每分钟发布一次温度'],
            ['Subscribe(订阅)', '订阅某个信箱', '手机 App 订阅温度,小车订阅指令'],
          ]}
        />
        <Note kind="trap" title="经典蓝牙 ≠ BLE,而且很多新芯片没有经典蓝牙">
          经典款 ESP32 同时支持经典蓝牙(可以做蓝牙音箱、模拟串口)和 BLE;但 ESP32-S3、C3、C6 <strong>只有 BLE</strong>。
          照着「ESP32 蓝牙串口」教程在 S3 上写 <C>BluetoothSerial</C> 会直接编译失败。另外,iPhone 不支持经典蓝牙串口,只能用 BLE。
        </Note>
        <Note kind="warn" title="Wi-Fi 和蓝牙同时开会互相挤">
          它们共用同一根天线、同一个射频,ESP32 只能分时轮流工作。两个同时用可以,但都会变慢、更费电、内存也吃紧——非必要别同时开。
        </Note>
        <Quiz
          question={'你想做一个自制遥控器,控制另一块 ESP32 上的小车,户外使用、要求操控跟手。最合适的方式是?'}
          options={[
            { text: 'Wi-Fi STA 模式连路由器' },
            { text: 'ESP-NOW', correct: true },
            { text: 'MQTT' },
            { text: '经典蓝牙' },
          ]}
          explain="两块 ESP32 之间、户外没有路由器、要低延迟——这正是 ESP-NOW 的设计目标:无需连接、几毫秒延迟、传输距离也不错。STA 和 MQTT 都依赖路由器;蓝牙也能做,但配对和延迟都不如 ESP-NOW 省心。"
        />
      </Section>
    </>
  )
}
