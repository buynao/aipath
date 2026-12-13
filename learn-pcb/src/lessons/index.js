import { lazy } from 'react'

// 模块分组:初识 → 板子本身 → 元器件 → 开发板怎么工作 → 动手焊接 → 从想法到成品
export const MODULES = [
  { key: 'intro', title: '初识电路板', blurb: '先回答两个最朴素的问题:这块绿色的板子到底是什么?上面那些小东西各自在干嘛?' },
  { key: 'board', title: '板子本身', blurb: '把板子一层层揭开:铜箔、阻焊、丝印、走线和过孔——看懂「电的马路」是怎么修的' },
  { key: 'parts', title: '元器件', blurb: '电阻、电容、二极管、芯片……住在板子上的居民,以及它们五花八门的「户型」(封装)' },
  { key: 'work', title: '开发板怎么工作', blurb: '电从 USB 进来之后发生了什么?单片机怎么点亮一颗 LED?信号长什么样?' },
  { key: 'solder', title: '动手:电烙铁与焊接', blurb: '认识工具、在浏览器里练手感、学会分辨好焊点与坏焊点——拿起烙铁前的全部准备' },
  { key: 'make', title: '从想法到成品', blurb: '一块板子怎么从原理图变成实物,以及第一次上电不亮时怎么用万用表查出原因' },
]

// 课程目录:level 是难度(1–3),minutes 是预计时长,play 是本课的核心互动
export const LESSONS = [
  { id: 'what', no: 1, module: 'intro', title: 'PCB 是什么:没有它的世界有多乱', desc: '从一团飞线到一块板子——PCB 解决了什么问题,你身边哪里有它', minutes: 10, level: 1, play: '3D 开发板', component: lazy(() => import('./What.jsx')) },
  { id: 'tour', no: 2, module: 'intro', title: '开发板导览:每个零件在干嘛', desc: '逐个点开 USB 口、稳压芯片、单片机、晶振、LED、按键、排针,建立整体地图', minutes: 15, level: 1, play: '3D 点选导览', component: lazy(() => import('./Tour.jsx')) },
  { id: 'layers', no: 3, module: 'board', title: '把板子切开:一层一层看', desc: '丝印、阻焊、铜箔、FR-4 基材——拉开滑块,看一块板子是怎么叠出来的', minutes: 15, level: 1, play: '3D 爆炸图', component: lazy(() => import('./Layers.jsx')) },
  { id: 'traces', no: 4, module: 'board', title: '走线、焊盘与过孔:电的马路', desc: '走线为什么有粗有细、焊盘是什么、电怎么从正面钻到背面', minutes: 15, level: 1, play: '3D 过孔剖面', component: lazy(() => import('./Traces.jsx')) },
  { id: 'silk', no: 5, module: 'board', title: '读懂丝印:板子上的「路牌」', desc: 'R1、C3、U1 是什么意思,正负极和 1 脚怎么认,拿到陌生板子怎么读', minutes: 12, level: 1, play: '位号翻译器', component: lazy(() => import('./Silk.jsx')) },
  { id: 'passives', no: 6, module: 'parts', title: '电阻、电容、电感:三个基础居民', desc: '水管比喻讲清电压电流电阻,动手读色环、读贴片丝印、看电容充放电', minutes: 20, level: 2, play: '色环计算器', component: lazy(() => import('./Passives.jsx')) },
  { id: 'semis', no: 7, module: 'parts', title: '二极管、LED、三极管与芯片', desc: '单行道、会发光的单行道、电控开关,以及把几十亿个开关塞进一粒米的芯片', minutes: 20, level: 2, play: 'LED 限流实验', component: lazy(() => import('./Semis.jsx')) },
  { id: 'packages', no: 8, module: 'parts', title: '封装:同一个零件的不同「户型」', desc: '直插与贴片、0805 有多小、DIP / SOIC / QFP 怎么认——3D 转着看', minutes: 15, level: 2, play: '3D 封装陈列', component: lazy(() => import('./Packages.jsx')) },
  { id: 'power', no: 9, module: 'work', title: '电从哪来:跟着电流走一遍', desc: 'USB 5V → 防反二极管 → 稳压芯片 → 3.3V → 单片机,一步一步点亮整块板', minutes: 15, level: 2, play: '3D 电流动画', component: lazy(() => import('./Power.jsx')) },
  { id: 'mcu', no: 10, module: 'work', title: '大脑:单片机与 GPIO', desc: '单片机里有什么、引脚的高低电平、用一行代码让板载 LED 闪起来', minutes: 20, level: 2, play: '点灯模拟器', component: lazy(() => import('./Mcu.jsx')) },
  { id: 'signals', no: 11, module: 'work', title: '信号长什么样:数字、模拟与 PWM', desc: '0 和 1 的波形、用 PWM「假装」出亮度、串口是怎么一位一位发字符的', minutes: 20, level: 3, play: 'PWM + 串口波形', component: lazy(() => import('./Signals.jsx')) },
  { id: 'tools', no: 12, module: 'solder', title: '焊接工具全家福', desc: '电烙铁的结构与温度、焊锡丝、助焊剂、吸锡器、镊子,以及必须知道的安全事项', minutes: 15, level: 1, play: '3D 电烙铁', component: lazy(() => import('./Tools.jsx')) },
  { id: 'solder', no: 13, module: 'solder', title: '焊接模拟器:焊好一排排针', desc: '加热 → 送锡 → 撤锡 → 撤烙铁。在浏览器里练「五步法」,系统给每个焊点打分', minutes: 20, level: 2, play: '3D 焊接模拟', component: lazy(() => import('./Solder.jsx')) },
  { id: 'joints', no: 14, module: 'solder', title: '好焊点与坏焊点', desc: '虚焊、冷焊、连锡、锡多锡少长什么样——切开剖面看,再学贴片焊接与拆焊', minutes: 15, level: 2, play: '3D 焊点剖面', component: lazy(() => import('./Joints.jsx')) },
  { id: 'flow', no: 15, module: 'make', title: '一块板是怎么造出来的', desc: '原理图 → 布局布线 → Gerber → 工厂打样 → 焊接,原理图和实物一一对应着看', minutes: 20, level: 2, play: '原理图 ⇄ 实物联动', component: lazy(() => import('./Flow.jsx')) },
  { id: 'debug', no: 16, module: 'make', title: '第一次上电:用万用表排错', desc: '板子不亮别慌——拿起虚拟万用表,顺着电源一路量下去,找出故障点', minutes: 20, level: 3, play: '万用表排错', component: lazy(() => import('./Debug.jsx')) },
]

// 规划中的后续课程(先占位,不可点击)
export const PLANNED = [
  { no: 17, title: '用 KiCad 画你的第一块板', desc: '从原理图到 Gerber 的完整软件流程,做一块 LED 小夜灯' },
  { no: 18, title: '回流焊与热风枪', desc: '锡膏、钢网、加热台——批量焊贴片的正规方法' },
  { no: 19, title: '示波器入门', desc: '把这一课里画出来的波形,在真仪器上亲眼看一遍' },
]

export function getLesson(id) {
  return LESSONS.find((l) => l.id === id)
}
