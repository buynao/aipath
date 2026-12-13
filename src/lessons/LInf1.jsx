import { useState } from 'react'
import { Lsec, QuizItem } from '../components/ui.jsx'
import { useLang } from '../i18n/LangContext.jsx'

// ============================================================
// 选修 C · 推理与缓存：Prefill、KV Cache 与 Prompt Caching
// 承接 L10《Transformer》、L17《上下文窗口》，并为 L31(Manus)、
// L33(DeepSeek)、L34(Character.AI) 提供推理与计费底层基础。
// ============================================================

const C = {
  zh: {
    goalsTitle: '你将学会',
    goals: [
      <>分清一次大模型推理的两段路：<b>Prefill（读题，并行吃算力）</b>与 <b>Decode（答题，逐字卡带宽）</b>—— 秒懂为什么输出比输入贵 3～5 倍</>,
      <>理解 <b>KV Cache</b> 的本质：把算过的“阅读笔记”存进显存，避免每吐一个字都把全文重读一遍</>,
      <>吃透 <b>Prompt Caching（提示词缓存）</b>：跨请求复用 KV Cache 的原理、触发的 3 个硬条件，以及 GPT / DeepSeek / Claude 的差异</>,
      <>避开最容易打穿缓存的 3 个工程坑，亲手在交互账单台里算清多轮对话的真实费用</>,
    ],

    conceptTitle: '核心概念：API 价格表为什么有三栏？',
    conceptLead: '打开 GPT、DeepSeek 或 Claude 的 API 价格表，新手最容易困惑两件事：第一，同样是 100 万 token，为什么“输出”比“输入”贵 3～5 倍？第二，为什么“输入”还分成“缓存命中”和“缓存未命中”，前者能直接便宜一半甚至打 1 折？这两笔账不是厂商拍脑袋定出来的，而是大模型推理的物理规律直接写在了价目表上。',
    contrastTag1: '直觉印象',
    contrastBig1: <>发一次请求 <span className="gap">→</span> 模型一口气算完，输入输出按字数一视同仁</>,
    contrastNote1: '按这个直觉，输入和输出应该同价，也不存在什么“缓存命中打 1 折”。',
    contrastTag2: '真实机制',
    contrastBig2: <>推理分 <span className="hl">Prefill / Decode</span> 两段，再叠上 <span className="hl">KV Cache</span> 跨请求复用</>,
    contrastNote2: '两段路的硬件瓶颈完全不同，决定了输出更贵；而把读过的输入笔记留给下一次用，就长出了“缓存价”。',

    twoStageTitle: '一、一次推理的两段路：读题（Prefill）vs 答题（Decode）',
    twoStageLead: '向大模型发一次请求，GPU 内部并不是用同一种节奏干活，而是截然不同的两个阶段：',
    stages: [
      {
        n: '01',
        term: 'Prefill（预填充 / 读题）：整段输入并行读完',
        tag: '算力密集 · 决定首字延迟',
        body: <>模型收到你的全部输入（系统提示、文档、历史对话）后，把所有 token <b>一次性并行</b>送进 GPU 算完，顺便为每个 token 算出注意力机制需要的 Key 和 Value 向量——可以理解成模型的<b>“阅读笔记”</b>。这一步 GPU 算力火力全开，耗时决定了你发完消息后要等多久才能看到第一个字蹦出来（<b>TTFT，首字延迟</b>）。</>,
        analogy: <><b>类比：</b>考试拿到试卷，先一口气把几页阅读材料通读一遍，并在页边划满重点笔记。材料越长，开始动笔前等得越久。</>,
      },
      {
        n: '02',
        term: 'Decode（解码 / 答题）：一个字一个字往外吐',
        tag: '带宽密集 · 决定输出贵 3～5 倍',
        body: <>动笔之后就<b>没法并行</b>了：必须先吐出第 1 个字，才能算第 2 个字，再算第 3 个字……而且每吐 1 个字，GPU 都要把前面全部“阅读笔记”和模型权重从显存搬进计算核心过一遍。算术单元大部分时间在<b>等数据从显存搬过来</b>（显存带宽瓶颈，业内称 memory-bound），硬件利用率低得多，占着显存和带宽的时间却长得多——这就是<b>输出 token 比输入贵 3～5 倍</b>的物理根源。</>,
        analogy: <><b>类比：</b>写作文时每写一个字，都要重新把整桌参考书翻一遍。哪怕写得不长，占着阅览室座位的时间和成本也远高于读题。</>,
      },
    ],
    kvBoxEn: <>关键桥梁：<b>KV Cache（键值缓存）</b> —— 把读过的“阅读笔记”存在显存里，别每吐一个字就重读全文。</>,
    kvBoxZh: <>回顾第 9、10 课：注意力机制计算新字时，需要回头看前面所有字的 Key 和 Value。如果没有 KV Cache，吐第 1000 个字时就要把前 999 个字重新算一遍，计算量会爆炸。把算好的 K、V 缓存在显存里后，Decode 每步只需算<b>新来的那 1 个字</b>，直接复用旧笔记——这是所有现代大模型能流畅吐字的前提。</>,

    cacheTitle: '二、Prompt Caching：把“阅读笔记”留给下一次请求',
    cacheLead: '刚才说的 KV Cache 是“单次请求内部”省算力；而在多轮对话、Agent 循环或反复查同一份文档时，每次发过去的开头一大段（系统提示、工具列表、背景文档、前几轮历史）其实一字未改。如果服务商把这份算好的 KV Cache 临时存下来，下次请求进来直接拿去用、跳过重复的 Prefill 计算——这就是 API 账单里说的 Prompt Caching（提示词缓存 / 上下文缓存）。',
    condIntro: '缓存听起来像白捡便宜，但它不是“内容差不多就行”。想真正触发缓存命中，必须同时满足三个硬条件：',
    conds: [
      {
        label: '条件 ① · 最核心',
        en: <><b>前缀逐字完全一致</b>（Prefix Match）</>,
        zh: '因为注意力计算是按顺序从头往后依赖的，缓存只能从第 1 个 token 开始连续比对。只要开头改了哪怕 1 个字，从那个位置往后的整段缓存都会瞬间失效。',
      },
      {
        label: '条件 ② · 起步门槛',
        en: <>达到<b>最低长度门槛</b></>,
        zh: '太短的输入重算只要几毫秒，存下来管理反而不划算。各家门槛不同：如 OpenAI 通常要求 ≥ 1024 tokens，Claude 通常 ≥ 1024/2048 tokens；DeepSeek 按固定块切分，门槛更低。',
      },
      {
        label: '条件 ③ · 有效时间',
        en: <>在 <b>TTL 有效期</b>内再次命中</>,
        zh: '缓存占着昂贵的显存或高速硬盘，不会永久保留（通常 5 分钟到数小时不等）。超时没人访问就会被清掉；在有效期内持续访问通常会刷新续期。',
      },
    ],
    providerLead: '主流厂商都把 Prompt Caching 做成了标配，只是触发方式和折扣口径略有不同：',
    providerHead: ['厂商', '触发方式', '缓存命中折扣（示意）', '主要特点'],
    providerRows: [
      ['OpenAI (GPT)', '全自动', '约为普通输入的 1/2～1/4（部分新模型更低）', '无需改代码，前缀 ≥ 1024 tokens 自动按 128-token 增量命中；TTL 通常数分钟'],
      ['DeepSeek', '全自动', '低至普通输入的约 1/10（打 1 折）', '采用硬盘级上下文缓存，门槛低、保留时间更长，极度适合多轮对话与 Agent'],
      ['Anthropic (Claude)', '显式标记 / 自动', '命中约为普通输入的 1/10（首次写入略贵）', '支持精确打缓存断点（如固定系统提示+长文档），适合高度可控的企业管线'],
    ],
    providerNote: '注：各家具体单价与折扣随新模型发布常有调整，这里记住机制差异（全自动 vs 显式断点）与数量级（命中通常省 50%～90%）即可，切勿死背小数。',

    demoSecTitle: '交互演示：亲手算一笔多轮对话的缓存账单',
    demoSecLead: '模拟一个常见 AI 助手：开头有 4,000 token 的系统提示与工具定义，用户连续聊多轮（每轮问 200 token、模型答 400 token）。拨动轮数和下面两个“真实开发常踩的坑”，观察缓存命中率、账单总额和首字延迟怎么瞬间翻脸。',
    demo: {
      title: 'Prompt Caching 成本模拟器',
      hint: '示意单价：未命中输入 $1.0 / 命中 $0.1 / 输出 $4.0（每百万 token）',
      roundsLabel: '连续对话轮数',
      roundsUnit: '轮',
      pit1: '在系统提示最开头放“当前时间（精确到秒）”',
      pit2: '每轮把 RAG 片段或变动工具插在前缀里',
      statHitRate: '输入缓存命中率',
      statTotal: '本次对话总费用',
      statSaved: '相比无缓存节省',
      statTtft: '后续轮首字延迟',
      ttftFast: '极快（跳过 Prefill）',
      ttftMid: '偏慢（部分重算）',
      ttftSlow: '很慢（每轮全重算）',
      barTitle: '累计 Token 构成',
      legHit: '缓存命中输入（便宜）',
      legMiss: '未命中输入（原价）',
      legOut: '模型输出（最贵）',
      verdictGood: '✓ 最佳实践：前缀纹丝不动、多轮只往后追加。系统提示和历史对话几乎全部命中缓存，输入成本砍掉大半，首字响应也快得多。',
      verdictTime: '✗ 踩坑（开头时间戳）：第 1 行的秒级时间戳每轮都在变，导致整段前缀 100% 失配——4,000 token 的系统提示和全部历史每轮都被迫按原价重算！',
      verdictMutate: '✗ 踩坑（中部插动态内容）：变动位置之前的缓存还能留住，但从变动处往后的所有历史对话全部失效重算，轮数越多亏得越狠。',
      verdictBoth: '✗✗ 双重灾难：开头在变、中间也在变，缓存命中率归零——花最贵的钱，等最慢的首字。',
      note: '（模型单价取典型 10× 缓存差价与 4× 输出倍率作示意；不同厂商绝对价格不同，但“前缀一动、缓存即废”的规律全行业通用。）',
    },

    tipsTitle: '三、写 Prompt 护住缓存的三条铁律',
    tipsLead: '懂了前缀匹配，工程上想把缓存命中率拉满，其实只要守住“静在前、动在后、只追加”三条朴素原则：',
    tips: [
      {
        en: <>铁律 ① · <span className="hl">静态内容放最前面，动态内容放最后面</span></>,
        zh: <>系统指令、角色设定、输出规范、固定参考文档、工具定义——这些<b>所有请求都一样</b>的内容全部置顶。用户姓名、当前日期时间、本次查询的动态变量，统统放进最新一轮的 User Message 末尾。哪怕非要在系统提示里写日期，也只写到“天”，绝不写到“秒”。</>,
      },
      {
        en: <>铁律 ② · <span className="hl">多轮对话只追加（Append-Only），别偷偷改历史</span></>,
        zh: <>不要在多轮对话中途去修改早期消息的措辞，也不要随意增删工具列表里的条目——工具定义通常在上下文最前面，删一个工具等于把后面的历史缓存全砸碎（这正是番外课 L31《Manus 拆解》强调的核心经验）。</>,
      },
      {
        en: <>铁律 ③ · <span className="hl">RAG 检索片段塞进当轮问题，别改系统提示</span></>,
        zh: <>做 RAG（第 18 课）时，很多新手喜欢把每次检索出来的片段拼接到 System Prompt 里——结果每次提问系统提示都在变，把原本稳定的前缀缓存全毁了。正确做法：System Prompt 保持纯静态，把检索到的参考片段放在当轮用户消息里。</>,
      },
    ],

    pitfallsTitle: '常见误区',
    pitfalls: [
      {
        bad: '“缓存命中”是指模型把上次生成的回答直接背出来（类似网页缓存）',
        good: 'Prompt Caching 缓存的是输入的 KV 中间状态，不是最终回答 —— 相同开头配不同新问题，照样命中并生成全新回答',
        why: <><b>病因：</b>把大模型缓存和传统 Web/Redis 缓存混为一谈。传统缓存是“输入完全相同 → 直接吐出旧结果”；Prompt Caching 是“<b>开头前缀相同 → 跳过重读这一段的算力</b>”，后面接上完全不同的新问题，模型依然会根据新问题正常推理生成全新回答，且温度采样照常生效。</>,
      },
      {
        bad: '只要命中了缓存，长上下文多轮对话就几乎不要钱了',
        good: '缓存只给命中的输入打折；新输入和最贵的“输出 token”仍按原价算，且过期或前缀改动会瞬间变回全价',
        why: <><b>病因：</b>只盯着宣传里的“省 90%”，忘了看另外两栏。如果模型每轮输出很长（比如推理模型吐出几千字思考过程），输出费用可能依然占账单大头；而且一旦隔了十几分钟再聊（超过 TTL 过期），整段上下文会重新按未命中价算一遍。</>,
      },
      {
        bad: '只要两份文档内容一样，放在 Prompt 里的任意位置都能命中缓存',
        good: '必须是从第 1 个 token 开始严格顺序一致的“前缀”；调换两段文档顺序，缓存立刻全部失效',
        why: <><b>病因：</b>忽略了 Transformer 因果注意力的顺序依赖——第 500 个字的 KV 笔记依赖于前 499 个字。把文档 A 和文档 B 调换顺序，哪怕总字数、总内容完全相同，计算出来的每个向量也都变了，服务端无法复用任何一段旧缓存。</>,
      },
    ],

    quizTitle: '小练习',
    quiz: [
      {
        q: '1. 同样是 100 万 token，为什么几乎所有大模型 API 的“输出价格”都比“输入价格”贵 3～5 倍？',
        a: <>因为输入走的是 <b>Prefill 阶段</b>：所有输入 token 可以一次性<b>并行</b>送进 GPU 计算，算力利用率很高；而输出走的是 <b>Decode 阶段</b>：必须<b>一个字接一个字</b>串行生成，每吐一个字都要把整份权重和 KV Cache 从显存搬运一遍，严重受限于<b>显存带宽（memory-bound）</b>。相同数量的 token，输出占用的显卡时间与带宽成本远高于输入，所以贵得多。</>,
      },
      {
        q: '2. 你们团队的 AI 客服接了 DeepSeek API，系统提示有 3,000 token，却发现账单里“缓存命中”几乎为 0。排查时发现系统提示第一行写着：`当前时间：2026-12-13 15:02:18`。问题出在哪？怎么改？',
        a: <>问题出在<b>精确到秒的时间戳破坏了前缀匹配</b>。Prompt Caching 要求从第 1 个 token 开始逐字一致，第一行每秒都在变，导致后面 3,000 token 的系统提示和历史对话每次都被迫全量重算。<b>改法：</b>把静态不变的系统指令放在最前面，把当前时间（或按需精确到“天”）挪到最新一轮用户消息的末尾。</>,
      },
      {
        q: '3. 同事担心：“开启 Prompt Caching 后，不同用户问相似的问题，模型会不会把 A 用户的回答直接套给 B 用户？” 请帮他解释清楚。',
        a: <>不会。Prompt Caching 缓存的不是“最终回答”，而是前缀输入的 <b>KV 中间状态（阅读笔记）</b>。第一，就算命中了相同的系统提示前缀，模型仍会根据当前用户的具体问题全新推理生成；第二，主流服务商的缓存通常按账号/组织隔离，且前缀必须完全一致才会复用，不会把 A 用户的私有对话泄漏给 B 用户。</>,
      },
    ],

    finalTitle: '小结与延伸：把全站关于“成本与显存”的线索连起来',
    finalP1: <>这一课把 API 价目表背后的物理账彻底算清了：<b>Prefill（并行读题）vs Decode（逐字卡带宽）</b>解释了为什么输出更贵；<b>KV Cache</b> 让单次推理不至于重读全文；<b>Prompt Caching</b> 把 KV Cache 跨请求复用起来，才有了缓存命中打 1 折的红利。</>,
    finalP2: <>想继续往深处挖，站内还有三节番外课正好接上这一课：看 <b>L31《Manus 拆解》</b>如何围绕 KV-Cache 命中率设计顶尖 Agent；看 <b>L33《DeepSeek 拆解》</b>的 MLA 架构如何从模型层面压缩 KV Cache；看 <b>L34《Character.AI 拆解》</b>如何用 MQA、滑动窗口与跨层共享把显存和带宽榨干。</>,
  },

  en: {
    goalsTitle: 'What You’ll Learn',
    goals: [
      <>Separate the two stages of LLM inference: <b>Prefill (reading the prompt in parallel, compute-bound)</b> vs <b>Decode (generating token by token, bandwidth-bound)</b> — and see why output costs 3–5× more than input</>,
      <>Understand <b>KV Cache</b>: saving the model’s “reading notes” in VRAM so it doesn’t reread the entire prompt for every new token</>,
      <>Master <b>Prompt Caching</b>: how KV Cache is reused across requests, the 3 strict trigger conditions, and how OpenAI / DeepSeek / Claude differ</>,
      <>Avoid the 3 most common cache-busting mistakes, and simulate a multi-turn API bill yourself</>,
    ],

    conceptTitle: 'Core Idea: why does an API price table have three columns?',
    conceptLead: 'Open the pricing page of GPT, DeepSeek, or Claude and two things immediately puzzle newcomers: first, for the same 1M tokens, why does “Output” cost 3–5× more than “Input”? Second, why is “Input” split into “Cache Miss” and “Cache Hit,” with hits discounted by 50% to 90%? These aren’t arbitrary markups — they are the physics of LLM inference written straight onto the price sheet.',
    contrastTag1: 'Gut impression',
    contrastBig1: <>Send a request <span className="gap">→</span> the model computes it in one go; input and output should cost the same</>,
    contrastNote1: 'Under that intuition, input and output would share one price, and a 90% cache discount makes no sense.',
    contrastTag2: 'Real mechanism',
    contrastBig2: <>Inference runs in <span className="hl">Prefill / Decode</span> stages, plus cross-request <span className="hl">KV Cache</span> reuse</>,
    contrastNote2: 'Different hardware bottlenecks make output pricier; reusing past reading notes creates the cache-hit discount.',

    twoStageTitle: 'Part 1 — Two Stages of Inference: Prefill vs Decode',
    twoStageLead: 'When you send a request to an LLM, the GPU doesn’t run at one uniform rhythm — it runs two very different stages:',
    stages: [
      {
        n: '01',
        term: 'Prefill (reading the prompt): process all input in parallel',
        tag: 'compute-bound · sets TTFT',
        body: <>Once your full input arrives (system prompt, docs, chat history), the GPU processes all tokens <b>in parallel in one sweep</b>, computing each token’s Key and Value vectors for attention — think of them as the model’s <b>“reading notes.”</b> Compute units run near full throttle, and this stage sets how long you wait before the first token appears (<b>TTFT, time to first token</b>).</>,
        analogy: <><b>Analogy:</b> reading through the entire exam packet first and jotting margin notes before writing a single word. Longer packet = longer wait before you start writing.</>,
      },
      {
        n: '02',
        term: 'Decode (writing the answer): generate one token at a time',
        tag: 'bandwidth-bound · why output costs 3–5×',
        body: <>Once writing starts, it <b>cannot run in parallel</b>: token 1 must finish before token 2 can be computed, and so on. For every single token emitted, the GPU must haul the entire model weights and all prior “reading notes” out of VRAM into compute cores. Compute units spend most of their time <b>waiting for memory transfers</b> (memory-bound), tying up VRAM and bandwidth far longer — the physical reason <b>output tokens cost 3–5× more than input</b>.</>,
        analogy: <><b>Analogy:</b> flipping through the whole stack of reference books again for every single word you write. Even a short essay ties up the desk far longer than reading did.</>,
      },
    ],
    kvBoxEn: <>The bridge: <b>KV Cache</b> — keep those “reading notes” in VRAM instead of rereading the entire prompt for every new token.</>,
    kvBoxZh: <>Recall Lessons 9–10: attention looks back at every prior token’s Key and Value. Without a KV Cache, generating token #1,000 would force recomputing tokens #1–#999 from scratch. Caching K and V in VRAM means each Decode step only computes the <b>one new token</b> and reuses the saved notes — the foundation of fluent generation.</>,

    cacheTitle: 'Part 2 — Prompt Caching: keeping “reading notes” for the next request',
    cacheLead: 'KV Cache saves work inside a single request. In multi-turn chats, agent loops, or repeated queries over the same document, the opening block sent on every call (system prompt, tool definitions, reference docs, earlier turns) hasn’t changed by a single character. When the provider keeps that KV Cache around and reuses it on the next call — skipping the repeated Prefill — that’s Prompt Caching.',
    condIntro: 'Caching feels like free money, but it doesn’t trigger on “roughly similar” prompts. Three strict conditions must all hold:',
    conds: [
      {
        label: 'Condition ① · Core rule',
        en: <><b>Byte-for-byte Prefix Match</b></>,
        zh: 'Because causal attention depends strictly on prior order, cache matching starts from token #1 and runs contiguously. Change even one character near the start, and every cached token after it is invalidated.',
      },
      {
        label: 'Condition ② · Minimum size',
        en: <>Meet the <b>minimum length threshold</b></>,
        zh: 'Very short prompts recompute in milliseconds and aren’t worth caching. Thresholds vary: OpenAI typically requires ≥ 1,024 tokens, Claude ≥ 1,024/2,048 tokens, while DeepSeek matches in smaller fixed blocks.',
      },
      {
        label: 'Condition ③ · Lifetime',
        en: <>Hit again within the <b>TTL window</b></>,
        zh: 'Cached states occupy precious VRAM or fast storage and expire if idle (typically 5 minutes to a few hours). Repeated hits within the window usually refresh the timer.',
      },
    ],
    providerLead: 'Major providers now ship Prompt Caching as standard, differing mainly in automatic vs explicit control and discount depth:',
    providerHead: ['Provider', 'Trigger', 'Cache-hit discount (illustrative)', 'Key traits'],
    providerRows: [
      ['OpenAI (GPT)', 'Automatic', '~50%–75% off input (even deeper on some models)', 'Zero code changes; prefixes ≥ 1,024 tokens auto-match in 128-token increments; TTL is a few minutes'],
      ['DeepSeek', 'Automatic', 'Up to ~90% off input (1/10 price)', 'Disk-backed context caching with low threshold and longer retention — ideal for multi-turn chat & agents'],
      ['Anthropic (Claude)', 'Explicit / Auto', '~90% off on hits (first write slightly pricier)', 'Supports explicit cache breakpoints (e.g., system prompt + long doc) for tight enterprise control'],
    ],
    providerNote: 'Note: exact per-token rates shift with new releases; focus on the mechanism (automatic vs explicit breakpoints) and order of magnitude (50%–90% savings) rather than memorizing decimals.',

    demoSecTitle: 'Interactive Demo: simulate a multi-turn API bill with caching',
    demoSecLead: 'Simulate a typical AI assistant: a 4,000-token system prompt + tool list up front, followed by N turns of chat (200-token user question + 400-token reply each). Drag the turn count and toggle two real-world bugs to see cache hit rate, bill total, and latency flip in real time.',
    demo: {
      title: 'Prompt Caching Cost Simulator',
      hint: 'Illustrative rates: Miss $1.0 / Hit $0.1 / Output $4.0 per 1M tokens',
      roundsLabel: 'Conversation turns',
      roundsUnit: 'turns',
      pit1: 'Put “current time (to the second)” at the very start of the prompt',
      pit2: 'Insert RAG chunks or changing tools inside the prefix each turn',
      statHitRate: 'Input cache hit rate',
      statTotal: 'Total conversation cost',
      statSaved: 'Saved vs no cache',
      statTtft: 'Follow-up TTFT',
      ttftFast: 'Fast (Prefill skipped)',
      ttftMid: 'Sluggish (partial recompute)',
      ttftSlow: 'Slow (full recompute)',
      barTitle: 'Cumulative Token Breakdown',
      legHit: 'Cache-hit input (cheap)',
      legMiss: 'Cache-miss input (full price)',
      legOut: 'Model output (priciest)',
      verdictGood: '✓ Best practice: frozen prefix, append-only turns. The system prompt and history almost all hit the cache, slashing input cost and speeding up first-token latency.',
      verdictTime: '✗ Bug (leading timestamp): line 1 changes every second, causing a 100% prefix mismatch — the 4,000-token system prompt and full history are billed at full miss price every turn!',
      verdictMutate: '✗ Bug (mid-prefix mutation): tokens before the edit stay cached, but everything after it is invalidated and recomputed — the longer the chat, the steeper the penalty.',
      verdictBoth: '✗✗ Double disaster: both the start and middle mutate, driving hit rate to 0% — maximum bill, slowest response.',
      note: '(Illustrative 10× cache gap and 4× output multiplier; absolute prices vary by vendor, but “prefix changes, cache dies” is universal.)',
    },

    tipsTitle: 'Part 3 — Three Iron Rules to Keep Your Cache Alive',
    tipsLead: 'Once you grasp prefix matching, maximizing cache hit rate boils down to “static first, dynamic last, append-only”:',
    tips: [
      {
        en: <>Rule ① · <span className="hl">Put static content first, dynamic content last</span></>,
        zh: <>System instructions, persona, formatting rules, fixed reference docs, and tool definitions belong at the very top. User names, timestamps, and per-request variables go at the end of the latest user message. If you must include a date in the system prompt, stop at the day — never include seconds.</>,
      },
      {
        en: <>Rule ② · <span className="hl">Keep history append-only; don’t edit earlier turns</span></>,
        zh: <>Don’t rewrite older messages mid-conversation, and don’t add or delete tool definitions near the top of the prompt — removing one tool shatters the entire cache behind it (a headline lesson in Elective L31, “Inside Manus”).</>,
      },
      {
        en: <>Rule ③ · <span className="hl">Put RAG snippets in the current turn, not the system prompt</span></>,
        zh: <>When building RAG (Lesson 18), stuffing freshly retrieved chunks into the system prompt mutates the prefix on every query and destroys caching. Keep the system prompt pure and static; attach retrieved passages to the current user message.</>,
      },
    ],

    pitfallsTitle: 'Common Misconceptions',
    pitfalls: [
      {
        bad: '“Cache hit” means the model replays its previous answer verbatim (like a web cache)',
        good: 'Prompt Caching stores the input’s KV intermediate state, not the output — same prefix + a brand-new question still hits the cache and generates a fresh answer',
        why: <><b>Cause:</b> confusing LLM caching with Redis/HTTP caching. Traditional caches return a stored response for identical inputs; Prompt Caching only skips <b>re-reading the shared prefix</b>. Tack a totally different question onto the end, and the model still reasons freshly with normal sampling.</>,
      },
      {
        bad: 'With caching on, long multi-turn chats are practically free',
        good: 'Caching only discounts matched input tokens; new input and pricy output tokens still bill at full rate, and TTL expiry or prefix edits snap everything back to full price',
        why: <><b>Cause:</b> fixating on “90% off” while ignoring the other columns. If the model outputs long responses (e.g., reasoning traces), output tokens can still dominate the bill; and pausing past the TTL wipes the cache so the next turn pays full miss price.</>,
      },
      {
        bad: 'As long as the same documents are included, order doesn’t matter for caching',
        good: 'Caching requires an exact contiguous prefix from token #1; swapping two fixed documents invalidates everything from the swap onward',
        why: <><b>Cause:</b> forgetting causal attention’s order dependence — token #500’s KV state depends on tokens #1–#499. Swapping Doc A and Doc B changes every downstream vector even though total content is identical, so nothing can be reused.</>,
      },
    ],

    quizTitle: 'Quick Quiz',
    quiz: [
      {
        q: '1. For the same 1M tokens, why do almost all LLM APIs charge 3–5× more for output than input?',
        a: <>Input runs in the <b>Prefill stage</b>, where all tokens are processed <b>in parallel</b> with high GPU compute utilization. Output runs in the <b>Decode stage</b>, generating <b>one token at a time</b> and hauling model weights plus the full KV Cache from VRAM on every step — heavily bottlenecked by <b>memory bandwidth</b>. Token for token, output ties up far more GPU time and bandwidth.</>,
      },
      {
        q: '2. Your support bot uses DeepSeek API with a 3,000-token system prompt, yet the bill shows nearly 0% cache hits. Line 1 of the prompt reads: `Current time: 2026-12-13 15:02:18`. What went wrong, and how do you fix it?',
        a: <>The <b>second-level timestamp breaks prefix matching</b>. Prompt Caching requires a byte-for-byte identical prefix from token #1; changing line 1 every second invalidates the entire 3,000-token prompt and history on every call. <b>Fix:</b> keep static instructions at the top and move the timestamp (or truncate it to the date if needed) to the end of the latest user message.</>,
      },
      {
        q: '3. A colleague worries: “With Prompt Caching on, if two users ask similar questions, will User A’s answer leak to User B?” Explain clearly.',
        a: <>No. Prompt Caching stores the <b>KV intermediate state of the shared prefix</b>, not the generated answer. Even when two calls share an identical system-prompt prefix, each call generates a fresh answer for its own question; and providers isolate caches by account/organization and require exact prefix matches, so User A’s private messages never leak to User B.</>,
      },
    ],

    finalTitle: 'Recap & Where to Go Next',
    finalP1: <>You now have the physical ledger behind every LLM price sheet: <b>Prefill (parallel reading) vs Decode (bandwidth-bound writing)</b> explains why output costs more; <b>KV Cache</b> prevents rereading on every token; and <b>Prompt Caching</b> reuses that KV Cache across requests to unlock 50%–90% input discounts.</>,
    finalP2: <>Ready to dig deeper? Three elective teardowns connect straight to this lesson: <b>L31 “Inside Manus”</b> on designing agents around KV-Cache hit rates; <b>L33 “Inside DeepSeek”</b> on compressing KV Cache with MLA; and <b>L34 “Inside Character.AI”</b> on squeezing memory bandwidth with MQA, sliding windows, and cross-layer sharing.</>,
  },
}

// ---- Prompt Caching 成本模拟器 ----
// 示意单价（美元 / 百万 token）：未命中输入 $1.0、命中输入 $0.1、输出 $4.0
const PRICE_MISS = 1.0 / 1e6
const PRICE_HIT = 0.1 / 1e6
const PRICE_OUT = 4.0 / 1e6

function PromptCacheDemo({ c }) {
  const d = c.demo
  const [rounds, setRounds] = useState(8)
  const [hasTimestamp, setHasTimestamp] = useState(false)
  const [mutatesMid, setMutatesMid] = useState(false)

  const SYS_STATIC = 2000 // 稳定系统指令
  const TOOLS_BLOCK = 2000 // 工具定义 / 固定背景（总前缀 4000）
  const USER_PER_TURN = 200
  const ASST_PER_TURN = 400

  let totalHit = 0
  let totalMiss = 0
  let totalOut = 0

  for (let t = 0; t < rounds; t++) {
    const historyTokens = t * (USER_PER_TURN + ASST_PER_TURN)
    const inputTokens = SYS_STATIC + TOOLS_BLOCK + historyTokens + USER_PER_TURN

    let hit = 0
    if (t === 0) {
      hit = 0 // 首轮写入缓存
    } else if (hasTimestamp) {
      hit = 0 // 开头时间戳变化，整段失配
    } else if (mutatesMid) {
      hit = SYS_STATIC // 仅变动位置之前的前缀可命中
    } else {
      hit = SYS_STATIC + TOOLS_BLOCK + historyTokens // 之前全部前缀 + 历史命中
    }

    totalHit += hit
    totalMiss += inputTokens - hit
    totalOut += ASST_PER_TURN
  }

  const totalInput = totalHit + totalMiss
  const totalTokens = totalInput + totalOut
  const hitRate = totalInput > 0 ? Math.round((totalHit / totalInput) * 100) : 0

  const costActual = totalHit * PRICE_HIT + totalMiss * PRICE_MISS + totalOut * PRICE_OUT
  const costNoCache = totalInput * PRICE_MISS + totalOut * PRICE_OUT
  const savedPct = costNoCache > 0 ? Math.round(((costNoCache - costActual) / costNoCache) * 100) : 0

  const pctHit = totalTokens > 0 ? (totalHit / totalTokens) * 100 : 0
  const pctMiss = totalTokens > 0 ? (totalMiss / totalTokens) * 100 : 0
  const pctOut = totalTokens > 0 ? (totalOut / totalTokens) * 100 : 0

  let verdict = d.verdictGood
  let vColor = 'var(--sage)'
  let ttft = d.ttftFast
  if (hasTimestamp && mutatesMid) {
    verdict = d.verdictBoth
    vColor = 'var(--terracotta)'
    ttft = d.ttftSlow
  } else if (hasTimestamp) {
    verdict = d.verdictTime
    vColor = 'var(--terracotta)'
    ttft = d.ttftSlow
  } else if (mutatesMid) {
    verdict = d.verdictMutate
    vColor = 'var(--amber)'
    ttft = d.ttftMid
  }

  return (
    <div className="card demo">
      <div className="demo-head">
        <span className="demo-title">{d.title}</span>
        <span className="demo-hint">{d.hint}</span>
      </div>
      <div style={{ padding: '24px', display: 'grid', gap: 20 }}>
        {/* 轮数滑块 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <label htmlFor="cache-rounds" style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--fg-1)' }}>
            {d.roundsLabel}：<b>{rounds}</b> {d.roundsUnit}
          </label>
          <input
            id="cache-rounds"
            type="range"
            min="2"
            max="20"
            value={rounds}
            onChange={(e) => setRounds(Number(e.target.value))}
            style={{ flex: '1 1 200px', accentColor: 'var(--sky)' }}
          />
        </div>

        {/* 两个常见踩坑开关 */}
        <div className="chips">
          <button
            className={`chip${hasTimestamp ? ' active' : ''}`}
            onClick={() => setHasTimestamp((v) => !v)}
          >
            {hasTimestamp ? '✗ ' : '+ '}{d.pit1}
          </button>
          <button
            className={`chip${mutatesMid ? ' active' : ''}`}
            onClick={() => setMutatesMid((v) => !v)}
          >
            {mutatesMid ? '✗ ' : '+ '}{d.pit2}
          </button>
        </div>

        {/* 四项核心指标 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 10 }}>
          <div style={{ padding: '12px 14px', borderRadius: 10, background: 'var(--bg-inset)', border: '1px solid var(--hairline)' }}>
            <div style={{ fontSize: 12, color: 'var(--fg-2)' }}>{d.statHitRate}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: hitRate >= 60 ? 'var(--sage)' : hitRate > 0 ? 'var(--amber)' : 'var(--terracotta)' }}>
              {hitRate}%
            </div>
          </div>
          <div style={{ padding: '12px 14px', borderRadius: 10, background: 'var(--bg-inset)', border: '1px solid var(--hairline)' }}>
            <div style={{ fontSize: 12, color: 'var(--fg-2)' }}>{d.statTotal}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--fg-0)' }}>
              ${costActual.toFixed(4)}
            </div>
          </div>
          <div style={{ padding: '12px 14px', borderRadius: 10, background: 'var(--bg-inset)', border: '1px solid var(--hairline)' }}>
            <div style={{ fontSize: 12, color: 'var(--fg-2)' }}>{d.statSaved}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: savedPct > 0 ? 'var(--sage)' : 'var(--fg-2)' }}>
              {savedPct > 0 ? `-${savedPct}%` : '0%'}
            </div>
          </div>
          <div style={{ padding: '12px 14px', borderRadius: 10, background: 'var(--bg-inset)', border: '1px solid var(--hairline)' }}>
            <div style={{ fontSize: 12, color: 'var(--fg-2)' }}>{d.statTtft}</div>
            <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 6, color: vColor }}>
              {ttft}
            </div>
          </div>
        </div>

        {/* Token 构成堆叠条 */}
        <div style={{ display: 'grid', gap: 8 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--fg-1)' }}>
            {d.barTitle}（{(totalTokens / 1000).toFixed(1)}K tokens）
          </div>
          <div style={{ display: 'flex', height: 14, borderRadius: 99, overflow: 'hidden', background: 'var(--bg-inset)' }}>
            <div style={{ width: `${pctHit}%`, background: 'var(--sage)', transition: 'width 0.25s ease' }} />
            <div style={{ width: `${pctMiss}%`, background: 'var(--sky)', transition: 'width 0.25s ease' }} />
            <div style={{ width: `${pctOut}%`, background: 'var(--terracotta)', transition: 'width 0.25s ease' }} />
          </div>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 12, color: 'var(--fg-2)' }}>
            <span><i style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 99, background: 'var(--sage)', marginRight: 6 }} />{d.legHit}：{(totalHit / 1000).toFixed(1)}K</span>
            <span><i style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 99, background: 'var(--sky)', marginRight: 6 }} />{d.legMiss}：{(totalMiss / 1000).toFixed(1)}K</span>
            <span><i style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 99, background: 'var(--terracotta)', marginRight: 6 }} />{d.legOut}：{(totalOut / 1000).toFixed(1)}K</span>
          </div>
        </div>

        {/* 动态诊断 */}
        <p style={{ margin: 0, fontSize: 14, fontWeight: 600, lineHeight: 1.7, color: vColor }}>
          {verdict}
        </p>
        <p className="footnote" style={{ margin: 0 }}>{d.note}</p>
      </div>
    </div>
  )
}

export default function LInf1() {
  const { lang } = useLang()
  const c = C[lang] || C.zh

  return (
    <>
      <Lsec title={c.goalsTitle}>
        <div className="card goals">
          {c.goals.map((g, i) => (
            <div className="goal-item" key={i}><span className="tick">✓</span>{g}</div>
          ))}
        </div>
      </Lsec>

      <Lsec title={c.conceptTitle} lead={c.conceptLead}>
        <div className="contrast">
          <div className="card contrast-card">
            <div className="tag"><span className="pill pill-ink">{c.contrastTag1}</span></div>
            <div className="big">{c.contrastBig1}</div>
            <p className="note">{c.contrastNote1}</p>
          </div>
          <div className="card contrast-card">
            <div className="tag"><span className="pill pill-sage">{c.contrastTag2}</span></div>
            <div className="big">{c.contrastBig2}</div>
            <p className="note">{c.contrastNote2}</p>
          </div>
        </div>
      </Lsec>

      <Lsec title={c.twoStageTitle} lead={c.twoStageLead}>
        <div style={{ display: 'grid', gap: 12 }}>
          {c.stages.map((s) => (
            <div className="card card-pad" key={s.n} style={{ display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span className="pill pill-ink">{s.n}</span>
                <b style={{ fontSize: 16 }}>{s.term}</b>
                <span className="pill pill-amber">{s.tag}</span>
              </div>
              <p className="lead" style={{ margin: 0 }}>{s.body}</p>
              <p className="footnote" style={{ margin: 0 }}>{s.analogy}</p>
            </div>
          ))}
        </div>
        <div className="example mt14">
          <div className="en">{c.kvBoxEn}</div>
          <div className="zh">{c.kvBoxZh}</div>
        </div>
      </Lsec>

      <Lsec title={c.cacheTitle} lead={c.cacheLead}>
        <p className="lead">{c.condIntro}</p>
        <div className="use-grid">
          {c.conds.map((u, i) => (
            <div className="card use-card" key={i}>
              <div className="label">{u.label}</div>
              <div className="en">{u.en}</div>
              <div className="zh">{u.zh}</div>
            </div>
          ))}
        </div>
        <p className="lead mt14">{c.providerLead}</p>
        <div className="card">
          <table className="match">
            <thead>
              <tr>
                {c.providerHead.map((h) => <th key={h}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {c.providerRows.map((r, i) => (
                <tr key={i}>
                  <td className="be">{r[0]}</td>
                  <td className="ex">{r[1]}</td>
                  <td className="ex">{r[2]}</td>
                  <td className="ex">{r[3]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="footnote mt14">{c.providerNote}</p>
      </Lsec>

      <Lsec title={c.demoSecTitle} lead={c.demoSecLead}>
        <PromptCacheDemo c={c} />
      </Lsec>

      <Lsec title={c.tipsTitle} lead={c.tipsLead}>
        {c.tips.map((t, i) => (
          <div className="example" key={i}>
            <div className="en">{t.en}</div>
            <div className="zh">{t.zh}</div>
          </div>
        ))}
      </Lsec>

      <Lsec title={c.pitfallsTitle}>
        <div className="card alert-card row-list">
          {c.pitfalls.map((p, i) => (
            <div className="alert-item" key={i}>
              <div className="wrong-right">
                <div className="wr-line bad"><span className="wr-mark">✗</span><span className="wr-text">{p.bad}</span></div>
                <div className="wr-line good"><span className="wr-mark">✓</span><span className="wr-text">{p.good}</span></div>
              </div>
              <p className="why">{p.why}</p>
            </div>
          ))}
        </div>
      </Lsec>

      <Lsec title={c.quizTitle}>
        <div className="card quiz row-list">
          {c.quiz.map((qz, i) => (
            <QuizItem key={i} q={qz.q}>{qz.a}</QuizItem>
          ))}
        </div>
      </Lsec>

      <Lsec title={c.finalTitle}>
        <div className="card card-pad" style={{ display: 'grid', gap: 10 }}>
          <p className="lead" style={{ margin: 0 }}>{c.finalP1}</p>
          <p className="lead" style={{ margin: 0 }}>{c.finalP2}</p>
        </div>
      </Lsec>
    </>
  )
}
