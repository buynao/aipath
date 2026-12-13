import { useSyncExternalStore } from 'react'

const KEY = 'learn-esp32:completed'

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    return new Set(raw ? JSON.parse(raw) : [])
  } catch {
    return new Set()
  }
}

let snapshot = load()
const listeners = new Set()

function subscribe(fn) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

export function isDone(id) {
  return snapshot.has(id)
}

export function count() {
  return snapshot.size
}

export function toggle(id) {
  const next = new Set(snapshot)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  snapshot = next
  try {
    localStorage.setItem(KEY, JSON.stringify([...next]))
  } catch {
    // 隐私模式下 localStorage 不可写,忽略即可
  }
  listeners.forEach((fn) => fn())
}

// 组件内使用:同页内任意组件 toggle 后自动重渲染
export function useProgress() {
  const completed = useSyncExternalStore(subscribe, () => snapshot)
  return {
    completed,
    isDone: (id) => completed.has(id),
    toggle,
    count: completed.size,
  }
}
