# 第一版 · 软件架构（AI Studio）

> Updated: 2026-04-13（更新日期）

本文记录 AI Studio 第一版（`pywebview + Vue 3 + FastAPI + SQLite + ONNX Runtime`）的系统分层与关键调用链路，以及实际使用中暴露出的瓶颈。2026 年 12 月重构的原生 Qt 与隔离多运行时架构见 [第二版 · 原生桌面工作台与多模型复原合成](./ai-studio-v2.mdx)。

## 整体结构

第一版由桌面壳、Vue 前端和 FastAPI 后端三部分组成：

```mermaid
flowchart LR
    A[main.py / pywebview] --> B[Vue 3 + Vite]
    B --> C[API 封装 frontend/src/api.js]
    C --> D[FastAPI backend/app.py]
    D --> E[路由层 backend/routes]
    E --> F[SQLite backend/database.py]
    E --> G[ONNX 推理层 backend/model]
    E --> H[本地目录 uploads / outputs / labels]
```

## 核心设计

- **桌面宿主与前端分层**：`main.py` 仅负责通过 `pywebview` 加载构建后的前端页面（或开发服务器），不介入业务；前端以 `App.vue` 全局侧栏壳层配合 `Vue Router` 切分各任务页，全局设置（主题、默认设备、线程数、`apiBase` 等）统一由 `useSettings.js` 持久化到 `localStorage`，网络请求收敛在 `frontend/src/api.js`。
- **数据库驱动的模型目录**：SQLite 维护 `algorithms`、`all_models`、`new_models`、`category_models`、`images` 和 `inference_results` 六张表。各任务页的可用模型、权重路径、输入尺寸与类别数都从 `category_models` 读取，而不是靠扫文件夹硬编码。
- **两阶段推理与静态资源挂载**：前端先通过 `/api/images` 上传图片或视频获取 `imageId / videoId`，再调用 `/api/inference` 发起推理；FastAPI 直接挂载 `/uploads`、`/outputs` 和 `/labels`，方便前端回显输出图像与结果视频。
- **模型预加载与显存释放**：`backend/routes/inference.py` 缓存已创建的推理器；选中模型卡片时先执行预加载与 warm-up，取消选中或离开页面时调用 `unload` 并触发 `gc.collect()` 释放资源。
- **按任务拆分执行模块**：`backend/model/` 下按检测、分割、分类、姿态、旋转框和视频推理拆分成独立执行模块，统一走「建 Session → 预处理 → ONNX 推理 → 后处理绘制 → 返回结果路径与耗时」流程。

## 暴露出的工程局限

实际连续测试多类模型后，这套架构很快碰到几个硬瓶颈：

1. **单进程依赖冲突**：PyTorch CUDA、ONNX Runtime、NCNN 等推理框架的 Python 版本与动态库挤在同一个后端进程里，极易互相干扰。
2. **大图与 16 位数据传输开销**：高分辨率 16 位 RAW 图像经本地 HTTP 编解码再交给 WebView 渲染，交互拖动滑块时延迟明显。
3. **页面状态耦合**：各 `.vue` 任务页堆积了大量重复的上传、预加载和参数状态逻辑，难以支撑多模型图层混合与跨图配方复用。

这些问题直接促成了 2026 年 12 月的全面重写，具体架构和验证结果整理在 [第二版 · 原生桌面工作台与多模型复原合成](./ai-studio-v2.mdx)。
