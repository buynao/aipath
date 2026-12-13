import { useEffect, useRef } from 'react'

// 极简 C++ / Arduino 高亮:注释、字符串、数字、关键字、函数调用。lines 可传要高亮的行号(0 起)
const KW = /^(void|int|long|unsigned|float|double|bool|char|const|uint8_t|uint16_t|uint32_t|int16_t|if|else|for|while|return|true|false|static|auto|String|struct|switch|case|break|define|include|HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP|INPUT_PULLDOWN|nullptr)$/
const TOKEN = /(\/\/.*$)|("(?:[^"\\]|\\.)*")|(#\w+)|(\b0x[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)(?=\s*\()|([A-Za-z_]\w*)/gm

function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}
export function highlight(line) {
  let out = ''
  let last = 0
  line.replace(TOKEN, (m, cm, str, pre, num, fn, word, idx) => {
    out += esc(line.slice(last, idx))
    if (cm) out += `<span class="cm">${esc(cm)}</span>`
    else if (str) out += `<span class="st">${esc(str)}</span>`
    else if (pre) out += `<span class="kw">${esc(pre)}</span>`
    else if (num) out += `<span class="nu">${num}</span>`
    else if (fn) out += `<span class="fn">${fn}</span>`
    else if (word) out += KW.test(word) ? `<span class="kw">${word}</span>` : word
    last = idx + m.length
    return m
  })
  return out + esc(line.slice(last))
}

export default function Code({ code, lines = [], title }) {
  const rows = code.replace(/\n$/, '').split('\n')
  return (
    <div className="block">
      {title && <div className="code-title">{title}</div>}
      <div className={`codebox${title ? ' has-title' : ''}`}>
        {rows.map((r, i) => <span key={i} className={`cl${lines.includes(i) ? ' on' : ''}`} dangerouslySetInnerHTML={{ __html: highlight(r) || ' ' }} />)}
      </div>
    </div>
  )
}

// 模拟的串口监视器
export function Serial({ lines, title = '串口监视器 · 115200' }) {
  const body = useRef(null)
  // 新内容进来时滚到底(只滚这个小窗口,不动页面)
  useEffect(() => { if (body.current) body.current.scrollTop = body.current.scrollHeight }, [lines])
  return (
    <div className="serial block" role="log" aria-label={title}>
      <div className="serial-head"><span className="term-dot" /><span className="term-dot" /><span className="term-dot" /><span>{title}</span></div>
      <pre className="serial-body" ref={body}>{lines.length ? lines.join('\n') : ' '}</pre>
    </div>
  )
}
