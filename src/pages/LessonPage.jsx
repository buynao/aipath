import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Nav from '../components/Nav.jsx'
import LessonNav from '../components/LessonNav.jsx'
import Footer from '../components/Footer.jsx'
import Pager from '../components/Pager.jsx'
import LessonErrorBoundary from '../components/LessonErrorBoundary.jsx'
import { Pill, Dots } from '../components/ui.jsx'
import { stageOf } from '../data/lessons.js'
import { markVisited, markDone, useProgress } from '../data/progress.js'
import { useLang, useUI } from '../i18n/LangContext.jsx'
import { META } from '../i18n/strings.js'
import { pick } from '../i18n/pick.js'

// 已迁移课程按需加载：three.js / recharts 等重依赖只在进入对应课时才下载
const REGISTRY = {
  '01-ai-ml-dl': lazy(() => import('../lessons/L01.jsx')),
  '02-how-machines-learn': lazy(() => import('../lessons/L02.jsx')),
  '03-a-single-neuron': lazy(() => import('../lessons/L03.jsx')),
  '04-gradient-descent': lazy(() => import('../lessons/L04.jsx')),
  '05-data-and-overfitting': lazy(() => import('../lessons/L05.jsx')),
  '06-deep-networks-backprop': lazy(() => import('../lessons/L06.jsx')),
  '07-cnn-how-computers-see': lazy(() => import('../lessons/L07.jsx')),
  '08-embeddings-vector-space': lazy(() => import('../lessons/L08.jsx')),
  '09-attention': lazy(() => import('../lessons/L09.jsx')),
  '10-transformer': lazy(() => import('../lessons/L10.jsx')),
  '11-tokens': lazy(() => import('../lessons/L11.jsx')),
  '12-pretraining': lazy(() => import('../lessons/L12.jsx')),
  '13-sft-rlhf': lazy(() => import('../lessons/L13.jsx')),
  '14-temperature-sampling': lazy(() => import('../lessons/L14.jsx')),
  '15-scaling-laws': lazy(() => import('../lessons/L15.jsx')),
  '16-prompt-engineering': lazy(() => import('../lessons/L16.jsx')),
  '17-context-window': lazy(() => import('../lessons/L17.jsx')),
  '18-rag': lazy(() => import('../lessons/L18.jsx')),
  'rag-advanced-retrieval': lazy(() => import('../lessons/LRag1.jsx')),
  'rag-chunking-and-eval': lazy(() => import('../lessons/LRag2.jsx')),
  'rag-advanced-architecture': lazy(() => import('../lessons/LRag3.jsx')),
  '19-function-calling': lazy(() => import('../lessons/L19.jsx')),
  '20-agents': lazy(() => import('../lessons/L20.jsx')),
  '21-diffusion-models': lazy(() => import('../lessons/L21.jsx')),
  '22-multimodal': lazy(() => import('../lessons/L22.jsx')),
  '23-reasoning-models': lazy(() => import('../lessons/L23.jsx')),
  '24-mcp-ecosystem': lazy(() => import('../lessons/L24.jsx')),
  '25-open-vs-closed': lazy(() => import('../lessons/L25.jsx')),
  '26-first-api-call': lazy(() => import('../lessons/L26.jsx')),
  '27-local-llms': lazy(() => import('../lessons/L27.jsx')),
  '28-build-rag': lazy(() => import('../lessons/L28.jsx')),
  '29-evals-and-safety': lazy(() => import('../lessons/L29.jsx')),
  '30-learning-map': lazy(() => import('../lessons/L30.jsx')),
  '31-inside-manus': lazy(() => import('../lessons/L31.jsx')),
  '32-inside-cursor': lazy(() => import('../lessons/L32.jsx')),
  '33-inside-deepseek': lazy(() => import('../lessons/L33.jsx')),
  '34-inside-character-ai': lazy(() => import('../lessons/L34.jsx')),
  'inference-and-caching': lazy(() => import('../lessons/LInf1.jsx')),
}

// 尚未迁移课程的占位内容
function Placeholder({ lesson, t }) {
  return (
    <div className="card card-pad" style={{ marginTop: 32 }}>
      <p className="lead" style={{ marginBottom: 8 }}>
        {t.lesson.placeholderLead}
      </p>
      <p className="footnote">
        {t.lesson.placeholderNotePre}<code>legacy/lessons/{lesson.slug}.html</code>{t.lesson.placeholderNoteSuf}
      </p>
    </div>
  )
}

// 顶部阅读进度条 + 学习进度记录：打开即记「最近在学」，读到文末记「已学完」。
// 只有正文真正渲染出来（页面明显长于一屏）后才判定读完，避免懒加载占位期间误判。
function useReadingProgress(slug) {
  const barRef = useRef(null)
  useEffect(() => {
    markVisited(slug)
    let raf = 0
    const measure = () => {
      raf = 0
      const doc = document.documentElement
      const max = doc.scrollHeight - window.innerHeight
      const p = max > 0 ? Math.min(1, window.scrollY / max) : 0
      barRef.current?.style.setProperty('--p', p.toFixed(4))
      if (p > 0.9 && doc.scrollHeight > window.innerHeight * 2) markDone(slug)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [slug])
  return barRef
}

export default function LessonPage({ lesson }) {
  const Body = REGISTRY[lesson.slug]
  const stage = stageOf(lesson)
  const { lang } = useLang()
  const t = useUI()
  const title = pick(lesson.title, lang)
  const [tocCollapsed, setTocCollapsed] = useState(false)
  const barRef = useReadingProgress(lesson.slug)
  const done = useProgress().isDone(lesson.slug)

  // 课程页标题带课名：「<课题> | <品牌>」（zh→AI 通识课 / en→AI Essentials），随语言切换更新（在 LangProvider 的全站 title 之后覆写）
  useEffect(() => {
    const base = (META[lang] || META.zh).brand
    document.title = `${title} | ${base}`
    return () => { document.title = (META[lang] || META.zh).title }
  }, [lang, title])

  return (
    <>
      <Nav />
      <div className="read-progress" ref={barRef} aria-hidden="true"><i /></div>
      <div className={`lesson-layout${tocCollapsed ? ' toc-collapsed' : ''}`}>
        <LessonNav
          currentSlug={lesson.slug}
          collapsed={tocCollapsed}
          onToggleCollapsed={() => setTocCollapsed((v) => !v)}
        />
        <div className="lesson-content">
          <main className="container-narrow lesson-main">
            <header className="lesson-hero" key={lesson.slug}>
              <div className="crumb">
                <Link to="/">{t.lesson.crumbHome}</Link> /{' '}
                <span>{pick(stage.num, lang)} · {pick(stage.title, lang).split(' · ')[0]}</span> /{' '}
                <span>{lesson.no ?? t.lesson.lessonN(lesson.id)}</span>
              </div>
              <h1>{title}</h1>
              <p className="subhead">{pick(lesson.desc, lang)}</p>
              <div className="meta">
                <Pill type="ink">{pick(lesson.level, lang)}</Pill>
                <Dots n={lesson.dots} />
                {lesson.tags.map((tag, i) => (
                  <Pill key={i} type={tag.type}>{pick(tag.text, lang)}</Pill>
                ))}
                <span className="footnote">{t.lesson.minutes(lesson.minutes ?? 20)}</span>
                {done && <Pill type="sage">{t.lesson.doneBadge}</Pill>}
              </div>
            </header>

            {Body ? (
              <LessonErrorBoundary
                resetKey={lesson.slug}
                fallback={
                  <div className="card card-pad" style={{ marginTop: 32 }}>
                    <p className="lead" style={{ marginBottom: 12 }}>{t.lesson.bodyError}</p>
                    <button className="btn" onClick={() => window.location.reload()}>{t.lesson.reload}</button>
                  </div>
                }
              >
                <Suspense key={lesson.slug} fallback={<div className="footnote" style={{ marginTop: 32 }}>{t.lesson.loading}</div>}>
                  <Body />
                </Suspense>
              </LessonErrorBoundary>
            ) : (
              <Placeholder lesson={lesson} t={t} />
            )}

            <Pager lesson={lesson} />
          </main>
          <Footer />
        </div>
      </div>
    </>
  )
}
