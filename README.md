# News

一个部署在 GitHub Pages 上的综合热榜站。

在线访问：[https://merrier.wang/news/](https://merrier.wang/news/)

它借鉴 [newsnext/newsnow](https://github.com/newsnext/newsnow) 的数据源组织思路，但为了适配 GitHub Pages，采用静态站点方案：

- GitHub Actions 每 30 分钟触发一次热点数据抓取
- 生成 `site/data/news.json`
- GitHub Pages 发布 `site/`

为避免 GitHub 因仓库连续 60 天无活动而停用定时任务，独立的保活工作流每周一检查一次 `main`。如果最近 45 天没有提交，它会推送一次空提交，不改动文件。

## 预览

### PC

![PC 预览](docs/screenshots/pc.jpg)

### Mobile

<img src="docs/screenshots/mobile.jpg" alt="Mobile 预览" width="360">

## 本地运行

```bash
npm run build
npm run serve
```

然后打开 <http://localhost:4173>。

## 数据源

AIHOT 和 Hacker News 优先使用 API，遇到请求失败或没有可用新闻时会自动切换到 RSS。

当前覆盖：

- 国内：百度热搜、今日头条、知乎、澎湃新闻
- 财经：华尔街见闻、金十数据
- 科技：AIHOT、IT之家、Hacker News、Product Hunt、GitHub Trending
- 国际：BBC 中文

所有内容版权归原站点所有，本项目只做链接聚合。
