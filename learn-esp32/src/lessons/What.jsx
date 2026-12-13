import { useEffect, useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Stage3D from '../components/Stage3D.jsx'
import { createDevKitScene } from '../three/scenes/devkitScene.js'

const STOPS = [
  { id: 'module', name: 'ESP32-WROOM 模组', layer: '模组', text: '板子上最大的那块银色金属盖下面,就是 ESP32 的全部「大脑」。这个带屏蔽罩的小方块叫模组:芯片厂把芯片、Flash、晶振、天线都做好、测好、通过了无线电认证,你直接焊上就能用。点下方「掀开屏蔽罩」看看里面。', tip: '金属罩是为了挡电磁干扰。罩子上印的型号告诉你它是哪一款:WROOM-32E、WROVER(多了 PSRAM)、S3-WROOM 等。' },
  { id: 'chip', name: 'ESP32 芯片本体', layer: '芯片', text: '5 毫米见方的 QFN 芯片:两个 240 MHz 的 CPU 核心、520 KB 内存、Wi-Fi 和蓝牙射频,还有几十种外设(PWM、ADC、I²C、SPI、串口、触摸……)。它本身不带存程序的 Flash。', tip: '需要先掀开屏蔽罩才看得到。' },
  { id: 'flash', name: 'Flash 存储芯片', layer: '模组', text: '你烧进去的程序就存在这颗 4 MB 的 Flash 里,断电不丢。芯片运行时通过 6 根线高速地从它读取指令——这 6 根线就是引脚图里 GPIO 6–11 的去处,所以它们绝对不能挪作他用。', tip: '需要先掀开屏蔽罩才看得到。' },
  { id: 'antenna', name: 'PCB 天线', layer: '模组', text: '模组那一头弯弯曲曲的金色走线,就是 2.4 GHz 的 Wi-Fi / 蓝牙天线。它是用 PCB 上的铜线直接「画」出来的,不需要额外零件。', tip: '天线下方和周围不能有金属:开发板在这里通常是挖空或伸出板外的。你自己设计外壳时,别用金属壳把它包住。' },
  { id: 'usb', name: 'USB 接口', layer: '开发板', text: '一根线干三件事:供电(5 V)、下载程序、串口通信(打印调试信息)。老板子是 Micro-USB,新板子多为 USB-C。', tip: '买线时认准「数据线」。只能充电的线插上能亮灯,但电脑认不到板子——新手第一大坑。' },
  { id: 'uart', name: 'USB 转串口芯片', layer: '开发板', text: '电脑说 USB,ESP32 的下载口说串口,中间靠它翻译。常见型号 CP2102、CH340、CH9102。它还连着 EN 和 BOOT,能在下载时自动让 ESP32 进入下载模式。', tip: '电脑认不到端口时,多半是缺这颗芯片的驱动(CH340 在 Windows 上最常见)。ESP32-S3 / C3 芯片自带 USB,有的板子就省掉了它。' },
  { id: 'ldo', name: '3.3 V 稳压芯片', layer: '开发板', text: '把 USB 的 5 V 降到 ESP32 要的 3.3 V,和姊妹课程里讲的是同一个 AMS1117。ESP32 发射 Wi-Fi 时电流有几百毫安的尖峰,这颗芯片和旁边的电容要能扛得住。', tip: '排针上的 5V 脚是这颗芯片的输入,3V3 脚是输出——外接 5 V 电源时,从 5V 脚进,不要从 3V3 脚进。' },
  { id: 'en', name: 'EN 键(复位)', layer: '开发板', text: '按一下,ESP32 重启,程序从头运行。有的板子上印的是 RST。', tip: '程序跑飞、想重新看串口开头的打印,按它。' },
  { id: 'boot', name: 'BOOT 键(下载模式)', layer: '开发板', text: '它接在 GPIO0 上。ESP32 复位那一刻,如果 GPIO0 是低电平,就进入「等待下载」模式,否则正常运行程序。所以手动下载的方法是:按住 BOOT,按一下 EN,松开 BOOT。', tip: '大多数时候不用按它——USB 转串口芯片会自动完成这套动作。自动失败时才需要手动。' },
  { id: 'led', name: '电源指示灯', layer: '开发板', text: '3.3 V 正常它就亮。DevKitC 上只有这一颗灯;很多 30 针的「DevKit V1」兼容板还有一颗接在 GPIO2 上的蓝色灯,可以用程序控制。', tip: '灯不亮,先查 USB 线和电源,别急着怀疑程序。' },
  { id: 'pins', name: '排针(38 针)', layer: '开发板', text: '两排各 19 根,把模组上的引脚引出来插面包板。每根旁边的丝印就是它的名字:数字是 GPIO 编号,还有 3V3、5V、GND、EN 等。下一课专门讲这张「引脚地图」。', tip: '38 针的 DevKitC 很宽,插在普通面包板上只剩一侧有空孔可用。可以用两块面包板拼起来,或者买窄版的 30 针板。' },
]

function TourDemo() {
  const [scene, setScene] = useState(null)
  const [cur, setCur] = useState(null)
  const [open, setOpen] = useState(false)
  const idx = STOPS.findIndex((s) => s.id === cur)
  const stop = STOPS[idx]
  useEffect(() => {
    if (!scene) return
    scene.setSpots(STOPS.map((s) => s.id))
    scene.onSelect((id) => setCur((c) => (c === id ? null : id)))
  }, [scene])
  useEffect(() => {
    if (cur === 'chip' || cur === 'flash') setOpen(true)
    scene?.focus(cur)
  }, [scene, cur])
  useEffect(() => { scene?.setReveal(open) }, [scene, open])
  useEffect(() => {
    if (!scene || (cur !== 'en' && cur !== 'boot')) return undefined
    let on = true
    const id = setInterval(() => { scene.press(cur, on ? 1 : 0); on = !on }, 450)
    return () => { clearInterval(id); scene.press(cur, 0) }
  }, [scene, cur])
  const step = (d) => setCur(STOPS[(idx + d + STOPS.length) % STOPS.length].id)
  return (
    <Demo title="拆开一块 ESP32-DevKitC" tip="点编号认识每个零件。点「掀开屏蔽罩」看模组内部——芯片和 Flash 就藏在里面。">
      <Stage3D create={createDevKitScene} onReady={setScene} height={460} label="ESP32 开发板 3D 拆解" hint="点编号查看 · 拖动旋转">
        <div className="stage-hud">
          <button type="button" className="stage-badge" style={{ cursor: 'pointer' }} aria-pressed={open} onClick={() => setOpen(!open)}>{open ? '◉ 屏蔽罩已掀开' : '○ 掀开屏蔽罩'}</button>
        </div>
      </Stage3D>
      <div className="info-panel" style={{ marginTop: 14 }} aria-live="polite">
        {stop ? (
          <div key={stop.id} className="fade-in">
            <span className={`pill ${stop.layer === '芯片' ? 'pill-terracotta' : stop.layer === '模组' ? 'pill-amber' : 'pill-sky'}`}>属于:{stop.layer}</span>
            <h4>{stop.name}</h4>
            <p>{stop.text}</p>
            <p className="footnote" style={{ marginTop: 8 }}>💡 {stop.tip}</p>
          </div>
        ) : (
          <div><h4>三层套娃:芯片 → 模组 → 开发板</h4><p>颜色标签会告诉你每个零件属于哪一层。建议按 1 → 11 的顺序看一遍。</p></div>
        )}
      </div>
      <div className="stepnav">
        <button type="button" className="runner-btn ghost" onClick={() => (cur ? step(-1) : setCur(STOPS[STOPS.length - 1].id))}>← 上一个</button>
        <button type="button" className="runner-btn ghost" disabled={!cur} onClick={() => setCur(null)}>看全景</button>
        <button type="button" className="runner-btn" onClick={() => (cur ? step(1) : setCur(STOPS[0].id))}>{cur ? '下一个 →' : '从 1 号开始 →'}</button>
      </div>
    </Demo>
  )
}

export default function What() {
  return (
    <>
      <Section title="为什么是 ESP32">
        <P>
          想做一个能联网、能被手机控制、能接 AI 的小玩具,控制核心几乎只有一个答案:<strong>ESP32</strong>。
          它是乐鑫(Espressif,一家上海公司)出的单片机,和姊妹课程里的 ATmega328P 是同一类东西,但强了好几个量级,价格却差不多:
        </P>
        <Table
          heads={['', 'Arduino Uno(ATmega328P)', 'ESP32-DevKitC', '树莓派 5']}
          rows={[
            ['是什么', '单片机', '单片机', '一台完整的 Linux 电脑'],
            ['CPU', '1 核 16 MHz', '2 核 240 MHz', '4 核 2.4 GHz'],
            ['内存', '2 KB', '520 KB', '4 ~ 8 GB'],
            ['无线', '没有', 'Wi-Fi + 蓝牙', 'Wi-Fi + 蓝牙'],
            ['上电到运行', '瞬间', '瞬间', '要启动系统,十几秒'],
            ['功耗 / 价格', '低 / 几十元', '低,可深度睡眠 / 二三十元', '高 / 几百元'],
            ['适合', '入门学原理', '控制、传感、联网——机器人的「小脑」', '视觉、跑模型——机器人的「大脑」'],
          ]}
        />
        <Analogy>
          树莓派像一位<strong>大学生</strong>:能思考复杂问题,但起床慢、饭量大。ESP32 像一位<strong>反应极快的运动员</strong>:
          不会写论文,但一声令下立刻出手,而且吃得很少。做机器人两个都要——这门课先把运动员训练好。
        </Analogy>
      </Section>

      <Section title="拆开一块开发板">
        <P>
          你买到的「ESP32」其实是三层套娃:最里面是 <strong>芯片</strong>,芯片加上外围零件封进金属罩成了 <strong>模组</strong>,
          模组再加上 USB、稳压、按键和排针,才是插在面包板上的 <strong>开发板</strong>。
        </P>
        <TourDemo />
        <Note kind="trap" title="ESP32 不止一款,买之前看清楚">
          淘宝搜「ESP32」会出来一大堆,下面是主流的几款。这门课的代码在它们上面基本通用,差别主要在引脚编号和外设数量。
        </Note>
        <Table
          heads={['型号', '特点', '适合']}
          rows={[
            ['ESP32(经典款)', '双核、Wi-Fi + 经典蓝牙 + BLE、资料最多', '入门、这门课的默认板子'],
            ['ESP32-S3', '双核、带 AI 指令加速、原生 USB、支持摄像头、可带 8 MB PSRAM', '语音助手、摄像头、AI 小终端(下一步的主角)'],
            ['ESP32-C3', '单核 RISC-V、便宜、小巧、只有 BLE', '简单的联网小设备'],
            ['ESP32-C6', '单核 RISC-V、Wi-Fi 6、Zigbee / Thread', '智能家居'],
          ]}
        />
        <Note kind="info" title="开发板的名字五花八门">
          同样是经典 ESP32,有乐鑫官方的 DevKitC(38 针)、各种兼容的「ESP32 DevKit V1」(30 针,带一颗 GPIO2 蓝灯)、
          带锂电池接口的、带屏幕的……核心都是同一个模组。换板子时只需要重新对一下引脚图。
        </Note>
        <Quiz
          question={'ESP32 开发板插上电脑,电源灯亮了,但 Arduino IDE 里找不到端口。最先应该检查什么?'}
          options={[
            { text: 'ESP32 芯片是不是坏了' },
            { text: 'USB 线是不是只能充电的线,以及 USB 转串口芯片的驱动装了没有', correct: true },
            { text: '按住 BOOT 键再插' },
            { text: '把 Wi-Fi 关掉' },
          ]}
          explain="电源灯亮说明供电没问题;找不到端口说明电脑没识别到 USB 转串口芯片。九成是线(很多线只有电源线没有数据线),剩下的多是没装 CP210x / CH340 驱动。BOOT 键管的是下载模式,跟端口出不出现没关系。"
        />
      </Section>
    </>
  )
}
