import { useEffect, useMemo, useRef, useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, Chips, Slider } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Code from '../components/Code.jsx'
import { simulate, metrics, PRESETS, drift } from '../lib/pidSim.js'

// ---------- 编码器:码盘 + A/B 两路方波 ----------
function Encoder() {
  const [rpm, setRpm] = useState(30)
  const [ang, setAng] = useState(0)
  const [count, setCount] = useState(0)
  const st = useRef({ ang: 0, count: 0 })
  const box = useRef(null)
  const SLOTS = 12
  useEffect(() => {
    let raf = 0
    let last = performance.now()
    let visible = true
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
    io.observe(box.current)
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      if (!visible) return
      const s = st.current
      const before = Math.floor((s.ang / 360) * SLOTS * 4)
      s.ang += (rpm / 60) * 360 * dt * 0.25   // 放慢 4 倍,看得清
      const after = Math.floor((s.ang / 360) * SLOTS * 4)
      s.count += after - before
      setAng(s.ang)
      setCount(s.count)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); io.disconnect() }
  }, [rpm])
  // A、B 两个传感器相差 1/4 个格子
  const phase = (off) => {
    const k = (((ang / 360) * SLOTS + off) % 1 + 1) % 1
    return k < 0.5 ? 1 : 0
  }
  const wave = (off) => {
    let d = ''
    for (let i = 0; i <= 200; i++) {
      const a = ang - (200 - i) * 0.6 * Math.sign(rpm || 1)
      const k = (((a / 360) * SLOTS + off) % 1 + 1) % 1
      d += `${i ? 'L' : 'M'}${40 + i * 2.6} ${k < 0.5 ? 0 : 26}`
    }
    return d
  }
  return (
    <Demo title="编码器:数一数转了多少格" tip="电机轴上装一个带缝的码盘,两个传感器 A、B 错开 1/4 格。拖动滑块改变转速和方向,看两路方波谁先谁后。">
      <div ref={box} className="demo-grid" style={{ gridTemplateColumns: '180px 1fr', alignItems: 'center' }}>
        <svg viewBox="0 0 180 180" role="img" aria-label="编码器码盘">
          <g transform={`rotate(${ang} 90 90)`}>
            <circle cx="90" cy="90" r="78" fill="#2f3236" />
            {Array.from({ length: SLOTS }, (_, i) => (
              <path key={i} d="M90 16 L98 16 L96 40 L84 40 L82 16 Z" fill="var(--bg-card)" transform={`rotate(${(i * 360) / SLOTS} 90 90)`} />
            ))}
            <circle cx="90" cy="90" r="18" fill="#c9ccd0" />
          </g>
          <rect x="80" y="2" width="20" height="14" rx="3" fill={phase(0) ? '#ffb01f' : '#5b5f66'} />
          <text x="70" y="12" textAnchor="end" fontSize="11" fill="var(--fg-1)">A</text>
          <rect x="157" y="80" width="14" height="20" rx="3" fill={phase(0.25) ? '#2a62c9' : '#5b5f66'} />
          <text x="164" y="116" textAnchor="middle" fontSize="11" fill="var(--fg-1)">B</text>
        </svg>
        <div>
          <svg viewBox="0 0 580 90" className="svg-fig" role="img" aria-label="A B 两路方波">
            <text x="0" y="18" fontSize="12" fontWeight="700" fill="#d08a12">A</text>
            <path d={wave(0)} transform="translate(0 6)" fill="none" stroke="#ffb01f" strokeWidth="2.5" />
            <text x="0" y="66" fontSize="12" fontWeight="700" fill="#2a62c9">B</text>
            <path d={wave(0.25)} transform="translate(0 52)" fill="none" stroke="#2a62c9" strokeWidth="2.5" />
          </svg>
          <div className="readout" style={{ marginTop: 6 }}>
            <div><div className="r-label">计数(每格 4 次)</div><div className="r-value mono">{count}</div></div>
            <div><div className="r-label">方向</div><div className="r-value">{rpm === 0 ? '停' : rpm > 0 ? 'A 先变 → 正转' : 'B 先变 → 反转'}</div></div>
          </div>
        </div>
      </div>
      <Slider label="转速" value={rpm} min={-60} max={60} step={5} onChange={setRpm} format={(v) => `${v} rpm`} />
    </Demo>
  )
}

// ---------- PID 调参台 ----------
function Tuner() {
  const [kp, setKp] = useState(0.6)
  const [ki, setKi] = useState(0)
  const [kd, setKd] = useState(0)
  const [load, setLoad] = useState(false)
  const trace = useMemo(() => simulate({ kp, ki, kd, load }), [kp, ki, kd, load])
  const m = useMemo(() => metrics(trace), [trace])
  const W = 560, H = 180, X0 = 50, Y0 = 200
  const sx = (t) => X0 + (t / 4) * W
  const sy = (v) => Y0 - (v / 220) * H
  const line = (k) => trace.map((p, i) => `${i ? 'L' : 'M'}${sx(p.t).toFixed(1)} ${sy(Math.max(-10, Math.min(220, p[k]))).toFixed(1)}`).join(' ')
  const preset = Object.entries(PRESETS).find(([, p]) => p.kp === kp && p.ki === ki && p.kd === kd)?.[0]
  const pick = (k) => { const p = PRESETS[k]; setKp(p.kp); setKi(p.ki); setKd(p.kd) }
  const verdict = m.wobble > 20 ? ['bad', '一直在来回震荡,停不下来'] : Math.abs(m.error) > 8 ? ['bad', `始终差 ${Math.round(m.error)} rpm 到不了目标`] : m.overshoot > 20 ? ['warn', `冲过头 ${Math.round(m.overshoot)}%,像急刹车前先窜一下`] : ['ok', '又快又稳,没有误差']
  return (
    <Demo title="PID 调参台" tip="目标:让轮子在 0.3 秒时从 0 加速到 120 rpm 并稳住。先点几个预设看看典型问题,再自己拖滑块调。打开「加负载」模拟小车突然爬坡。">
      <div className="demo-row">
        <Chips value={preset} onChange={pick} label="预设" options={Object.entries(PRESETS).map(([value, p]) => ({ value, label: p.label }))} />
        <button type="button" className={`preset-chip${load ? ' on' : ''}`} aria-pressed={load} onClick={() => setLoad(!load)}>{load ? '已加负载(2.4 秒起)' : '加负载'}</button>
      </div>
      <svg viewBox="0 0 640 230" className="svg-fig" style={{ marginTop: 10 }} role="img" aria-label="转速响应曲线">
        <rect x={X0} y={Y0 - H} width={W} height={H} fill="var(--bg-inset)" />
        {[0, 60, 120, 180].map((v) => <g key={v}><line x1={X0} y1={sy(v)} x2={X0 + W} y2={sy(v)} stroke="var(--hairline)" /><text x={X0 - 6} y={sy(v) + 4} textAnchor="end" fontSize="11" fill="var(--fg-2)">{v}</text></g>)}
        {[0, 1, 2, 3, 4].map((t) => <text key={t} x={sx(t)} y={Y0 + 16} textAnchor="middle" fontSize="11" fill="var(--fg-2)">{t} s</text>)}
        {load && <rect x={sx(2.4)} y={Y0 - H} width={sx(4) - sx(2.4)} height={H} fill="var(--terracotta-bg)" />}
        <path d={line('sp')} fill="none" stroke="var(--fg-2)" strokeWidth="2" strokeDasharray="6 5" />
        <path d={line('w')} fill="none" stroke="var(--sky)" strokeWidth="2.5" />
        <text x={X0 + W - 4} y={Y0 - H + 14} textAnchor="end" fontSize="11" fill="var(--fg-2)">虚线:目标 · 蓝线:实际转速(rpm)</text>
      </svg>
      <Slider label="Kp 比例" value={kp} min={0} max={5} step={0.1} onChange={setKp} format={(v) => v.toFixed(1)} />
      <Slider label="Ki 积分" value={ki} min={0} max={12} step={0.5} onChange={setKi} format={(v) => v.toFixed(1)} />
      <Slider label="Kd 微分" value={kd} min={0} max={0.1} step={0.002} onChange={setKd} format={(v) => v.toFixed(3)} />
      <div className="readout">
        <div><div className="r-label">稳态误差</div><div className={`r-value ${Math.abs(m.error) > 8 ? 'bad' : 'ok'}`}>{Math.round(m.error)} rpm</div></div>
        <div><div className="r-label">超调</div><div className={`r-value ${m.overshoot > 20 ? 'warn' : ''}`}>{Math.round(m.overshoot)}%</div></div>
        <div><div className="r-label">抖动幅度</div><div className={`r-value ${m.wobble > 20 ? 'bad' : ''}`}>±{Math.round(m.wobble / 2)} rpm</div></div>
        {load && <div><div className="r-label">加负载后的误差</div><div className={`r-value ${Math.abs(m.errorLoad) > 8 ? 'bad' : 'ok'}`}>{Math.round(m.errorLoad)} rpm</div></div>}
      </div>
      <div className={`coach ${verdict[0] === 'ok' ? 'ok' : 'warn'}`} role="status" style={{ fontWeight: 500 }}><span className="coach-no">{verdict[0] === 'ok' ? '✓' : '!'}</span><span>{verdict[1]}</span></div>
    </Demo>
  )
}

// ---------- 走直线 ----------
function Straight() {
  const open = useMemo(() => drift(false), [])
  const closed = useMemo(() => drift(true), [])
  const path = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${(40 + x * 6.5).toFixed(1)} ${(60 + y * 6.5).toFixed(1)}`).join(' ')
  return (
    <Demo title="为什么小车走不直" tip="两个轮子收到同样的 PWM,但右轮天生慢 12%(便宜电机很常见)。俯视看 3.5 秒里的行驶轨迹。">
      <svg viewBox="0 0 640 250" className="svg-fig" style={{ marginTop: 10 }} role="img" aria-label="开环与闭环的行驶轨迹">
        <line x1="40" y1="60" x2="620" y2="60" stroke="var(--hairline-strong)" strokeDasharray="6 6" />
        <text x="620" y="52" textAnchor="end" fontSize="11" fill="var(--fg-2)">理想的直线</text>
        <path d={path(open)} fill="none" stroke="var(--terracotta)" strokeWidth="3" />
        <path d={path(closed)} fill="none" stroke="var(--sage)" strokeWidth="3" />
        <circle cx="40" cy="60" r="7" fill="var(--fg-0)" />
        <text x="40" y="40" textAnchor="middle" fontSize="11" fill="var(--fg-1)">起点</text>
        <text x={30 + open.at(-1)[0] * 6.5} y={64 + open.at(-1)[1] * 6.5} textAnchor="end" fontSize="12" fontWeight="700" fill="var(--terracotta)">开环:同样的 PWM → 偏了 {Math.round(open.at(-1)[1])} cm</text>
        <text x={Math.min(470, 44 + closed.at(-1)[0] * 6.5 - 160)} y={90} fontSize="12" fontWeight="700" fill="var(--sage)">闭环:两边都用 PID 稳在 120 rpm</text>
      </svg>
    </Demo>
  )
}

export default function Pid() {
  return (
    <>
      <Section title="开环与闭环">
        <P>
          第 13 课的小车,控制电机只有一句 <C>ledcWrite(PWMA, 速度)</C>:给多少 PWM 全凭感觉,至于轮子实际转得多快,程序<strong>根本不知道</strong>。
          这叫<strong>开环控制</strong>。电池电量下降、地毯比地板阻力大、两个电机做工有差别——实际速度都会跑偏,而程序毫无察觉。
        </P>
        <Straight />
        <P>
          解决的办法是<strong>闭环控制</strong>:先<strong>测</strong>出实际转速,和目标<strong>比较</strong>,再根据差多少<strong>修正</strong> PWM,每秒重复上百次。
          要测转速,电机上得有一只「眼睛」——编码器。
        </P>
      </Section>

      <Section title="编码器:测出轮子转了多少">
        <P>
          常见的 TT 编码器电机、N20 编码器电机,在电机尾部装了一个磁环或码盘,配两个霍尔传感器。轮子每转一圈,传感器输出固定数量的脉冲。
          <strong>数一段时间里有多少个脉冲</strong>,就知道转速;<strong>看 A、B 两路谁先变</strong>,就知道方向——这叫正交编码。
        </P>
        <Encoder />
        <Code title="用 ESP32 的硬件计数器读编码器(ESP32Encoder 库)" code={`#include <ESP32Encoder.h>
ESP32Encoder enc;

void setup() {
  Serial.begin(115200);
  enc.attachFullQuad(18, 19);       // A 接 GPIO18,B 接 GPIO19;硬件计数,不占 CPU
  enc.clearCount();
}

void loop() {
  static long last = 0;
  long now = enc.getCount();
  // 每 100 ms 算一次:脉冲数 ÷ 每圈脉冲数 × 600 = rpm
  Serial.printf("rpm = %.1f\\n", (now - last) / 1320.0 * 600);
  last = now;
  delay(100);                       // 仅为演示;真项目里用第 11 课的 millis 写法
}`} lines={[5]} />
        <Note kind="info" title="每圈多少个脉冲,要看手册">
          电机本身的编码器每圈可能只有十几个脉冲,但它装在减速齿轮<strong>前面</strong>。比如 11 线编码器、减速比 1:30、四倍频计数,
          轮子每转一圈就是 11 × 30 × 4 = 1320 个计数——上面代码里的 1320 就是这么来的。换电机时务必按自己的型号重新算。
        </Note>
      </Section>

      <Section title="PID:比例、积分、微分">
        <P>
          有了实际转速,怎么根据误差决定 PWM?最经典的答案是 <strong>PID</strong>,三项加起来就是输出:
        </P>
        <Table
          heads={['项', '看什么', '作用', '太大会怎样']}
          rows={[
            ['P 比例', '现在差多少', '差得越多,用力越大', '用力过猛,来回震荡'],
            ['I 积分', '一直以来累计差了多少', '消除「总是差一点」的稳态误差;扛住负载', '积累太多,冲过头(超调)'],
            ['D 微分', '误差变化得多快', '提前刹车,抑制过冲', '把测量噪声放大,输出乱抖'],
          ]}
        />
        <Tuner />
        <Analogy>
          PID 像<strong>开车跟前车保持距离</strong>:P 是「离得越远踩油门越深」;I 是「已经落后好一阵了,再多加点油」——
          要是一直上坡,光靠 P 永远追不上,I 会慢慢补够;D 是「快追上了,接近得太快,提前松油门」,防止追尾。
        </Analogy>
        <Code title="一个够用的 PID(每 10 ms 跑一次)" code={`float kp = 0.8, ki = 3.0, kd = 0.0;
float integral = 0, prevErr = 0;

int pidStep(float target, float measured, float dt) {
  float err = target - measured;
  integral = constrain(integral + err * dt, -150, 150);   // 积分限幅,防止「积分饱和」
  float deriv = (err - prevErr) / dt;
  prevErr = err;
  float out = kp * err + ki * integral + kd * deriv;
  return constrain((int)out, -100, 100);                   // 输出就是 -100~100 的 PWM 百分比
}`} lines={[5]} />
        <Note kind="trap" title="调参顺序:先 P,再 I,最后才考虑 D">
          先把 I、D 设为 0,从小往大加 P,直到响应够快、刚开始有一点震荡,再退回一些;然后加 I 消除误差,看到超调明显就减小;
          D 最后加、少量加——对轮速控制来说,<strong>PI 通常就够了</strong>,D 更多用在位置控制和平衡车这类有惯性的系统上。
          调参台里「加了很大的 D」那个预设,就是编码器的量化噪声被 D 放大后的样子。
        </Note>
        <Note kind="warn" title="控制周期要固定">
          PID 公式里有 dt。如果有时 10 ms 跑一次、有时被网页请求耽误到 80 ms,积分和微分就全乱了。
          把 PID 放进第 11 课的 FreeRTOS 任务里用 <C>vTaskDelayUntil</C> 定时执行,或者用硬件定时器。
        </Note>
        <Quiz
          question={'只用 P 控制时,小车平地上能跑到接近目标速度,但一爬坡就明显变慢、始终达不到目标。应该加哪一项?'}
          options={[
            { text: '把 P 加大十倍' },
            { text: '加 I(积分):持续的误差会被不断累加,直到输出足够大', correct: true },
            { text: '加 D(微分)' },
            { text: '换一个更快的 ESP32' },
          ]}
          explain="纯 P 控制必须「有误差才有输出」,负载越大,需要的误差就越大——这就是稳态误差。I 项把误差随时间累积起来,只要还有一点点误差,输出就会继续增加,直到误差归零。P 加太大会引发震荡;D 只对变化起作用,解决不了恒定的误差。"
        />
      </Section>
    </>
  )
}
