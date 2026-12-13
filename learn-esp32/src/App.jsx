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
            <span className="brand-dot">32</span>动手玩 ESP32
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
          <span>动手玩 ESP32 — 写给新手的 ESP32 项目课 · 姊妹课程「看得见的 PCB」</span>
          <span>代码基于 Arduino-ESP32 3.x · 3D 模型为教学示意</span>
        </div>
      </footer>
    </HashRouter>
  )
}
