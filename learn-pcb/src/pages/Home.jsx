import { Link } from 'react-router-dom'
import { LESSONS, PLANNED, MODULES } from '../lessons/index.js'
import { useProgress } from '../lib/progress.js'
import Stage3D from '../components/Stage3D.jsx'
import { createHeroScene } from '../three/scenes/hero.js'

function Dots({ level }) {
  return (
    <span className="dots">
      {[1, 2, 3].map((i) => (
        <span key={i} className={`dot${i <= level ? ' on' : ''}`} />
      ))}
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
            <span className={`lesson-no${isDone(l.id) ? ' is-done' : ''}`}>
              {isDone(l.id) ? '✓' : String(l.no).padStart(2, '0')}
            </span>
            <span>
              <h3>{l.title}</h3>
              <div className="lesson-desc">{l.desc}</div>
              <div className="lesson-tags"><span className="pill pill-amber">互动:{l.play}</span></div>
            </span>
            <span className="lesson-meta">
              <Dots level={l.level} />
              <span>{l.minutes} 分钟</span>
            </span>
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
          <span className="eyebrow">FOR ABSOLUTE BEGINNERS</span>
          <h1 style={{ marginTop: 12 }}>看得见的 PCB</h1>
          <p className="subhead" style={{ marginTop: 16 }}>
            一门把你当成<strong>完全新手</strong>的开发板课程。不背公式、不看枯燥的框图——
            右边这块板子可以转、可以拆、可以通电,连电烙铁都能在浏览器里先练手。
          </p>
          <div className="hero-cta" style={{ display: 'flex', gap: 12, marginTop: 28, flexWrap: 'wrap' }}>
            <Link className="btn btn-primary" to={`/lesson/${resume.id}`}>
              {count > 0 ? `继续第 ${resume.no} 课` : '开始第 1 课'}
            </Link>
            <a className="btn btn-glass" href="#curriculum">查看大纲</a>
          </div>
        </div>
        <Stage3D create={createHeroScene} opts={{ pos: [-56, 80, 108], target: [0, -3, 2] }} height={440} hint="这是一块真的能转的 3D 开发板 · 拖动试试" label="可旋转的 3D 开发板" tools={false} />
      </header>

      <div className="container">
        <div className="card stats-bar">
          <div>
            <div className="stat-num">{LESSONS.length} 节</div>
            <div className="stat-label">从「这是什么」到「我能焊、能查错」</div>
          </div>
          <div>
            <div className="stat-num">每课都能玩</div>
            <div className="stat-label">3D 拆解、电流动画、色环计算、焊接模拟</div>
          </div>
          <div>
            <div className="stat-num">0 基础</div>
            <div className="stat-label">不需要学过电路,也不需要先买任何东西</div>
          </div>
        </div>
      </div>

      <section className="container" style={{ marginTop: 48 }} aria-labelledby="how-to-learn">
        <div className="card card-pad reading-guide">
          <h2 id="how-to-learn">怎么学这门课</h2>
          <p><strong>完全没碰过电路:</strong>按顺序学。每课先玩一遍互动演示,再读文字——先有画面,名词才记得住。看到不认识的词不用慌,它一定会在后面某一课被拆开讲。</p>
          <p><strong>已经玩过 Arduino:</strong>可以直接跳到你卡住的地方:看不懂板子结构去第 3–5 课,不敢拿烙铁去第 12–14 课,板子不亮去第 16 课。</p>
          <details className="lesson-toc">
            <summary>开始之前:关于这块虚拟开发板</summary>
            <p>整门课围绕同一块虚构的教学板「PCB·ONE」展开:USB-C 供电、一颗稳压芯片、一颗单片机、一颗晶振、两颗 LED、一个按键和两排排针。它的结构和市面上的 Arduino、ESP32、STM32 入门板是同一个套路,学会看它,就能看懂大多数开发板。</p>
            <p>3D 演示用鼠标拖动旋转,右上角的按钮缩放和复位;手机上用单指拖动。模型为教学做了简化,尺寸比例接近真实,但不是任何一款商品的精确复刻。</p>
            <p>焊接、万用表相关的内容是「上手前的预习」。真动手时请戴护目镜、保持通风、烙铁用完放回烙铁架。</p>
          </details>
        </div>
      </section>

      <section className="container" id="curriculum" style={{ marginTop: 72 }}>
        <span className="eyebrow">CURRICULUM</span>
        <div className="curriculum-head">
          <h2 style={{ marginTop: 8 }}>课程大纲</h2>
          <span className={`pill ${count > 0 ? 'pill-sage' : 'pill-ink'}`}>
            已完成 {count} / {LESSONS.length}
          </span>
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
                  <span>
                    <h3>{l.title}</h3>
                    <div className="lesson-desc">{l.desc}</div>
                  </span>
                  <span className="lesson-meta">
                    <span className="pill pill-ink">规划中</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
