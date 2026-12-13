import { useId } from 'react'

// 课程页通用排版组件

export function Section({ title, children }) {
  const id = useId()
  return (
    <section className="lesson-section" aria-labelledby={id}>
      <h2 id={id} tabIndex={-1}>{title}</h2>
      {children}
    </section>
  )
}

export function P({ children }) {
  return <p style={{ color: 'var(--fg-1)', marginTop: 10 }}>{children}</p>
}

// 行内术语 / 位号 / 数值
export function C({ children }) {
  return <code className="mono term-chip">{children}</code>
}

// 提示块
export function Note({ kind = 'info', title, children }) {
  const label = { info: '提示', warn: '注意', trap: '新手易踩的坑', safe: '安全第一' }[kind]
  const pill = { info: 'pill-sky', warn: 'pill-amber', trap: 'pill-terracotta', safe: 'pill-terracotta' }[kind]
  return (
    <div className="inset-block block">
      <span className={`pill ${pill}`}>{title || label}</span>
      <div style={{ marginTop: 8, fontSize: 14.5, color: 'var(--fg-1)' }}>{children}</div>
    </div>
  )
}

// 生活类比:新手最需要的「它像什么」
export function Analogy({ children }) {
  return (
    <div className="analogy block">
      <span className="analogy-mark">打个比方</span>
      <div>{children}</div>
    </div>
  )
}

// 多列对照表:heads 是表头数组,rows 是二维数组
export function Table({ heads, rows, mono = [] }) {
  return (
    <div className="card block" style={{ overflow: 'auto' }}>
      <table className="compare-table">
        <thead>
          <tr>{heads.map((h) => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => <td key={j} className={mono.includes(j) ? 'mono' : j === 0 ? '' : 'desc'}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// 交互演示外框:标题 + 一句操作说明 + 内容
export function Demo({ title, tip, children }) {
  return (
    <div className="card demo block">
      <div className="demo-head">
        <span className="pill pill-ink">动手试试</span>
        <h3>{title}</h3>
      </div>
      {tip && <p className="demo-tip">{tip}</p>}
      {children}
    </div>
  )
}

// 一排可选胶囊
export function Chips({ options, value, onChange, label }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map((o) => {
        const v = typeof o === 'string' ? o : o.value
        const text = typeof o === 'string' ? o : o.label
        return (
          <button key={v} type="button" className={`preset-chip${v === value ? ' on' : ''}`} aria-pressed={v === value} onClick={() => onChange(v)}>
            {text}
          </button>
        )
      })}
    </div>
  )
}

// 带数值显示的滑块
export function Slider({ label, value, min, max, step = 1, onChange, format = (v) => v }) {
  return (
    <label className="slider-row">
      <span className="slider-label">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <span className="slider-value mono">{format(value)}</span>
    </label>
  )
}

// 步进演示:上一步 / 下一步 + 进度点
export function StepNav({ step, total, onChange, labels }) {
  return (
    <div className="stepnav">
      <button type="button" className="runner-btn ghost" disabled={step === 0} onClick={() => onChange(step - 1)}>← 上一步</button>
      <div className="stepnav-dots" role="tablist" aria-label="步骤">
        {Array.from({ length: total }, (_, i) => (
          <button key={i} type="button" role="tab" aria-selected={i === step} aria-label={labels?.[i] || `第 ${i + 1} 步`} className={`stepdot${i === step ? ' on' : ''}${i < step ? ' done' : ''}`} onClick={() => onChange(i)} />
        ))}
      </div>
      <button type="button" className="runner-btn" disabled={step === total - 1} onClick={() => onChange(step + 1)}>下一步 →</button>
    </div>
  )
}
