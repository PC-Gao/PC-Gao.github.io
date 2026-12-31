# video-STT：本地视频字幕转录与处理工具

> Updated: 2026-05-19（更新日期）

`video-STT` 是一个跑在 Windows 本地的视频字幕工作台，用来把视频语音转成带时间轴的字幕，并直接在同一个界面里完成修订、翻译、按字幕切分片段、导出 SRT 以及烧录硬字幕。

## 技术栈与结构

应用采用本地前后端加桌面壳的组合：

| 模块 | 实现 |
| --- | --- |
| 前端 | Vue 3 + Vite（默认连接 `127.0.0.1:8000`） |
| 桌面壳 | PyWebView（前端开发服务未启动时回退后端 `/app-shell` 提示页） |
| 后端 | FastAPI |
| 音视频处理 | FFmpeg / ffprobe（含 H.265 自动转 H.264 供预览） |
| 语音识别 | `faster-whisper`、`sherpa-onnx / Qwen3-ASR` |
| 词级对齐 | `Qwen3-ForcedAligner-0.6B`（可选） |

后端按功能拆成 `/api/media`、`/api/transcribe`、`/api/export`、`/api/cutting`、`/api/translate` 和 `/health`（返回当前 Python、Conda 环境、模型目录和可用 ONNX provider），并直接把 `workspace/` 下的上传视频、输出视频、音轨和切分片段挂载为静态路径供前端预览。所有中间文件和产物都按任务 ID 落在 `workspace/`，排查问题直接翻目录就行。

处理主链如下：

```text
选择视频 -> 上传到 workspace/temp/uploads -> FFmpeg 提取 44.1kHz 立体声音频
  -> video 预处理链（人声分离 / 回退）
  -> faster-whisper 或 sherpa-onnx / Qwen3-ASR 识别
  -> 前端编辑 / 翻译 / 按时间轴切分
  -> 导出 SRT 或烧录硬字幕 MP4（可选替换音轨）
```

## 音频预处理与双 ASR 路径

针对视频里人声和背景音乐混在一起的情况，后端统一走 `video` 预处理链（旧版 `outdoor_speech` 参数在接口层直接归一到 `video`）：

1. 如果 `ASR-model/` 下存在本地 `sherpa-onnx` Spleeter 2-stems 模型，优先用 ONNX 分离人声并转成 `16k / mono`。
2. 本地模型缺失时尝试调用系统 `spleeter` CLI。
3. 两者都不可用时回退到 FFmpeg 提取的原始音频，并在返回结果里带上 warning 提示。

识别端提供两条路径，模型都按需懒加载，不拖慢启动：

- **`faster-whisper`**：常规场景开箱即用，直接输出分段级 `start / end` 时间戳。
- **`sherpa-onnx / Qwen3-ASR`**：自动发现 `ASR-model/` 下的模型目录并匹配可用 ONNX provider，结合 Silero VAD 先切语音段再识别。若项目根目录放有 `Qwen3-ForcedAligner-0.6B/`，会额外启用「分块识别 → 词级强制对齐 → 标点回贴 → 按停顿合并与长句拆分」，减少单条字幕停留过久或过长的问题。

识别结果统一转成包含 `index`、`start_seconds`、`end_seconds`、`start_timecode`、`end_timecode` 和 `text` 的结构，前端点击跳转用秒数，后端写 SRT 复用同一套 timecode 格式化逻辑。

## 界面工作流

前端主页面（`TranscriptionPage.vue`）按「转录 / 切分 / 烧录」三个标签组织，左右双播放器并排预览输入视频和输出结果。

### 1. 转录与字幕编辑

顶部选择模型、识别语言和翻译开关，启动转录后下方生成可编辑字幕列表。修改文字或调用 `/api/translate/segments` 做分段翻译时都保留原有时间戳，点击任意一行直接跳转到对应画面核对对齐情况。

![字幕识别界面：模型选择、视频预览与带时间轴的可编辑字幕列表](./video-stt-assets/subtitle-recognition.png)

### 2. 视频切分

切分页支持三种拆分方式：按字幕时间轴切分、按固定时长均分、按手动时间点切分。生成的片段保存在 `workspace/temp/cuts/{task_id}/`，列表显示起止时间、文字标签和文件大小，支持选中预览、单条下载和批量下载。

![视频拆分界面：按字幕或自定义时间段切分并预览下载片段](./video-stt-assets/video-cutting.png)

### 3. 导出 SRT、硬字幕烧录与音轨替换

烧录页可以直接下载 `.srt`（保存到 `workspace/srt/`）或调用 FFmpeg 把字幕压成硬字幕 MP4（保存到 `workspace/output/`）。另外附带了一个音轨替换功能：先分离出 `vocals` 和 `background` 两轨试听，上传替换音轨后再由 FFmpeg 混音并连同硬字幕一起封装导出（后端校验替换音频路径限定在当前任务目录内）。

![字幕烧录界面：SRT 导出、硬字幕烧录与人声/伴奏音轨替换](./video-stt-assets/subtitle-burning.png)

## 后续计划

当前已经把日常需要的转录、修订、翻译、切片和烧录串通，后面准备继续补字幕样式配置（字体、描边、位置、双语排版）、长视频处理的细粒度进度回报、时间轴拖拽微调，以及更省事的一键打包。

## 代码说明

目前这个项目暂不提供公开代码仓库。如需交流项目实现、试用或获取更多信息，可以通过邮箱联系：<1099387997@qq.com> 或 <gpc961206@gmail.com>。
