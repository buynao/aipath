import { useEffect, useRef } from 'react'
import { makeTopCanvas } from '../three/textures.js'
import { BOARD } from '../three/design.js'

// 开发板正面的 2D 俯视图(没焊零件的光板),上面可以叠加按毫米坐标定位的子元素
export default function BoardFlat({ children, label = '开发板光板俯视图' }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = makeTopCanvas('green', 18)
    c.className = 'board-flat-canvas'
    ref.current.prepend(c)
    return () => c.remove()
  }, [])
  return (
    <div className="board-flat" ref={ref} role="group" aria-label={label}>
      {children}
    </div>
  )
}

// 毫米坐标 → 百分比定位
export function at(x, y) {
  return { left: `${((x + BOARD.w / 2) / BOARD.w) * 100}%`, top: `${((y + BOARD.h / 2) / BOARD.h) * 100}%` }
}
