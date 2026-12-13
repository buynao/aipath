import { useEffect, useRef, useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, Chips, Slider } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'

export function fmtOhm(v) {
  const r = (n) => String(Number(n.toPrecision(3)))
  if (v >= 1e6) return `${r(v / 1e6)} MΩ`
  if (v >= 1e3) return `${r(v / 1e3)} kΩ`
  return `${r(v)} Ω`
}

// ---------- 水管模型:电压 / 电流 / 电阻 ----------
function OhmPipe() {
  const [volt, setVolt] = useState(5)
  const [ohm, setOhm] = useState(500)
  const mA = (volt / ohm) * 1000
  const level = 30 + (volt / 12) * 110          // 水位高度
  const gap = Math.max(5, 46 - (ohm / 2000) * 40) // 水管最窄处的开口
  const n = Math.max(1, Math.min(16, Math.round(mA / 2.5)))
  const dur = Math.max(0.7, Math.min(7, 22 / mA))
  return (
    <Demo title="水塔与水管:欧姆定律" tip="水位越高(电压越大),水流越急;水管越窄(电阻越大),水流越小。">
      <svg viewBox="0 0 640 230" className="svg-fig" style={{ marginTop: 10 }} role="img" aria-label={`电压 ${volt} 伏,电阻 ${ohm} 欧,电流 ${mA.toFixed(1)} 毫安`}>
        {/* 水塔 */}
        <rect x="40" y="30" width="110" height="170" rx="6" fill="none" stroke="var(--fg-2)" strokeWidth="2" />
        <rect x="42" y={198 - level} width="106" height={level} fill="var(--sky)" opacity="0.55" style={{ transition: 'all .25s ease' }} />
        <text x="95" y="22" textAnchor="middle" fontSize="13" fill="var(--fg-1)">水位 = 电压 {volt} V</text>
        {/* 水管:中间收窄的地方是电阻 */}
        <path d={`M150 150 H300 L340 ${173 - gap / 2} H400 L440 150 H600 V196 H440 L400 ${173 + gap / 2} H340 L300 196 H150 Z`} fill="var(--sky-bg)" stroke="var(--fg-2)" strokeWidth="2" style={{ transition: 'all .25s ease' }} />
        <text x="370" y="132" textAnchor="middle" fontSize="13" fill="var(--fg-1)">窄处 = 电阻 {fmtOhm(ohm)}</text>
        {Array.from({ length: n }, (_, i) => (
          <circle key={`${i}-${n}-${dur}`} r="4.5" cy="173" fill="var(--sky)">
            <animate attributeName="cx" from="150" to="600" dur={`${dur}s`} begin={`${(-i * dur) / n}s`} repeatCount="indefinite" />
          </circle>
        ))}
        <text x="520" y="132" textAnchor="middle" fontSize="13" fill="var(--fg-1)">水流 = 电流</text>
        <path d="M600 173 q 16 6 14 40" fill="none" stroke="var(--sky)" strokeWidth="4" strokeLinecap="round" opacity="0.6" />
      </svg>
      <Slider label="电压 U" value={volt} min={1} max={12} step={0.5} onChange={setVolt} format={(v) => `${v} V`} />
      <Slider label="电阻 R" value={ohm} min={100} max={2000} step={50} onChange={setOhm} format={fmtOhm} />
      <div className="readout">
        <div><div className="r-label">电流 I = U ÷ R</div><div className="r-value">{mA.toFixed(1)} mA</div></div>
        <div><div className="r-label">算式</div><div className="r-value" style={{ fontSize: 16, lineHeight: 1.7 }}>{volt} V ÷ {ohm} Ω = {(volt / ohm).toFixed(4)} A</div></div>
      </div>
    </Demo>
  )
}

// ---------- 色环电阻 ----------
const COLORS = [
  { name: '黑', hex: '#1a1a1a', digit: 0, mul: 1 },
  { name: '棕', hex: '#7a4a21', digit: 1, mul: 10, tol: 1 },
  { name: '红', hex: '#d0281c', digit: 2, mul: 100, tol: 2 },
  { name: '橙', hex: '#f08a1c', digit: 3, mul: 1e3 },
  { name: '黄', hex: '#f2d51f', digit: 4, mul: 1e4 },
  { name: '绿', hex: '#2f9e44', digit: 5, mul: 1e5, tol: 0.5 },
  { name: '蓝', hex: '#2b6fd6', digit: 6, mul: 1e6, tol: 0.25 },
  { name: '紫', hex: '#8b45c9', digit: 7, mul: 1e7, tol: 0.1 },
  { name: '灰', hex: '#8c8c8c', digit: 8 },
  { name: '白', hex: '#f5f5f5', digit: 9 },
  { name: '金', hex: '#c9a227', mul: 0.1, tol: 5 },
  { name: '银', hex: '#b8bcc2', mul: 0.01, tol: 10 },
]
const byName = (n) => COLORS.find((c) => c.name === n)
const BAND_ROLE = ['第 1 位数字', '第 2 位数字', '乘以(后面加几个 0)', '误差']
const BAND_OPTS = [
  COLORS.filter((c) => c.digit > 0),
  COLORS.filter((c) => c.digit !== undefined),
  COLORS.filter((c) => c.mul !== undefined),
  COLORS.filter((c) => c.tol !== undefined),
]
const PRESETS = [
  ['220 Ω', ['红', '红', '棕', '金']], ['330 Ω', ['橙', '橙', '棕', '金']], ['1 kΩ', ['棕', '黑', '红', '金']],
  ['4.7 kΩ', ['黄', '紫', '红', '金']], ['10 kΩ', ['棕', '黑', '橙', '金']], ['1 MΩ', ['棕', '黑', '绿', '金']],
]
function smdCode(v) {
  if (v < 10) return String(v.toFixed(1)).replace('.', 'R')
  const exp = Math.floor(Math.log10(v)) - 1
  const sig = Math.round(v / 10 ** exp)
  return `${sig}${exp}`
}
function ColorBands() {
  const [bands, setBands] = useState(['棕', '黑', '红', '金'])
  const [active, setActive] = useState(0)
  const [a, b, m, t] = bands.map(byName)
  const value = (a.digit * 10 + b.digit) * m.mul
  const setBand = (name) => setBands((bs) => bs.map((x, i) => (i === active ? name : x)))
  const X = [210, 262, 314, 400]
  return (
    <Demo title="色环电阻计算器" tip="点电阻上的某一环选中它,再从下面的色卡里挑颜色。或者直接点预设值,看色环怎么变。">
      <svg viewBox="0 0 640 170" className="svg-fig" style={{ marginTop: 10 }} role="img" aria-label={`色环 ${bands.join(' ')},阻值 ${fmtOhm(value)}`}>
        <defs>
          <linearGradient id="res-body" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f0dcae" /><stop offset="0.45" stopColor="#d9bd82" /><stop offset="1" stopColor="#a8894f" />
          </linearGradient>
          <linearGradient id="res-shade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.45" /><stop offset="0.4" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.3" />
          </linearGradient>
          <linearGradient id="res-lead" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#eee" /><stop offset="1" stopColor="#888" />
          </linearGradient>
        </defs>
        <rect x="20" y="76" width="600" height="8" rx="4" fill="url(#res-lead)" />
        <path d="M150 50 q 22 -14 44 0 h 252 q 22 -14 44 0 v 60 q -22 14 -44 0 h -252 q -22 14 -44 0 z" fill="url(#res-body)" />
        {bands.map((name, i) => (
          <g key={i} onClick={() => setActive(i)} style={{ cursor: 'pointer' }}>
            <rect x={X[i]} y={i === 0 || i === 3 ? 46 : 50} width="26" height={i === 0 || i === 3 ? 68 : 60} fill={byName(name).hex} />
            {active === i && <path d={`M${X[i] + 13} 136 l -8 12 h 16 z`} fill="var(--fg-0)" />}
            <rect x={X[i] - 8} y="34" width="42" height="120" fill="transparent" />
          </g>
        ))}
        <path d="M150 50 q 22 -14 44 0 h 252 q 22 -14 44 0 v 60 q -22 14 -44 0 h -252 q -22 14 -44 0 z" fill="url(#res-shade)" pointerEvents="none" />
        <text x="320" y="24" textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--fg-0)">
          {a.digit}{b.digit} × {m.mul >= 1 ? m.mul.toLocaleString('en-US') : m.mul} = {fmtOhm(value)} ± {t.tol}%
        </text>
      </svg>
      <div className="demo-row" role="tablist" aria-label="选择色环">
        {BAND_ROLE.map((r, i) => (
          <button key={r} type="button" role="tab" aria-selected={active === i} className={`preset-chip${active === i ? ' on' : ''}`} onClick={() => setActive(i)}>第 {i + 1} 环:{r}</button>
        ))}
      </div>
      <div className="swatches" role="group" aria-label={`第 ${active + 1} 环颜色`}>
        {BAND_OPTS[active].map((c) => (
          <button key={c.name} type="button" className={`swatch${bands[active] === c.name ? ' on' : ''}`} onClick={() => setBand(c.name)} aria-pressed={bands[active] === c.name}>
            <span className="swatch-dot" style={{ background: c.hex }} />
            <span>{c.name}</span>
            <span className="swatch-val mono">{active < 2 ? c.digit : active === 2 ? `×${c.mul >= 1000 ? `${c.mul / 1000}k` : c.mul}` : `±${c.tol}%`}</span>
          </button>
        ))}
      </div>
      <div className="demo-row">
        <span className="footnote">常用阻值:</span>
        {PRESETS.map(([label, bs]) => (
          <button key={label} type="button" className="preset-chip" onClick={() => setBands(bs)}>{label}</button>
        ))}
      </div>
      <div className="readout">
        <div><div className="r-label">阻值</div><div className="r-value">{fmtOhm(value)}</div></div>
        <div><div className="r-label">实际范围(±{t.tol}%)</div><div className="r-value" style={{ fontSize: 16, lineHeight: 1.7 }}>{fmtOhm(value * (1 - t.tol / 100))} ~ {fmtOhm(value * (1 + t.tol / 100))}</div></div>
        <div>
          <div className="r-label">同阻值的贴片电阻印着</div>
          <div className="r-value"><span className="smd-chip mono">{smdCode(value)}</span></div>
        </div>
      </div>
    </Demo>
  )
}

// ---------- 电容充放电 ----------
const CAPS = [{ value: 0.25, label: '小电容(充得快)' }, { value: 0.8, label: '中等' }, { value: 2.0, label: '大电容(充得慢)' }]
function CapCharge() {
  const [tau, setTau] = useState(0.8)
  const [mode, setMode] = useState('idle') // idle | charge | discharge
  const [vc, setVc] = useState(0)
  const [hist, setHist] = useState([])
  const sim = useRef({ vc: 0, t: 0, hist: [] })
  const box = useRef(null)
  useEffect(() => {
    let raf = 0
    let last = performance.now()
    let visible = true
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
    io.observe(box.current)
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000))
      last = now
      if (!visible) return
      const s = sim.current
      const target = mode === 'charge' ? 5 : mode === 'discharge' ? 0 : s.vc
      s.vc = Math.max(0, s.vc + (target - s.vc) * (1 - Math.exp(-dt / tau)))
      s.t += dt
      s.hist.push(s.vc)
      if (s.hist.length > 360) s.hist.shift()
      setVc(s.vc)
      setHist(s.hist.slice())
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); io.disconnect() }
  }, [mode, tau])
  const fill = Math.max(0, (vc / 5) * 86)
  const led = mode === 'discharge' ? Math.max(0, (vc - 1.6) / 3.4) : 0
  const pts = hist.map((v, i) => `${40 + (i / 360) * 560},${138 - (v / 5) * 110}`).join(' ')
  return (
    <Demo title="电容:一个会充电、会放电的小水池" tip="先点「充电」,看电压怎么爬上去;再点「放电」,让存下的电去点亮 LED。换个大电容再试一次。">
      <div ref={box}>
        <svg viewBox="0 0 640 170" className="svg-fig" style={{ marginTop: 10 }} role="img" aria-label={`电容电压 ${vc.toFixed(2)} 伏`}>
          {/* 电池 */}
          <rect x="30" y="50" width="54" height="80" rx="6" fill="#3a3f47" />
          <rect x="46" y="42" width="22" height="10" rx="2" fill="#9aa0a6" />
          <text x="57" y="95" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">5 V</text>
          <path d="M84 70 H250" fill="none" stroke={mode === 'charge' ? 'var(--amber)' : 'var(--hairline-strong)'} strokeWidth="4" strokeDasharray={mode === 'charge' ? '8 6' : 'none'}>
            {mode === 'charge' && <animate attributeName="stroke-dashoffset" from="14" to="0" dur="0.5s" repeatCount="indefinite" />}
          </path>
          <text x="165" y="60" textAnchor="middle" fontSize="12" fill="var(--fg-2)">充电通路</text>
          {/* 电容:画成一个水位会变的水池 */}
          <rect x="250" y="40" width="90" height="94" rx="8" fill="var(--bg-inset)" stroke="var(--fg-2)" strokeWidth="2" />
          <rect x="254" y={130 - fill} width="82" height={fill} rx="4" fill="var(--sky)" opacity="0.65" />
          <text x="295" y="92" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--fg-0)">{vc.toFixed(2)} V</text>
          <text x="295" y="152" textAnchor="middle" fontSize="12" fill="var(--fg-2)">电容</text>
          <path d="M340 70 H520" fill="none" stroke={mode === 'discharge' && led > 0 ? 'var(--amber)' : 'var(--hairline-strong)'} strokeWidth="4" strokeDasharray={mode === 'discharge' ? '8 6' : 'none'}>
            {mode === 'discharge' && led > 0 && <animate attributeName="stroke-dashoffset" from="14" to="0" dur="0.5s" repeatCount="indefinite" />}
          </path>
          <text x="430" y="60" textAnchor="middle" fontSize="12" fill="var(--fg-2)">放电通路</text>
          {/* LED */}
          <circle cx="560" cy="80" r={26 + led * 22} fill="#ff5a3d" opacity={led * 0.35} />
          <circle cx="560" cy="80" r="22" fill={`color-mix(in srgb, #ff5a3d ${Math.round(25 + led * 75)}%, #5a2a22)`} stroke="#fff" strokeWidth="2" />
          <text x="560" y="130" textAnchor="middle" fontSize="12" fill="var(--fg-2)">LED</text>
        </svg>
        <svg viewBox="0 0 640 160" className="svg-fig" role="img" aria-label="电容电压随时间变化的曲线">
          <line x1="40" y1="138" x2="600" y2="138" stroke="var(--hairline-strong)" />
          <line x1="40" y1="28" x2="600" y2="28" stroke="var(--hairline-strong)" strokeDasharray="4 5" />
          <text x="34" y="32" textAnchor="end" fontSize="11" fill="var(--fg-2)">5V</text>
          <text x="34" y="142" textAnchor="end" fontSize="11" fill="var(--fg-2)">0V</text>
          <polyline points={pts} fill="none" stroke="var(--sky)" strokeWidth="2.5" strokeLinejoin="round" />
          <text x="600" y="154" textAnchor="end" fontSize="11" fill="var(--fg-2)">时间 →</text>
        </svg>
      </div>
      <div className="demo-row">
        <button type="button" className={`runner-btn${mode === 'charge' ? '' : ' ghost'}`} onClick={() => setMode('charge')}>⚡ 充电</button>
        <button type="button" className={`runner-btn${mode === 'discharge' ? '' : ' ghost'}`} onClick={() => setMode('discharge')}>💡 放电(点亮 LED)</button>
        <Chips value={tau} onChange={setTau} label="电容大小" options={CAPS} />
      </div>
    </Demo>
  )
}

export default function Passives() {
  return (
    <>
      <Section title="先补三个词:电压、电流、电阻">
        <P>
          要认识板子上的零件,绕不开三个最基本的概念。别怕,不用公式推导——把电想成<strong>水</strong>就行。
        </P>
        <Table
          heads={['电学量', '符号 / 单位', '水的比喻', '在开发板上']}
          rows={[
            ['电压', 'U,伏特(V)', '水压 / 水位的高度差:推动水流的「劲儿」', 'USB 提供 5 V,单片机用 3.3 V'],
            ['电流', 'I,安培(A)', '每秒流过的水量', '一颗 LED 约 0.01 A(10 mA)'],
            ['电阻', 'R,欧姆(Ω)', '水管的粗细:越细越难流', 'LED 旁边那颗是 330 Ω'],
          ]}
        />
        <OhmPipe />
        <P>
          三者的关系只有一句话:<strong>电流 = 电压 ÷ 电阻</strong>(<C>I = U / R</C>),这就是欧姆定律。
          整个电子世界最常用的一条公式,而且你刚才已经用滑块验证过了。
        </P>
        <Note kind="info" title="单位前面的 k、m、µ 是什么?">
          电子里的数值跨度很大,所以常用前缀缩写:<C>k</C> = 千(1 kΩ = 1000 Ω),<C>M</C> = 百万;
          <C>m</C> = 千分之一(1 mA = 0.001 A),<C>µ</C> = 百万分之一,<C>n</C> = 十亿分之一,<C>p</C> = 万亿分之一。
          电容的单位「法拉」太大,实际用的都是 µF、nF、pF。
        </Note>
      </Section>

      <Section title="电阻:给电流设卡的「水阀」">
        <P>
          电阻是板子上最简单的零件:它只做一件事——<strong>阻碍电流</strong>。听起来没用,其实处处离不开:
          LED 直接接电源会瞬间烧掉,串一颗电阻把电流限制在安全范围就没事了(第 7 课你会亲手烧一颗)。
        </P>
        <P>
          直插电阻太小,印不下数字,于是用<strong>色环</strong>表示阻值:前两环是数字,第三环是「后面加几个零」,最后一环是误差。
        </P>
        <ColorBands />
        <Note kind="info" title="贴片电阻怎么读?">
          贴片电阻直接印数字,规则和色环一样:<C>103</C> = 10 后面加 3 个零 = 10 000 Ω = 10 kΩ;
          <C>331</C> = 330 Ω;<C>4R7</C> 里的 R 代表小数点 = 4.7 Ω。开发板上 LED 旁边那颗印的就是 <C>331</C>。
        </Note>
        <Note kind="trap" title="103 不是 103 欧">
          这是新手读贴片电阻最常犯的错。最后一位永远是「零的个数」而不是数值:<C>100</C> 是 10 Ω(10 后面 0 个零),
          <C>101</C> 才是 100 Ω,<C>102</C> 是 1 kΩ。拿不准就用万用表量一下。
        </Note>
      </Section>

      <Section title="电容:能快速充放的小水池">
        <P>
          电容能<strong>存一点电,然后在需要的时候放出来</strong>。它和电池的区别是:存得很少,但充放极快——
          毫秒甚至微秒级。这个特性让它成了「稳定电压」的主力。
        </P>
        <CapCharge />
        <P>
          回想导览课:每颗芯片的电源脚旁边都有一颗小电容。芯片工作时用电忽大忽小,电源线上的电压会跟着抖。
          旁边的小电容平时存满电,芯片突然要电时就近补上——电压就稳住了。这种用法叫<strong>去耦</strong>(或旁路),
          是板子上数量最多的电容。
        </P>
        <Table
          heads={['种类', '长相', '容量', '有极性吗', '常见用途']}
          rows={[
            ['贴片陶瓷电容(MLCC)', '土黄色小方块,没有字', '几 pF ~ 几十 µF', '没有,随便焊', '芯片旁边去耦、晶振旁边'],
            ['铝电解电容', '圆筒,印着容量和耐压', '几 µF ~ 几千 µF', '有!焊反会炸', '电源入口的「大水库」'],
            ['钽电容', '黄色 / 黑色小方块,一端有线', '几 µF ~ 几百 µF', '有!有线的一端是正极', '体积小又要大容量的地方'],
          ]}
        />
        <Note kind="trap" title="贴片电容上没有字,别跟电阻搞混">
          贴片电阻是<strong>黑色、有数字</strong>的;贴片陶瓷电容是<strong>土黄色、光秃秃</strong>的。
          电容没印容量,一旦从料带上取下来混在一起就分不清了——所以焊接时一次只拿一种,用完再拿下一种。
        </Note>
      </Section>

      <Section title="电感:有惯性的「水车」">
        <P>
          电感就是一圈线圈。水流推着一个沉重的水车转:刚开始推不动(电流不能突然变大),转起来之后又停不下来(电流不能突然变小)。
          一句话——<strong>电感阻碍电流的变化</strong>。它在入门开发板上不常见,主要出现在开关电源和无线电路里。
        </P>
        <Table
          heads={['零件', '位号', '一句话', '记忆点']}
          rows={[
            ['电阻', 'R', '阻碍电流', '水阀:限流、分压'],
            ['电容', 'C', '阻碍电压的突变', '水池:储能、稳压、滤波'],
            ['电感', 'L', '阻碍电流的突变', '水车:续流、滤波'],
          ]}
        />
        <P>这三样合称<strong>无源器件</strong>——它们不需要供电就能发挥作用,也不会「放大」任何东西。下一课的主角则是需要供电才能干活的有源器件。</P>
        <Quiz
          question={'一颗贴片电阻上印着 472,它的阻值是多少?'}
          options={[
            { text: '472 Ω' },
            { text: '47 Ω' },
            { text: '4.7 kΩ(4700 Ω)', correct: true },
            { text: '47 kΩ' },
          ]}
          explain="前两位 47 是有效数字,第三位 2 表示后面加 2 个零:47 → 4700 Ω = 4.7 kΩ。同理 103 = 10 kΩ,220 = 22 Ω。"
        />
      </Section>
    </>
  )
}
