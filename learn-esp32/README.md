# 动手玩 ESP32 — 从点灯到 Wi-Fi 小车

「看得见的 PCB」的姊妹课程。面向已经知道电压电流、高低电平、PWM 的新手,项目驱动地学 ESP32:
3D 拆解开发板 → 引脚地图 → 烧录 → GPIO / PWM / ADC → I²C / SPI / 串口 → Wi-Fi / BLE / ESP-NOW / MQTT
→ 非阻塞与 FreeRTOS → 供电与深度睡眠 → Wi-Fi 避障小车 → 大脑 / 小脑架构与大模型工具调用
→ 进阶:雷达(超声波 / ToF / 激光雷达 / 毫米波)、ESP32-S3 语音(I²S、小智)、编码器与 PID。

代码统一基于 **Arduino-ESP32 3.x**(2.x 的 LEDC 写法差异在第 5 课标出)。

```bash
npm install
npm run dev -- --port 5194
npm run build
```

## 结构

与 learn-pcb 同源(复制而非共享):`src/three/` 下的 stage / fx / parts 等 3D 底座原样沿用,
新增 `three/devkit.js`(ESP32-DevKitC 3D 模型,可掀开屏蔽罩)和 `three/scenes/devkitScene.js`。

- `src/data/pins.js`:38 针引脚数据(能力标签 + 放心用 / 有条件 / 别用),第 2 课的引脚图和选脚挑战都读它。
- `src/lessons/carSim.js`:避障小车的 2D 物理与状态机,第 13 课(调参模拟)和第 14 课(指令游乐场)共用。
- `src/lessons/radarSim.js`:四种传感器在同一房间里的感知模拟(第 15 课)。
- `src/lib/pidSim.js`:直流电机 + 编码器 + PID 的离散仿真和两轮跑偏模拟(第 17 课),预设参数已在 node 里验证过效果。
- `src/components/Code.jsx`:极简 C++ 高亮 + 模拟串口监视器。

新增课程:写 `lessons/Xxx.jsx` → 在 `lessons/index.js` 注册 → 在 `lessons/reading.js` 补导读。
