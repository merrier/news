[![拾闻 NewsPick · 一站阅尽，今日热点。](docs/newspick-banner.png)](https://merrier.wang/news/)

# 拾闻 NewsPick

[打开拾闻](https://merrier.wang/news/) · 一站阅尽，今日热点。

拾闻将国内、财经、科技和国际新闻汇集在一页。你可以按分类或来源浏览，也可以搜索标题、来源和摘要。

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

当前覆盖 27 个平台、34 个榜单。各榜单单独保留排名，汇总视图按链接去重。

- 国内：百度热搜、今日头条、知乎、澎湃新闻、微博热搜、抖音热榜、B 站（热搜、热门视频、排行榜）、腾讯新闻综合早报、凤凰网热点资讯
- 财经：华尔街见闻（快讯、最新、最热）、金十数据、财联社（电报、深度、热门）、雪球热门股票、格隆汇事件
- 科技：AIHOT、IT之家、Hacker News、Product Hunt、GitHub Trending、36氪（快讯、人气榜）、V2EX 最新分享、少数派、稀土掘金
- 国际：BBC 中文、联合早报、参考消息、靠谱新闻

微博热搜使用 [justjavac 的公开快照](https://github.com/justjavac/weibo-trending-hot-search)，雪球热股使用 [ths-hot-rank 的公开快照](https://github.com/chenweihua/ths-hot-rank/blob/main/data/xueqiu_hot.json)，由腾讯行情补充股票名称。两个榜单均显示快照的北京时间，可能早于本站更新时间。

所有内容版权归原站点所有，本项目只做链接聚合。
