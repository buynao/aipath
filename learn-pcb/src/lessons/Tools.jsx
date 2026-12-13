import { useEffect, useState } from 'react'
import { Section, P, C, Note, Analogy, Table, Demo, Slider } from '../components/teach.jsx'
import Quiz from '../components/Quiz.jsx'
import Stage3D from '../components/Stage3D.jsx'
import { createToolsScene, TOOL_STOPS } from '../three/scenes/tools.js'

const INFO = {
  tip: { name: '烙铁头', tag: '烙铁', text: '唯一接触焊点的部分。铜芯导热,外面镀一层铁防止被焊锡「吃掉」,最前端挂着一层亮晶晶的锡。形状有很多种:尖头(I 型)适合精细活,刀头(K 型)和马蹄头(C 型)接触面大、传热快,新手更好用。', tip: '烙铁头是消耗品,也是最需要保养的部分——保持它「亮」,是焊好的前提。' },
  heater: { name: '发热芯与金属杆', tag: '烙铁', text: '金属杆里面是陶瓷发热芯和温度传感器。恒温烙铁会不断测量烙铁头的温度,凉了就加热、到了就停,把温度稳定在你设定的值。', tip: '这一整段都是几百度,而且外表看不出来。永远只握握把。' },
  handle: { name: '握把', tag: '烙铁', text: '隔热塑料 + 防滑橡胶。握法像握笔:拇指、食指、中指捏住前端的橡胶部分,手腕可以轻轻靠在桌面上保持稳定。', tip: '握得越靠前越稳,但别越过前面那圈挡手环。' },
  stand: { name: '烙铁架', tag: '必备', text: '一个沉重的底座加一个弹簧套。烙铁不用的每一秒都应该待在这里——弹簧套隔开了滚烫的金属杆,即使碰到也不会烫伤。', tip: '没有烙铁架就不要开始焊接。把通电的烙铁直接搁在桌上,是烫伤和火灾的头号原因。' },
  wool: { name: '黄铜清洁球', tag: '必备', text: '一团黄铜丝。把烙铁头往里戳几下,旧锡和氧化物就被刮掉了,露出亮银色。它不会让烙铁头降温,是现在最推荐的清洁方式。', tip: '每焊几个点就戳一下,养成习惯。' },
  sponge: { name: '湿海绵', tag: '可选', text: '传统的清洁方式:把烙铁头在湿海绵上擦一下。缺点是会让烙铁头瞬间降温几十度,反复冷热冲击会缩短寿命。', tip: '要用就用纯净水打湿并拧到不滴水;已经有清洁球的话可以不用它。' },
  spool: { name: '焊锡丝', tag: '必备', text: '锡合金拉成的细丝,芯里灌有助焊剂(松香)。加热时助焊剂先流出来清洁金属表面,锡才能铺开。新手选 0.8 mm 直径最通用。', tip: '你闻到的「焊接味」和看到的白烟,是助焊剂在蒸发,不是锡。' },
  tweezers: { name: '镊子', tag: '必备', text: '夹住米粒大的贴片零件、把零件按在焊盘上、从热的地方取走东西。尖头防静电镊子(ESD)是标配。', tip: '焊贴片时,镊子就是你的第三只手。' },
  sucker: { name: '吸锡器', tag: '拆焊', text: '焊错了怎么办?按下活塞上膛,用烙铁把焊点熔化,吸嘴凑上去按下按钮——弹簧瞬间弹回,把熔化的锡吸进筒里。', tip: '另一种拆焊工具是吸锡带(一条铜编织线),贴片上吸多余的锡更好用。' },
}

function ToolsDemo() {
  const [scene, setScene] = useState(null)
  const [cur, setCur] = useState(null)
  const [temp, setTemp] = useState(350)
  useEffect(() => { scene?.onSelect((id) => setCur((c) => (c === id ? null : id))) }, [scene])
  useEffect(() => { scene?.focus(cur) }, [scene, cur])
  useEffect(() => { scene?.setTemp(temp) }, [scene, temp])
  const info = cur && INFO[cur]
  const idx = TOOL_STOPS.indexOf(cur)
  const zone = temp < 183 ? ['bad', '焊锡不熔化'] : temp < 217 ? ['warn', '只有含铅焊锡能熔'] : temp < 300 ? ['warn', '能熔,但加热太慢,容易冷焊'] : temp <= 380 ? ['ok', '推荐区间:一两秒就能焊好'] : ['bad', '太高:烙铁头快速氧化,焊盘容易烫掉']
  return (
    <Demo title="焊接工作台" tip="点编号认识每一件工具。1 – 3 号是电烙铁本身的三个部分。">
      <Stage3D create={createToolsScene} onReady={setScene} height={470} label="焊接工具全家福" hint="点编号查看 · 拖动旋转" />
      <div className="info-panel" style={{ marginTop: 14 }} aria-live="polite">
        {info ? (
          <div key={cur} className="fade-in">
            <span className={`pill ${info.tag === '必备' ? 'pill-sage' : info.tag === '烙铁' ? 'pill-amber' : 'pill-ink'}`}>{info.tag}</span>
            <h4>{info.name}</h4>
            <p>{info.text}</p>
            <p className="footnote" style={{ marginTop: 8 }}>💡 {info.tip}</p>
          </div>
        ) : (
          <div><h4>一张桌子上的全部家当</h4><p>电烙铁插在烙铁架上,右边是清洁球和海绵,再往右是一卷焊锡丝;前面躺着镊子和吸锡器。整套入门工具一两百块钱就能配齐。</p></div>
        )}
      </div>
      <div className="stepnav">
        <button type="button" className="runner-btn ghost" onClick={() => setCur(TOOL_STOPS[(idx - 1 + TOOL_STOPS.length) % TOOL_STOPS.length])}>← 上一个</button>
        <button type="button" className="runner-btn ghost" disabled={!cur} onClick={() => setCur(null)}>看全景</button>
        <button type="button" className="runner-btn" onClick={() => setCur(TOOL_STOPS[(idx + 1) % TOOL_STOPS.length])}>下一个 →</button>
      </div>
      <Slider label="烙铁温度" value={temp} min={150} max={480} step={10} onChange={setTemp} format={(v) => `${v} °C`} />
      <div className="readout">
        <div><div className="r-label">这个温度下</div><div className={`r-value ${zone[0]}`} style={{ fontSize: 16, lineHeight: 1.6 }}>{zone[1]}</div></div>
        <div><div className="r-label">参照</div><div className="r-value" style={{ fontSize: 14, fontWeight: 500, lineHeight: 1.7, color: 'var(--fg-1)' }}>沸水 100°C · 烤箱 250°C · 含铅锡熔点 183°C · 无铅锡熔点 217°C</div></div>
      </div>
    </Demo>
  )
}

export default function Tools() {
  return (
    <>
      <Section title="开工之前,先认识工具">
        <P>
          前面十一课都是「看」,从这一课开始要「动手」了。把零件固定到板子上的方法叫<strong>焊接</strong>:
          用一把几百度的<strong>电烙铁</strong>,把一种熔点很低的金属(<strong>焊锡</strong>)熔化,让它像胶水一样把引脚和焊盘粘在一起,冷却后既牢固又导电。
        </P>
        <ToolsDemo />
        <Analogy>
          焊接像用<strong>热熔胶枪</strong>:枪(烙铁)负责加热,胶棒(焊锡丝)熔化后把两样东西粘住。
          区别在于焊锡是金属——粘住的同时还能导电,而且它只肯粘在<strong>干净、够热</strong>的金属表面上。
        </Analogy>
      </Section>

      <Section title="电烙铁:买哪种、调多少度">
        <P>市面上的烙铁主要分两类。新手请直接买<strong>可调温的恒温烙铁</strong>,这是整套工具里最值得花钱的一件。</P>
        <Table
          heads={['', '普通内热式烙铁(几十元)', '恒温烙铁 / 焊台(一两百元起)']}
          rows={[
            ['温度', '插电就一直加热,不可调,常常飙到 400°C 以上', '设定多少就是多少,自动保持'],
            ['升温', '几分钟', '十几秒到一分钟'],
            ['焊接体验', '温度忽高忽低,容易烫坏焊盘', '稳定,同一个手感焊所有点'],
            ['适合', '偶尔修根线', '学习、焊开发板、焊贴片'],
          ]}
        />
        <Table
          heads={['焊什么', '无铅焊锡', '含铅焊锡']}
          rows={[
            ['普通直插件、排针', '340 – 360°C', '300 – 330°C'],
            ['贴片阻容、芯片', '320 – 350°C', '280 – 320°C'],
            ['大焊盘、粗导线、接地的大片铜', '370 – 400°C', '340 – 370°C'],
          ]}
        />
        <Note kind="trap" title="焊不上?不要第一反应就是调高温度">
          新手焊不上锡,十有八九不是温度不够,而是<strong>烙铁头脏了</strong>(发黑、不沾锡)或者<strong>接触面太小</strong>(只用尖尖去点)。
          调到 450°C 只会让烙铁头氧化得更快、把焊盘烫掉。先清洁、挂锡、换个角度贴上去,再考虑加温度。
        </Note>
      </Section>

      <Section title="焊锡丝与助焊剂">
        <P>
          焊锡丝不是实心的——芯里灌着<strong>助焊剂</strong>(主要成分是松香)。金属表面总有一层看不见的氧化膜,焊锡粘不上去;
          助焊剂受热后先流出来,把氧化膜「洗」掉,焊锡才能铺开。所以焊接的口诀是:<strong>助焊剂是主角,焊锡只是跟班</strong>。
        </P>
        <Table
          heads={['', '含铅焊锡(Sn63/Pb37)', '无铅焊锡(SAC305 等)']}
          rows={[
            ['熔点', '183°C', '约 217°C'],
            ['手感', '流动性好,焊点光亮,非常好焊', '略黏,焊点偏哑光,需要更高温度'],
            ['健康与环保', '含铅,有毒,焊后必须洗手', '不含铅,商业产品强制使用'],
            ['新手建议', '练习时更容易成功,但要注意卫生', '养成好习惯后首选'],
          ]}
        />
        <Note kind="info" title="额外备一支助焊剂笔 / 一小盒松香">
          焊锡丝里的助焊剂只够用一次。当你重新熔一个旧焊点、或者焊贴片芯片时,额外补一点助焊剂,
          锡会立刻变得「听话」——坏焊点的补救几乎都从这一步开始。
        </Note>
      </Section>

      <Section title="烙铁头保养:保持它亮晶晶">
        <P>
          健康的烙铁头前端是<strong>亮银色</strong>的,像镜子。一旦发黑、发灰,焊锡在上面缩成球滚来滚去,就是氧化了——
          热量传不出去,怎么焊都焊不好。保养只有三句话:
        </P>
        <ol className="plain">
          <li><strong>勤清洁。</strong>每焊几个点,在清洁球里戳一下。</li>
          <li><strong>常挂锡。</strong>清洁后立刻熔一点新锡在烙铁头上——这层锡把空气隔开,烙铁头就不会氧化。</li>
          <li><strong>走之前也要挂锡,然后关机。</strong>让烙铁头裹着一层锡冷却;别让它空烧着去吃饭。</li>
        </ol>
        <Note kind="safe" title="安全第一:这是整门课唯一会让你受伤的环节">
          <ul style={{ margin: '4px 0 0 18px', lineHeight: 1.9 }}>
            <li>烙铁头 350°C,一碰就起泡。<strong>烙铁掉了不要去接</strong>,让它掉。</li>
            <li>不拿在手里时,烙铁<strong>永远</strong>插回烙铁架。</li>
            <li>戴<strong>护目镜</strong>:熔化的锡偶尔会溅起来,剪下的引脚会弹飞。</li>
            <li>保持<strong>通风</strong>,别把脸凑在烟上面——那是助焊剂的烟,刺激呼吸道。</li>
            <li>焊接时不吃东西,<strong>焊完洗手</strong>(尤其是用含铅焊锡)。</li>
            <li>离开桌子就关电源。</li>
          </ul>
        </Note>
        <Quiz
          question={'烙铁头变黑了,焊锡粘不上去,在上面缩成小球。应该怎么办?'}
          options={[
            { text: '把温度调到最高,烧一烧就好了' },
            { text: '用砂纸或锉刀把黑的部分磨掉' },
            { text: '在清洁球里擦干净,趁热立刻熔上新的焊锡(挂锡),必要时反复几次', correct: true },
            { text: '没救了,直接换一把新烙铁' },
          ]}
          explain="发黑是氧化。清洁 + 立刻挂锡,让助焊剂把氧化层洗掉,通常就能恢复。调高温度只会氧化得更厉害;用砂纸锉刀会磨穿烙铁头表面那层镀铁——里面的铜一旦露出来,很快就被焊锡腐蚀出坑,这个头就真的报废了。"
        />
      </Section>
    </>
  )
}
