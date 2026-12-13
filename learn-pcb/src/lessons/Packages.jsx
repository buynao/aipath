import { useEffect, useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Stage3D from '../components/Stage3D.jsx'
import { createPackagesScene, PKG_STOPS } from '../three/scenes/packages.js'

const INFO = {
  axial: { name: '轴向直插电阻', type: '直插 THT', size: '本体约 6 mm,连引脚 30 mm', hand: '★ 最好焊', text: '两根引脚从圆柱体两端伸出。使用时把引脚掰成「门」字形插进板子的孔里,从背面焊接,再剪掉多余的脚。身上的色环就是阻值。' },
  led: { name: '5 mm 直插 LED', type: '直插 THT', size: '直径 5 mm', hand: '★ 最好焊', text: '最经典的「灯泡」形 LED。两只脚一长一短:长脚是正极。透过外壳还能看到里面两片金属,大的那片是负极。' },
  ecap: { name: '直插电解电容', type: '直插 THT', size: '直径 6.3 mm × 高 11 mm', hand: '★ 最好焊', text: '圆筒形,外皮上印着容量和耐压,还有一条印着「−」的色带标出负极。同样长脚为正。顶部的刻痕是防爆阀——万一接反鼓包,从这里泄压。' },
  dip: { name: 'DIP-8 双列直插', type: '直插 THT', size: '9.3 × 6.4 mm,脚距 2.54 mm', hand: '★ 最好焊', text: '芯片最古老的封装:两排脚像蜈蚣一样朝下,能直接插进面包板。脚距 2.54 mm(0.1 英寸)是面包板、排针、杜邦线共同的「国际标准间距」。经典的 Arduino Uno 上那颗长条主控就是 DIP-28。' },
  chips: { name: '贴片阻容:1206 / 0805 / 0603 / 0402', type: '贴片 SMD', size: '3.2 mm → 1.0 mm', hand: '★★ 0805 新手友好,0402 劝退', text: '四位数字是英制尺寸:0805 = 长 0.08 英寸 × 宽 0.05 英寸 ≈ 2.0 × 1.25 mm。从左到右越来越小,最右边的 0402 比一粒芝麻还小,上面已经印不下字。手机里用的 0201、01005 更小,肉眼几乎看不清。' },
  sot: { name: 'SOT-23', type: '贴片 SMD', size: '2.9 × 1.3 mm,3 只脚', hand: '★★ 能焊', text: '三只脚的小黑块,一边两只、一边一只。三极管、MOS 管、小稳压芯片最常用的贴片封装。' },
  soic: { name: 'SOIC-8 / SOIC-16', type: '贴片 SMD', size: '脚距 1.27 mm', hand: '★★ 好焊的贴片芯片', text: '可以看成被压扁、脚向外撇开的 DIP。脚距正好是 DIP 的一半(1.27 mm)。引脚露在外面看得见,烙铁能一只一只焊,是新手练贴片芯片的最佳选择。' },
  qfp: { name: 'TQFP-32', type: '贴片 SMD', size: '7 × 7 mm,脚距 0.8 mm', hand: '★★★ 需要技巧(拖焊)', text: '四条边都有脚的方形芯片,脚又细又密。我们开发板上的单片机就是这种封装。手工焊要用「拖焊」:涂上助焊剂,让烙铁带着一团锡划过整排引脚。' },
  qfn: { name: 'QFN-32', type: '贴片 SMD', size: '5 × 5 mm,脚距 0.5 mm', hand: '★★★★ 需要热风枪', text: '没有伸出来的脚——焊盘藏在芯片肚子底下,只在侧面露一点点。体积最小、散热最好,但烙铁够不着,要用热风枪或回流焊。ESP32、各种手机芯片常用。' },
}

function PackagesDemo() {
  const [scene, setScene] = useState(null)
  const [cur, setCur] = useState(null)
  useEffect(() => { scene?.onSelect((id) => setCur((c) => (c === id ? null : id))) }, [scene])
  useEffect(() => { scene?.focus(cur) }, [scene, cur])
  const info = cur && INFO[cur]
  const idx = PKG_STOPS.indexOf(cur)
  return (
    <Demo title="封装陈列台" tip="所有零件按真实比例摆在一块切割垫上(小格 1 mm、大格 10 mm),右下角是一枚一元硬币。点编号凑近看。">
      <Stage3D create={createPackagesScene} onReady={setScene} height={470} label="元器件封装陈列" hint="点编号凑近看 · 拖动旋转" />
      <div className="info-panel" style={{ marginTop: 14 }} aria-live="polite">
        {info ? (
          <div key={cur} className="fade-in">
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className={`pill ${info.type.includes('直插') ? 'pill-sky' : 'pill-amber'}`}>{info.type}</span>
              <span className="pill pill-ink">{info.size}</span>
              <span className="pill pill-ink">手焊难度 {info.hand}</span>
            </div>
            <h4>{info.name}</h4>
            <p>{info.text}</p>
          </div>
        ) : (
          <div><h4>后排是直插件,前排是贴片件</h4><p>先别点,在全景里感受一下大小:后排一颗直插电阻(连脚)有 30 mm 长,前排干同样活的 0402 贴片电阻只有 1 mm。同样的功能,体积差了几百倍——这就是电子产品能越做越小的原因。</p></div>
        )}
      </div>
      <div className="stepnav">
        <button type="button" className="runner-btn ghost" onClick={() => setCur(PKG_STOPS[(idx - 1 + PKG_STOPS.length) % PKG_STOPS.length])}>← 上一个</button>
        <button type="button" className="runner-btn ghost" disabled={!cur} onClick={() => setCur(null)}>看全景</button>
        <button type="button" className="runner-btn" onClick={() => setCur(PKG_STOPS[(idx + 1) % PKG_STOPS.length])}>下一个 →</button>
      </div>
    </Demo>
  )
}

export default function Packages() {
  return (
    <>
      <Section title="封装 = 零件的「外壳和脚」">
        <P>
          前两课讲的是零件<strong>里面</strong>是什么;这一课讲零件<strong>外面</strong>长什么样。同样是一颗 10 kΩ 电阻,
          可以是带两根长脚的圆柱体,也可以是芝麻大的黑色小方块——电气上完全一样,只是<strong>封装</strong>不同。
        </P>
        <P>
          封装决定了三件事:零件占多大地方、焊盘该画成什么样、以及<strong>你能不能用手焊上去</strong>。
        </P>
        <PackagesDemo />
        <Analogy>
          封装就像<strong>同一款饮料的不同包装</strong>:2 升大瓶、500 毫升瓶、易拉罐、利乐包。里面的东西一样,
          但你得按包装的形状去准备货架(焊盘)。
        </Analogy>
      </Section>

      <Section title="两大门派:直插与贴片">
        <Table
          heads={['', '直插(THT)', '贴片(SMD)']}
          rows={[
            ['全称', 'Through-Hole Technology,通孔插装', 'Surface-Mount Device,表面贴装'],
            ['怎么装', '引脚穿过板子上的孔,从背面焊', '直接贴在板子表面的焊盘上'],
            ['体积', '大', '小,可以两面都贴'],
            ['手工焊接', '容易,新手首选', '0805、SOIC 还行;越小越难'],
            ['工厂生产', '慢,很多要人工插', '贴片机一秒钟贴几十个'],
            ['牢固程度', '非常结实', '够用,但经不起反复掰'],
            ['现在主要用在', '接插件、大电容、需要受力的零件、学习套件', '几乎所有量产电子产品'],
          ]}
        />
        <P>
          我们的开发板是典型的<strong>混合</strong>:芯片和阻容全用贴片(省地方),两排排针用直插(要经常插拔,必须结实)。
          这也是市面上绝大多数开发板的做法。
        </P>
        <Note kind="info" title="为什么面包板和杜邦线都是 2.54 mm?">
          2.54 mm = 0.1 英寸。这个间距从 1960 年代的 DIP 芯片一路沿用至今,成了业余电子的「通用语言」:
          面包板的孔距、排针的脚距、杜邦线的插头,全是 2.54 mm。开发板把芯片密密麻麻的脚引到 2.54 mm 的排针上,就是为了接入这个生态。
        </Note>
      </Section>

      <Section title="新手该怎么选">
        <P>等你开始自己买零件、做第一块板子时,会面对一个现实问题:同一个型号有好几种封装,选哪个?</P>
        <Table
          heads={['零件', '新手推荐', '先别碰']}
          rows={[
            ['电阻、电容', '直插,或 0805 贴片', '0402 及更小'],
            ['LED', '直插 5 mm / 3 mm,或 0805 贴片', '0402、侧发光'],
            ['芯片', 'DIP(能插面包板)、SOIC', 'QFN、BGA(焊球在肚子下面,完全看不见)'],
            ['三极管 / 稳压', 'TO-92(直插小黑豆)、SOT-23、SOT-223', 'DFN 等无引脚封装'],
          ]}
        />
        <Note kind="trap" title="买错封装,是新手下单时最常见的事故">
          电商页面上「ATmega328P」可能同时有 DIP-28、TQFP-32、QFN-32 三种。型号一样、价格差不多,但买回来的东西
          <strong>完全装不到你的板子上</strong>。下单前一定核对型号<strong>后缀</strong>和封装名:比如 <C>ATmega328P-PU</C> 是直插,
          <C>ATmega328P-AU</C> 是贴片 TQFP。
        </Note>
        <Note kind="warn" title="贴片不可怕">
          很多人以为贴片只有工厂能焊。实际上 0805、SOIC、SOT-23 用普通烙铁就能焊得很好,
          甚至比直插更快——不用翻板子、不用剪脚。第 14 课会教贴片的手焊步骤。
        </Note>
        <Quiz
          question={'「0805」这个封装名里的数字是什么意思?'}
          options={[
            { text: '2008 年 5 月发布的封装标准' },
            { text: '阻值代码,表示 80 × 10⁵ Ω' },
            { text: '外形尺寸:长 0.08 英寸、宽 0.05 英寸(约 2.0 × 1.25 mm)', correct: true },
            { text: '引脚数量:8 只脚加 5 个焊盘' },
          ]}
          explain="贴片阻容的封装名直接就是尺寸(英制):前两位是长、后两位是宽,单位 0.01 英寸。所以 0603 比 0805 小,1206 比 0805 大。它和阻值没有任何关系——阻值印在表面(比如 103)。"
        />
      </Section>
    </>
  )
}
