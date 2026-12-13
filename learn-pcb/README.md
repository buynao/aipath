# 看得见的 PCB — 零基础开发板可视化课程

把学习者当成完全的新手:用一块可以转、可以拆、可以通电的 3D 虚拟开发板「PCB·ONE」,
从「电路板是什么」一路讲到元器件、电源、单片机,再到电烙铁焊接和万用表排错。

技术栈:Vite + React 18 + react-router(HashRouter)+ three.js。设计系统沿用 Paper & Ink。

```bash
npm install
npm run dev -- --port 5193   # 5173 常被别的课程站占用
npm run build                # 产物在 dist/,base 是相对路径,可直接丢到任意静态目录
```

## 课纲(6 模块 16 课)

| 模块 | 课程 | 核心互动 |
| --- | --- | --- |
| 初识电路板 | 01 PCB 是什么 · 02 开发板导览 | 3D 开发板、飞线 vs PCB、12 站点选导览 |
| 板子本身 | 03 分层 · 04 走线焊盘过孔 · 05 读懂丝印 | 7 层爆炸图 + 换阻焊颜色、过孔剖面电流动画、线宽-温升、位号翻译器 |
| 元器件 | 06 电阻电容电感 · 07 二极管 LED 三极管芯片 · 08 封装 | 欧姆定律水管、色环计算器、电容充放电、LED 限流(可烧毁)、3D 封装陈列 |
| 开发板怎么工作 | 09 电源路径 · 10 单片机与 GPIO · 11 信号 | 3D 电流动画、点灯模拟器、PWM、串口波形与波特率错配 |
| 动手:焊接 | 12 工具 · 13 焊接模拟器 · 14 好坏焊点 | 3D 工作台、可玩的焊接模拟(加热/送锡/评分)、焊点剖面标本 |
| 从想法到成品 | 15 制板流程 · 16 万用表排错 | 原理图 ⇄ 实物联动、制板 6 工序、4 块故障板排查 |

## 目录

```
src/
  three/
    design.js      开发板的设计数据(器件摆位、封装焊盘、走线、过孔)——单一数据源
    textures.js    用 2D canvas 把设计数据画成贴图(颜色 / 粗糙度+金属度 / 凹凸 / 分层 / 制板阶段)
    parts.js       元器件 3D 模型库(QFP、SOIC、0805、电解电容、USB-C、排针……)
    board.js       组装整块开发板
    solder.js      电烙铁、焊锡丝、焊点几何
    stage.js       通用舞台:渲染器、环境光、轨道控制、离屏暂停、销毁
    fx.js          光晕、烟雾、跟随 3D 锚点的 HTML 标签
    scenes/        每个互动一个场景:hero / boardScene / layers / via / packages / tools / solderSim / joints / debug
  components/      Stage3D(three 场景的 React 外壳)、teach(排版件)、Quiz、BoardFlat(2D 光板)
  lessons/         index.js(课纲注册表)+ reading.js(导读)+ 每课一个 jsx
  pages/           Home / LessonPage
```

## 约定

- **改板子只改 `design.js`**。贴图、3D 器件、2D 光板、电流高亮、测试点都从它派生,坐标是毫米、原点在板中心。
- 场景是框架无关的命令式控制器:`createXxxScene(container, opts)` 返回 `{ stage, dispose, ...api }`,
  React 侧通过 `<Stage3D create={...} onReady={setScene} />` 拿到 api,在 `useEffect` 里调用。
- 滚轮留给页面滚动,3D 缩放走舞台右上角的按钮;动画只在舞台滚进视口时运行。
- 新增课程:写 `lessons/Xxx.jsx` → 在 `lessons/index.js` 注册 → 在 `lessons/reading.js` 补导读。
  每课至少 1 个互动、1 个 Quiz、2 个 Note(含一个「新手易踩的坑」)。
