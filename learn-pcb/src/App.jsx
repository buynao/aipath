import { HashRouter, Routes, Route, Link } from 'react-router-dom'
import Home from './pages/Home.jsx'
import LessonPage from './pages/LessonPage.jsx'
import { LESSONS } from './lessons/index.js'

export default function App() {
  return (
    <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <nav className="nav">
        <div className="nav-inner">
          <Link className="brand" to="/">
            <span className="brand-dot">板</span>看得见的 PCB
          </Link>
          <div className="nav-links">
            <Link to="/">大纲</Link>
            <Link to={`/lesson/${LESSONS[0].id}`}>开始学习</Link>
          </div>
        </div>
      </nav>

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/lesson/:id" element={<LessonPage />} />
      </Routes>

      <footer>
        <div className="container">
          <span>看得见的 PCB — 写给零基础新手的开发板可视化课程</span>
          <span>3D 模型为教学示意 · 真实焊接请戴护目镜、保持通风</span>
        </div>
      </footer>
    </HashRouter>
  )
}
