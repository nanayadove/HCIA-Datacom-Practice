// HCIA-Datacom V2.0 (H12-811) 八大官方模块知识图谱与考场速查手册
window.HCIA_MODULES = [
  {
    id: "M1",
    code: "01",
    name: "数据通信网络基础",
    weight: 10,
    v1Weight: 8,
    changeTag: "重点升级：新增 YunShan OS",
    summary: "涵盖网络基本概念、OSI 与 TCP/IP 参考模型、数据封装与解封装、ARP/ICMP 协议，以及华为新一代网络操作系统 YunShan OS（云山）的视图与两阶段提交机制。",
    v2Delta: "删除老旧 VRP 基础介绍，全面切换为华为新一代 YunShan OS（云山操作系统）操作逻辑（重点掌握两阶段生效 commit 与立即生效 system-view immediately 的区别）。",
    keyTopics: [
      {
        title: "1.1 OSI 七层模型与 TCP/IP 对等模型",
        bullets: [
          "OSI 七层（自下而上）：物理层（Bit）→ 数据链路层（Frame，MAC/交换机）→ 网络层（Packet，IP/路由器）→ 传输层（Segment，TCP/UDP 端口）→ 会话层 → 表示层 → 应用层。",
          "TCP/IP 对等模型（五层）：物理层、数据链路层、网络层、传输层、应用层。",
          "典型封装协议号与类型值：Ethernet II `Type=0x0800`(IPv4)、`0x0806`(ARP)、`0x86DD`(IPv6)；IPv4 `Protocol=1`(ICMP)、`6`(TCP)、`17`(UDP)、`89`(OSPF)。",
          "常见知名端口（0~1023）：FTP-Data `20`/TCP、FTP-Control `21`/TCP、SSH `22`/TCP、Telnet `23`/TCP、DNS `53`/UDP(TCP)、DHCP Server `67`/UDP & Client `68`/UDP、HTTP `80`/TCP、SNMP `161`/UDP & Trap `162`/UDP、HTTPS `443`/TCP、NETCONF over SSH `830`/TCP。"
        ]
      },
      {
        title: "1.2 传输层 TCP vs UDP 核心差异",
        bullets: [
          "TCP 面向连接、可靠传输：三次握手（SYN → SYN+ACK → ACK）建立连接；四次挥手（FIN → ACK → FIN → ACK）断开连接；通过序列号/确认号、滑动窗口流量控制、重传机制保障可靠。",
          "UDP 无连接、开销小（首部固定 8 字节，TCP 首部最小 20 字节），适合对时延敏感或查询类业务（语音、视频、DNS、DHCP、SNMP、CAPWAP）。",
          "IPv4 首部长度最小 20 字节、最大 60 字节（IHL 字段 4 bit，单位为 4 字节，最大 15×4=60B）；64B 不可能是 IPv4 首部长度。"
        ]
      },
      {
        title: "1.3 ARP 与免费 ARP、代理 ARP",
        bullets: [
          "ARP Request 以二层广播发送（目的 MAC `FFFF-FFFF-FFFF`），ARP Reply 以二层单播回复。源 MAC 永远不可能是广播地址。",
          "免费 ARP（Gratuitous ARP）：请求报文中的源 IP 与目的 IP 均为本机 IP，用于① 检测局域网内 IP 地址冲突；② 刷新其他设备的 ARP 缓存表（如 VRRP 主备切换）。",
          "代理 ARP（Proxy ARP）：当主机未配置默认网关或掩码配置错误导致认为目标在同一网段时，路由器代为响应 ARP 请求并转发跨网段流量。"
        ]
      },
      {
        title: "1.4 华为新一代操作系统 YunShan OS（云山）与 CLI 基础",
        bullets: [
          "命令行视图：用户视图 `<HUAWEI>`（查看/维护/保存）→ `system-view` → 系统视图 `[~HUAWEI]` 或 `[HUAWEI]` → 接口/协议视图。",
          "【V2.0 高频新考点】两阶段生效模式（云山 OS 默认）：修改配置后先进入候选配置集，提示符变为 `[*HUAWEI]`，此时业务未生效；必须执行 `commit` 提交至运行配置集，提示符恢复 `[~HUAWEI]`。",
          "立即生效模式：使用 `system-view immediately` 进入系统视图，回车即生效，但误操作会直接影响现网业务且无法整批丢弃。",
          "常见报错：`Unrecognized command found at '^' position`（未识别关键字）；`Incomplete command`（命令不完整）；`Ambiguous command`（命令不明确/缩写冲突）。",
          "文件保存：`save` 将当前运行配置保存至启动配置文件（Flash/CF 卡），`display startup` 查看下次启动配置文件，`display current-configuration` 查看当前生效配置。"
        ]
      }
    ],
    cliSnippets: [
      {
        title: "云山 OS 两阶段提交与立即生效切换",
        code: `<HUAWEI> system-view\n[~HUAWEI] sysname SW1\n[*HUAWEI] interface GigabitEthernet 0/0/1\n[*HUAWEI-GigabitEthernet0/0/1] description To-Core\n[*HUAWEI-GigabitEthernet0/0/1] commit\n[~SW1-GigabitEthernet0/0/1] return\n<SW1> save\n\n# 如需传统立即生效模式：\n<SW1> system-view immediately`
      }
    ],
    pitfalls: [
      "Ping 127.0.0.1 仅测试本机 TCP/IP 协议栈是否正常，无法检测网线是否插好或网关是否连通！",
      "路由器转发数据包时：源/目的 IP 地址不变（除非做 NAT），源/目的 MAC 地址逐跳重新封装！",
      "两阶段模式下，查询类命令（display）与维护类命令无需 commit 即可执行。"
    ]
  },
  {
    id: "M2",
    code: "02",
    name: "以太网技术基础",
    weight: 20,
    v1Weight: 28,
    changeTag: "精简堆叠，聚焦核心二层",
    summary: "二层交换机工作原理、MAC 地址表（动态/静态/黑洞）、VLAN（Access/Trunk/Hybrid）、STP/RSTP 防环与收敛机制、以太网链路聚合（手工/LACP）。",
    v2Delta: "删除园区传统堆叠集群（iStack/CSS），VLAN 间路由内容整合至第 3 章；链路聚合与 RSTP 实战排障比重增强。",
    keyTopics: [
      {
        title: "2.1 交换机转发行为与 MAC 地址表",
        bullets: [
          "冲突域 vs 广播域：集线器（Hub）所有端口同属 1 个冲突域和 1 个广播域；交换机每个端口隔离冲突域，默认所有端口同属 1 个广播域（VLAN 可隔离广播域）；路由器每个三层接口隔离广播域。",
          "转发三动作：泛洪（Flooding，未知单播帧、广播帧 `FFFF-FFFF-FFFF`、组播帧）、转发（Forwarding，已知单播且出接口≠入接口）、丢弃（Discarding，目的 MAC 对应端口就是入接口，或命中黑洞 MAC）。",
          "MAC 地址合法性：第 1 字节最低位（第 8 bit）为 `0` 才是单播 MAC（可作主机网卡 MAC）；为 `1`（即十六进制第 2 位为奇数，如 `01-`、`03-`）是组播 MAC，不能作为主机网卡 MAC。",
          "静态 MAC 与黑洞 MAC：均不老化，保存配置后重启不丢失；黑洞 MAC 会丢弃源 MAC 或目的 MAC 为该地址的所有帧，用于过滤非法用户。"
        ]
      },
      {
        title: "2.2 VLAN 与接口类型（Access / Trunk / Hybrid）",
        bullets: [
          "IEEE 802.1Q Tag 占 4 字节，其中 VID 占 12 bit（0~4095，可用 1~4094，默认 VLAN 1）。",
          "Access 口（连终端）：收 Untagged 帧打 PVID；发帧时剥离 Tag（只允许 VLAN=PVID 的帧发出）。",
          "Trunk 口（交换机互联）：收 Untagged 帧打 PVID 并检查是否在允许列表；发帧时若 VID==PVID 且在允许列表则剥离 Tag 发送，否则保留 Tag 发送（因此 Trunk 既可发带标签帧也可发不带标签帧！）。",
          "Hybrid 口（华为设备默认接口类型）：可灵活通过 `port hybrid tagged/untagged vlan` 指定多个 VLAN 在出方向带或不带 Tag 发送，既能连终端也能连交换机。"
        ]
      },
      {
        title: "2.3 生成树协议 STP 与 RSTP",
        bullets: [
          "STP 选举四步走：① 选根桥（BID = 优先级默认 32768 + MAC，越小越优）；② 非根桥选唯一根端口 RP（比较 RPC 根路径开销 → 对端 BID → 对端 PID → 本端 PID）；③ 每网段选指定端口 DP（根桥所有端口都是 DP）；④ 其余端口为 AP（阻塞）。",
          "STP 计时器默认：Hello Time `2s`、Forward Delay `15s`、Max Age `20s`。Disabled/Blocking → Listening(15s) → Learning(15s) → Forwarding 至少需 `30s`；间接链路故障需等 Max Age(20s) + 2×15s = 约 `50s`。",
          "RSTP 端口角色（4 种）：根端口 RP、指定端口 DP、Alternate 端口（RP 备份，收到更优 BPDU，RP 失效可秒级切换）、Backup 端口（DP 备份，收到自身发出的 BPDU，**不能**替换根端口）。",
          "RSTP 边缘端口（Edge Port）：直连终端不参与 STP 计算，直接进入 Forwarding；一旦收到 BPDU 将立即丧失边缘端口属性，转为普通 RSTP 端口参与计算。",
          "RSTP P/A（Proposal/Agreement）机制：仅在点对点全双工链路上实现秒级收敛，无须等待 30s 转发延迟。"
        ]
      },
      {
        title: "2.4 以太网链路聚合（Eth-Trunk）",
        bullets: [
          "三大价值：增加链路带宽、提升链路可靠性、实现流量负载分担。",
          "两种模式：手工负载分担模式（不发 LACP 报文，所有成员口均转发，仅检测物理状态）与 LACP 模式（交互 LACPDU 报文，选举系统优先级越小越优的主动端，支持 M:N 活动/备份链路）。",
          "加入同一 Eth-Trunk 的约束：成员口速率、双工模式、物理介质（电口与光口不能混加）、VLAN 配置必须一致，且 Eth-Trunk 不能嵌套；两端聚合模式必须一致。"
        ]
      }
    ],
    cliSnippets: [
      {
        title: "VLAN + RSTP + LACP 经典二层配置模板",
        code: `# 配置 LACP 链路聚合与最大活动接口数
[SW1] interface Eth-Trunk 1
[SW1-Eth-Trunk1] mode lacp-static
[SW1-Eth-Trunk1] max active-linknumber 2
[SW1-Eth-Trunk1] trunkport GigabitEthernet 0/0/1 to 0/0/3
[SW1-Eth-Trunk1] port link-type trunk
[SW1-Eth-Trunk1] port trunk allow-pass vlan 10 20

# 配置 RSTP 根桥与边缘端口
[SW1] stp mode rstp
[SW1] stp root primary
[SW1] interface GigabitEthernet 0/0/10
[SW1-GigabitEthernet0/0/10] stp edged-port enable`
      }
    ],
    pitfalls: [
      "【高频陷阱】RSTP 中只有 Alternate 端口可以快速替代失效的根端口，Backup 端口是指定端口的备份，不能替代根端口！",
      "【高频陷阱】以太网光接口只能工作在全双工模式；FE 与 GE、电口与光口均不可加入同一 Eth-Trunk。",
      "【高频陷阱】交换机查到目的 MAC 表项后，若对应端口与入接口是同一个端口，则会直接丢弃该帧，并非一定转发！"
    ]
  },
  {
    id: "M3",
    code: "03",
    name: "IP 技术基础",
    weight: 25,
    v1Weight: 27,
    changeTag: "占比最高（25%）核心主战场",
    summary: "IPv4 地址规划与 VLSM/CIDR 汇总、DHCP 动态分配、IP 路由转发与选路规则、静态/浮动路由、OSPFv2 原理与配置、IPv6 地址体系与 SLAAC/DHCPv6/OSPFv3。",
    v2Delta: "全卷第一大模块（四分之一分值），整合单臂路由/VLANIF 三层互通，强化 IPv6 实用配置与 OSPF 邻居排障。",
    keyTopics: [
      {
        title: "3.1 IPv4 分类、私网地址、VLSM 与路由汇总",
        bullets: [
          "三类私有地址（RFC 1918，不可直接访问公网）：A 类 `10.0.0.0/8`、B 类 `172.16.0.0/12`（172.16~172.31）、C 类 `192.168.0.0/16`。",
          "特殊地址：`127.0.0.0/8`（环回测试）、`169.254.0.0/16`（APIPA，Windows 获取不到 DHCP 时自动分配）、`0.0.0.0`（本网络/缺省路由）、`255.255.255.255`（受限广播）。",
          "【必背 3 公式】设前缀 `/n`、主机位 `h = 32 - n`：① 可用主机数 `2^h - 2`（去掉全 0 网络地址和全 1 广播地址）；② 借 `s` 位划分的子网数 `2^s`；③ 万能核心「块大小（步长）」`= 256 - 当前变化字节掩码`。",
          "【块大小万能派生链（/24~/30）】背出块大小减半序列 `256 → 128 → 64 → 32 → 16 → 8 → 4`，其余 1 秒出：子网掩码 `= 256 - 块大小`、ACL 反掩码 `= 块大小 - 1`、可用主机数 `= 块大小 - 2`（/16~/23 完全同理，仅把变化字节挪到第 3 段）。",
          "【考场 10 秒口算三步法】① 查块大小 → ② 按块大小整数倍切段找区间 → ③ 起点即网络地址、下一段减 1 即广播地址、中间即合法主机（如 `/27` 块=32，`.32` 是网络地址不可配给主机）。",
          "【精确路由汇总铁律】连续 `2^k` 个同掩码网段汇总时，掩码缩短 `k` 位，且**起始网段号必须能被块大小整除**（如 `10.24.0.0~3.0/24` 共 4 段且 0 能被 4 整除 → `10.24.0.0/22`；若是 `2.0~5.0` 则 2 不能被 4 整除，不能直接用 `/22`）。"
        ]
      },
      {
        title: "3.2 DHCP 交互流程与地址池优先级",
        bullets: [
          "DORA 四步曲：① `DHCP Discover`（客户端广播寻找服务器，源 UDP 68 → 目的 UDP 67）；② `DHCP Offer`（服务器提供 IP 预分配）；③ `DHCP Request`（客户端**广播**确认选用某台服务器并通知其他服务器释放）；④ `DHCP ACK`（服务器最终确认）。",
          "租期更新：租期达 **50% (T1)** 时客户端**单播**发送 Request 续租；达 **87.5% (T2)** 若无响应则**广播**发送 Request 续租。",
          "华为设备 DHCP 地址池优先级：**接口地址池 > 全局地址池**。"
        ]
      },
      {
        title: "3.3 路由转发与选路规则（华为默认优先级）",
        bullets: [
          "转发查表铁律：**最长掩码匹配原则**（先匹配子网掩码最长的路由，而非先看优先级！）。",
          "同掩码路由入表比较顺序：先比**协议优先级 Preference**（越小越优），优先级相同再比**度量值 Cost**（越小越优）；两者均相同则形成**等价路由 (ECMP)** 负载分担。",
          "华为设备默认路由优先级：直连 Direct `0` > OSPF 内部 `10` > IS-IS `15` > 静态 Static `60` > RIP `100` > OSPF ASE/NSSA `150` > IBGP/EBGP `255`。",
          "浮动静态路由：配置两条到达同一网段的静态路由，主路由用默认优先级 60，备路由手工调大优先级（如 `preference 80`）。注意不要加 `permanent` 参数，否则接口 Down 时主路由不消失导致无法切换！"
        ]
      },
      {
        title: "3.4 OSPF 协议核心机制（绝对高频）",
        bullets: [
          "直接封装在 IP 报文内，协议号 **`89`**；组播地址 `224.0.0.5`（AllSPFRouters）与 `224.0.0.6`（AllDRouters，DR/BDR 监听）。",
          "5 种报文：`Hello`（发现维护邻居）、`DD`（描述 LSDB 摘要、选主从）、`LSR`（请求缺失 LSA）、`LSU`（发送具体 LSA 更新）、`LSAck`（确认收到 LSU）。",
          "7 个状态机：`Down → Init → 2-Way（邻居建立，DRother 之间稳定在 2-Way）→ ExStart（发空 DD 选 Master/Slave，Router ID 大者为 Master）→ Exchange（互发 DD 摘要）→ Loading（LSR/LSU/LSAck 同步）→ Full（邻接建立，LSDB 同步完成）`。",
          "DR/BDR 选举：仅在 **Broadcast** 和 **NBMA** 网络选举（P2P/P2MP 不选）；先比接口优先级（默认 `1`，设为 `0` 不参与选举），再比 Router ID（**越大越优**）；**非抢占性**！",
          "默认计时器：Broadcast/P2P 网格 Hello `10s`、Dead `40s`；NBMA/P2MP Hello `30s`、Dead `120s`。",
          "Router ID 选举：手工指定 > 最大 Loopback IP > 最大物理/VLANIF 接口 IP；修改后需执行 `reset ospf process` 重启进程才生效。",
          "Cost 计算：`100 Mbps / 接口带宽`（不足 1 取 1，可通过 `bandwidth-reference` 修改参考带宽）。"
        ]
      },
      {
        title: "3.5 IPv6 基础、地址类型与 OSPFv3",
        bullets: [
          "IPv6 地址 128 bit，基本报头固定 **40 字节**（相比 IPv4 新增 `Flow Label` 流标签，删除了报头校验和与分片字段）。",
          "地址前缀：全球单播 `2000::/3`、唯一本地 `FC00::/7`、链路本地 `FE80::/10`、组播 `FF00::/8`（Flag 字段 `0` 为永久组播，`1` 为临时组播）。",
          "被请求节点组播地址（Solicited-Node）：固定前缀 `FF02::1:FF` + 单播地址最后 **24 bit**（6 个十六进制字符）。例如 `2019::8:AB` → `FF02::1:FF08:00AB` 即 `FF02::1:FF08:AB`。",
          "无状态自动配置 SLAAC（使用 ICMPv6 的 RS/RA 报文）vs DHCPv6（客户端端口 UDP `546`，服务器端口 UDP `547`；RA 报文中 M/O 标志位决定使用有状态或无状态 DHCPv6）。",
          "OSPFv3 用于 IPv6：Router ID 仍是 32 bit 点分十进制，且**不能由系统自动生成**，必须手工配置！"
        ]
      }
    ],
    cliSnippets: [
      {
        title: "OSPF 基础配置与路由排障命令",
        code: `[R1] ospf 1 router-id 1.1.1.1
[R1-ospf-1] area 0
[R1-ospf-1-area-0.0.0.0] network 10.0.12.0 0.0.0.255
[R1-ospf-1-area-0.0.0.0] network 1.1.1.1 0.0.0.0

# 高频排障查看命令
<R1> display ip routing-table protocol static   # 仅查看静态路由
<R1> display ospf peer brief                    # 查看 OSPF 邻居状态摘要
<R1> reset ospf process                         # 修改 Router-ID 后重启进程生效`
      }
    ],
    pitfalls: [
      "【高频陷阱】路由表选路永远先看「最长掩码匹配」，只有目的网段和掩码完全相同时才比较 Preference 和 Cost！",
      "【高频陷阱】OSPFv2 广播网中两台优先级均为 0 的路由器都是 DRother，邻居状态永远停留在 `2-Way` 而非 `Full`！",
      "【高频陷阱】骨干区域（Area 0）里的路由器并不拥有其他非骨干区域的完整 LSDB（只通过 ABR 收到汇总路由 LSA3）。"
    ]
  },
  {
    id: "M4",
    code: "04",
    name: "网络安全与服务",
    weight: 15,
    v1Weight: 18,
    changeTag: "安全升级：SSH/STelnet 取代 Telnet 实操",
    summary: "访问控制列表 ACL、AAA 认证授权计费框架与 RADIUS、常见 TCP 网络服务（FTP/Telnet/SSH STelnet）、以及 NAT 地址转换全家桶。",
    v2Delta: "原“网络安全”与“网络服务”两大章节合并为 15%；删除 TFTP 与 NTP，重点强化 SSH/STelnet 安全远程登录与 ACL/NAT 综合应用。",
    keyTopics: [
      {
        title: "4.1 访问控制列表 ACL 编号与匹配规则",
        bullets: [
          "华为 ACL 编号范围：基本 ACL `2000~2999`（仅匹配源 IP/分片/时间段）；高级 ACL `3000~3999`（匹配源目 IP、协议、源目端口等五元组）；二层 ACL `4000~4999`（匹配源目 MAC、VLAN ID、以太帧类型）。",
          "通配符掩码（反掩码）：`0` 表示必须严格匹配，`1` 表示忽略（任意）；支持不连续的 0 和 1（如匹配奇数主机位 `0.0.0.254`）。",
          "步长默认 `5`（规则号 5, 10, 15...），按规则 ID 从小到大匹配（config 模式），一旦命中即停止往下匹配！",
          "ACL 本身仅用于“分类匹配”，各业务默认动作不同：流策略 / `traffic-filter` 默认放行（permit），而 Telnet/SSH/SNMP 接入控制通常默认拒绝未匹配流量。"
        ]
      },
      {
        title: "4.2 AAA 框架与 RADIUS",
        bullets: [
          "AAA 三要素：**Authentication（认证，你是谁）**、**Authorization（授权，你能做什么）**、**Accounting（计费，你做了什么）**。",
          "AAA 是一种安全管理框架，并非具体协议！常用实现协议为 **RADIUS**（基于 UDP，认证与授权合一，仅加密密码字段）和 **HWTACACS**（基于 TCP，认证授权计费完全分离，加密整个报文体）。",
          "域（Domain）：华为设备默认存在 `default` 和 `default_admin` 域，用户名格式 `user@domain` 决定归属域。"
        ]
      },
      {
        title: "4.3 网络服务：FTP、Telnet 与 SSH (STelnet)",
        bullets: [
          "FTP（基于 TCP）：控制连接端口 **`21`**，数据连接端口 **`20`**（主动模式由服务器 20 端口主动连客户端随机端口；被动模式由客户端连服务器指定的随机高位端口，更利于穿越防火墙）。",
          "Telnet（TCP `23`）：明文传输，不安全；设备通过 **VTY（Virtual Type Terminal）** 虚拟用户界面管理远程会话，最大 VTY 数量限制同时登录的远程用户数。",
          "SSH / STelnet（TCP `22`）：加密传输认证信息与会话数据，**SSHv2（STelnet v2）** 是当前最安全的远程登录方式（V2.0 实验全面替换 Telnet）。"
        ]
      },
      {
        title: "4.4 NAT 地址转换类型与核心特点",
        bullets: [
          "静态 NAT：私网 IP 与公网 IP **1 对 1** 固定映射，双向可达，不节省公网 IP。",
          "动态 NAT：地址池轮流分配，仍是 1 对 1 映射，同时在线用户受限于公网 IP 数量。",
          "NAPT（网络地址端口转换）：基于“IP + 端口号”实现**多对一 / 多对多**复用，端口号由设备自动动态分配，无需手工配置端口号映射（ICMP 通过 Query ID 同样可使用 NAPT！）。",
          "Easy IP：NAPT 的特例，**直接复用路由器公网出接口 IP 地址**，无需配置地址池，最适合中小企业拨号上网。",
          "NAT Server（静态端口映射）：将内网服务器（如 Web/FTP）的私网 IP+端口映射为公网 IP+端口，供外网主动访问。"
        ]
      }
    ],
    cliSnippets: [
      {
        title: "ACL + Easy IP + STelnet (SSHv2) 经典配置",
        code: `# 1. 配置基本 ACL 并应用于公网出接口 Easy IP
[R1] acl 2000
[R1-acl-basic-2000] rule 5 permit source 192.168.1.0 0.0.0.255
[R1] interface GigabitEthernet 0/0/1
[R1-GigabitEthernet0/0/1] nat outbound 2000

# 2. 开启 STelnet (SSHv2) 安全远程登录
[R1] stelnet server enable
[R1] rsa local-key-pair create
[R1] ssh user admin authentication-type password
[R1] ssh user admin service-type stelnet
[R1] user-interface vty 0 4
[R1-ui-vty0-4] authentication-mode aaa
[R1-ui-vty0-4] protocol inbound ssh`
      }
    ],
    pitfalls: [
      "【高频陷阱】“ICMP 报文没有端口号所以不能做 NAPT”是**错误**的！设备会利用 ICMP 报文的 Identifier（标识符）完成 NAPT 映射。",
      "【高频陷阱】AAA ≠ RADIUS！RADIUS 只是实现 AAA 框架的常见协议之一。",
      "【高频陷阱】ACL 匹配 `deny` 并不一定丢弃报文（在 NAT 中匹配 deny 仅表示不转换地址）。"
    ]
  },
  {
    id: "M5",
    code: "05",
    name: "数据中心网络基础",
    weight: 5,
    v1Weight: 0,
    changeTag: "V2.0 全新模块（必考新题）",
    summary: "通用计算与智能计算（AI）数据中心场景差异、DCN 1.0→2.0→3.0 架构演进、Spine-Leaf + VXLAN、M-LAG 跨设备链路聚合及无损网络 PFC 原理。",
    v2Delta: "2026 年 V2.0 彻底新增的独立模块！旧 V1.0 题库完全没有覆盖，是拉开差距的必拿分章节。",
    keyTopics: [
      {
        title: "5.1 通用计算 vs 智能计算（AI 智算）数据中心",
        bullets: [
          "通用计算（通算）：面向互联网、电商、数据库等海量并发业务，单包小但总流量大，追求高聚合带宽、低延迟、多租户隔离与弹性扩展。",
          "智能计算（智算 / AI 训练集群）：面向大模型并行训练，单流大象流密集、同步集合通信对丢包极度敏感，要求**超大规模、高吞吐、零丢包无损以太网（RoCEv2 + PFC/ECN）**。"
        ]
      },
      {
        title: "5.2 数据中心网络架构三代演进（DCN 1.0 → 3.0）",
        bullets: [
          "DCN 1.0（传统三层 + STP + VRRP）：STP 阻断冗余链路造成带宽浪费，主备网关利用率低，收敛慢。",
          "DCN 2.0（M-LAG 跨设备链路聚合）：服务器双归接入两台 TOR/Leaf 交换机，链路全活负载分担，消除了 STP 阻断，但规模受限且跨 POD 东西向三层路径非最优。",
          "DCN 3.0（Spine-Leaf 胖树架构 + VXLAN）：所有 Leaf 全互联至所有 Spine，任意服务器间东西向流量**固定两跳（等距低时延）**，支持水平无限弹性扩容；VXLAN 提供 24 bit VNI（**1600 万**逻辑隔离租户，突破传统 VLAN 4096 限制）与大二层虚拟机无缝迁移。"
        ]
      },
      {
        title: "5.3 M-LAG 相比传统堆叠（iStack/CSS）的核心优势",
        bullets: [
          "控制平面完全独立、故障域隔离（一台设备软件故障不拖垮另一台）。",
          "支持**分批独立升级**（升级期间另一台设备正常转发，业务几乎零中断）。",
          "无需专用堆叠线缆，组网灵活，可靠性从单板级提升至设备级。"
        ]
      },
      {
        title: "5.4 无损以太网与 PFC（基于优先级的流量控制）",
        bullets: [
          "PFC（Priority-based Flow Control，IEEE 802.1Qbb）针对 8 个队列优先级分别进行逐跳反压，避免传统 PAUSE 帧将整条链路所有业务一刀切暂停。",
          "工作原理：当下游接收端某优先级队列缓存达到**反压触发阈值（Xoff）**时，向上游发送 **PFC Pause 帧**，要求上游**立即停止发送该优先级报文**（而非“降低速率”）；当缓存回落到**恢复阈值（Xon）**时，发送恢复帧（或超时后恢复）——不需要等到缓存完全清空才恢复！"
        ]
      }
    ],
    cliSnippets: [
      {
        title: "数据中心架构核心术语速记",
        code: `TOR (Top of Rack)  : 机柜顶部接入交换机，即 Spine-Leaf 中的 Leaf 节点
Spine              : 骨干/脊交换机，负责高速转发 Leaf 间的东西向流量
VXLAN VNI          : 24 bit，支持 2^24 ≈ 16M (1677万) 租户隔离（传统 VLAN 仅 12 bit = 4096）
M-LAG Peer-Link    : 两台 M-LAG 成员交换机之间的二层同步与逃生链路
PFC (802.1Qbb)     : 按优先级逐跳反压，触发 Xoff 发 Pause 停发，低于 Xon 恢复`
      }
    ],
    pitfalls: [
      "【ExamHeist V2.0 实考陷阱】PFC 触发反压时，接收端是要求发送端**暂停发送（stop）**指定优先级队列，不是“缓慢降低发送速率”；且缓存降到 Xon 阈值即可恢复，**不是**等到缓存完全清空（cleared）！",
      "【高频对比】传统 VLAN 的 VID 为 12 bit（最多 4096），VXLAN 的 VNI 为 24 bit（最多 1600 万+），彻底解决云数据中心多租户隔离瓶颈。"
    ]
  },
  {
    id: "M6",
    code: "06",
    name: "WLAN 技术基础",
    weight: 10,
    v1Weight: 10,
    changeTag: "强化模板配置与排障",
    summary: "Wi-Fi 802.11 协议族演进、FAT AP 与 WAC+FIT AP 组网架构、直连/旁挂与直接转发/隧道转发、CAPWAP 隧道建立及 AP 上线全流程配置。",
    v2Delta: "保持 10% 权重，实战题大幅增加（如 WAC 上配置 WPA2-PSK AES 安全模板命令行、AP 无法上线与 STA 无法关联排障）。",
    keyTopics: [
      {
        title: "6.1 IEEE 802.11 标准演进速记",
        bullets: [
          "802.11a（5GHz，54Mbps）、802.11b（2.4GHz，11Mbps）、802.11g（2.4GHz，54Mbps）。",
          "802.11n（**Wi-Fi 4**，2.4/5GHz 双频，引入 MIMO）、802.11ac（**Wi-Fi 5**，仅 5GHz）、802.11ax（**Wi-Fi 6**，2.4/5GHz，引入 OFDMA + MU-MIMO）、802.11be（**Wi-Fi 7**，2.4/5/6GHz，320MHz 频宽 + MLO 多链路聚合）。",
          "2.4GHz 频段共有 14 个信道（中国开放 1~13），互不重叠的三个黄金信道是 **1、6、11**。"
        ]
      },
      {
        title: "6.2 WLAN 组网架构与转发模式",
        bullets: [
          "FAT AP（胖 AP）：独立管理配置，无需 WAC，适合家庭/微型办公。",
          "WAC + FIT AP（瘦 AP）：由无线接入控制器 WAC 统一集中下发配置与管理，适合中大型企业园区。",
          "组网方式：**直连式组网**（WAC 串联在主干路径中，易成性能瓶颈）vs **旁挂式组网**（WAC 旁挂在核心/汇聚交换机上，现网最主流，扩展性好）。",
          "数据转发方式：**直接转发（本地转发）**（业务数据不经过 CAPWAP 隧道，由 AP 直接交给汇聚交换机转发，减轻 WAC 负载）vs **隧道转发（集中转发）**（业务数据封装进 CAPWAP 数据隧道全部送至 WAC 统一策略审计后再转发）。"
        ]
      },
      {
        title: "6.3 CAPWAP 隧道与 FIT AP 上线六步曲",
        bullets: [
          "CAPWAP 建立两条 UDP 隧道：**控制隧道 UDP 5246**（传输管理控制信令，支持 DTLS 加密）、**数据隧道 UDP 5247**（隧道转发模式下传输用户业务报文）。",
          "FIT AP 上线完整顺序（拖拽题高频）：① AP 获取 IP 地址（DHCP，跨三层需 DHCP Option 43 通告 WAC IP）→ ② Discovery 阶段（发现 WAC）→ ③ 建立 CAPWAP 隧道 → ④ AP 接入认证（MAC/SN/不认证）→ ⑤ 版本升级（若版本不一致）→ ⑥ CAPWAP 隧道维持与下发业务配置（VAP）。"
        ]
      },
      {
        title: "6.4 WLAN 配置模板依赖链",
        bullets: [
          "SSID 模板（配置无线名称）+ 安全模板（如 `security wpa2 psk pass-phrase <密码> aes`）→ 绑定到 **VAP 模板**（设置转发模式、业务 VLAN）→ 绑定到 **AP 组（ap-group）** 的射频口（radio 0/1）。"
        ]
      }
    ],
    cliSnippets: [
      {
        title: "WAC 配置 WPA2-PSK AES 安全模板与 VAP（V2.0 实考命令）",
        code: `[WAC] wlan
[WAC-wlan-view] security-profile name sec-office
[WAC-wlan-sec-prof-sec-office] security wpa2 psk pass-phrase Huawei@123 aes
[WAC-wlan-view] ssid-profile name ssid-office
[WAC-wlan-ssid-prof-ssid-office] ssid Office-WiFi
[WAC-wlan-view] vap-profile name vap-office
[WAC-wlan-vap-prof-vap-office] forward-mode direct-forward
[WAC-wlan-vap-prof-vap-office] service-vlan vlan-id 101
[WAC-wlan-vap-prof-vap-office] security-profile sec-office
[WAC-wlan-vap-prof-vap-office] ssid-profile ssid-office`
      }
    ],
    pitfalls: [
      "【高频陷阱】无论采用直接转发还是隧道转发，**管理控制报文**永远走 CAPWAP 控制隧道（UDP 5246）！",
      "【高频陷阱】三层组网时（AP 与 WAC 不在同一网段），必须在 DHCP 服务器配置 **Option 43** 告知 AP 对应的 WAC IP 地址，否则 AP 广播发出的 Discovery 无法跨三层到达 WAC。"
    ]
  },
  {
    id: "M7",
    code: "07",
    name: "网络运维与排障",
    weight: 10,
    v1Weight: 3,
    changeTag: "权重暴涨 3%→10%（重点强化）",
    summary: "SNMPv1/v2c/v3、NETCONF 与 RESTCONF、华为 iMaster NCE、Python 编程基础与 Paramiko SSH 自动化，以及系统化网络故障排除方法论与实战案例。",
    v2Delta: "原“网络管理运维(3%)”与“网络编程自动化”合并扩容至 10%！删除 `telnetlib`，全面新增 NETCONF/RESTCONF、Python `Paramiko` 自动化运维与独立故障排除章节。",
    keyTopics: [
      {
        title: "7.1 传统网管 SNMP 与新一代管理协议 NETCONF / RESTCONF",
        bullets: [
          "SNMP（UDP `161` 轮询请求，`162` 主动上报 Trap）：`SNMPv1`（5 种操作，团体字明文）、`SNMPv2c`（新增 GetBulk 与 Inform，仍明文）、**`SNMPv3`**（唯一支持身份认证与数据加密的安全版本）。",
          "NETCONF（基于 **SSH 端口 830**）：面向连接、使用 **XML** 格式编码、采用 **YANG** 数据建模语言定义配置与状态数据结构，支持配置校验、回滚与事务提交。",
          "RESTCONF（基于 **HTTP/HTTPS**）：使用标准 HTTP 动词（GET/POST/PUT/PATCH/DELETE）操作 YANG 建模数据，支持 **JSON** 或 XML 格式，轻量级且易于 Web/云原生系统集成。",
          "华为 iMaster NCE：集管理、控制、分析于一体的自动驾驶网络平台，南向通过 NETCONF/SNMP/Telemetry 纳管设备，北向开放 RESTful API。"
        ]
      },
      {
        title: "7.2 Python 自动化与 Paramiko 模块（V2.0 替换 telnetlib）",
        bullets: [
          "V2.0 已淘汰明文的 `telnetlib`，改用基于 SSHv2 加密协议的第三方库 **`paramiko`** 实现设备自动巡检与配置下发。",
          "Paramiko 典型执行流程：① `ssh = paramiko.SSHClient()` 创建客户端对象 → ② `ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())` 允许连接未知主机密钥 → ③ `ssh.connect(hostname, port=22, username, password)` 建立 SSH 连接 → ④ `cli = ssh.invoke_shell()` 打开交互式 Shell → ⑤ `cli.send('display version\\n')` 下发命令并用 `cli.recv()` 读取回显 → ⑥ `ssh.close()` 关闭连接。"
        ]
      },
      {
        title: "7.3 网络故障排除方法论与高频排障案例",
        bullets: [
          "排障通用流程：收集故障信息 → 确定故障范围 → 定位故障原因（分而治之法/自下而上法/自上而下法/对比配置法）→ 制定并实施修复方案 → 验证业务恢复 → 记录归档。",
          "经典分层排障思路（自下而上法）：物理层（`display interface brief` 看 Physical 是否 DOWN/光模块/网线）→ 数据链路层（VLAN 划分、Trunk 放行列表、MAC 地址表、STP 是否阻塞）→ 网络层（IP/掩码、网关、ARP、路由表 `display ip routing-table`、OSPF 邻居状态、ACL 过滤）。",
          "典型排障考点：① 主机无法获取 DHCP IP（查中继/地址池耗尽/VLAN 未放行/DHCP Snooping 信任口）；② 同 VLAN 无法互通（查端口隔离/错误 PVID/Trunk 漏放行）；③ 跨网段 Ping 不通（查缺省网关/去程与回程路由/中间 ACL 禁 ICMP）。"
        ]
      }
    ],
    cliSnippets: [
      {
        title: "Python Paramiko 登录华为设备自动巡检核心代码",
        code: `import paramiko, time

ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect(hostname="192.168.1.1", port=22, username="admin", password="Password@123")

shell = ssh.invoke_shell()
shell.send("screen-length 0 temporary\\n")
shell.send("display ip interface brief\\n")
time.sleep(1)
output = shell.recv(65535).decode("utf-8")
print(output)
ssh.close()`
      }
    ],
    pitfalls: [
      "【V2.0 核心辨析】NETCONF 默认走 **SSH (TCP 830)** + **XML**；RESTCONF 走 **HTTP/HTTPS** + **JSON/XML**；两者共享 **YANG** 数据模型！",
      "【排障陷阱】Ping 测试单通或不通时，切记检查**回程路由**（目标设备有没有返回源网段的路由）！"
    ]
  },
  {
    id: "M8",
    code: "08",
    name: "园区网络典型组网方案",
    weight: 5,
    v1Weight: 0,
    changeTag: "V2.0 全新综合实战模块",
    summary: "企业园区网典型分层架构（核心层/汇聚层/接入层）、小型与中型园区综合组网设计（VLAN+STP+LACP+DHCP+OSPF+NAT+WLAN+安全协同部署）。",
    v2Delta: "2026 V2.0 新增模块，把前面 7 个章节的单项技术串成完整企业建网项目，重点考察分层职责与综合配置逻辑。",
    keyTopics: [
      {
        title: "8.1 园区网络三层分层架构职责",
        bullets: [
          "接入层（Access Layer）：面向终端/AP 提供高密度端口接入、PoE 供电、VLAN 划分、端口安全与 RSTP 边缘端口配置。",
          "汇聚层（Aggregation Layer）：汇聚多台接入交换机流量，通常部署 **VLANIF 网关**、**DHCP 服务/中继**、**ACL 安全策略**、**RSTP 根桥** 及上下行 **Eth-Trunk 链路聚合**。",
          "核心层（Core Layer）：园区网高速转发骨干，追求**极速转发与高可靠性**，一般**不部署复杂耗时策略（如繁杂 ACL/NAT）**，通过 OSPF 等动态路由协议与出口网关高速互联。",
          "出口区（Egress）：部署出口路由器/防火墙，负责 **NAT（Easy IP / NAT Server）**、公网默认路由及边界安全防护。"
        ]
      },
      {
        title: "8.2 典型中型园区网络部署顺序",
        bullets: [
          "规划阶段：IP 地址与 VLAN 规划（管理 VLAN、办公业务 VLAN、无线业务 VLAN、互联段 `/30`）→ 明确安全与冗余需求。",
          "实施阶段：底层二层互通（Eth-Trunk → VLAN → RSTP）→ 三层网关与地址分配（VLANIF → DHCP）→ 动态路由打通全网（OSPF Area 0 + 缺省路由下发 `default-route-advertise`）→ 无线业务（旁挂 WAC + CAPWAP）→ 出口安全（ACL + NAT Easy IP）→ 远程运维（STelnet + SNMPv3）。"
        ]
      }
    ],
    cliSnippets: [
      {
        title: "出口路由器向 OSPF 园区内部下发默认路由",
        code: `[Egress-R1] ip route-static 0.0.0.0 0.0.0.0 202.100.1.1
[Egress-R1] ospf 1
[Egress-R1-ospf-1] default-route-advertise
# 若出口未配静态缺省路由仍强制下发，可加关键字 always：
[Egress-R1-ospf-1] default-route-advertise always`
      }
    ],
    pitfalls: [
      "【架构原则】核心层只负责高速稳定转发，复杂访问控制策略（ACL）应尽量靠近源端（接入/汇聚层）部署，NAT 应部署在网络出口边界！",
      "【综合排障】园区内网可以 Ping 通内网网关但无法上外网，优先排查：① 出口设备是否下发了 OSPF 缺省路由；② 出口是否配置了正确的 ACL + NAT outbound；③ DNS 地址是否通过 DHCP 正确下发。"
    ]
  }
];

// 考场草稿纸三大核心速查表（进考场前 3 分钟必写参考系）
window.HCIA_CHEATSHEETS = {
  subnetTable: [
    { cidr: "/24", mask: "255.255.255.0", total: 256, usable: 254, block: 256, wildcard: "0.0.0.255" },
    { cidr: "/25", mask: "255.255.255.128", total: 128, usable: 126, block: 128, wildcard: "0.0.0.127" },
    { cidr: "/26", mask: "255.255.255.192", total: 64, usable: 62, block: 64, wildcard: "0.0.0.63" },
    { cidr: "/27", mask: "255.255.255.224", total: 32, usable: 30, block: 32, wildcard: "0.0.0.31" },
    { cidr: "/28", mask: "255.255.255.240", total: 16, usable: 14, block: 16, wildcard: "0.0.0.15" },
    { cidr: "/29", mask: "255.255.255.248", total: 8, usable: 6, block: 8, wildcard: "0.0.0.7" },
    { cidr: "/30", mask: "255.255.255.252", total: 4, usable: 2, block: 4, wildcard: "0.0.0.3" },
    { cidr: "/32", mask: "255.255.255.255", total: 1, usable: 1, block: 1, wildcard: "0.0.0.0" }
  ],
  routePreferences: [
    { protocol: "Direct（直连路由）", pref: 0, note: "接口配置 IP 且物理/协议双 UP 自动生成，优先级最高" },
    { protocol: "OSPF（内部路由）", pref: 10, note: "区域内与区域间 OSPF 路由默认优先级" },
    { protocol: "IS-IS", pref: 15, note: "大型运营商/骨干网常用 IGP" },
    { protocol: "Static（静态路由）", pref: 60, note: "可手工修改 preference 实现浮动静态备份" },
    { protocol: "RIP（V2.0 已删）", pref: 100, note: "旧考纲协议，了解即可" },
    { protocol: "OSPF ASE / NSSA", pref: 150, note: "OSPF 引入外部路由时的默认优先级" },
    { protocol: "IBGP / EBGP", pref: 255, note: "华为设备 BGP 默认优先级为 255" }
  ],
  vlanPortRules: [
    {
      portType: "Access（接入终端）",
      rxUntagged: "接收，打上接口 PVID 标签",
      rxTagged: "VID == PVID 接收，否则丢弃",
      txFrame: "仅当 VID == PVID 时剥离 Tag 发出"
    },
    {
      portType: "Trunk（交换机互联）",
      rxUntagged: "打上 PVID，若 PVID 在允许列表则接收，否则丢弃",
      rxTagged: "VID 在允许列表则接收，否则丢弃",
      txFrame: "VID 在允许列表内：等于 PVID 则剥离 Tag 发出；不等于 PVID 则保留 Tag 发出"
    },
    {
      portType: "Hybrid（华为默认）",
      rxUntagged: "打上 PVID，若 PVID 在 Tagged 或 Untagged 列表则接收",
      rxTagged: "VID 在 Tagged 或 Untagged 列表则接收",
      txFrame: "在 Untagged 列表则剥离 Tag 发出；在 Tagged 列表则保留 Tag 发出"
    }
  ],
  portAndProto: [
    { name: "ICMP", layer: "网络层", id: "IP Protocol = 1", note: "Ping / Tracert 使用" },
    { name: "TCP", layer: "传输层", id: "IP Protocol = 6", note: "可靠面向连接，最小首部 20B" },
    { name: "UDP", layer: "传输层", id: "IP Protocol = 17", note: "无连接低开销，固定首部 8B" },
    { name: "OSPF", layer: "网络层", id: "IP Protocol = 89", note: "组播 224.0.0.5 / 224.0.0.6" },
    { name: "FTP", layer: "应用层", id: "TCP 20(数据) / 21(控制)", note: "文件传输" },
    { name: "SSH / STelnet", layer: "应用层", id: "TCP 22", note: "V2.0 主推加密远程管理" },
    { name: "Telnet", layer: "应用层", id: "TCP 23", note: "明文远程管理" },
    { name: "DHCPv4", layer: "应用层", id: "UDP 67(Server) / 68(Client)", note: "DORA 四步交互" },
    { name: "SNMP", layer: "应用层", id: "UDP 161(管理) / 162(Trap)", note: "仅 SNMPv3 支持加密" },
    { name: "DHCPv6", layer: "应用层", id: "UDP 547(Server) / 546(Client)", note: "配合 RA M/O 位判断有/无状态" },
    { name: "NETCONF", layer: "应用层", id: "TCP 830 (over SSH)", note: "XML + YANG 自动化配置" },
    { name: "CAPWAP", layer: "应用层", id: "UDP 5246(控制) / 5247(数据)", note: "FIT AP 与 WAC 通信隧道" }
  ]
};

// 全景整体知识图谱（系统架构分层 + 数据包端到端生命周期 + 学习路线图）
window.HCIA_KNOWLEDGE_GRAPH = {
  intro: "数通网络不是零散考点的堆砌，而是一套「分层封装 → 二层交换 → 三层选路 → 边界管控 → 接入/云化演进 → 自动化运维」的完整工程体系。先看懂整张图，再去记细节与刷题，效率会高很多。",
  layers: [
    {
      level: "第 5 层 · 综合交付与智能运维闭环",
      badge: "落地与演进",
      color: "purple",
      desc: "把所有单项技术拼装成可运行、可监控、可自动配置与可排障的真实企业网。",
      nodes: ["M8", "M7"]
    },
    {
      level: "第 4 层 · 场景延伸：无线园区 & 云数据中心",
      badge: "新型网络场景",
      color: "teal",
      desc: "终端从网线延伸到 Wi-Fi（WLAN），机房从传统三层演进到 Spine-Leaf + VXLAN + 无损以太网。",
      nodes: ["M6", "M5"]
    },
    {
      level: "第 3 层 · 边界安全、访问控制与地址转换",
      badge: "安全与出口",
      color: "amber",
      desc: "决定「谁能进网、哪些流量允许通过、私网如何安全访问公网、管理员如何加密登录设备」。",
      nodes: ["M4"]
    },
    {
      level: "第 2 层 · 核心转发引擎：二层交换 & 三层路由（占总分 45%）",
      badge: "数通核心主干",
      color: "red",
      desc: "局域网内靠交换机（MAC/VLAN/STP/LACP）防环高速转发；跨网段靠路由器（IP/VLSM/DHCP/OSPF/IPv6）规划与选路。",
      nodes: ["M2", "M3"]
    },
    {
      level: "第 1 层 · 通信语言与设备底座",
      badge: "全局地基",
      color: "blue",
      desc: "定义数据如何分层封装、主机如何通过 ARP/TCP/UDP 通信，以及工程师如何通过 YunShan OS 操控网络设备。",
      nodes: ["M1"]
    }
  ],
  nodeMeta: {
    M1: {
      role: "建立全网统一的「分层语言」与设备操作规范，解决数据如何封装/解封装及 CLI 运维基础。",
      analogy: "相当于交通法规 + 车辆驾驶证：不懂分层封装和云山 OS 视图，后面所有协议都看不懂。",
      dependsOn: [],
      enables: ["M2", "M3", "M4", "M7"],
      coreProtocols: ["OSI/TCP-IP", "Ethernet II", "TCP/UDP", "ARP", "ICMP", "YunShan OS (commit)"]
    },
    M2: {
      role: "解决「同一局域网内部」如何高效、隔离、无环且高带宽地转发数据帧。",
      analogy: "相当于园区内部的立交桥与车道划分：VLAN 划车道、STP 防绕圈堵死、Eth-Trunk 拓宽车道。",
      dependsOn: ["M1"],
      enables: ["M3", "M5", "M6", "M8"],
      coreProtocols: ["MAC 转发", "802.1Q VLAN", "Access/Trunk/Hybrid", "STP/RSTP", "Eth-Trunk/LACP"]
    },
    M3: {
      role: "解决「跨网段、跨地区」如何编址、自动分配 IP，以及数据包如何在复杂拓扑中找到最优路径。",
      analogy: "相当于全国高速公路导航网：VLSM 是门牌编码、DHCP 自动发门牌、OSPF 是实时动态导航。",
      dependsOn: ["M1", "M2"],
      enables: ["M4", "M5", "M6", "M7", "M8"],
      coreProtocols: ["IPv4/VLSM/CIDR", "DHCP(DORA)", "静态/浮动路由", "OSPFv2", "IPv6/SLAAC/OSPFv3"]
    },
    M4: {
      role: "解决企业内网与公网交界处的「身份管控、流量过滤、私网出公网、加密管理」四大安全与服务诉求。",
      analogy: "相当于小区门禁 + 翻译前台：AAA 验身份、ACL 拦黑名单、NAT 统一公网出口、SSH 加密通道。",
      dependsOn: ["M1", "M3"],
      enables: ["M7", "M8"],
      coreProtocols: ["ACL(2000/3000)", "AAA/RADIUS", "NAT/NAPT/Easy IP", "STelnet(SSH)", "FTP"]
    },
    M5: {
      role: "解决数据中心东西向大流量、虚拟化迁移和 AI 智算训练对「高吞吐、无阻塞、大二层、零丢包」的要求。",
      analogy: "相当于大型云算力超算中心的专属高速立交：Spine-Leaf 拉平延迟、VXLAN 跨越机柜、PFC 防止算力丢包。",
      dependsOn: ["M2", "M3"],
      enables: ["M8"],
      coreProtocols: ["DCN 1.0→3.0", "M-LAG", "Spine-Leaf", "VXLAN (24-bit VNI)", "PFC (802.1Qbb)"]
    },
    M6: {
      role: "将有线局域网无感延伸到无线终端，并解决大型园区成百上千台 AP 的集中管控与漫游问题。",
      analogy: "相当于无线基站集群：WAC 当大脑、FIT AP 当天线，通过 CAPWAP 隧道统一发号施令。",
      dependsOn: ["M2", "M3"],
      enables: ["M8"],
      coreProtocols: ["802.11a/b/g/n/ac/ax/be", "WAC+FIT AP", "CAPWAP (5246/5247)", "直接/隧道转发", "WPA2-PSK"]
    },
    M7: {
      role: "解决网络建成后「如何监控告警、批量自动化配置、以及出故障时按层次快速定位」的运维闭环。",
      analogy: "相当于交管指挥中心 + 急救手册：SNMP 看体检指标、NETCONF/Python 批量遥控、分而治之精准排障。",
      dependsOn: ["M1", "M3", "M4"],
      enables: ["M8"],
      coreProtocols: ["SNMPv1/v2c/v3", "NETCONF(830)/YANG", "RESTCONF", "Python Paramiko", "分层排障法"]
    },
    M8: {
      role: "把 M1–M7 全部技术按真实项目顺序串联落地，完成从需求规划、三层架构选型到全网联调的完整园区方案。",
      analogy: "相当于整栋大楼的总施工图：先二层防环聚合、再三层网关路由、再无线接入、最后出口 NAT 与运维。",
      dependsOn: ["M2", "M3", "M4", "M6", "M7"],
      enables: [],
      coreProtocols: ["核心/汇聚/接入架构", "VLANIF+DHCP", "OSPF 缺省下发", "旁挂 WAC", "Easy IP 出口"]
    }
  },
  packetLifecycle: [
    {
      step: "01",
      title: "终端接入（有线 / 无线）",
      module: "M6",
      topicIdx: 2,
      protocols: "Access/Hybrid 口 · Wi-Fi + CAPWAP",
      desc: "手机连上企业 SSID（经 FIT AP + WAC 认证上线），或电脑插上网线进入交换机 Access 口并被打上对应业务 VLAN 标签。"
    },
    {
      step: "02",
      title: "自动获取 IP 与网关",
      module: "M3",
      topicIdx: 1,
      protocols: "DHCP (DORA 四步曲)",
      desc: "终端广播 DHCP Discover → Offer → Request → ACK，从 DHCP 服务器拿到本机 IP、子网掩码、默认网关与 DNS 地址。"
    },
    {
      step: "03",
      title: "解析网关 MAC 地址",
      module: "M1",
      topicIdx: 2,
      protocols: "ARP 广播请求 + 单播应答",
      desc: "终端判断目标网站不在同一子网，需发给默认网关；于是发 ARP Request（0x0806）查出网关的 MAC 地址，封装二层帧头。"
    },
    {
      step: "04",
      title: "局域网二层无环转发",
      module: "M2",
      topicIdx: 1,
      protocols: "MAC 表 · 802.1Q Trunk · RSTP · Eth-Trunk",
      desc: "接入交换机查 MAC 表，沿 RSTP 无环路径和 LACP 聚合链路，经 Trunk 口把带 VLAN Tag 的数据帧送达三层网关。"
    },
    {
      step: "05",
      title: "跨网段三层动态选路",
      module: "M3",
      topicIdx: 3,
      protocols: "最长掩码匹配 · OSPF 路由表 · 缺省路由",
      desc: "三层交换机/路由器剥离旧帧头、查 IP 路由表（源/目的 IP 不变，源/目的 MAC 逐跳重写），沿 OSPF 计算出的最优路径指向出口。"
    },
    {
      step: "06",
      title: "安全策略与权限检查",
      module: "M4",
      topicIdx: 0,
      protocols: "ACL 规则匹配 · AAA 认证授权",
      desc: "数据流经过网关或边界设备时，由 ACL 按编号从小到大检查是否允许放行；运维人员登录设备则受 AAA 与 SSH 保护。"
    },
    {
      step: "07",
      title: "边界 NAT 转换出公网",
      module: "M4",
      topicIdx: 3,
      protocols: "NAPT / Easy IP · 公私网转换",
      desc: "出口路由器将报文中的私网源 IP+源端口转换为公网出口 IP+新端口，发往互联网，并在回包时精准还原给内网终端。"
    },
    {
      step: "08",
      title: "全网监控与故障定位",
      module: "M7",
      topicIdx: 2,
      protocols: "SNMPv3 · NETCONF/Paramiko · Ping/Tracert",
      desc: "网管系统持续采集设备状态；一旦某一步不通，工程师按「物理/二层 → DHCP/ARP → 路由 → ACL/NAT」自底向上或分而治之排障。"
    }
  ],
  learningRoadmap: [
    {
      stage: "阶段 1 · 打通底层直觉",
      modules: ["M1"],
      timeHint: "第 1–2 天",
      goal: "吃透 OSI/TCP-IP 分层封装、ARP/ICMP、以及华为云山 OS 两阶段提交（commit），建立网络通信世界观。"
    },
    {
      stage: "阶段 2 · 攻克 45% 核心大头",
      modules: ["M2", "M3"],
      timeHint: "第 3–8 天",
      goal: "先通二层（MAC/VLAN/RSTP/LACP），再通三层（子网口算公式/DHCP/路由选路/OSPF/IPv6），拿下整张考卷半壁江山。"
    },
    {
      stage: "阶段 3 · 掌握安全与出口边界",
      modules: ["M4"],
      timeHint: "第 9–10 天",
      goal: "结合 M3 的反掩码吃透 ACL、掌握 AAA/SSH 远程管理，以及 NAT（尤其 NAPT 与 Easy IP）出口转换。"
    },
    {
      stage: "阶段 4 · 补齐无线与 V2.0 新架构",
      modules: ["M6", "M5"],
      timeHint: "第 11–13 天",
      goal: "理解 WLAN（WAC+FIT AP/CAPWAP/转发模式）和 V2.0 全新数据中心考点（Spine-Leaf/VXLAN/M-LAG/PFC）。"
    },
    {
      stage: "阶段 5 · 园区实战与自动化收官",
      modules: ["M7", "M8"],
      timeHint: "第 14–16 天",
      goal: "掌握 SNMP/NETCONF/Python Paramiko 与标准排障套路，用 M8 园区项目把前面 7 章串成闭环，再刷 2–3 套全真模考。"
    }
  ]
};

// IPv4 子网划分与路由汇总考场必背口算手册
window.HCIA_SUBNET_GUIDE = {
  intro: "华为机考（Pearson VUE）不提供计算器，只配一块手写板。无需死背几十条公式，只需记住「3 个基础公式 + 1 条块大小万能链 + 10 秒口算三步法」，M3（VLSM/汇总）与 M4（ACL 反掩码）计算题全部秒杀。",
  coreFormulas: [
    {
      name: "① 可用主机数公式",
      formula: "可用主机数 = 2^(32 - n) - 2",
      detail: "设前缀为 /n，主机位 h = 32 - n。减去的 2 个分别是：网络地址（主机位全 0）和直接广播地址（主机位全 1），二者均不可配给普通主机。"
    },
    {
      name: "② 子网划分个数公式",
      formula: "子网个数 = 2^s",
      detail: "从原主机位向网络位借了 s 位，就切分出 2^s 个等大子网（如 /24 借 2 位变成 /26，可划出 2^2 = 4 个子网）。"
    },
    {
      name: "③ 万能核心：块大小（步长）",
      formula: "块大小 (Block) = 256 - 变化字节掩码",
      detail: "背出 /24~/30 块大小每次减半：256 → 128 → 64 → 32 → 16 → 8 → 4。知道块大小后：子网掩码 = 256 - 块大小；ACL 反掩码 = 块大小 - 1；可用主机 = 块大小 - 2。"
    }
  ],
  mentalSteps: [
    "【第 1 步 · 定块大小】看前缀 /n：若在 /24~/30，变化字节在第 4 段，块大小 = 2^(32-n)（如 /26 → 2^6 = 64）；若在 /16~/23，变化字节挪到第 3 段，块大小 = 2^(24-n)（如 /22 → 2^2 = 4，第 3 段掩码 256-4=252，反掩码 0.0.3.255）。",
    "【第 2 步 · 按步长切段】把变化字节按块大小倍数切开：0, Block, 2×Block, 3×Block... 找到目标 IP 所在的区间 [起点, 下一起点)。",
    "【第 3 步 · 秒出四项参数】起点 = 网络地址（不能配主机）；下一起点减 1 = 广播地址（不能配主机）；中间 = 可用主机范围；ACL 反掩码 = Block - 1。",
    "【路由精确汇总 2 条铁律】① 合并 2^k 个连续同长网段时，新掩码 = 原掩码 - k；② 起始网段号必须能被汇总后的块大小整除（如 10.24.0.0~3.0/24 起始 0 能被 4 整除 → 10.24.0.0/22；若为 10.24.2.0~5.0 则 2 不能被 4 整除，不能直接汇总为 /22）。"
  ],
  classicExamples: [
    {
      title: "常规必考：192.168.10.37/26",
      ip: "192.168.10.37",
      prefix: 26,
      walkthrough: "块大小 = 64 → 切段 0 / 64 / 128 / 192 → 37 落在 [0, 64) → 网络地址 .0，广播 .63，可用 .1 ~ .62（62台），ACL 反掩码 0.0.0.63。"
    },
    {
      title: "高频陷阱：172.16.10.32/27 能否配给主机？",
      ip: "172.16.10.32",
      prefix: 27,
      walkthrough: "块大小 = 32 → 切段 0 / 32 / 64 / 96... → .32 正好是 32 的倍数，属于网络地址，绝对不能配给主机！"
    },
    {
      title: "跨段 /22 汇总：10.24.2.5/22",
      ip: "10.24.2.5",
      prefix: 22,
      walkthrough: "变化在第 3 段，24-22=2 → 第 3 段块大小 = 2^2 = 4 → 掩码 255.255.252.0，第 3 段切段 0 / 4 / 8 → 落在 [0, 4) → 网络号 10.24.0.0/22，广播 10.24.3.255，反掩码 0.0.3.255。"
    }
  ]
};
