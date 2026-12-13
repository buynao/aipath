import { Link } from 'react-router-dom'
import { LESSONS, PLANNED, MODULES } from '../lessons/index.js'
import { useProgress } from '../lib/progress.js'
import Stage3D from '../components/Stage3D.jsx'
import { createDevKitScene } from '../three/scenes/devkitScene.js'

function Dots({ level }) {
  return (
    <span className="dots">
      {[1, 2, 3].map((i) => <span key={i} className={`dot${i <= level ? ' on' : ''}`} />)}
    </span>
  )
}

function LessonRows({ lessons }) {
  const { isDone } = useProgress()
  return (
    <div className="card" style={{ marginTop: 16 }}>
      <div className="row-list">
        {lessons.map((l) => (
          <Link key={l.id} className="lesson-row" to={`/lesson/${l.id}`}>
            <span className={`lesson-no${isDone(l.id) ? ' is-done' : ''}`}>{isDone(l.id) ? '✓' : String(l.no).padStart(2, '0')}</span>
            <span>
              <h3>{l.title}</h3>
              <div className="lesson-desc">{l.desc}</div>
              <div className="lesson-tags"><span className="pill pill-amber">互动:{l.play}</span></div>
            </span>
            <span className="lesson-meta"><Dots level={l.level} /><span>{l.minutes} 分钟</span></span>
          </Link>
        ))}
      </div>
    </div>
  )
}

export default function Home() {
  const { count, isDone } = useProgress()
  const resume = LESSONS.find((l) => !isDone(l.id)) || LESSONS[0]
  return (
    <>
      <header className="container hero-grid">
        <div>
          <span className="eyebrow">FROM BLINK TO ROBOT</span>
          <h1 style={{ marginTop: 12 }}>动手玩 ESP32</h1>
          <p className="subhead" style={{ marginTop: 16 }}>
            十几块钱、自带 Wi-Fi 和蓝牙、双核 240 MHz——ESP32 是做智能小玩具和机器人「小脑」的首选。
            这门课从点亮一颗灯开始,一路做到<strong>一辆能用手机遥控、会自己躲障碍、还能听 AI 指挥的小车</strong>。
          </p>
          <div className="hero-cta" style={{ display: 'flex', gap: 12, marginTop: 28, flexWrap: 'wrap' }}>
            <Link className="btn btn-primary" to={`/lesson/${resume.id}`}>{count > 0 ? `继续第 ${resume.no} 课` : '开始第 1 课'}</Link>
            <a className="btn btn-glass" href="#curriculum">查看大纲</a>
          </div>
        </div>
        <Stage3D create={createDevKitScene} opts={{ pos: [-34, 46, 58], target: [0, -2, 0], autoRotate: true, tags: false }} height={420} hint="ESP32-DevKitC · 拖动试试" label="可旋转的 ESP32 开发板" tools={false} />
      </header>

      <div className="container">
        <div className="card stats-bar">
          <div><div className="stat-num">{LESSONS.length} 节</div><div className="stat-label">认识 → IO → 总线 → 无线 → 小车 → 雷达、语音、PID</div></div>
          <div><div className="stat-num">每课都能玩</div><div className="stat-label">引脚图、舵机、I²C 总线、手机遥控、避障模拟</div></div>
          <div><div className="stat-num">1 辆小车</div><div className="stat-label">最终产出,并留好接入大模型的指令接口</div></div>
        </div>
      </div>

      <section className="container" style={{ marginTop: 48 }} aria-labelledby="how-to-learn">
        <div className="card card-pad reading-guide">
          <h2 id="how-to-learn">怎么学这门课</h2>
          <p><strong>建议先学姊妹课「看得见的 PCB」</strong>的第 1–2 课和第 6–11 课(电阻电容、LED、电源、GPIO、信号)。这门课默认你已经知道电压电流、高低电平和 PWM 是什么。</p>
          <p><strong>边学边买,边做边学。</strong>每一课都有一个能在浏览器里玩的模拟;但真正的收获来自把同样的电路在面包板上接一遍。每个模块开头都列了这一段需要的零件,加起来一两百元。</p>
          <details className="lesson-toc">
            <summary>开始之前:要准备什么</summary>
            <p><strong>板子:</strong>一块 ESP32-DevKitC(或兼容的 30 / 38 针 ESP32 开发板)。想做语音 / 摄像头,后面再加一块 ESP32-S3。</p>
            <p><strong>基础配件:</strong>面包板、杜邦线(公对公、公对母)、几颗 LED 和 220 Ω ~ 1 kΩ 电阻、按键、10 kΩ 电位器、一根<strong>能传数据</strong>的 USB 线。</p>
            <p><strong>后面会用到:</strong>SG90 舵机、0.96 寸 I²C OLED 屏、MPU6050 姿态模块、HC-SR04 超声波、TB6612 电机驱动、两个 TT 减速电机 + 小车底盘、18650 或 2S 锂电池。</p>
            <p>代码用 <strong>Arduino-ESP32 3.x</strong>(Arduino IDE 2 里安装 esp32 by Espressif)。老教程里的 2.x 写法差异会在对应课程里标出来。</p>
          </details>
        </div>
      </section>

      <section className="container" id="curriculum" style={{ marginTop: 72 }}>
        <span className="eyebrow">CURRICULUM</span>
        <div className="curriculum-head">
          <h2 style={{ marginTop: 8 }}>课程大纲</h2>
          <span className={`pill ${count > 0 ? 'pill-sage' : 'pill-ink'}`}>已完成 {count} / {LESSONS.length}</span>
        </div>
        {MODULES.map((m, i) => (
          <div key={m.key} style={{ marginTop: 36 }}>
            <h3 style={{ fontSize: 20 }}>{`${i + 1}. ${m.title}`}</h3>
            <p className="footnote" style={{ marginTop: 2 }}>{m.blurb}</p>
            <LessonRows lessons={LESSONS.filter((l) => l.module === m.key)} />
          </div>
        ))}
        <div style={{ marginTop: 36 }}>
          <h3 style={{ fontSize: 20 }}>规划中</h3>
          <div className="card" style={{ marginTop: 16 }}>
            <div className="row-list">
              {PLANNED.map((l) => (
                <div key={l.no} className="lesson-row is-planned">
                  <span className="lesson-no">{String(l.no).padStart(2, '0')}</span>
                  <span><h3>{l.title}</h3><div className="lesson-desc">{l.desc}</div></span>
                  <span className="lesson-meta"><span className="pill pill-ink">规划中</span></span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
