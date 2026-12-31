# Stock Tech Analysis：面向 Codex 的 A 股技术分析 Skill

> Updated: 2026-05-18（更新日期）

`stock-tech-analysis` 是我写给 Codex 用的一个本地 A 股技术分析 Skill。它用 Python `eltdx` 拉取个股或自定义板块的 K 线，维护一份独立的 SQLite 缓存，统一算好常见技术指标并输出 Markdown 或 JSON，让模型在分析走势时基于实测行情数据而不是凭印象回答。

项目地址：<https://github.com/PC-Gao/stock-tech-analysis>

## 数据流程与本地缓存

入口脚本为 `scripts/analyze.py`，单次运行按以下顺序执行：

1. 将输入的股票代码规范化（例如 `000001` → `000001.SZ` → `eltdx` 使用的 `sz000001`）。
2. 通过 `eltdx` 拉取对应周期的 OHLCV 和成交额数据；若指定 `--no-fetch` 或网络拉取失败，则基于已有缓存继续计算并在输出中注明。
3. 将拉取到的行情按 `(symbol, period, trade_time)` upsert 写入独立 SQLite 库（默认 `data/stock-tech-analysis.db`）。
4. 读取目标区间 K 线，计算多周期指标并按 Markdown 或 JSON 输出。

本地数据库仅包含两张表，不依赖外部行情软件的库文件：

| 表名 | 字段用途 |
| --- | --- |
| `klines` | 保存个股各周期的 OHLCV、成交额、数据来源与更新时间 |
| `sector_members` | 保存自定义板块 ID、成分股代码、可选权重与更新时间 |

## 周期与指标

支持 `1d`、`5m`、`15m`、`30m`、`60m`、`120m` 六个周期。由于不同服务器或 `eltdx` 版本对 `120m` 的原生支持不一致，脚本优先尝试原生 `120m`，拉不到时自动回退到刷新后的 `60m` 数据在本地合成为 120 分钟 K 线，并在备注里标明来源。

脚本内置计算以下指标，供模型汇总趋势排列、动量背离、通道位置与近端支撑压力：

| 类别 | 指标 |
| --- | --- |
| 均线 | `MA5`、`MA10`、`MA20`、`MA30`、`MA60`、`MA120`、`MA180`、`MA250`、`MA360` |
| 动量与震荡 | `MACD`、`KDJ`、`SKDJ`、`RSI`（6 / 12 / 24） |
| 通道 | `BOLL`、`ENE` |
| 乖离率 | `BIAS5` 至 `BIAS360` |
| 趋势辅助 | `DMA`、`LON` |

## 自定义板块与常用命令

`eltdx` 拿个股行情方便，但不适合直接拉概念或行业板块成分。所以板块分析采用显式传入成分股的方式：首次运行时用 `--members` 写入 `sector_members`，脚本按等权合成板块 K 线；之后再查同一板块可直接复用已存名单。

分析单只股票全部周期并刷新缓存：

```powershell
python "$env:USERPROFILE\.codex\skills\stock-tech-analysis\scripts\analyze.py" --symbol 000001.SZ --kind stock --periods all --format markdown
```

只看指定周期：

```powershell
python "$env:USERPROFILE\.codex\skills\stock-tech-analysis\scripts\analyze.py" --symbol 600519.SH --kind stock --periods 1d,60m,120m --limit 500 --format markdown
```

创建并分析自定义板块（后续可省略 `--members`）：

```powershell
python "$env:USERPROFILE\.codex\skills\stock-tech-analysis\scripts\analyze.py" --symbol 白酒 --kind sector --members 600519.SH,000858.SZ,000568.SZ,600809.SH --periods 1d,60m,120m --format markdown
```

仅基于本地缓存输出 JSON（不请求 `eltdx`）：

```powershell
python "$env:USERPROFILE\.codex\skills\stock-tech-analysis\scripts\analyze.py" --symbol 000001.SZ --no-fetch --periods 1d --format json
```

## 说明与限制

- 输出会明确附带数据备注（拉取失败、`120m` 是否回退合成、有效 K 线根数不足、是否为等权合成板块等），避免把过期缓存或残缺周期当成最新完整行情。
- 板块目前仅做等权合成，后续如果要更贴近真实指数口径，需要补充市值权重或自定义权重以及图表/回测支持。
- 技术指标只用于辅助复盘和查数据，不构成投资建议。

## 技术栈

- Python · `eltdx` · SQLite · pandas / numpy · Codex Skill
