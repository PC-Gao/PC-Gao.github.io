# Stock Tech Analysis：给 Codex 接上 A 股技术分析能力

> Updated: 2026-05-18（更新日期）

`stock-tech-analysis` 是一个面向 A 股技术分析场景的 Codex Skill。它把行情获取、本地缓存、指标计算和分析输出封装到一个相对独立的工具里，让 Codex 在回答个股或自定义板块问题时，可以先拉取真实 K 线数据，再基于多周期指标给出结构化判断。

项目地址：<https://github.com/PC-Gao/stock-tech-analysis>

## 项目概览

这个项目解决的不是“再写一个股票软件”，而是一个更具体的问题：当大模型需要分析 A 股走势时，不能只靠记忆或笼统描述，它需要一条可重复的数据链路。

因此这个 Skill 的核心设计很清晰：

- 使用 Python `eltdx` 直接获取 A 股 OHLCV 行情。
- 用独立的 SQLite 数据库维护本地缓存。
- 每次分析前尽量刷新数据，刷新失败时也能基于已有缓存继续工作。
- 覆盖日线和多个分钟级周期。
- 统一计算常见技术指标，并输出适合阅读的分析摘要。

从定位上看，它更像 Codex 的一个“市场数据与技术指标后端”。用户只需要提出要分析的股票或板块，真正的数据更新、周期处理、指标计算和异常提示都由脚本完成。

## 数据链路

项目默认入口是 `scripts/analyze.py`。脚本接收股票代码、分析类型、周期、缓存路径等参数，然后完成以下流程：

1. 规范化股票代码，例如把 `000001` 转成 `000001.SZ`，再转换为 `eltdx` 请求使用的 `sz000001`。
2. 连接 `eltdx`，拉取日线或分钟 K 线。
3. 把行情写入 SQLite，按 `(symbol, period, trade_time)` 做 upsert。
4. 从缓存中读取指定范围和数量的 K 线。
5. 计算均线、震荡、趋势、通道和乖离类指标。
6. 按 Markdown 或 JSON 输出结果。

默认数据库位于 Skill 自己的 `data/stock-tech-analysis.db`，主要包含两张表：

| 表名 | 用途 |
| --- | --- |
| `klines` | 保存个股在不同周期下的 OHLCV、成交额、来源和更新时间 |
| `sector_members` | 保存自定义板块的成分股和可选权重 |

这个设计有一个好处：它不会依赖外部项目的数据库，也不会把分析状态散落在对话上下文里。只要缓存还在，后续分析就可以复用历史数据，并在每次运行时增量刷新。

## 多周期分析

项目支持的周期包括：

- `1d`
- `5m`
- `15m`
- `30m`
- `60m`
- `120m`

其中 `120m` 做了一个比较实用的兼容处理：脚本会优先尝试从 `eltdx` 获取原生 120 分钟 K 线；如果当前版本或服务器不支持，就回退到 60 分钟 K 线，并在分析阶段本地重采样为 120 分钟周期。

这个细节很重要。A 股技术分析里，多周期共振经常比单周期信号更可靠，但不同数据源对分钟周期的支持并不完全一致。把 120 分钟周期设计成“原生优先、缓存回退”，可以让输出更稳，也能在结果里保留数据来源提示。

## 指标体系

当前脚本计算的指标覆盖面比较完整，足够支撑常见的趋势、动量、通道和均值回归判断：

| 类型 | 指标 |
| --- | --- |
| 均线 | `MA5`、`MA10`、`MA20`、`MA30`、`MA60`、`MA120`、`MA180`、`MA250`、`MA360` |
| 动量 | `MACD`、`KDJ`、`SKDJ`、`RSI` |
| 通道 | `BOLL`、`ENE` |
| 乖离 | `BIAS5` 到 `BIAS360` |
| 趋势辅助 | `DMA`、`LON` |

输出时，Codex 可以围绕这些指标整理出几类问题：

- 当前价格在短、中、长期均线之上还是之下。
- 均线是否多头或空头排列。
- MACD、KDJ、SKDJ、RSI 是否互相确认，还是出现背离。
- 价格处在 BOLL 或 ENE 通道的什么位置。
- BIAS 是否过度拉伸，是否有回踩或修复压力。
- 近端支撑和压力来自哪条均线、通道线或近期高低点。

也就是说，项目不是简单把指标数值列出来，而是给大模型准备了一套可解释的分析材料。

## 自定义板块

`eltdx` 更擅长提供个股行情，并不适合作为概念板块或行业成分查询源。因此项目没有强行做不稳定的板块抓取，而是采用显式成员列表：

```powershell
python "$env:USERPROFILE\.codex\skills\stock-tech-analysis\scripts\analyze.py" --symbol 白酒 --kind sector --members 600519.SH,000858.SZ,000568.SZ,600809.SH --periods 1d,60m,120m --format markdown
```

第一次传入 `--members` 后，脚本会把成员保存到 `sector_members`。后续再次分析同一个板块时，可以直接复用：

```powershell
python "$env:USERPROFILE\.codex\skills\stock-tech-analysis\scripts\analyze.py" --symbol 白酒 --kind sector --periods 1d,60m --format markdown
```

板块 K 线由成分股 K 线合成，目前采用等权方式生成。这个方案朴素，但透明、可控，也方便后面扩展成市值权重、手动权重或不同板块口径。

## 使用方式

分析单只股票并更新本地缓存：

```powershell
python "$env:USERPROFILE\.codex\skills\stock-tech-analysis\scripts\analyze.py" --symbol 000001.SZ --kind stock --periods all --format markdown
```

只分析指定周期：

```powershell
python "$env:USERPROFILE\.codex\skills\stock-tech-analysis\scripts\analyze.py" --symbol 600519.SH --kind stock --periods 1d,60m,120m --limit 500 --format markdown
```

只基于已有缓存分析，不请求 `eltdx`：

```powershell
python "$env:USERPROFILE\.codex\skills\stock-tech-analysis\scripts\analyze.py" --symbol 000001.SZ --no-fetch --periods 1d --format json
```

这些参数让它既能作为日常查询工具，也能作为更上层自动化流程的底层能力。例如后续可以定时刷新关注列表，或者把 JSON 输出接到网页、报告、通知系统里。

## 工程特点

这个项目比较值得记录的点，不是某一个指标公式，而是它把“数据可信度”放在了 Skill 的边界里。

首先，它明确区分了实时拉取和缓存分析。行情服务不稳定、网络失败、依赖缺失都不是罕见问题；脚本会把这些情况作为数据备注输出，而不是悄悄吞掉。

其次，它把板块分析做成显式成分输入，没有假装自己拥有完整可靠的板块数据库。对技术分析工具来说，这种诚实很重要，因为板块口径本身就会显著影响结论。

最后，它提供 Markdown 和 JSON 两种输出。Markdown 适合直接给用户阅读，JSON 则适合后续接入自动化任务或可视化界面。

## 后续可以扩展的方向

- 增加更完整的板块成员维护机制，例如从用户自定义文件导入。
- 支持可配置的板块权重，而不仅是等权合成。
- 增加图表输出，把多周期均线、BOLL、MACD 等结果可视化。
- 对接定时任务，自动刷新关注股票池。
- 增加回测模块，用历史数据验证某些指标组合的有效性。
- 为常见分析结论补充更严格的风险提示和置信度说明。

## 小结

`stock-tech-analysis` 的价值在于，它把 Codex 的股票技术分析从“语言总结”往前推了一步，变成了“先拿数据，再算指标，最后解释结果”的流程。

它不是投资决策系统，也不应该被当成投资建议来源。但作为一个面向 A 股行情的技术分析 Skill，它已经具备了清晰的数据模型、实用的多周期支持和足够完整的指标框架。后续只要继续补板块管理、图表展示和自动化调度，就可以逐渐演化成一个更完整的个人市场分析工作台。

## 技术栈

- Python
- eltdx
- SQLite
- pandas / numpy
- Codex Skill

## 链接

- GitHub: <https://github.com/PC-Gao/stock-tech-analysis>
