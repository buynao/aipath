// ESP32(经典款)DevKitC V4 的 38 个引脚。level:ok 放心用 / care 有条件 / no 别用 / power 电源
// caps:out in pwm adc1 adc2 touch dac i2c spi uart(能力标签,便于筛选)
const P = (name, gpio, level, caps, note) => ({ name, gpio, level, caps, note })
const IO = ['out', 'in', 'pwm']

export const TOP = [
  P('3V3', null, 'power', [], '3.3 V 电源:板载稳压的输出。可以给传感器供电(总共别超过几百毫安)。没有 USB 时也可以从这里直接输入稳定的 3.3 V。'),
  P('EN', null, 'power', [], '使能 / 复位脚,板上已上拉。接地 = ESP32 停住;松开 = 重新启动。EN 按键就接在这里。'),
  P('VP', 36, 'care', ['in', 'adc1'], 'GPIO36:只能输入,没有内部上拉 / 下拉。属于 ADC1,开着 Wi-Fi 也能读模拟量——适合接电位器、光敏电阻。'),
  P('VN', 39, 'care', ['in', 'adc1'], 'GPIO39:只能输入,没有内部上拉 / 下拉。ADC1。'),
  P('34', 34, 'care', ['in', 'adc1'], 'GPIO34:只能输入,没有内部上拉 / 下拉。ADC1。接按键必须自己加外部上拉电阻。'),
  P('35', 35, 'care', ['in', 'adc1'], 'GPIO35:只能输入,没有内部上拉 / 下拉。ADC1。'),
  P('32', 32, 'ok', [...IO, 'adc1', 'touch'], 'GPIO32:全能脚。数字输入输出、PWM、ADC1(开 Wi-Fi 也能用)、触摸 T9。'),
  P('33', 33, 'ok', [...IO, 'adc1', 'touch'], 'GPIO33:全能脚。ADC1、触摸 T8。'),
  P('25', 25, 'ok', [...IO, 'adc2', 'dac'], 'GPIO25:可以输出真正的模拟电压(DAC1,8 位)。ADC 属于 ADC2,开 Wi-Fi 后不能读模拟量。'),
  P('26', 26, 'ok', [...IO, 'adc2', 'dac'], 'GPIO26:DAC2。ADC2(Wi-Fi 时不可用)。'),
  P('27', 27, 'ok', [...IO, 'adc2', 'touch'], 'GPIO27:普通 IO,触摸 T7。ADC2(Wi-Fi 时不可用)。'),
  P('14', 14, 'care', [...IO, 'adc2', 'touch'], 'GPIO14:可用,但上电启动的瞬间会输出一段 PWM 波。接继电器、电机这类「上电乱动会出事」的东西时避开它。'),
  P('12', 12, 'care', [...IO, 'adc2', 'touch'], 'GPIO12(MTDI):启动脚!上电时必须是低电平,否则芯片会把 Flash 电压设错导致无法启动。外部电路别把它上拉。'),
  P('GND', null, 'power', [], '地。'),
  P('13', 13, 'ok', [...IO, 'adc2', 'touch'], 'GPIO13:普通 IO,触摸 T4。ADC2(Wi-Fi 时不可用)。'),
  P('D2', 9, 'no', [], 'GPIO9:接着模组内部的 Flash,别用!碰了它程序会直接崩溃。'),
  P('D3', 10, 'no', [], 'GPIO10:接 Flash,别用。'),
  P('CMD', 11, 'no', [], 'GPIO11:接 Flash,别用。'),
  P('5V', null, 'power', [], '5 V:插 USB 时这里有 USB 的 5 V(经过二极管,约 4.7 V)。不插 USB 时可以从这里输入 5 V 给整块板子供电。'),
]

export const BOT = [
  P('GND', null, 'power', [], '地。'),
  P('23', 23, 'ok', [...IO, 'spi'], 'GPIO23:普通 IO,默认 SPI 的 MOSI。'),
  P('22', 22, 'ok', [...IO, 'i2c'], 'GPIO22:普通 IO,默认 I²C 的 SCL(Wire 库默认)。'),
  P('TX', 1, 'care', ['out', 'uart'], 'GPIO1:串口 0 的发送脚,连着 USB 转串口芯片——Serial.print 就从这里出去。占用它,串口监视器就乱了。'),
  P('RX', 3, 'care', ['in', 'uart'], 'GPIO3:串口 0 的接收脚,连着 USB 转串口芯片。下载程序要用它。'),
  P('21', 21, 'ok', [...IO, 'i2c'], 'GPIO21:普通 IO,默认 I²C 的 SDA(Wire 库默认)。'),
  P('GND', null, 'power', [], '地。'),
  P('19', 19, 'ok', [...IO, 'spi'], 'GPIO19:普通 IO,默认 SPI 的 MISO。'),
  P('18', 18, 'ok', [...IO, 'spi'], 'GPIO18:普通 IO,默认 SPI 的 SCK(时钟)。'),
  P('5', 5, 'care', [...IO, 'spi'], 'GPIO5:启动脚(启动时应为高,板上一般已处理),上电瞬间会输出 PWM。默认 SPI 的 CS。当普通 IO 用一般没问题。'),
  P('17', 17, 'ok', [...IO, 'uart'], 'GPIO17:普通 IO,常用作串口 2 的 TX(Serial2)。注意:WROVER 模组上它被 PSRAM 占用。'),
  P('16', 16, 'ok', [...IO, 'uart'], 'GPIO16:普通 IO,常用作串口 2 的 RX(Serial2)。WROVER 模组上同样被占用。'),
  P('4', 4, 'ok', [...IO, 'adc2', 'touch'], 'GPIO4:普通 IO,触摸 T0。ADC2(Wi-Fi 时不可用)。'),
  P('0', 0, 'care', [...IO, 'adc2', 'touch'], 'GPIO0:启动脚,接着 BOOT 键。上电时被拉低就会进入下载模式。可以当按键输入用(正好有个现成的 BOOT 键),别接会在上电时拉低它的电路。'),
  P('2', 2, 'care', [...IO, 'adc2', 'touch'], 'GPIO2:启动脚,下载时必须为低或悬空。很多兼容板把蓝色 LED 接在这里。接 LED 没问题,别接上拉。'),
  P('15', 15, 'care', [...IO, 'adc2', 'touch'], 'GPIO15(MTDO):启动脚,上电时为低会让启动日志不打印。一般当普通 IO 用没问题,别把它在上电时拉低。'),
  P('D1', 8, 'no', [], 'GPIO8:接 Flash,别用。'),
  P('D0', 7, 'no', [], 'GPIO7:接 Flash,别用。'),
  P('CLK', 6, 'no', [], 'GPIO6:接 Flash,别用。'),
]
