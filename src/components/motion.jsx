// ============================================================
// 动效底座组件 —— 配合 styles/motion.css
// useInView / Reveal（滚动入场）· Swap（内容切换淡入）
// usePlayer + Stepper（步进演示的统一播放器）
// ============================================================
import { useCallback, useEffect, useRef, useState } from 'react'
import { useUI } from '../i18n/LangContext.jsx'

export const reduceMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// 元素是否在视口内。once=true 时进入一次后不再回落（用于入场动画）。
export function useInView(ref, { once = false, rootMargin = '0px', threshold = 0 } = {}) {
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true)
          if (once) io.disconnect()
        } else if (!once) {
          setInView(false)
        }
      },
      { rootMargin, threshold },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [ref, once, rootMargin, threshold])
  return inView
}

// 数值补间：target（数字或等长数字数组）变化时，返回值在 duration 毫秒内缓动过去。
// 用于曲线变形、数字滚动等“状态之间要看得见过程”的场合。
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
export function useTween(target, duration = 520) {
  const isArr = Array.isArray(target)
  const [value, setValue] = useState(target)
  const cur = useRef(target)
  const dep = isArr ? target.join(',') : target
  useEffect(() => {
    const from = cur.current
    if (reduceMotion() || (isArr && (!Array.isArray(from) || from.length !== target.length))) {
      cur.current = target
      setValue(target)
      return
    }
    let raf = 0
    const t0 = performance.now()
    const tick = (now) => {
      const k = easeInOut(Math.min(1, (now - t0) / duration))
      const v = isArr ? target.map((x, i) => from[i] + (x - from[i]) * k) : from + (target - from) * k
      cur.current = v
      setValue(v)
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dep, duration])
  return value
}

// 会“滚动”到新值的数字：<Num value={12.3} format={(v) => v.toFixed(1)} />
export function Num({ value, format = (v) => Math.round(v), duration = 420 }) {
  return format(useTween(value, duration))
}

// 滚动入场：进入视口时淡入上浮，只播一次。delay 单位秒，用于同组错峰。
export function Reveal({ as: Tag = 'div', className = '', delay = 0, style, children, ...rest }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, rootMargin: '0px 0px -8% 0px' })
  return (
    <Tag
      ref={ref}
      className={`rv${inView ? ' in' : ''}${className ? ' ' + className : ''}`}
      style={delay ? { ...style, '--rv-delay': `${delay}s` } : style}
      {...rest}
    >
      {children}
    </Tag>
  )
}

// 内容切换：id 变化时重挂载并淡入，避免说明文字“硬切”。
export function Swap({ id, domId, as: Tag = 'div', className = '', children, ...rest }) {
  return (
    <Tag key={id} id={domId} className={`swap-in${className ? ' ' + className : ''}`} {...rest}>
      {children}
    </Tag>
  )
}

// 步进播放器状态：step ∈ [0, count]，0 为开场。
// 自动播放每步停留 interval 毫秒（可传函数按步定制）；滚出视口或切走标签页时暂停计时。
// 返回的 ref 挂到演示根节点上，用于判断可见性。
export function usePlayer({ count, interval = 2200 } = {}) {
  const [step, setStepRaw] = useState(0)
  const [playing, setPlaying] = useState(false)
  const ref = useRef(null)
  const visible = useInView(ref, { rootMargin: '0px' })

  const setStep = useCallback(
    (next) => setStepRaw((cur) => Math.max(0, Math.min(count, typeof next === 'function' ? next(cur) : next))),
    [count],
  )

  const wait = typeof interval === 'function' ? interval(step) : interval

  useEffect(() => {
    if (!playing || !visible) return
    if (step >= count) {
      setPlaying(false)
      return
    }
    const tm = setTimeout(() => setStep(step + 1), wait)
    return () => clearTimeout(tm)
  }, [playing, visible, step, count, wait, setStep])

  // 标签页切到后台时暂停
  useEffect(() => {
    const onVis = () => document.hidden && setPlaying(false)
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  const pause = useCallback(() => setPlaying(false), [])
  const play = useCallback(() => {
    setStepRaw((cur) => (cur >= count ? 0 : cur))
    setPlaying(true)
  }, [count])
  const next = useCallback(() => { setPlaying(false); setStep((s) => s + 1) }, [setStep])
  const prev = useCallback(() => { setPlaying(false); setStep((s) => s - 1) }, [setStep])
  const reset = useCallback(() => { setPlaying(false); setStep(0) }, [setStep])
  const jump = useCallback((n) => { setPlaying(false); setStep(n) }, [setStep])

  return { ref, step, count, playing, visible, wait, play, pause, next, prev, reset, jump, atEnd: step >= count }
}

// 滑块自动扫过：让“拖动滑块才看得到”的连续变化也能一键播放。
// 返回 value / set（手动设置并停止播放）/ playing / toggle；ref 挂到演示根节点，滚出视口自动暂停。
export function useSweep({ min, max, step = 1, tick = 45, initial = min }) {
  const [value, setValue] = useState(initial)
  const [playing, setPlaying] = useState(false)
  const ref = useRef(null)
  const visible = useInView(ref)
  useEffect(() => {
    if (!playing || !visible) return
    const tm = setInterval(() => {
      setValue((x) => {
        if (x >= max) {
          setPlaying(false)
          return max
        }
        return Math.min(max, x + step)
      })
    }, tick)
    return () => clearInterval(tm)
  }, [playing, visible, max, step, tick])
  const set = useCallback((v) => { setPlaying(false); setValue(v) }, [])
  const toggle = useCallback(() => {
    setValue((x) => (x >= max ? min : x))
    setPlaying((p) => !p)
  }, [min, max])
  return { ref, value, set, playing, toggle, atEnd: value >= max }
}

// 精简版：只渲染「播放 / 暂停 / 重播」一个胶囊，给已经有命名切换胶囊的演示加上“自动走一遍”。
export function PlayChip({ player, label }) {
  const t = useUI().ui
  // 同时兼容 usePlayer（play / pause）与 useSweep（toggle）
  const onClick = player.toggle ?? (player.playing ? player.pause : player.play)
  return (
    <button className={`chip chip-auto${player.playing ? ' active' : ''}`} onClick={onClick} aria-pressed={player.playing}>
      {player.playing ? t.pause : player.atEnd ? t.replay : label ?? t.play}
    </button>
  )
}

// 步进播放器控件。nextLabel 可覆写「下一步」的文案（如「下一轮对话」）。
// label=false：演示自己已经有「第 n 轮 / 共 N 轮」之类的标题时，不再重复显示步数。
export function Stepper({ player, nextLabel, label = true, className = '' }) {
  const t = useUI().ui
  const { step, count, playing, visible, wait, atEnd } = player
  return (
    <div className={`stepper${className ? ' ' + className : ''}`}>
      <button className="chip play" onClick={playing ? player.pause : player.play} aria-pressed={playing}>
        {playing ? t.pause : atEnd ? t.replay : t.play}
      </button>
      <button className="chip icon" onClick={player.prev} disabled={step <= 0} aria-label={t.prevStep} title={t.prevStep}>‹</button>
      <button className="chip" onClick={player.next} disabled={atEnd}>{nextLabel ?? t.nextStep}</button>
      <button className="chip icon" onClick={player.reset} disabled={step === 0 && !playing} aria-label={t.reset} title={t.reset}>↺</button>
      <span className="stepper-dots" role="group" aria-label={t.stepOf(step, count)}>
        {Array.from({ length: count + 1 }, (_, i) => (
          <button
            key={i}
            className={`stepper-dot${i === step ? ' now' : i < step ? ' done' : ''}`}
            onClick={() => player.jump(i)}
            aria-label={t.stepOf(i, count)}
            aria-current={i === step ? 'step' : undefined}
          />
        ))}
      </span>
      {label && <span className="stepper-label">{t.stepOf(step, count)}</span>}
      {playing && visible && !atEnd && (
        <span className="stepper-timer" aria-hidden="true">
          <i key={step} style={{ animationDuration: `${wait}ms` }} />
        </span>
      )}
    </div>
  )
}
