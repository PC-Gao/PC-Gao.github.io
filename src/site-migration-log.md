# Site Migration Log（网站迁移与更新记录）

> Updated: 2026-12-18（更新日期）

## 2026-12：从 mdBook 迁移到 Astro

站点框架由 `mdBook` 迁移至 Astro，首页改为近期项目与文章入口，正文保持 Markdown 编写，需要图像滑块对比、同步放大或交互图表的文章改用 MDX。同时保留全部历史 `.html` 路由和 Giscus 讨论标识（`scripts/check-site.mjs` 自动校验）。构建和本地预览方式见 [仓库说明](https://github.com/PC-Gao/PC-Gao.github.io#readme)。

## 2026-04：从 Jekyll 迁移到 mdBook

早期个人主页套用 Jekyll 学术模板，混有不少与个人项目无关的模板页面。2026 年 4 月先迁移到了 `mdBook` 文档站结构：

- **目录重组**：内容统一放到 `src/`，分为 `About`、`Tech Notes（Guides / Thoughts）`、`Mabinogi`、`Maintenance` 和 `Archive`；左侧目录由 `src/SUMMARY.md` 和 `theme/sidebar-numbering.js` 维护。
- **页内目录与样式**：参考文档站布局增加右侧页内目录高亮（`theme/page-toc.js`）和样式覆盖（`theme/custom.css`）。
- **评论迁移**：通过 `theme/giscus.js` 自动注入 Giscus，`About` 页面评论保持映射到旧主页线程。
- **远程图片本地化**：针对 CR/DR 两篇记录中外部 OSS 图片在浏览器返回 `403` 的问题，镜像并压缩 272 张图到 `src/blog/cr-dr-assets/`（118.06 MB → 17.86 MB）。
