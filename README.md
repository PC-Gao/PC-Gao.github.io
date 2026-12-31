# PC Gao 的项目与技术笔记

Astro 静态站，Markdown / MDX 写作，Pagefind 搜索，GitHub Pages 发布。使用 Node.js 24（本地验证 24.14.1）。

## 运行与发布

```sh
npm ci
npm run dev
```

开发环境可以按标题查找文章。检查全文检索或发布效果时使用生产构建：

```sh
npm run check
npm run build
npm run preview
```

构建产物在 `dist/`。构建过程保留旧图片的发布路径，生成 Pagefind 索引，并检查旧页面、评论标识和站内链接。推送至 `master` 后，`.github/workflows/pages.yml` 会部署到 GitHub Pages。

首页使用 BBBA（白底留白、平滑滑动、细线轮廓、无框大图），常规构建和本地预览共用 `src/components/PortfolioHome.astro`。默认版式直接写入首页 HTML，浏览器中的试排记录只在编辑模式下恢复。

「近期项目」每张停留 4 秒后循环切换。鼠标悬停、键盘聚焦、触摸或离开可视区域时暂停，仍可拖动或用左右键切换。系统启用「减少动态效果」时默认不自动播放。

站内跳转使用浏览器原生跨文档过渡，保留普通链接、历史记录和锚点行为。回归检查时，在「项目」和「文章」之间切换并后退，再试着放大、缩小页面：轮播应停留在同一项目，长文章侧栏应保持当前章节可见。系统启用「减少动态效果」时不播放转场。

### 本地作品集选样和影像专题

在有原始素材包的 Windows 电脑上用 PowerShell 7 和 Node.js 24 运行 `npm run lab`。也可用环境变量 `PORTFOLIO_MATERIALS` 指定 ZIP 所在目录。服务已启动时，只需运行 `npm run lab:build` 后刷新。

[预览首页](http://127.0.0.1:4322/)默认不显示浮动工具栏。进入[版式编辑模式](http://127.0.0.1:4322/?edit=1)可依次比较页头、项目切换、主按钮和展示框。也可直接访问[深色拼贴](http://127.0.0.1:4322/?layout=a)或[白底留白](http://127.0.0.1:4322/?layout=b)。[影像专题](http://127.0.0.1:4322/imaging.html)、[三维演示](http://127.0.0.1:4322/tech.html)和[旧版按钮实验室](http://127.0.0.1:4322/buttons.html)仍可单独打开。

实验版只在本机回环地址提供预览。`scripts/lab-samples.ps1` 按清单选取图层和渲染图，`scripts/lab-samples.mjs` 将分割掩膜转换为表面点。派生素材随预览保存在被忽略的 `.studio/`，请勿发布此目录。常规构建不读取这些压缩包。按钮偏好只保存在当前浏览器，使用「复制偏好」分享编号。

## 写作

- 在 `src/blog/` 新建 `.md`（正文）或 `.mdx`（需要交互组件）。第一行标题用 `# 文章标题`，时间用 `> Updated: YYYY-MM-DD（更新日期）`，自动加入 Writing 和搜索。项目文章也可放在 `src/projects/`。不要把同一篇的 .md 和 .mdx 同时保留。
- 文章分类和层级在 `src/lib/posts.ts` 维护。新文章默认归入「个人项目」，将文章 ID（如 `blog/ai-studio`）加入 `work` 即归入「工作项目」。在 `subpages` 中配置子页，子页跟随主文章分类，不在首页单列。系列按最后更新排序，正文仍显示各自日期。`summaries` 覆盖项目简介，`thumbnails` 指向公开配图，构建时单独生成 360 × 216 的列表预览，不改原图。
- 同一文件的 `recentProjects` 维护近期项目。`images` 填项目截图或实拍样本的站内路径，多张图按顺序并排展示。`crop` 可指定截图区域，`src/pages/thumbs/[slug].webp.ts` 只处理缩略图，不改正文原图。图像增强算法迭代的三版对照图若不齐，则显示站内已有的 DR 全景原片。
- `earlierProjects` 记录其他项目的 ID、标题、简介和筛选方向。项目页首屏的 `studies` 每项提供一对同尺寸、同位置的对照图，自动加入项目索引和工作文章。实测文章需要关联主文时用 `parent`，例如 `parent: 'blog/hdr'`；不要放进 `subpages`，否则首页和文章列表不能独立展示。手动维护专题索引 `src/blog/index.md` 和归档 `src/archive.md`。
- 发布前运行 `npm run check` 与 `npm run build`。构建会核对每篇博客在文章目录中恰好出现一次，检查本地滑动对比图尺寸、旧链接及评论标识。新增实测请再手动检查：手机端打开「本页目录」跳转，拖动分界线或用方向键比较，切到深色模式核对图注。
- 文章间使用相对 Markdown 路径，如 `[AI Studio](./ai-studio.mdx)`，构建时自动转换为 `.html`。不要随意改旧文章文件名，Giscus 根据旧 URL 关联讨论。`src/SUMMARY.md` 是旧版路径的回归检查清单。
- 新的原图或短片放在 `public/media/<项目名>/`，组件中用 `/media/<项目名>/...`。大文件可换成支持范围请求的外部视频直链。旧版 `src/blog/*-assets` 和 `images` 由 `scripts/prepare-assets.mjs` 镜像到忽略提交的目录，不要直接编辑这些副本。
- 公式用 `$...$` 或 `$$...$$`，代码块标明语言即可启用高亮与复制按钮。
- 全站布局与文章布局在 `src/layouts/`，公共颜色、字体与文章样式在 `src/styles/`。

## 在 MDX 中插入结果

在 `src/blog/` 或 `src/projects/` 下使用以下相对导入。只需导入要使用的组件，图片示例直接取自现有的 DeamNet 文章。

```mdx
import ImageCompare from '../components/media/ImageCompare.astro'
import ModelCompare from '../components/media/ModelCompare.astro'
import SyncZoom from '../components/media/SyncZoom.astro'

# 去噪结果

export const samples = [
  { name: 'Input', src: '/projects/deamnet-assets/noiseimg1.png' },
  { name: 'PyTorch', src: '/projects/deamnet-assets/denoiseimg1.png' },
  { name: 'ncnn', src: '/projects/deamnet-assets/denoiseimg1-ncnn.png' },
]

<ImageCompare before={samples[0].src} after={samples[2].src}
  beforeLabel="输入" afterLabel="ncnn" position={50} />

<ModelCompare images={samples} difference />

<SyncZoom images={samples} zoom={4} />
```

`difference` 展示最后两幅输出的视觉差值，不是数值统计。请使用相同尺寸、配准一致的样本。对本地图片可给 `SyncZoom` 传入 `points={[{ label: '圆孔', x: 444, y: 268 }]}`，以第一张图左上角为 (0, 0)，默认定位到第一处，见 `src/blog/image-denoising.mdx`。相册组件 `ImageGallery` 接受同样的 `images` 数组，见 `src/blog/ai-studio.mdx`。分割叠加可用 `<SegmentationOverlay image="/media/raw.png" mask="/media/mask.png" opacity={60} />`。

视频示例（将地址替换为实际文件）：

```mdx
import VideoPlayer from '../components/media/VideoPlayer.astro'
import VideoCompare from '../components/media/VideoCompare.astro'

<VideoPlayer src="/media/demo.mp4" poster="/media/cover.jpg" autoplay loop />

<VideoCompare before="/media/input.mp4" after="/media/output.mp4"
  beforeLabel="处理前" afterLabel="处理后" caption="同步播放对比" />
```

默认不预加载视频。自动播放时静音并尊重减少动态效果偏好。对比建议使用相同时长、画幅、帧率的两段视频，声音以 before 为准。
