import { useState } from 'react'

const KEYS = ['A', 'B', 'C', 'D']

// 单选测验:选错显示红、选对显示绿,选择后给出解释
export default function Quiz({ question, options, explain }) {
  const [picked, setPicked] = useState(null)
  const done = picked !== null

  return (
    <div className="card card-pad block">
      <h3 style={{ marginBottom: 14 }}>{question}</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {options.map((opt, i) => {
          let cls = 'quiz-option'
          if (done && opt.correct) cls += ' is-correct'
          else if (done && picked === i && !opt.correct) cls += ' is-wrong'
          return (
            <button key={i} className={cls} disabled={done} onClick={() => setPicked(i)}>
              <span className="opt-key">{KEYS[i]}</span>
              <span>{opt.text}</span>
            </button>
          )
        })}
      </div>
      {done && (
        <div role="status" className="inset-block" style={{ marginTop: 14, fontSize: 14.5, color: 'var(--fg-1)' }}>
          <strong style={{ color: picked !== null && options[picked].correct ? 'var(--sage)' : 'var(--terracotta)' }}>
            {options[picked].correct ? '✓ 答对了。' : '✕ 不对。'}
          </strong>{' '}
          {explain}
          <button type="button" className="progress-toggle" style={{ display: 'block', marginTop: 12 }} onClick={() => setPicked(null)}>重新作答</button>
        </div>
      )}
    </div>
  )
}
