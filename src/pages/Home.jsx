import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Nav from "../components/Nav.jsx";
import Footer from "../components/Footer.jsx";
import { Pill, Dots } from "../components/ui.jsx";
import { Reveal } from "../components/motion.jsx";
import LLMHero from "../lessons/viz/LLMHero.jsx";
import { stages, stageLessons, lessonNo, coreStages, coreLessons, electiveLessons } from "../data/lessons.js";
import { useProgress } from "../data/progress.js";
import { useLang, useUI } from "../i18n/LangContext.jsx";
import { pick } from "../i18n/pick.js";

const CORE_MINUTES = coreLessons.reduce((a, l) => a + (l.minutes ?? 20), 0);
const FIRST_ELECTIVE = stages.findIndex((s) => s.track === "elective");
const stageId = (si) => `stage-${si + 1}`;

// 吸顶导航 + 阶段导航条的总高度：滚动定位与高亮判定都以此为基准
const SPY_OFFSET = 150;

function scrollToId(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
}

// 当前滚动位置对应哪个阶段（最后一个顶部已越过基准线的阶段）
function useStageSpy() {
  const [active, setActive] = useState(0);
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      let cur = 0;
      stages.forEach((_, si) => {
        const el = document.getElementById(stageId(si));
        if (el && el.getBoundingClientRect().top <= SPY_OFFSET) cur = si;
      });
      setActive(cur);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return active;
}

// 阶段导航条：主线 6 站连成一条线，选修另起一段；吸顶，随滚动高亮当前阶段
function StageRail({ active, progress, lang, label }) {
  const innerRef = useRef(null);
  // 窄屏下导航条可横向滚动：让当前阶段始终滚到可见位置
  useEffect(() => {
    const inner = innerRef.current;
    const stop = inner?.querySelector(".rail-stop.active");
    if (!inner || !stop || inner.scrollWidth <= inner.clientWidth) return;
    inner.scrollTo({ left: stop.offsetLeft - (inner.clientWidth - stop.offsetWidth) / 2, behavior: "smooth" });
  }, [active]);
  return (
    <nav className="rail" aria-label={label}>
      <div className="rail-inner" ref={innerRef}>
        {stages.map((st, si) => {
          const ls = stageLessons(si);
          const done = ls.filter((l) => progress.isDone(l.slug)).length;
          const full = done === ls.length;
          return (
            <span className="rail-slot" key={si}>
              {si > 0 && <span className={`rail-link${si === FIRST_ELECTIVE ? " gap" : ""}${done > 0 || active >= si ? " on" : ""}`} aria-hidden="true" />}
              <button
                className={`rail-stop${active === si ? " active" : ""}${full ? " full" : ""}${st.track === "elective" ? " elective" : ""}`}
                onClick={() => scrollToId(stageId(si))}
                aria-current={active === si ? "true" : undefined}
              >
                <span className="rail-icon" aria-hidden="true">{full ? "✓" : st.track === "elective" ? "ABCDEF"[si - FIRST_ELECTIVE] : si + 1}</span>
                <span className="rail-text">
                  <span className="rail-name">{pick(st.short, lang)}</span>
                  <span className="rail-count">{done} / {ls.length}</span>
                </span>
              </button>
            </span>
          );
        })}
      </div>
    </nav>
  );
}

function LessonRow({ lesson, lang, done, h, index }) {
  return (
    <Link className={`prow${done ? " done" : ""}`} to={`/lesson/${lesson.slug}`} style={{ "--i": index }}>
      <span className="prow-node" aria-hidden="true">{done ? "✓" : lessonNo(lesson)}</span>
      <span className="prow-body">
        <span className="prow-title">
          {pick(lesson.title, lang)}
          {lesson.tags.map((t, i) => (
            <Pill key={i} type={t.type}>
              {pick(t.text, lang)}
            </Pill>
          ))}
        </span>
        <span className="prow-desc">{pick(lesson.desc, lang)}</span>
      </span>
      <span className="prow-meta">
        <span className="footnote">{done ? h.lessonDone : h.minutes(lesson.minutes ?? 20)}</span>
        <span className="footnote">{pick(lesson.level, lang)}</span>
        <Dots n={lesson.dots} />
      </span>
    </Link>
  );
}

function StageBlock({ si, lang, h, progress }) {
  const stage = stages[si];
  const ls = stageLessons(si);
  const minutes = ls.reduce((a, l) => a + (l.minutes ?? 20), 0);
  const done = ls.filter((l) => progress.isDone(l.slug)).length;
  return (
    <Reveal className="stage" id={stageId(si)}>
      <div className="stage-head">
        <span className="stage-num">{pick(stage.num, lang)}</span>
        <h3>{pick(stage.title, lang)}</h3>
        <span className="stage-meta">
          {h.stageMeta(ls.length, minutes)}
          {done > 0 && <b> · {h.stageDone(done, ls.length)}</b>}
        </span>
        <span className="goal">{pick(stage.goal, lang)}</span>
      </div>
      <div className="card prows">
        {ls.map((l, i) => (
          <LessonRow key={l.id} lesson={l} lang={lang} h={h} index={i} done={progress.isDone(l.slug)} />
        ))}
      </div>
    </Reveal>
  );
}

export default function Home() {
  const { lang } = useLang();
  const t = useUI();
  const h = t.home;
  const progress = useProgress();
  const active = useStageSpy();
  const coreDone = coreLessons.filter((l) => progress.isDone(l.slug)).length;
  const resume = progress.started ? progress.resume : null;

  const stats = [
    coreStages.length,
    coreLessons.length,
    `+${electiveLessons.length}`,
    h.statHours(Math.round(CORE_MINUTES / 60)),
  ];

  return (
    <>
      <Nav />

      <header className="hero container">
        <span className="eyebrow hero-in" style={{ "--i": 0 }}>{h.eyebrow}</span>
        <h1 className="hero-in" style={{ "--i": 1 }}>
          {h.h1a}
          <br />
          {h.h1b}
        </h1>
        <p className="subhead hero-in" style={{ "--i": 2 }}>{h.subhead}</p>
        <div className="hero-cta hero-in" style={{ "--i": 3 }}>
          {resume ? (
            <Link className="btn btn-primary" to={`/lesson/${resume.slug}`}>
              {h.ctaResume(resume.no ?? t.lesson.lessonN(resume.id))}
            </Link>
          ) : (
            <Link className="btn btn-primary" to="/lesson/01-ai-ml-dl">
              {h.ctaStart}
            </Link>
          )}
          <a
            className="btn btn-glass"
            href="#path"
            onClick={(e) => {
              e.preventDefault();
              scrollToId("path");
            }}
          >
            {h.ctaPath}
          </a>
        </div>
        {progress.started && (
          <div className="hero-progress hero-in" style={{ "--i": 4 }}>
            <span className="hero-progress-track">
              <i style={{ transform: `scaleX(${coreDone / coreLessons.length})` }} />
            </span>
            <span className="footnote">{h.resumeNote(coreDone, coreLessons.length)}</span>
          </div>
        )}
        <div className="hero-viz card hero-in" style={{ "--i": 5 }}>
          <LLMHero />
          <div className="viz-caption">
            {h.vizCap.pre}
            <span className="lh-cap-alt">{h.vizCap.amber}</span>
            {h.vizCap.mid}
            <span className="lh-cap-wild">{h.vizCap.wild}</span>
            {h.vizCap.post}
          </div>
        </div>
        <div className="stats hero-in" style={{ "--i": 6 }}>
          {stats.map((num, i) => (
            <div className="stat" key={i}>
              <div className="num">{num}</div>
              <div className="lbl">{h.statLabels[i]}</div>
            </div>
          ))}
        </div>
      </header>

      <section className="section container" id="path">
        <Reveal className="section-head">
          <span className="eyebrow">{h.pathEyebrow}</span>
          <h2>{h.pathH2}</h2>
          <p className="subhead">{h.pathSub}</p>
        </Reveal>

        <StageRail active={active} progress={progress} lang={lang} label={h.railAria} />

        {stages.map((stage, si) => (
          <div key={si}>
            {si === FIRST_ELECTIVE && (
              <Reveal className="elective-head">
                <h3>{h.electiveH3}</h3>
                <p className="subhead">{h.electiveSub}</p>
              </Reveal>
            )}
            <StageBlock si={si} lang={lang} h={h} progress={progress} />
          </div>
        ))}
      </section>

      <section className="section container" id="idea">
        <Reveal className="section-head">
          <span className="eyebrow">{h.ideaEyebrow}</span>
          <h2>{h.ideaH2}</h2>
          <p className="subhead">{h.ideaSub}</p>
        </Reveal>
        <div className="idea-grid">
          {h.ideas.map((idea, i) => (
            <Reveal className="card idea-card" key={idea.title} delay={i * 0.08}>
              <div className="idea-no">{String(i + 1).padStart(2, "0")}</div>
              <h3>{idea.title}</h3>
              <p>{idea.body}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="section container" id="usage">
        <Reveal className="section-head">
          <span className="eyebrow">{h.usageEyebrow}</span>
          <h2>{h.usageH2}</h2>
          <p className="subhead">{h.usageSub}</p>
        </Reveal>
        <Reveal className="usage-flow">
          {h.usageSteps.map((step, i) => (
            <span className="usage-step-wrap" key={i} style={{ display: "contents" }}>
              <span className="usage-step">
                <b>{step.label}</b>&nbsp;{step.desc}
              </span>
              {i < h.usageSteps.length - 1 && <span className="usage-arrow">→</span>}
            </span>
          ))}
        </Reveal>
        <p className="footnote" style={{ marginTop: 22 }}>
          {h.usageFootnote}
        </p>
      </section>

      <Footer />
    </>
  );
}
