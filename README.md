# 华扇的小家

Jekyll 博客，发布到原有 GitHub Pages 仓库。保留原有角色背景、文章内容和访问地址，使用本地样式与全文搜索。

发布步骤见 **[发布说明.md](发布说明.md)**。

## 本地运行

GitHub Actions 使用 Ruby 3.2、Bundler、Node.js 22 和 Python 3.12。本地只预览文章时可以跳过 npm 两步，浏览器会使用原图。

```sh
bundle install
npm ci --ignore-scripts
npm run images
bundle exec jekyll serve
```

在浏览器打开 `http://127.0.0.1:4000/`。需要通过 HTTP 预览，直接双击 HTML 文件无法正常加载搜索索引。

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

想让某篇测试文章保留直达地址，但不出现在正式列表，在 front matter 中添加 `listed: false`；若也要从站点地图隐藏，加上 `sitemap: false`。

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

把设计好的图片放到对应目录即可；可自行新建 `assets/images/covers/`。封面按 8:5 裁切，建议使用 1600×1000 或同等比例图片。`image: ""` 保留文字卡片，`description` 可以省略。这里只影响分类卡片和分类简介，不修改文章的分类名称。新增分类即使没写进这个配置文件，也会自动显示默认卡片。

头像和封面自带固定展示尺寸，不需要另填 `_data/image_dimensions.json`。修改配置后重新构建或发布，预览网页才会更新。

## 图片与公式

- 本地图片继续放在 `assets/images/`，Markdown 可以使用 `/assets/images/图片名.png`。
- `_data/image_dimensions.json` 保存现有图片的原始宽高。添加新图片时，可在这个文件加入 `"/assets/images/图片名.png": [宽, 高]`，或在 HTML 图片标签中填写 `width` 和 `height`，避免加载时正文跳动。新增图片若漏写尺寸，构建检查会提醒。
- 公式只在需要的文章中加载本地 KaTeX。旧的 CodeCogs 公式链接会在构建时自动转换，新公式可使用 `$...$` 或 `$$...$$`。
- 首页按屏幕宽度选择 WebP 插画。更新 JPG、PNG 头像或封面后，运行 `npm run images` 再构建即可预览缩略图。脚本会在 `assets/thumbnails/` 下按原图内容生成 WebP 文件。GitHub Actions 每次重新生成，无须提交。原图保持不变。

## 首页和阅读体验

- `index.md` 管理首页介绍，`_data/featured.yml` 按分类名排列精选系列。文章流默认显示最新 8 篇，其余文章保存在同页的 HTML 模板内。筛选和随机阅读由首页组件 `assets/js/home.js` 负责。
- `_plugins/readability.rb` 在构建时生成目录，文章页的 `assets/js/article.js` 负责章节定位、进度条和公式渲染。没有 JavaScript 时，正文、目录链接和归档仍然可用。
- 公共样式在 `assets/css/site.css`，首页和阅读页分别加载 `home.css` 和 `reading.css`。深浅色默认跟随系统，点击顶部按钮后，偏好保存在当前浏览器中。
- `assets/js/site.js` 负责主题、导航和搜索界面。聚焦搜索框后才载入搜索引擎和全文索引。按 `/` 聚焦，方向键选择，回车打开，Esc 关闭。
- 历史文章和分类跳转分别由 `redirect_from` 和 `aliases` 配置。请保留已有映射及 `baseline-urls.json` 中的对照地址。

## 修改后验证

构建后，可使用 Node.js 22 与 Python 3.12 运行：

```sh
bundle exec jekyll build
bundle exec ruby tests/categories.test.rb
node --test tests/*.test.cjs
python scripts/verify_site.py
```

面向 main 的拉取请求执行相同检查。main 更新后，全部通过才发布。检查包括全部正式文章入索引、中文与正文搜索、公式解析、原文章地址、站内链接与锚点、图片尺寸、SEO、分类目录顺序、自定义图片与缺图回退。
