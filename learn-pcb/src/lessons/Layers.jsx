import { useEffect, useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, Chips, Slider } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Stage3D from '../components/Stage3D.jsx'
import { createLayersScene, LAYER_KEYS } from '../three/scenes/layers.js'
import { MASK_COLORS } from '../three/textures.js'

const LAYERS = {
  silkTop: { name: '丝印', en: 'Silkscreen', thick: '约 0.02 mm', stuff: '白色油墨', does: '印文字和符号:零件的位号(R1、U1)、引脚名、正负极标记、Logo。纯粹是给人看的「说明书」,对电路没有任何影响。', fact: '没有丝印板子照样工作——很多追求极致小的产品(比如手机主板)干脆不印。' },
  maskTop: { name: '阻焊', en: 'Solder Mask', thick: '约 0.02 mm', stuff: '感光树脂漆(俗称「绿油」)', does: '盖住所有不需要焊接的铜,只在焊盘的位置开「窗」。它有三个作用:防止铜氧化生锈、防止焊锡乱流把相邻的线连起来、防止异物碰到导致短路。', fact: '板子的颜色就是这层漆的颜色。注意看:漆下面有铜的地方颜色浅,没铜的地方颜色深——所以隔着漆也能看见走线。' },
  copperTop: { name: '顶层铜箔', en: 'Top Copper', thick: '0.035 mm(行话叫 1 盎司)', stuff: '纯铜,焊盘表面再镀金或喷锡', does: '真正导电的一层。整面铜箔被腐蚀掉不要的部分,留下的就是走线、焊盘和大片的铺铜。所有元器件的引脚都焊在这一层的焊盘上。', fact: '只有 35 微米厚,大约是一根头发丝的一半。可就是这层薄薄的铜,承载了全部电流。' },
  core: { name: '基材', en: 'FR-4 Core', thick: '约 1.5 mm', stuff: '玻璃纤维布 + 环氧树脂', does: '板子的「骨架」:坚硬、绝缘、耐高温。它把上下两层铜隔开,也给所有零件提供机械支撑。板子上的孔都是在这一层上钻出来的。', fact: 'FR-4 里的 FR 是 Flame Retardant(阻燃)。从侧面看板子边缘那圈米黄色,就是它。' },
  copperBottom: { name: '底层铜箔', en: 'Bottom Copper', thick: '0.035 mm', stuff: '纯铜', does: '第二层「马路」。正面走不通的线,通过过孔钻到这一层继续走。这块板的底层大部分是一整片接地的铜,只有几条线。', fact: '单面走不开就用两面,两面还走不开就在中间再夹几层——这就是 4 层板、6 层板的由来。' },
  maskBottom: { name: '底层阻焊', en: 'Bottom Solder Mask', thick: '约 0.02 mm', stuff: '感光树脂漆', does: '和顶层阻焊一样,保护底层的铜。只在排针的焊盘处开窗,因为排针是从背面焊接的。', fact: '翻到背面看,那一个个金色的圆环就是排针孔的焊盘。' },
  silkBottom: { name: '底层丝印', en: 'Bottom Silkscreen', thick: '约 0.02 mm', stuff: '白色油墨', does: '背面的文字。通常印板子名称、版本号、生产日期,以及背面每个引脚的名字。', fact: '从正面透视看,背面的字是镜像的——翻过来才是正的。' },
}
const LABELS = Object.fromEntries(LAYER_KEYS.map((k) => [k, LAYERS[k].name]))

function LayersDemo() {
  const [scene, setScene] = useState(null)
  const [explode, setExplode] = useState(0)
  const [sel, setSel] = useState(null)
  const [mask, setMask] = useState('green')

  useEffect(() => {
    if (!scene) return
    scene.setLabels(LABELS)
    scene.onSelect((k) => setSel((s) => (s === k ? null : k)))
  }, [scene])
  useEffect(() => { scene?.setExplode(explode / 100) }, [scene, explode])
  useEffect(() => { scene?.select(sel) }, [scene, sel])
  useEffect(() => { scene?.setMask(mask) }, [scene, mask])

  const info = sel && LAYERS[sel]
  return (
    <Demo title="拉开看:一块双层板的 7 层" tip="拖动滑块把板子「拉开」,再点任意一层(或它右边的标签)看说明。可以转到背面看看。">
      <Stage3D create={createLayersScene} onReady={setScene} height={500} label="PCB 分层爆炸图" hint="拖动旋转 · 点层查看" />
      <Slider label="拉开距离" value={explode} min={0} max={100} onChange={setExplode} format={(v) => (v === 0 ? '合上' : `${v}%`)} />
      <div className="demo-row">
        <button type="button" className="runner-btn" onClick={() => { setExplode(explode > 50 ? 0 : 100); if (explode > 50) setSel(null) }}>{explode > 50 ? '合上' : '一键拉开'}</button>
        <span className="footnote">阻焊颜色:</span>
        <Chips value={mask} onChange={setMask} label="阻焊颜色" options={Object.entries(MASK_COLORS).map(([value, m]) => ({ value, label: m.name }))} />
      </div>
      <div className="info-panel" style={{ marginTop: 14 }} aria-live="polite">
        {info ? (
          <div key={sel} className="fade-in">
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className="pill pill-amber">{info.en}</span>
              <span className="pill pill-ink">厚度 {info.thick}</span>
              <span className="pill pill-ink">材料:{info.stuff}</span>
            </div>
            <h4>{info.name}</h4>
            <p>{info.does}</p>
            <p className="footnote" style={{ marginTop: 8 }}>💡 {info.fact}</p>
          </div>
        ) : (
          <div>
            <h4>{explode < 30 ? '合在一起时,它就是你熟悉的那块板子' : '点一层看看'}</h4>
            <p>{explode < 30 ? '总厚度只有 1.6 mm,其中 1.5 mm 是中间的基材。其余 6 层加起来还不到 0.15 mm——所以平时你根本感觉不到它们是「一层一层」的。' : '从上到下依次是:丝印 → 阻焊 → 铜箔 → 基材 → 铜箔 → 阻焊 → 丝印。上下是对称的。'}</p>
          </div>
        )}
      </div>
    </Demo>
  )
}

// 厚度比例尺:按真实比例画,铜箔细得几乎看不见
function ThicknessFig() {
  const rows = [
    ['丝印', 0.02, 'var(--fg-2)'], ['阻焊', 0.02, 'var(--pcb)'], ['铜箔', 0.035, 'var(--copper)'],
    ['FR-4 基材', 1.5, '#b9a868'], ['铜箔', 0.035, 'var(--copper)'], ['阻焊', 0.02, 'var(--pcb)'],
  ]
  const scale = 150
  let y = 20
  return (
    <svg viewBox="0 0 640 290" className="svg-fig block" role="img" aria-label="各层厚度的真实比例">
      {rows.map(([name, t, color], i) => {
        const h = Math.max(t * scale, 1.2)
        const el = (
          <g key={i}>
            <rect x="150" y={y} width="300" height={h} fill={color} />
            <line x1="455" y1={y + h / 2} x2={490} y2={y + h / 2} stroke="var(--fg-2)" strokeWidth="0.8" />
            <text x="496" y={y + h / 2 + 4.5} fontSize="13" fill="var(--fg-1)">{name} {t} mm</text>
          </g>
        )
        y += h + (t < 1 ? 7 : 7)
        return el
      })}
      <text x="140" y="140" fontSize="13" fill="var(--fg-2)" textAnchor="end">总厚约 1.6 mm</text>
      <text x="140" y="158" fontSize="12" fill="var(--fg-2)" textAnchor="end">≈ 16 张 A4 纸</text>
    </svg>
  )
}

export default function Layers() {
  return (
    <>
      <Section title="一块板子其实是「千层饼」">
        <P>
          PCB 看起来就是一块绿色的硬板,但它其实是由好几层不同的材料压在一起的。
          这块教学板是最常见的<strong>双层板</strong>(两层铜),从上到下一共 7 层。下面把它拉开,一层一层地看。
        </P>
        <LayersDemo />
        <Analogy>
          想象一块<strong>夹心三明治</strong>:中间厚厚的面包是基材(FR-4);上下各抹一层薄薄的「铜酱」,
          刮掉多余的部分就成了走线;铜酱外面再裹一层保鲜膜(阻焊)防止弄脏;最后在保鲜膜上用白笔写上标签(丝印)。
        </Analogy>
      </Section>

      <Section title="真正导电的,只有铜">
        <P>
          七层里只有<strong>两层铜</strong>是导电的,其余五层全是绝缘体。所以读一块板子时可以这样想:
          铜是「内容」,基材是「纸」,阻焊是「封皮」,丝印是「批注」。
        </P>
        <ThicknessFig />
        <p className="figcap">按真实比例画的厚度。铜箔只有 0.035 mm,比一张纸还薄一半。</p>
        <Table
          heads={['层', '导电吗', '少了它会怎样']}
          rows={[
            ['丝印', '不导电', '照常工作,只是没法看字找零件'],
            ['阻焊', '不导电', '能工作,但铜会氧化,焊接时锡容易把相邻的脚连起来'],
            ['铜箔', '导电', '没有线路,就只是一块塑料板'],
            ['基材', '不导电', '铜箔没有依托,无法成形'],
          ]}
        />
        <Note kind="info" title="焊盘为什么是金色或银色的?">
          焊盘处的阻焊被「开窗」了,露出下面的铜。裸铜放几天就会氧化发黑、很难上锡,所以工厂会在露铜的地方做<strong>表面处理</strong>:
          镀一层薄金叫「沉金」(金色,这块板就是),喷一层锡叫「喷锡」(银白色,最便宜)。
        </Note>
      </Section>

      <Section title="2 层不够用?再加几层">
        <P>
          板子上零件越多、线越密,两层铜就越走不开。办法很直接:在基材中间再夹几层铜。常见的有 4 层、6 层、8 层,手机主板能到 10 层以上。
          内层通常整层只做一件事——一整层接地、一整层走电源,信号线走在外层。
        </P>
        <Table
          heads={['层数', '典型用途', '打样价格(10cm×10cm、5 片)']}
          rows={[
            ['单面板(1 层)', '遥控器、LED 灯条、最便宜的小电器', '几块钱'],
            ['双层板(2 层)', '绝大多数开发板、入门级作品', '几块到几十块'],
            ['4 层板', 'ESP32 模块、带 USB 高速 / 射频的板子', '几十到一两百'],
            ['6 层及以上', '手机、电脑主板、显卡', '几百起'],
          ]}
        />
        <Note kind="trap" title="层数指的是「铜的层数」,不是全部材料层数">
          刚才你数到了 7 层,但这块板叫「双层板」而不是「七层板」。行业里说的 2 层、4 层、6 层,
          只数<strong>导电的铜层</strong>。阻焊和丝印不算。
        </Note>
        <Note kind="warn" title="绿色的板子不一定「更好」或「更差」">
          颜色不影响电气性能。黑色板子显得高级,但走线几乎看不见,修起来费眼;白色常用于 LED 灯板(反光好)。
          新手打样选绿色:最便宜、交期最快、最容易检查。
        </Note>
        <Quiz
          question={'把一块板子表面的绿色漆刮掉一小块,露出了亮闪闪的橙红色金属。这是什么?'}
          options={[
            { text: '板子的基材 FR-4' },
            { text: '铜箔——阻焊下面被保护着的那层导电层', correct: true },
            { text: '丝印层' },
            { text: '焊锡' },
          ]}
          explain="阻焊(绿油)下面直接就是铜箔。铜是橙红色的金属,平时被绿漆盖着所以看不出来。FR-4 基材是米黄色、不反光的。维修时人们就是用这个办法——刮开绿油露出铜,再焊一根线上去(行话叫「飞线」)。"
        />
      </Section>
    </>
  )
}
