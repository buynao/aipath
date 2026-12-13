// ============================================================
// 学习进度：纯本地（localStorage），无账号、无上报。
// 记录每课的状态：visited（打开过）/ done（读到了文末）+ 最近一次打开的课。
// useProgress() 订阅变化，首页 / 侧栏 / 课程页共用同一份数据。
// ============================================================
import { useSyncExternalStore } from 'react'
import { lessons, coreLessons } from './lessons.js'

const KEY = 'aipath-progress'
const EVT = 'aipath-progress-change'
const EMPTY = { done: {}, last: null }

let cache = null

function read() {
  if (cache) return cache
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null')
    cache = raw && typeof raw === 'object' ? { done: raw.done || {}, last: raw.last || null } : EMPTY
  } catch {
    cache = EMPTY
  }
  return cache
}

function write(next) {
  cache = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* 隐私模式等写入失败：本次会话内仍然生效 */
  }
  window.dispatchEvent(new Event(EVT))
}

export function markVisited(slug) {
  const cur = read()
  if (cur.last !== slug) write({ ...cur, last: slug })
}

export function markDone(slug) {
  const cur = read()
  if (!cur.done[slug]) write({ ...cur, done: { ...cur.done, [slug]: true } })
}

export function resetProgress() {
  write({ done: {}, last: null })
}

function subscribe(cb) {
  const onStorage = (e) => {
    if (e.key === KEY) {
      cache = null
      cb()
    }
  }
  window.addEventListener(EVT, cb)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(EVT, cb)
    window.removeEventListener('storage', onStorage)
  }
}

export function useProgress() {
  const state = useSyncExternalStore(subscribe, read, () => EMPTY)
  const doneCount = lessons.filter((l) => state.done[l.slug]).length
  // 「继续学习」落点：最近打开且没读完的课；否则主线里第一节没读完的课
  const last = state.last && lessons.find((l) => l.slug === state.last)
  const resume =
    (last && !state.done[last.slug] ? last : null) ||
    coreLessons.find((l) => !state.done[l.slug]) ||
    lessons.find((l) => !state.done[l.slug]) ||
    null
  return {
    done: state.done,
    isDone: (slug) => !!state.done[slug],
    doneCount,
    started: doneCount > 0 || !!state.last,
    resume,
  }
}
