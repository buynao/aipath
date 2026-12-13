import { Suspense, useEffect, useRef, useState } from 'react'
import { Link, useParams, Navigate } from 'react-router-dom'
import { LESSONS, MODULES, getLesson } from '../lessons/index.js'
import { READING } from '../lessons/reading.js'
import { useProgress } from '../lib/progress.js'

function Dots({ level }) {
  return (
    <span className="dots" aria-label={`难度 ${level} / 3`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={`dot${i <= level ? ' on' : ''}`} />
      ))}
    </span>
  )
}

function LessonContent({ lesson }) {
  const article = useRef(null)
  const [headings, setHeadings] = useState([])
  const Body = lesson.component
  const reading = READING[lesson.id]

  useEffect(() => {
    const collect = () => {
      const next = Array.from(article.current.querySelectorAll('.lesson-section > h2'), (h) => ({ id: h.id, title: h.textContent }))
      setHeadings((previous) => JSON.stringify(previous) === JSON.stringify(next) ? previous : next)
    }
    collect()
    const observer = new MutationObserver(collect)
    observer.observe(article.current, { childList: true })
    return () => observer.disconnect()
  }, [])

  return (
    <>
      <aside className="reading-guide card card-pad" aria-label="本课导读">
        <h2>这一课,你会搞懂</h2>
        <p>{reading.goal}</p>
        {headings.length > 0 && <details className="lesson-toc">
          <summary>本课目录 · {headings.length} 个小节</summary>
          <nav aria-label="本课目录"><ol>{headings.map((h) => <li key={h.id}><button type="button" onClick={() => {
            const target = document.getElementById(h.id)
            target?.scrollIntoView({ block: 'start' })
            target?.focus({ preventScroll: true })
          }}>{h.title}</button></li>)}</ol></nav>
        </details>}
      </aside>
      <article ref={article}>
        <Suspense fallback={<p className="footnote" style={{ marginTop: 44 }}>课程加载中…</p>}>
          <Body />
        </Suspense>
      </article>
      <aside className="reading-guide card card-pad" aria-label="课末回顾">
        <h2>带走这几个要点</h2>
        <p>{reading.recap}</p>
        <h3>合上页面,试着回答</h3>
        <p>{reading.check}</p>
      </aside>
    </>
  )
}

export default function LessonPage() {
  const { id } = useParams()
  const lesson = getLesson(id)
  const { isDone, toggle } = useProgress()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [id])

  if (!lesson) return <Navigate to="/" replace />

  const idx = LESSONS.indexOf(lesson)
  const prev = LESSONS[idx - 1]
  const next = LESSONS[idx + 1]
  const module = MODULES.find((m) => m.key === lesson.module)

  return (
    <div className="container-narrow" style={{ paddingTop: 36, paddingBottom: 24 }}>
      <nav className="breadcrumb">
        <Link to="/">课程大纲</Link>
        <span style={{ margin: '0 8px' }}>/</span>
        <span>{module.title}</span>
        <span style={{ margin: '0 8px' }}>/</span>
        <span>第 {lesson.no} 课</span>
      </nav>

      <header style={{ marginTop: 18 }}>
        <h1>{lesson.title}</h1>
        <p className="subhead" style={{ marginTop: 10 }}>{lesson.desc}</p>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 14, flexWrap: 'wrap' }}>
          <span className="pill pill-ink">第 {lesson.no} / {LESSONS.length} 课</span>
          <span className="pill pill-ink">{lesson.minutes} 分钟</span>
          <span className="pill pill-amber">互动:{lesson.play}</span>
          <Dots level={lesson.level} />
          <button
            type="button"
            className={`progress-toggle${isDone(lesson.id) ? ' is-done' : ''}`}
            onClick={() => toggle(lesson.id)}
            aria-pressed={isDone(lesson.id)}
          >
            {isDone(lesson.id) ? '✓ 已完成' : '标记完成'}
          </button>
        </div>
      </header>

      <LessonContent key={lesson.id} lesson={lesson} />

      <div className="prevnext">
        {prev ? (
          <Link className="card" to={`/lesson/${prev.id}`}>
            <span className="pn-label">← 上一课</span>
            <div className="pn-title">{String(prev.no).padStart(2, '0')} {prev.title}</div>
          </Link>
        ) : <span />}
        {next ? (
          <Link className="card pn-next" to={`/lesson/${next.id}`} onClick={() => !isDone(lesson.id) && toggle(lesson.id)}>
            <span className="pn-label">下一课 →</span>
            <div className="pn-title">{String(next.no).padStart(2, '0')} {next.title}</div>
          </Link>
        ) : (
          <div className="card pn-next" style={{ padding: '18px 22px' }}>
            <span className="pn-label">已到达课程末尾</span>
            <div className="pn-title">下一步:画一块自己的 ESP32 板 / 树莓派 + ROS 2(规划中)</div>
          </div>
        )}
      </div>
    </div>
  )
}
