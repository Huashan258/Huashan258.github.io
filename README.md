# 华扇的小家

[华扇的小家](https://huashan258.github.io/) 使用 Astro 生成静态页面，由 GitHub Actions 发布到 GitHub Pages。维护流程见 [发布说明](发布说明.md)。

## 本地运行

使用 Node.js 24 和 Python 3.12。首次安装后，修改内容只需重新构建并刷新预览。

```sh
npm ci --ignore-scripts
npm run check
npm run build
npm test
npm run preview
```

默认访问 http://127.0.0.1:4000/ 。构建会生成图片、目录、正文、Atom 订阅、站点地图和 Pagefind 中文索引。预览使用构建后的目录，以便同时验证目录型网址、文章 .html 地址和搜索。

## 继续写文章

在 `_posts/` 中添加 `YYYY-MM-DD-文章名.md`：

```yaml
---
layout: post
title: "文章标题"
date: 2026-10-06 12:00:00 +0800
categories: 食物
description: "可选，简短介绍这篇文章。"
---
```

之后正常写 Markdown。默认文章会自动进入首页、全部文章、分类与全文搜索。每次上传后要等 GitHub Actions 构建和部署完成，再刷新网站；没有手动更新搜索索引的步骤。文章日期按北京时间处理，未来时间的文章默认暂不生成，需要到时重新构建。

新主题会自动出现在分类页的“其他记录”。想把它放到现有分区之一，可以编辑 `_data/topics.yml` 的 `categories`。

分类总览只显示分类入口；点击后进入独立目录，文章按发表时间从早到晚排列。添加文章时会自动更新目录，无须手工创建分类页面。首页和“全部文章”仍按最新文章优先排列。

已有的 permalink 决定文章地址。保留旧地址时可在文章头部添加 redirect_from 列表。listed: false 保留直达地址，排除在公开列表、站点地图和搜索之外。published: false 不生成页面。公开仓库里的源文件仍然可见。

## 自定义头像和分类封面

把头像放到 `assets/images/avatar.jpg`，然后修改 `_config.yml`：

```yaml
avatar: "/assets/images/avatar.jpg"
```

头像显示在顶部“华扇的小家”旁，建议使用正方形图片。支持 JPG、PNG、WebP、SVG、GIF、AVIF，路径以 `/assets/images/` 开头。`avatar: ""` 保留原来的“扇”字，文件不存在时也使用原来的样式。

分类封面在 `_data/categories.yml` 设置，例如：

```yaml
胶黏剂:
  image: "/assets/images/covers/jiaonianji.png"
  description: "从胶黏剂基础到木材工业中的应用。"
```

把设计好的图片放到对应目录即可；可自行新建 `assets/images/covers/`。封面按 8:5 裁切，建议使用 1600×1000 或同等比例图片。`image: ""` 保留文字卡片，`description` 可以省略。文章头部可以单独填写 `cover: "/assets/images/covers/xxx.webp"`，未指定时沿用分类封面。新增分类即使没写进这个配置文件，也会自动显示默认卡片。

头像和封面自带固定展示尺寸，不需要另填 `_data/image_dimensions.json`。修改配置后重新构建或发布，预览网页才会更新。

## 图片与公式

- 本地图片继续放在 `assets/images/`，Markdown 可以使用 `/assets/images/图片名.png`。
- `_data/image_dimensions.json` 保存现有图片的原始宽高。添加新图片时，可在这个文件加入 `"/assets/images/图片名.png": [宽, 高]`，或在 HTML 图片标签中填写 `width` 和 `height`，避免加载时正文跳动。新增图片若漏写尺寸，构建检查会提醒。
- 公式只在需要的文章中加载本地 KaTeX。旧的 CodeCogs 公式链接会在构建时自动转换，新公式可使用 `$...$` 或 `$$...$$`。
- 首页按屏幕宽度选择 WebP 插画。更新 JPG、PNG 头像或封面后，运行 `npm run build`即可预览缩略图。脚本会在 `assets/thumbnails/` 下按原图内容生成 WebP 文件。GitHub Actions 每次重新生成，无须提交。原图保持不变。

## 首页和阅读体验

- `index.md` 管理首页介绍，`_data/featured.yml` 按分类名排列精选系列。文章流默认显示最新 8 篇，其余文章保存在同页的 HTML 模板内。筛选和随机阅读由首页组件 `assets/js/home.js` 负责。
- `src/lib/content.ts` 在构建时生成目录，文章页的 `assets/js/article.js` 负责章节定位、进度条和公式渲染。没有 JavaScript 时，正文、目录链接和归档仍然可用。
- 全站只使用一套配色。样式在 `assets/css/garden.css`，首页组件在 `src/components/Home.astro`。保留 `assets/images/background.jpg` 和同目录的两张 WebP，手机与桌面显示同一幅完整方舟原画。欢迎语下方的简介来自 `index.md`。
- 文章仍在 `_posts/` 使用 Markdown。正文中写 `[[目标文章标题]]`，或在文章头部填写 `related: ["目标文章标题"]`，即可生成双向链接。也可在 `_data/garden.yml` 维护文章关联、首页近况、术语和菜谱配比。
- 搜索框按 `/` 聚焦。按 Ctrl 或 Command + K 打开命令面板，使用 Pagefind 搜索，索引不可用时回退到本地 JSON。阅读室、排版、已读进度和游戏目标使用当前浏览器存储。离线保存需要 HTTPS 或 localhost，清除站点数据会移除离线副本。保存 PDF 使用系统打印窗口。
- `src/lib/content.ts` 处理 Markdown、分类、推荐和历史路径。`src/pages/[...route].astro` 生成静态页面。MDX 交互示例见 `src/components/Experiments.mdx`，样式工具由 Tailwind 提供。
- 文章和分类的旧路径分别由 `redirect_from` 和 `aliases` 配置。请保留已有映射、`baseline-urls.json` 和 `tests/legacy-anchors.json`。
