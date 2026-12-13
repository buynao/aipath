import { useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, Chips } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Stage3D from '../components/Stage3D.jsx'
import { createHeroScene } from '../three/scenes/hero.js'

// 同一个电路的两种接法:一团飞线 vs 一块 PCB
const WIRES = [
  { c: '#C0392B', d: 'M100 125 C 40 20, 150 -10, 155 70' },
  { c: '#C0392B', d: 'M205 70 C 260 10, 380 30, 320 105' },
  { c: '#E0A526', d: 'M365 120 C 420 190, 380 30, 435 90' },
  { c: '#E0A526', d: 'M485 90 C 505 40, 530 140, 546 90' },
  { c: '#3B7DD8', d: 'M365 180 C 440 110, 380 270, 435 210' },
  { c: '#3B7DD8', d: 'M485 210 C 500 260, 530 160, 546 210' },
  { c: '#3FA05A', d: 'M275 180 C 220 120, 260 290, 194 240' },
  { c: '#2B2B2B', d: 'M100 175 C 30 260, 120 300, 166 240' },
  { c: '#2B2B2B', d: 'M574 90 C 640 150, 300 330, 240 262 S 60 250, 100 175' },
  { c: '#2B2B2B', d: 'M574 210 C 630 280, 420 250, 400 280 S 150 300, 100 175' },
  { c: '#2B2B2B', d: 'M320 195 C 340 290, 200 190, 130 215 S 90 200, 100 175' },
]
const TRACES_2D = [
  [[100, 125], [100, 85], [115, 70], [155, 70]],
  [[205, 70], [285, 70], [320, 105]],
  [[365, 120], [385, 120], [415, 90], [435, 90]],
  [[485, 90], [546, 90]],
  [[365, 180], [385, 180], [415, 210], [435, 210]],
  [[485, 210], [546, 210]],
  [[275, 180], [254, 180], [194, 240]],
  [[100, 210], [130, 240], [166, 240]],
  [[574, 90], [600, 90], [600, 262], [587, 275], [143, 275], [100, 232], [100, 175]],
  [[574, 210], [600, 210]],
  [[320, 195], [320, 275]],
]

function WiresVsPcb() {
  const [mode, setMode] = useState('wires')
  const pcb = mode === 'pcb'
  const ink = pcb ? '#F3F3EC' : 'var(--fg-0)'
  return (
    <Demo title="同一个电路,两种接法" tip="电池、开关、一颗芯片、两颗 LED、一个蜂鸣器。切换看看「用导线连」和「用 PCB 连」的区别。">
      <div className="demo-row">
        <Chips value={mode} onChange={setMode} label="接法" options={[{ value: 'wires', label: '用导线连(飞线)' }, { value: 'pcb', label: '用 PCB 连' }]} />
      </div>
      <svg viewBox="0 0 640 300" className="svg-fig" style={{ marginTop: 14 }} role="img" aria-label={pcb ? 'PCB 接法:走线整齐' : '飞线接法:导线交错'}>
        <rect x="20" y="14" width="600" height="276" rx="18" fill={pcb ? '#0c6b35' : 'var(--bg-inset)'} style={{ transition: 'fill .4s ease' }} />
        {pcb && [[40, 34], [600, 34], [40, 270], [600, 270]].map(([x, y]) => (
          <g key={`${x}-${y}`}><circle cx={x} cy={y} r="9" fill="#E2B354" /><circle cx={x} cy={y} r="5" fill="var(--bg-card)" /></g>
        ))}
        <g style={{ opacity: pcb ? 0 : 1, transition: 'opacity .45s ease' }} fill="none" strokeWidth="4" strokeLinecap="round">
          {WIRES.map((w, i) => <path key={i} d={w.d} stroke={w.c} />)}
        </g>
        <g style={{ opacity: pcb ? 1 : 0, transition: 'opacity .45s ease' }} fill="none" stroke="#7fd39b" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          {TRACES_2D.map((pts, i) => <polyline key={i} points={pts.map((p) => p.join(',')).join(' ')} />)}
        </g>
        {/* 器件 */}
        <g fontSize="13" fontWeight="600" textAnchor="middle">
          <rect x="70" y="105" width="60" height="90" rx="6" fill="#3a3f47" />
          <rect x="88" y="97" width="24" height="10" rx="2" fill="#9aa0a6" />
          <text x="100" y="155" fill="#fff">电池</text>
          <rect x="155" y="56" width="50" height="28" rx="5" fill="#c9ccd0" stroke="#666" />
          <text x="180" y="48" fill={ink}>开关</text>
          <rect x="275" y="105" width="90" height="90" rx="6" fill="#18181a" />
          <circle cx="288" cy="118" r="4" fill="#666" />
          <text x="320" y="155" fill="#ddd">芯片</text>
          {[90, 210].map((y) => (
            <g key={y}>
              <rect x="435" y={y - 10} width="50" height="20" rx="4" fill="#d9c7a0" stroke="#8a7a55" />
              <text x="460" y={y - 18} fill={ink}>电阻</text>
              <circle cx="560" cy={y} r="14" fill={y === 90 ? '#ff5a4d' : '#3fd16b'} stroke="#fff" strokeWidth="2" />
              <text x="560" y={y - 22} fill={ink}>LED</text>
            </g>
          ))}
          <circle cx="180" cy="240" r="22" fill="#222" />
          <circle cx="180" cy="240" r="5" fill="#777" />
          <text x="180" y="208" fill={ink}>蜂鸣器</text>
        </g>
      </svg>
      <div className="readout">
        <div><div className="r-label">导线数量</div><div className={`r-value ${pcb ? 'ok' : 'bad'}`}>{pcb ? '0 根' : '11 根'}</div></div>
        <div><div className="r-label">接错 / 碰线短路</div><div className={`r-value ${pcb ? 'ok' : 'bad'}`}>{pcb ? '几乎不可能' : '非常容易'}</div></div>
        <div><div className="r-label">做 1 万个一样的</div><div className={`r-value ${pcb ? 'ok' : 'bad'}`}>{pcb ? '机器印出来' : '手工连到崩溃'}</div></div>
      </div>
    </Demo>
  )
}

export default function What() {
  return (
    <>
      <Section title="先认识一下这门课的主角">
        <P>
          下面这块绿色的板子,就是这门课从头到尾要拆解的东西——一块<strong>开发板</strong>。
          先别管上面那些黑色的方块和金色的针脚叫什么,用鼠标拖着它转一转,像把玩一个新玩具那样看看它。
        </P>
        <Stage3D create={createHeroScene} height={440} label="可旋转的开发板" hint="拖动旋转 · 两颗小灯是亮的" />
        <P>
          你看到的这整块东西,由两部分组成:那块绿色的<strong>板子本身</strong>,叫 PCB;
          以及焊在板子上的一个个<strong>元器件</strong>(芯片、电阻、接口……)。这一课只回答一个问题:
          那块板子本身,到底是干什么用的?
        </P>
      </Section>

      <Section title="没有 PCB 的世界:一团乱麻">
        <P>
          任何电子产品,本质上都是「一堆零件 + 把它们按规定连起来的导线」。零件少的时候,用导线一根根连没问题;
          但一部手机里有上千个零件、上万个连接点——用导线连,会变成什么样?
        </P>
        <WiresVsPcb />
        <P>
          PCB 的做法是:不用导线了,直接把「导线」<strong>印</strong>在一块板子上。每条线走哪里、多宽、离别的线多远,
          全部在电脑上提前画好,然后由工厂像印报纸一样批量印出来。零件只要往对应的位置一放、一焊,连接就全部完成了。
        </P>
        <Analogy>
          导线连接像在荒地上各走各的路——人少没事,人多必然撞车。PCB 是<strong>提前规划好的城市道路</strong>:
          每条路(走线)、每个路口(焊盘)、每座立交桥(过孔)都画在图纸上,所有车(电流)只能按规划走。
        </Analogy>
      </Section>

      <Section title="把「PCB」三个字母拆开">
        <P>
          PCB 是 <strong>P</strong>rinted <strong>C</strong>ircuit <strong>B</strong>oard 的缩写,
          中文叫<strong>印制电路板</strong>,口语里也叫「电路板」「线路板」「板子」。三个词各有所指:
        </P>
        <Table
          heads={['单词', '意思', '对应到实物']}
          rows={[
            ['Printed 印制', '线路不是手工连的,是用类似印刷的工艺批量做出来的', '所以一万块板子的线路一模一样'],
            ['Circuit 电路', '板子上承载的是「电的通路」', '那些细细的线叫走线,材料是铜'],
            ['Board 板', '一块硬的、不导电的底板,负责支撑和固定', '材料通常是玻璃纤维 + 环氧树脂(FR-4)'],
          ]}
        />
        <P>所以 PCB 同时干了三件事,记住这三件事,后面所有的课都是在展开它们:</P>
        <div className="card-grid block">
          <div className="mini-card"><div className="mc-icon">🧱</div><h4>固定</h4><p>给所有元器件一个牢靠的「地基」,不晃、不掉。</p></div>
          <div className="mini-card"><div className="mc-icon">🛣️</div><h4>连接</h4><p>用铜走线把该连的引脚连起来,不该连的绝对隔开。</p></div>
          <div className="mini-card"><div className="mc-icon">🏭</div><h4>可复制</h4><p>设计一次,工厂就能做出成千上万块完全一样的。</p></div>
        </div>
        <Note kind="trap" title="PCB ≠ 芯片,也 ≠ 整块电路">
          很多新手把板子上那颗黑色方块(芯片)叫「电路板」,或者把整块带零件的东西都叫 PCB。严格地说:
          <strong>光板</strong>(还没焊零件的)才叫 PCB;焊好零件的成品叫 <C>PCBA</C>(A = Assembly,组装)。
          日常交流里大家都混着叫「板子」,知道有这个区别就够了。
        </Note>
      </Section>

      <Section title="你身边的 PCB">
        <P>只要一个东西需要插电或装电池、并且「有点智能」,里面几乎一定有 PCB:</P>
        <div className="card-grid block">
          <div className="mini-card"><h4>📱 手机</h4><p>主板只有两根手指大,却叠了 10 层以上的线路,是最精密的一类 PCB。</p></div>
          <div className="mini-card"><h4>⌨️ 键盘</h4><p>每个按键下面是一对触点,PCB 把一百多个按键连成矩阵。</p></div>
          <div className="mini-card"><h4>🔌 充电器</h4><p>拆开是一块小板子:把 220V 变成 5V 的全部电路都在上面。</p></div>
          <div className="mini-card"><h4>💡 LED 灯泡</h4><p>灯珠焊在一块铝做的 PCB 上,铝板顺便帮忙散热。</p></div>
        </div>
        <Note kind="info" title="为什么大多是绿色的?">
          绿色只是表面那层保护漆(阻焊)的颜色。早年绿色的漆最成熟、最便宜、检查起来对眼睛最友好,于是成了默认色。
          现在蓝、黑、红、白、紫都能做,功能完全一样——第 3 课你可以亲手给这块板子换颜色。
        </Note>
      </Section>

      <Section title="那「开发板」又是什么?">
        <P>
          产品里的 PCB 是为了<strong>干活</strong>:一切从简、能省则省,你想在上面多接一根线都无处下手。
          <strong>开发板</strong>是为了<strong>学习和试验</strong>而做的 PCB:它把一颗主控芯片工作所需的最少电路
          (供电、时钟、复位、下载程序)都帮你做好了,再把芯片的引脚用排针全部「请」到板边,方便你随便接东西。
        </P>
        <Table
          heads={['', '产品里的板子', '开发板']}
          rows={[
            ['目的', '完成某个固定功能', '让你学习、做实验、验证想法'],
            ['引脚', '只连到需要的地方', '全部引出到排针,想接什么接什么'],
            ['供电 / 下载', '按产品需要设计', '一根 USB 线搞定供电和下载程序'],
            ['代表', '手机主板、路由器主板', 'Arduino、ESP32、STM32 核心板、树莓派 Pico'],
          ]}
        />
        <Note kind="warn" title="这门课不需要你先买板子">
          课程里的虚拟板「PCB·ONE」和 Arduino Uno / Nano 是同一类结构。等你学完,再去买一块十几块钱的入门板,
          会发现上面的每个零件你都认识。
        </Note>
        <Quiz
          question={'下面哪句话最准确地描述了 PCB 的作用?'}
          options={[
            { text: '它是电子产品的「大脑」,负责计算' },
            { text: '它是一块绝缘板,用印在上面的铜线固定并连接元器件', correct: true },
            { text: '它是给电子产品供电的电池板' },
            { text: '它是一种绿色的芯片' },
          ]}
          explain="PCB 本身不计算、不供电,它只负责两件事:把零件固定住、用铜走线把它们按设计连起来。负责计算的是焊在它上面的芯片。"
        />
      </Section>
    </>
  )
}
