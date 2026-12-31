# Homepage Migration to mdBook（个人主页迁移到 mdBook）

> Updated: 2026-04-12（更新日期）

记录 2026 年 4 月将个人主页从旧版 Jekyll 模板迁到 `mdBook` 的过程（该站点在 2026 年 12 月进一步迁移到了 Astro，见 [Site Migration Log](../site-migration-log.md)）。

## 迁移原因

原主页套的是 Jekyll 学术模板，夹杂了论文、课程、讲座等大量用不上的页面残留，维护技术文章和项目记录很不顺手，因此改成结构更干净的 `mdBook` 文档站。

## 当时的主要改动

- 改用 `mdBook` 目录结构，通过 `src/SUMMARY.md` 维护左侧章节导航。
- 分区调整为 `Tech Notes / Mabinogi / Maintenance / Archive`，并将评论区（Giscus）迁入新主题。
- 通过 GitHub Actions 自动执行 `mdbook build` 并发布到 GitHub Pages。
