import { lazy } from 'react'

// 模块分组:认识它 → 输入输出 → 通信总线 → 联网 → 写可靠的程序 → 做出东西
export const MODULES = [
  { key: 'meet', title: '认识 ESP32', blurb: '它是什么、板子上每个零件干嘛、哪些引脚能用哪些别碰、程序是怎么烧进去的' },
  { key: 'io', title: '输入与输出', blurb: '按键、LED、PWM、舵机、电位器——单片机感知世界和改变世界的基本功' },
  { key: 'bus', title: '和别的芯片说话', blurb: 'I²C、SPI、串口:接屏幕、接传感器、接另一块板子都靠它们' },
  { key: 'net', title: '无线:ESP32 的看家本领', blurb: 'Wi-Fi 网页遥控、蓝牙、ESP-NOW——这正是选 ESP32 而不选 Arduino 的理由' },
  { key: 'robust', title: '让程序靠谱', blurb: '别再用 delay 卡死自己;双核与多任务;电池供电与深度睡眠' },
  { key: 'build', title: '做出东西', blurb: '把前面的全部用上:一辆 Wi-Fi 避障小车,再给它留好接 AI 大脑的接口' },
  { key: 'advance', title: '进阶:通向机器人', blurb: '更好的眼睛(雷达)、耳朵和嘴巴(ESP32-S3 语音)、更准的腿(编码器 + PID)' },
]

export const LESSONS = [
  { id: 'what', no: 1, module: 'meet', title: 'ESP32 是什么:芯片、模组、开发板', desc: '3D 拆开一块 DevKitC:掀开屏蔽罩看芯片,认识 USB 转串口、稳压、EN 和 BOOT 键', minutes: 15, level: 1, play: '3D 开发板拆解', component: lazy(() => import('./What.jsx')) },
  { id: 'pins', no: 2, module: 'meet', title: '引脚地图:哪些能用,哪些别碰', desc: '只能输入的脚、启动脚、Flash 脚、ADC2 与 Wi-Fi 冲突——一张能点的引脚图', minutes: 20, level: 2, play: '交互引脚图', component: lazy(() => import('./Pins.jsx')) },
  { id: 'setup', no: 3, module: 'meet', title: '开发环境与第一次烧录', desc: 'Arduino IDE、PlatformIO、MicroPython 怎么选;烧录时到底发生了什么,卡在 Connecting 怎么办', minutes: 15, level: 1, play: '烧录模拟器', component: lazy(() => import('./Setup.jsx')) },
  { id: 'gpio', no: 4, module: 'io', title: '数字输入输出:LED 与按键', desc: 'pinMode、上拉电阻、按键抖动与消抖——第一个「按一下灯就切换」的程序', minutes: 20, level: 1, play: '按键抖动示波器', component: lazy(() => import('./Gpio.jsx')) },
  { id: 'pwm', no: 5, module: 'io', title: 'PWM:调光与舵机', desc: 'LEDC 外设、频率与分辨率、舵机为什么是 50 Hz 和 0.5–2.5 ms', minutes: 20, level: 2, play: '舵机控制台', component: lazy(() => import('./Pwm.jsx')) },
  { id: 'adc', no: 6, module: 'io', title: 'ADC:读电位器和传感器', desc: '12 位、衰减档、ESP32 ADC 的非线性与校准,以及分压读电池电压', minutes: 15, level: 2, play: '电位器与 ADC 曲线', component: lazy(() => import('./Adc.jsx')) },
  { id: 'i2c', no: 7, module: 'bus', title: 'I²C:两根线挂一串设备', desc: '地址、上拉电阻、扫描器,接 OLED 屏和 MPU6050 姿态传感器', minutes: 20, level: 2, play: 'I²C 总线实验台', component: lazy(() => import('./I2c.jsx')) },
  { id: 'spi-uart', no: 8, module: 'bus', title: 'SPI 与串口:更快的线和最老的线', desc: 'SPI 的片选,三个硬件串口,ESP32 和电脑 / 树莓派 / 模块之间怎么接', minutes: 15, level: 2, play: '接线找错', component: lazy(() => import('./SpiUart.jsx')) },
  { id: 'wifi', no: 9, module: 'net', title: 'Wi-Fi:用手机网页遥控它', desc: 'STA 与 AP 模式、内置网页服务器,一次 HTTP 请求从手机到 LED 的全过程', minutes: 25, level: 2, play: '手机遥控模拟', component: lazy(() => import('./Wifi.jsx')) },
  { id: 'wireless', no: 10, module: 'net', title: '蓝牙、ESP-NOW 与 MQTT', desc: '不同场景选不同的无线方式:手机直连、板子互联、接入智能家居', minutes: 15, level: 2, play: '无线方案选择器', component: lazy(() => import('./Wireless.jsx')) },
  { id: 'tasks', no: 11, module: 'robust', title: '别用 delay:非阻塞与多任务', desc: 'millis 状态机、FreeRTOS 任务、两个核各干各的', minutes: 20, level: 3, play: 'delay vs millis 对比', component: lazy(() => import('./Tasks.jsx')) },
  { id: 'power', no: 12, module: 'robust', title: '供电、电池与深度睡眠', desc: '锂电池怎么接、电机为什么会让 ESP32 重启、睡眠模式和续航估算', minutes: 20, level: 2, play: '续航计算器', component: lazy(() => import('./Power.jsx')) },
  { id: 'car', no: 13, module: 'build', title: '项目:Wi-Fi 避障小车', desc: '电机驱动、超声波测距、状态机避障——接线图逐根讲,再在模拟房间里调参数', minutes: 30, level: 3, play: '避障小车模拟', component: lazy(() => import('./Car.jsx')) },
  { id: 'brain', no: 14, module: 'build', title: '下一步:给它接上 AI 大脑', desc: '大脑 / 小脑分工、串口 JSON 指令协议、让大模型用「工具调用」开车', minutes: 20, level: 3, play: '指令协议游乐场', component: lazy(() => import('./Brain.jsx')) },
  { id: 'radar', no: 15, module: 'advance', title: '雷达:让小车看见世界', desc: '超声波、ToF、360° 激光雷达、毫米波雷达各看到什么;做一辆跟着人走的小车', minutes: 25, level: 2, play: '四种雷达对比 + 跟随', component: lazy(() => import('./Radar.jsx')) },
  { id: 'voice', no: 16, module: 'advance', title: 'ESP32-S3:给它耳朵和嘴巴', desc: 'I²S 麦克风与功放、采样率、一句话从嘴到轮子的全链路,以及小智 AI', minutes: 25, level: 3, play: '语音链路动画', component: lazy(() => import('./Voice.jsx')) },
  { id: 'pid', no: 17, module: 'advance', title: '编码器与 PID:走得直、停得准', desc: '开环为什么走不直、编码器怎么测速、P / I / D 各管什么,亲手调一次参数', minutes: 25, level: 3, play: 'PID 调参台', component: lazy(() => import('./Pid.jsx')) },
]

export const PLANNED = [
  { no: 18, title: '画一块自己的 ESP32 板', desc: '把面包板上的小车电路做成一块 PCB' },
  { no: 19, title: '树莓派 + ROS 2:建图与导航', desc: '激光雷达 + 编码器里程计,让机器人在房间里自己找路' },
]

export function getLesson(id) {
  return LESSONS.find((l) => l.id === id)
}
