import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import { useLang } from '../i18n/LangContext.jsx'

// ============================================================
// Recharts 损失下降曲线 —— 图表库示范组件
// data: [{ step: number, loss: number }, ...]
// 颜色走设计 token（var(--xxx)），自动跟随深浅色主题
// ============================================================
export default function LossChart({ data, height = 150 }) {
  const zh = useLang().lang !== 'en'
  return (
    <div style={{ width: '100%', height, marginTop: 10 }}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 6, right: 8, bottom: 0, left: -6 }}>
          <CartesianGrid stroke="var(--hairline)" vertical={false} />
          <XAxis
            dataKey="step"
            tick={{ fontSize: 10, fill: 'var(--fg-2)' }}
            stroke="var(--hairline-strong)"
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 10, fill: 'var(--fg-2)' }}
            stroke="var(--hairline-strong)"
            tickLine={false}
            width={36}
            tickFormatter={(v) => Number(v).toFixed(1)}
            domain={[0, 'auto']}
          />
          <Tooltip
            contentStyle={{
              background: 'var(--bg-lift)',
              border: '1px solid var(--hairline-strong)',
              borderRadius: 12,
              fontSize: 12,
              color: 'var(--fg-0)',
            }}
            labelFormatter={(v) => (zh ? `第 ${v} 步` : `Step ${v}`)}
            formatter={(v) => [Number(v).toFixed(3), zh ? '损失' : 'Loss']}
          />
          <Line
            type="monotone"
            dataKey="loss"
            stroke="var(--sky)"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
