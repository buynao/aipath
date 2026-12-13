// 直流电机 + 编码器测速 + PID 的离散仿真(10 ms 一步)。纯函数,课程页和单测共用。
// 电机:一阶惯性 + 30 ms 执行延迟 + 死区;测速:编码器在 10 ms 窗口里数脉冲,有量化噪声。
export function simulate({ kp, ki, kd, setpoint = 120, load = false, T = 4, gain = 3 }) {
  const dt = 0.01
  const tau = 0.22
  const n = Math.round(T / dt)
  const delay = [0, 0, 0]
  let w = 0          // 真实转速 rpm
  let meas = 0       // 测到的转速
  let integ = 0
  let prevErr = 0
  const out = []
  for (let i = 0; i <= n; i++) {
    const t = i * dt
    const sp = t < 0.3 ? 0 : setpoint
    // 测速:滤波 + 量化噪声(编码器每 10 ms 只能数整数个脉冲)
    const noise = Math.sin(i * 12.9898) * 43758.5453 % 1
    meas += (w - meas) * 0.6
    const m = Math.round((meas + noise * 3) / 3) * 3
    const err = sp - m
    integ = Math.max(-150, Math.min(150, integ + err * dt))   // 积分限幅,防止「积分饱和」
    const deriv = (err - prevErr) / dt
    prevErr = err
    let u = kp * err + ki * integ + kd * deriv
    u = Math.max(-100, Math.min(100, u))
    delay.push(u)
    const ua = delay.shift()
    const eff = Math.abs(ua) < 8 ? 0 : ua                     // 死区:PWM 太小电机转不动
    const L = load && t > 2.4 ? 70 : 0                        // 2.4 秒时突然加负载(比如爬坡)
    w += ((gain * eff - w - L) / tau) * dt
    out.push({ t, sp, w, u })
  }
  return out
}

export function metrics(trace, setpoint = 120) {
  const after = trace.filter((p) => p.t > 0.3)
  const peak = Math.max(...after.map((p) => p.w))
  const overshoot = Math.max(0, ((peak - setpoint) / setpoint) * 100)
  const tail = trace.filter((p) => p.t > 1.9 && p.t < 2.35)
  const ss = tail.reduce((a, p) => a + p.w, 0) / tail.length
  const settle = after.find((p, i) => after.slice(i).every((q) => q.t > 2.35 || Math.abs(q.w - setpoint) < setpoint * 0.05))
  const loadTail = trace.filter((p) => p.t > 3.5)
  const ssLoad = loadTail.reduce((a, p) => a + p.w, 0) / loadTail.length
  const wobble = Math.max(...tail.map((p) => p.w)) - Math.min(...tail.map((p) => p.w))
  return { overshoot, error: setpoint - ss, settle: settle ? settle.t - 0.3 : null, errorLoad: setpoint - ssLoad, wobble }
}

export const PRESETS = {
  p: { label: '只有 P', kp: 0.6, ki: 0, kd: 0 },
  hot: { label: 'P 太大', kp: 4.5, ki: 0, kd: 0 },
  windup: { label: '积分太猛', kp: 0.6, ki: 10, kd: 0 },
  good: { label: '调好的 PI', kp: 0.8, ki: 3, kd: 0 },
  noisy: { label: '加了很大的 D', kp: 1.2, ki: 3, kd: 0.08 },
}

// 两个轮子:同样的 PWM,右轮天生慢 12%。开环直接给 PWM;闭环用 PID 把两边都拉到同一个转速
export function drift(closed, T = 3.5) {
  const dt = 0.01
  let x = 0, y = 0, a = 0
  const gains = [3, 3 * 0.88]
  const w = [0, 0]
  const integ = [0, 0]
  const pts = [[0, 0]]
  for (let i = 0; i < T / dt; i++) {
    for (let k = 0; k < 2; k++) {
      let u = 40
      if (closed) {
        const e = 120 - w[k]
        integ[k] = Math.max(-150, Math.min(150, integ[k] + e * dt))
        u = Math.max(-100, Math.min(100, 0.8 * e + 3 * integ[k]))
      }
      w[k] += ((gains[k] * u - w[k]) / 0.22) * dt
    }
    const vl = w[0] * 0.2, vr = w[1] * 0.2      // rpm → cm/s(轮径约 6.5 cm)
    a += ((vl - vr) / 14) * dt                  // 轮距 14 cm
    x += Math.cos(a) * ((vl + vr) / 2) * dt
    y += Math.sin(a) * ((vl + vr) / 2) * dt
    if (i % 5 === 0) pts.push([x, y])
  }
  return pts
}
