import { useEffect, useRef, useState } from 'react'

// three.js 场景的 React 外壳:负责挂载 / 销毁、缩放按钮、操作提示、WebGL 不可用时的兜底。
// create(container, opts) 必须返回 { stage, dispose, ...api };拿到的 api 通过 onReady 交给课程组件。
export default function Stage3D({ create, opts, height = 460, onReady, hint = '拖动旋转 · 右上角缩放', label, children, tools = true }) {
  const mount = useRef(null)
  const api = useRef(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let scene
    try {
      scene = create(mount.current, opts)
    } catch (e) {
      console.error(e)
      setError(true)
      return undefined
    }
    api.current = scene
    onReady?.(scene)
    return () => {
      onReady?.(null)
      api.current = null
      scene.dispose()
    }
    // 场景只在挂载时创建一次,后续状态变化由课程组件调用 api 命令式更新
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="stage block" style={{ height }} role="group" aria-label={label || '3D 交互演示'}>
      <div ref={mount} className="stage-mount" />
      {error && <div className="stage-error">这台设备的浏览器没有开启 WebGL,3D 演示无法显示。换用新版 Chrome / Safari / Edge 试试。</div>}
      {tools && !error && (
        <div className="stage-tools">
          <button type="button" aria-label="放大" onClick={() => api.current?.stage.zoom(0.78)}>＋</button>
          <button type="button" aria-label="缩小" onClick={() => api.current?.stage.zoom(1.28)}>－</button>
          <button type="button" aria-label="复位视角" onClick={() => api.current?.stage.reset()}>⟲</button>
        </div>
      )}
      {hint && !error && <div className="stage-hint">{hint}</div>}
      {children}
    </div>
  )
}
