import { useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, Chips, Slider } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Code from '../components/Code.jsx'

// 电机启动时的电压跌落:同一路电源 vs 分开供电 + 大电容
function Brownout() {
  const [setup, setSetup] = useState('shared')
  const [cap, setCap] = useState(false)
  const W = 560, X0 = 60
  const v = (t) => {
    // t: 0..1;电机在 0.3 启动
    if (t < 0.3) return 3.3
    const k = t - 0.3
    if (setup === 'split') return 3.3 - 0.05 * Math.exp(-k * 40) * Math.sin(k * 120)
    const dip = cap ? 0.55 : 1.15
    return 3.3 - dip * Math.exp(-k * (cap ? 26 : 9)) - (cap ? 0.05 : 0.15) * (1 - Math.exp(-k * 20))
  }
  const pts = Array.from({ length: 201 }, (_, i) => { const t = i / 200; return [X0 + t * W, v(t)] })
  const minV = Math.min(...pts.map((p) => p[1]))
  const reset = minV < 2.6
  const y = (val) => 190 - ((val - 1.8) / 1.7) * 160
  return (
    <Demo title="电机一启动,ESP32 就重启?" tip="看看三种接法下,电机启动瞬间 ESP32 的 3.3 V 电源会跌多少。跌破约 2.6 V,芯片的掉电检测(Brownout)就会强制重启。">
      <div className="demo-row">
        <Chips value={setup} onChange={setSetup} label="供电方式" options={[{ value: 'shared', label: '电机和 ESP32 共用 USB / 同一路电源' }, { value: 'split', label: '电机用电池,ESP32 单独稳压,共地' }]} />
        {setup === 'shared' && <button type="button" className={`preset-chip${cap ? ' on' : ''}`} onClick={() => setCap(!cap)}>{cap ? '已加 470 µF 大电容' : '加一颗大电容'}</button>}
      </div>
      <svg viewBox="0 0 640 220" className="svg-fig" style={{ marginTop: 10 }} role="img" aria-label={`最低电压 ${minV.toFixed(2)} 伏,${reset ? '会重启' : '不会重启'}`}>
        <rect x={X0} y={y(2.6)} width={W} height={y(1.8) - y(2.6)} fill="var(--terracotta-bg)" />
        <text x={X0 + W - 6} y={y(2.6) + 16} textAnchor="end" fontSize="11" fill="var(--terracotta)">低于约 2.6 V → Brownout 复位</text>
        <line x1={X0 + 0.3 * W} y1="20" x2={X0 + 0.3 * W} y2="195" stroke="var(--fg-2)" strokeDasharray="4 4" />
        <text x={X0 + 0.3 * W + 6} y="30" fontSize="11" fill="var(--fg-2)">电机启动</text>
        <polyline points={pts.map(([px, val]) => `${px},${y(val)}`).join(' ')} fill="none" stroke={reset ? 'var(--terracotta)' : 'var(--sage)'} strokeWidth="2.5" />
        {[3.3, 2.6, 2.0].map((val) => <text key={val} x={X0 - 6} y={y(val) + 4} textAnchor="end" fontSize="11" fill="var(--fg-2)">{val} V</text>)}
      </svg>
      <div className="readout">
        <div><div className="r-label">最低电压</div><div className={`r-value ${reset ? 'bad' : 'ok'}`}>{minV.toFixed(2)} V</div></div>
        <div><div className="r-label">串口里会看到</div><div className={`r-value ${reset ? 'bad' : 'ok'}`} style={{ fontSize: 13, fontFamily: 'ui-monospace, Menlo, monospace', lineHeight: 1.6 }}>{reset ? 'Brownout detector was triggered → 重启' : '一切正常'}</div></div>
      </div>
    </Demo>
  )
}

// 续航计算器
function Battery() {
  const [mah, setMah] = useState(2000)
  const [awake, setAwake] = useState(3)
  const [every, setEvery] = useState(300)
  const [board, setBoard] = useState('devkit')
  const activeMa = 120
  const sleepUa = board === 'devkit' ? 8000 : board === 'bare' ? 15 : 60
  const avgMa = (activeMa * awake + (sleepUa / 1000) * (every - awake)) / every
  const hours = (mah * 0.8) / avgMa
  const days = hours / 24
  const alwaysOn = (mah * 0.8) / activeMa
  return (
    <Demo title="电池能撑多久?" tip="一个温湿度节点:每隔一段时间醒来、连 Wi-Fi、发一条数据、再睡。调参数看续航——尤其注意「睡觉时的电流」这一项。">
      <Slider label="电池容量" value={mah} min={500} max={5000} step={100} onChange={setMah} format={(v) => `${v} mAh`} />
      <Slider label="每次醒着多久" value={awake} min={1} max={20} step={1} onChange={setAwake} format={(v) => `${v} 秒`} />
      <Slider label="多久醒一次" value={every} min={10} max={3600} step={10} onChange={setEvery} format={(v) => (v >= 60 ? `${(v / 60).toFixed(v % 60 ? 1 : 0)} 分钟` : `${v} 秒`)} />
      <div className="demo-row">
        <span className="footnote">板子:</span>
        <Chips value={board} onChange={setBoard} label="板子类型" options={[{ value: 'devkit', label: '普通 DevKit(睡眠约 8 mA)' }, { value: 'lowpower', label: '低功耗开发板(约 60 µA)' }, { value: 'bare', label: '裸模组 + 低静态电流稳压(约 15 µA)' }]} />
      </div>
      <div className="readout">
        <div><div className="r-label">平均电流</div><div className="r-value">{avgMa < 1 ? `${(avgMa * 1000).toFixed(0)} µA` : `${avgMa.toFixed(2)} mA`}</div></div>
        <div><div className="r-label">估算续航</div><div className={`r-value ${days > 60 ? 'ok' : days > 7 ? '' : 'bad'}`}>{days >= 1 ? `${days.toFixed(days > 10 ? 0 : 1)} 天` : `${hours.toFixed(1)} 小时`}</div></div>
        <div><div className="r-label">对比:一直开着 Wi-Fi</div><div className="r-value">{alwaysOn.toFixed(0)} 小时</div></div>
      </div>
      <p className="footnote" style={{ marginTop: 8 }}>按醒着平均 120 mA、电池可用 80% 估算。{board === 'devkit' ? '普通开发板上的 USB 转串口芯片和 AMS1117 稳压芯片,即使 ESP32 睡着了也在吃电——这才是续航的真正瓶颈。' : '睡眠电流降下来之后,醒着的那几秒成了主要耗电,所以「少醒、快干完、快睡」最重要。'}</p>
    </Demo>
  )
}

export default function Power() {
  return (
    <>
      <Section title="供电:机器人最常见的「玄学故障」来源">
        <P>
          桌上插着 USB 一切正常,装到小车上一跑就乱重启、Wi-Fi 断线、舵机抽搐——这类问题十有八九是<strong>供电</strong>。
          ESP32 发射 Wi-Fi 时电流瞬间能到 300 – 500 mA,电机和舵机启动的一瞬间更是动辄一两安培。共用一路电源时,大家一起抢电,电压就会突然跌下去。
        </P>
        <Brownout />
        <Table
          heads={['供电方式', '接到哪里', '要注意']}
          rows={[
            ['USB 5 V', 'USB 口', '桌面调试用。电脑 USB 口只能给 500 mA 左右'],
            ['外部 5 V(充电宝、5 V 稳压模块)', '5V 脚 + GND', '经过板载稳压降到 3.3 V,最省心的电池方案'],
            ['单节锂电池 3.7 V(满电 4.2 V)', '经 LDO 稳到 3.3 V 后接 3V3 脚', '电池电压低于约 3.5 V 时 AMS1117 就稳不住了,要用低压差稳压(如 ME6211、HT7333)'],
            ['两节锂电池 7.4 V(2S)', '电机驱动直接用;再经 DC-DC 降到 5 V 给 ESP32', '小车最常见的方案,电机有劲'],
          ]}
        />
        <Note kind="trap" title="不要同时插 USB 和外部电源到 3V3 脚">
          3V3 脚直接连着芯片。往 3V3 脚灌电时再插 USB,两路电源会打架。调试小车时最稳的做法:电池接 5V 脚(或经稳压),
          插 USB 线只为了看串口——大多数开发板 USB 和 5V 脚之间有二极管隔离,可以同时插;但接 3V3 脚的方案就别同时插了。
        </Note>
        <Note kind="safe" title="锂电池安全">
          锂电池短路会发热、鼓包甚至起火。必须用<strong>带保护板</strong>的电池或电池座;充电用专门的充电模块(如 TP4056 带保护版);
          别让小车在没人看着的时候充电;电池鼓包了就别再用。正负极接反可能瞬间烧掉稳压芯片——上电前用万用表量一下极性。
        </Note>
      </Section>

      <Section title="三条供电铁律">
        <ol className="plain">
          <li><strong>电机、舵机单独供电。</strong>它们直接从电池取电,不经过 ESP32 的稳压芯片。</li>
          <li><strong>所有地连在一起(共地)。</strong>电池负极、ESP32 的 GND、电机驱动的 GND 必须相连,否则信号没有共同的参考电位(姊妹课程第 9 课)。</li>
          <li><strong>电源旁边放一颗大电容。</strong>在电机驱动的电源输入端和 ESP32 的 5V / 3V3 附近各放一颗几百微法的电解电容,它像蓄水池一样扛住瞬间的大电流。</li>
        </ol>
        <Analogy>
          共用电源就像<strong>全家共用一根细水管</strong>:平时洗脸没问题,有人一冲马桶(电机启动),淋浴的人(ESP32)水压骤降。
          分开供电是给马桶单独接一根粗管子;大电容则是在淋浴头旁边加一个小水箱。
        </Analogy>
      </Section>

      <Section title="深度睡眠:让电池撑几个月">
        <P>
          ESP32 醒着、开着 Wi-Fi 时大约吃 100 多毫安,一节 2000 mAh 的电池一天就耗光。但大多数传感器节点并不需要一直醒着:
          每 5 分钟醒来测一次温度、发出去,其余时间进入<strong>深度睡眠</strong>——芯片本身只要约 10 µA。
        </P>
        <Battery />
        <Code title="每 5 分钟醒一次" code={`#define SLEEP_SECONDS 300

void setup() {
  Serial.begin(115200);
  float t = readTemperature();          // 醒来:干活
  sendToServer(t);                      // 连 Wi-Fi、发数据
  esp_sleep_enable_timer_wakeup(SLEEP_SECONDS * 1000000ULL);  // 单位是微秒
  esp_deep_sleep_start();               // 睡觉。醒来时从 setup() 重新开始
}

void loop() {}                          // 永远执行不到这里`} lines={[6, 7]} />
        <Table
          heads={['模式', 'ESP32 芯片电流(约)', '保留什么', '怎么醒']}
          rows={[
            ['正常运行 + Wi-Fi', '100 – 240 mA', '全部', '—'],
            ['Modem 睡眠(Wi-Fi 间歇关闭)', '约 20 mA', '全部,Wi-Fi 保持连接', '自动'],
            ['轻度睡眠', '约 0.8 mA', '内存和程序状态', '定时器、引脚、触摸'],
            ['深度睡眠', '约 10 µA', '只有 RTC 内存(8 KB)', '定时器、指定引脚、触摸;醒来相当于重启'],
          ]}
        />
        <Note kind="trap" title="开发板睡着了,电流还是好几毫安">
          你按教程写了深度睡眠,用万用表一量还有 5 – 10 mA——不是代码错了,是开发板上的电源灯、USB 转串口芯片、AMS1117 稳压芯片自己在耗电,
          芯片睡了它们没睡。真正做电池产品,要选低功耗设计的开发板,或者自己画板子(用低静态电流的稳压芯片、去掉电源灯)。
        </Note>
        <Quiz
          question={'小车一启动电机,ESP32 就重启,串口打印「Brownout detector was triggered」。最根本的解决办法是?'}
          options={[
            { text: '在代码里关闭 Brownout 检测' },
            { text: '电机改用电池单独供电,与 ESP32 共地,并在电源处加大电容', correct: true },
            { text: '把 Wi-Fi 关掉' },
            { text: '换一个更快的 ESP32' },
          ]}
          explain="Brownout 是芯片在电压过低时的自我保护。关掉检测只会让它在电压不足时乱跑、甚至写坏 Flash,是掩耳盗铃。根本原因是电机抢电,解决办法是分开供电、共地、加电容。"
        />
      </Section>
    </>
  )
}
