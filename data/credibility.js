// HCIA-Datacom (H12-811 V2.0) 题源交叉验证审计数据与旧考纲清洗清单
window.HCIA_CREDIBILITY = {
  auditDate: "2026-12",
  examVersion: "HCIA-Datacom V2.0 (考试代码: H12-811)",
  v1RetireDate: "2026-06-30（旧版 V1.0 已正式下线停用）",
  officialSpec: {
    durationMinutes: 90,
    totalScore: 1000,
    passScore: 600,
    sampleQuestionCount: 60,
    examFeeUSD: 200,
    questionTypes: [
      { type: "single", label: "单选题", typicalCount: 22, scoreWeight: "约 35%" },
      { type: "multiple", label: "多选题", typicalCount: 19, scoreWeight: "约 35%（漏选/错选均 0 分）" },
      { type: "boolean", label: "判断题", typicalCount: 10, scoreWeight: "约 12%" },
      { type: "fill", label: "填空题", typicalCount: 6, scoreWeight: "约 10%（考察命令关键字/协议号）" },
      { type: "drag", label: "拖拽题", typicalCount: 3, scoreWeight: "约 8%（流程排序与角色匹配）" }
    ]
  },
  sourcesEvaluated: [
    {
      name: "华为人才在线 (Huawei Talent) V2.0 官方模拟考试原卷（已完整收录 60 题）& 官方考纲",
      url: "https://e.huawei.com/cn/talent/portal/#/",
      trustScore: 99,
      grade: "S+ 级（官方权威基准 · 全真原卷）",
      coverage: "已完整收录华为官方 HCIA-Datacom V2.0 模拟考试全真 60 题原卷（判断 20 题 + 单选 20 题 + 多选 20 题，编号 OM01–OM60），八大模块题量分布精准对齐 10%/20%/25%/15%/5%/10%/10%/5% 官方权重。",
      risks: "官网模拟卷不包含填空与拖拽交互题型；个别概念表述遵循华为教材口径（如 OM18 将 Java 与 Python 均归入解释型语言）。",
      verdict: "作为本库最高可信度（99% S+）的官方核心基准卷，支持在“全真模考”大厅一键按原卷 1–60 题作答，并由本库补充填空/拖拽题覆盖完整机考题型。"
    },
    {
      name: "思博网络 (SPOTO) H12-811 公开历年真题库",
      url: "https://www.spoto.net/tiku/zh-huawei-H12-811-exam-question-1.html",
      trustScore: 76,
      grade: "B+ 级（真题丰富但新旧混杂）",
      coverage: "免费免登录公开约 400+ 道 H12-811 往届真题，以太网、STP/RSTP、OSPF、VLAN、ACL、NAT、IPv6 基础真题还原度高。",
      risks: "实测抽检前 270 题发现：① 约 22% 为 V2.0 已删除的旧考纲题（MPLS 标签/LDP/PHP、Segment Routing、IPSec AH/ESP/IKE、PPP/PPPoE/HDLC、RIPv2）；② 约 12% 含图片题干缺失拓扑图（仅剩“如下图所示”文字）；③ 个别多选题答案存在争议（如 CIDR 汇总题同时勾选 /22 与 /21）。",
      verdict: "核心路由交换真题价值极高，但必须剔除无图残缺题与 V1.0 淘汰题，并逐题复核解析。"
    },
    {
      name: "试题通 / 考试宝 H12-811 社区上传题库（655~823 题本）",
      url: "https://www.shititong.cn/282820",
      trustScore: 72,
      grade: "B 级（题量大但基于 V1.0 旧底本）",
      coverage: "收录 823 道经典 HCIA-Datacom 往届题目，支持网页直接刷题。",
      risks: "底本主要建立在 V1.0 题库之上，完全缺失 V2.0 新增的云山操作系统 (YunShan OS)、数据中心网络 (Spine-Leaf/M-LAG/PFC)、Python Paramiko 与 NETCONF/RESTCONF；且普遍缺少填空题和交互式拖拽题。",
      verdict: "适合提取 IPv4/OSPF/VLAN/STP 传统高频题，不可单独依赖备考 2026 下半年之后的 V2.0 考试。"
    },
    {
      name: "ExamHeist H12-811_V2.0 英文实考题库",
      url: "https://www.examheist.com/papers/huawei/h12-811-v2-0/1/",
      trustScore: 84,
      grade: "A- 级（含 V2.0 新增考点实题）",
      coverage: "明确区分 H12-811_V2.0 版本，包含 PFC 无损网络反压机制、WAC WPA2-PSK AES 安全模板配置等 V2.0 新增真题与详细技术论证。",
      risks: "全英文题干，且免费用户可见题量受限，需翻译并核对华为中文版 CLI 视图命令。",
      verdict: "用于交叉印证 V2.0 新增模块（数据中心 PFC/M-LAG、WLAN 模板配置）的真实命题角度。"
    },
    {
      name: "技术栈 (jishuzhan.net) / CSDN 2026 新版 HCIA 数通笔记与真题解析",
      url: "https://jishuzhan.net/article/2015956260182081538",
      trustScore: 78,
      grade: "B+ 级（解析通俗但偶有漏抄答案）",
      coverage: "涵盖 V2.0 最新章节笔记（如通用计算与智能计算数据中心演进、TCP/FTP/SSH）及带中文解析的精选真题。",
      risks: "交叉核验中抓出公开真题帖存在抄录漏选错误：例如 `Length/Type=0x0806` 多选题仅标 `AC`，漏选了正确的 `D（ARP 请求帧目的 MAC 可能为广播 FFFF-FFFF-FFFF）`。",
      verdict: "不可盲信单篇博客答案，必须结合协议规范（RFC / 华为 HedEx 文档）做二次校验。"
    },
    {
      name: "希赛网 (Educity) / 课课家 V2.0 官方考纲拆解与题型策略",
      url: "https://m.educity.cn/hwrz/5518796.html",
      trustScore: 92,
      grade: "A 级（考纲权重与题型分布权威参考）",
      coverage: "完整同步华为 V2.0 八大模块权重比例（10%/20%/25%/15%/5%/10%/10%/5%）及五大题型策略。",
      risks: "公开免费样题较少，完整模拟卷多需注册。",
      verdict: "用于校准本刷题平台模拟考卷的章节抽题权重与 5 大题型配比。"
    }
  ],
  errataCases: [
    {
      title: "勘误案例 #1：Ethernet II 帧 `Length/Type = 0x0806` 多选题漏选",
      wrongInWild: "某热门“2026新版HCIA题库”博客给出的答案为 AC",
      verifiedAnswer: "ACD",
      reason: "`0x0806` 代表 ARP 协议（大于 0x0600 即 1536，故属于 Ethernet II 帧，C 正确）；任何以太网帧的源 MAC 只能是发送接口的单播 MAC，绝不可能是广播 MAC `FFFF-FFFF-FFFF`（A 正确）；而 ARP Request（请求报文）以二层广播方式发送，其目的 MAC 正是 `FFFF-FFFF-FFFF`（ARP Reply 为单播），因此“目的 MAC 有可能是 FFFF-FFFF-FFFF”（D）完全正确！"
    },
    {
      title: "勘误案例 #2：四个连续 `/24` 网段路由汇总精确掩码争议",
      wrongInWild: "某公开题库将 `10.24.0.0/24 ~ 10.24.3.0/24` 汇总题标为多选 CD（`10.24.0.0/22` 和 `10.24.0.0/21`）",
      verifiedAnswer: "精确最长汇总为 10.24.0.0/22（若问“精确汇总/最合理汇总”单选必选 /22）",
      reason: "`0~3` 的二进制第 3 字节为 `00000000 ~ 00000011`，前 6 位相同（16+6=22 位）。`/21` 会额外吞并 `10.24.4.0/24 ~ 10.24.7.0/24` 造成路由黑洞或路由欺骗风险。本库已明确题干限定词并在解析中辨析“包含式超网”与“精确 CIDR 汇总”。"
    },
    {
      title: "勘误案例 #3：“报文匹配 ACL 规则结果为 deny，该报文一定被丢弃”",
      wrongInWild: "部分民间整理版误判为 TRUE（对）",
      verifiedAnswer: "FALSE（错）",
      reason: "ACL 本质只是“分类/匹配工具”，最终动作取决于调用 ACL 的业务模块！若在接口 `traffic-filter`（包过滤）中匹配 `deny` 确实丢弃；但若在 **NAT**（如 Easy IP）中匹配 `deny`，仅代表“该流量不做地址转换”，报文仍按正常路由转发而非丢弃！"
    },
    {
      title: "勘误案例 #4：V1.0 传统 VRP 立即生效 vs V2.0 云山 OS (YunShan OS) 两阶段提交",
      wrongInWild: "旧题库默认所有华为设备敲入命令回车即立即生效",
      verifiedAnswer: "V2.0 必须区分立即生效与两阶段生效（`commit`）",
      reason: "V2.0 考纲用新一代 **YunShan OS（云山操作系统）** 替代了老旧 VRP 章节。云山 OS / 新一代设备默认采用**两阶段生效模式**：修改配置后提示符由 `[~HUAWEI]` 变为 `[*HUAWEI]`，配置暂存于候选配置库，必须执行 `commit` 才下发运行库；若需传统回车即生效，需使用 `system-view immediately`。"
    },
    {
      title: "口径提示 #5：官网模拟原卷第 18 题（OM18）「Java 和 Python 都属于解释型语言」",
      wrongInWild: "有开发经验的考生容易按严格编译原理（Java 需 javac 编译为字节码）误选“错误”",
      verifiedAnswer: "华为 H12-811 V2.0 官方模拟原卷标准答案为 正确（TRUE）",
      reason: "华为 HCIA-Datacom V2.0 官方教材与模拟题库将依赖虚拟机/解释器运行（无需提前编译为特定平台原生机器码）的 Python 与 Java 均归类为解释型语言。本库保留官方原卷答案并添加醒目口径提示，避免实考失分。"
    }
  ],
  retiredV1Topics: [
    {
      topic: "MPLS 与 Segment Routing (SR)",
      examples: "“采用 MPLS 标签双层嵌套比原 IP 多几个字节”、“LDP 倒数第二跳弹出 (PHP)”、“基于 MPLS 标签最多标示几类服务等级”、“SR 段序列压栈弹出”",
      status: "V2.0 已彻底删除（下沉/上移至 HCIP-Datacom 考核），遇到直接跳过！"
    },
    {
      topic: "广域网 PPP / PPPoE / HDLC 串行链路",
      examples: "“PPP 帧 Flag 字段 0x7E”、“PPPoE 会话阶段 0x8864”、“Serial 口配置 link-protocol hdlc”、“ip address unnumbered 串口借用”",
      status: "V2.0 已删除独立广域网章节，不再考串口封装配置命令。"
    },
    {
      topic: "IPSec VPN (AH / ESP / IKE / SA) 与 GRE 隧道配置",
      examples: "“IPSec 隧道模式 ESP 加密范围”、“传输模式 AH 头部插入位置”、“GRE keepalive 周期”",
      status: "V2.0 已从数通 IA 移除（归入 HCIA-Security 及 HCIP-Datacom）。"
    },
    {
      topic: "RIP (RIPv1 / RIPv2) 距离矢量路由协议",
      examples: "“RIP 最大跳数 15 跳”、“rip version 2 关闭自动汇总”",
      status: "早在 V1.0 后期即弱化，V2.0 动态路由仅聚焦 **OSPF (OSPFv2 & OSPFv3)**。"
    },
    {
      topic: "传统交换机堆叠集群 (iStack / CSS) 与 Python `telnetlib`",
      examples: "“iStack 堆叠线缆连接”、“使用 Python telnetlib 模块登录路由器”",
      status: "V2.0 已删除传统园区堆叠与不安全的 `telnetlib`（Python 3.13 已正式移除标准库 telnetlib），全面升级为数据中心 **M-LAG** 与基于 SSH 的 **`Paramiko`** 自动化！"
    }
  ]
};
