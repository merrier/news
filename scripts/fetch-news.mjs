import { mkdir, writeFile } from "node:fs/promises"
import { createHash } from "node:crypto"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const outFile = join(root, "site/data/news.json")

const headers = {
  "User-Agent": "Mozilla/5.0 news-pages/0.1 (+https://github.com/merrier/news)",
  "Accept": "application/json,text/html,application/rss+xml,application/xml,*/*",
}

const sources = [
  {
    id: "baidu",
    name: "百度热搜",
    category: "国内",
    home: "https://top.baidu.com/board?tab=realtime",
    fetch: fetchBaidu,
  },
  {
    id: "toutiao",
    name: "今日头条",
    category: "国内",
    home: "https://www.toutiao.com",
    fetch: fetchToutiao,
  },
  {
    id: "zhihu",
    name: "知乎热榜",
    category: "国内",
    home: "https://www.zhihu.com",
    fetch: fetchZhihu,
  },
  {
    id: "thepaper",
    name: "澎湃新闻",
    category: "国内",
    home: "https://www.thepaper.cn",
    fetch: fetchThepaper,
  },
  {
    id: "weibo",
    name: "微博热搜",
    category: "国内",
    home: "https://s.weibo.com",
    fetch: fetchWeibo,
  },
  {
    id: "douyin",
    name: "抖音热榜",
    category: "国内",
    home: "https://www.douyin.com",
    fetch: fetchDouyin,
  },
  {
    id: "bilibili-hot-search",
    name: "B站 · 热搜",
    category: "国内",
    home: "https://www.bilibili.com",
    fetch: fetchBiliSearch,
  },
  {
    id: "bilibili-hot-video",
    name: "B站 · 热门视频",
    category: "国内",
    home: "https://www.bilibili.com",
    fetch: () => fetchBiliVideos("popular?ps=30&pn=1"),
  },
  {
    id: "bilibili-ranking",
    name: "B站 · 排行榜",
    category: "国内",
    home: "https://www.bilibili.com",
    fetch: () => fetchBiliVideos("ranking/v2?rid=0&type=all"),
  },
  {
    id: "tencent-hot",
    name: "腾讯新闻 · 综合早报",
    category: "国内",
    home: "https://news.qq.com",
    fetch: fetchTencent,
  },
  {
    id: "ifeng",
    name: "凤凰网 · 热点资讯",
    category: "国内",
    home: "https://www.ifeng.com",
    fetch: fetchIfeng,
  },
  {
    id: "wallstreetcn",
    name: "华尔街见闻 · 快讯",
    category: "财经",
    home: "https://wallstreetcn.com",
    fetch: fetchWallstreetcn,
  },
  {
    id: "wallstreetcn-news",
    name: "华尔街见闻 · 最新",
    category: "财经",
    home: "https://wallstreetcn.com",
    fetch: () => fetchWallArticles("news"),
  },
  {
    id: "wallstreetcn-hot",
    name: "华尔街见闻 · 最热",
    category: "财经",
    home: "https://wallstreetcn.com",
    fetch: () => fetchWallArticles("hot"),
  },
  {
    id: "cls-telegraph",
    name: "财联社 · 电报",
    category: "财经",
    home: "https://www.cls.cn",
    fetch: () => fetchCls("telegraph"),
  },
  {
    id: "cls-depth",
    name: "财联社 · 深度",
    category: "财经",
    home: "https://www.cls.cn",
    fetch: () => fetchCls("depth"),
  },
  {
    id: "cls-hot",
    name: "财联社 · 热门",
    category: "财经",
    home: "https://www.cls.cn",
    fetch: () => fetchCls("hot"),
  },
  {
    id: "xueqiu-hotstock",
    name: "雪球 · 热门股票",
    category: "财经",
    home: "https://xueqiu.com",
    fetch: fetchXueqiu,
  },
  {
    id: "gelonghui",
    name: "格隆汇 · 事件",
    category: "财经",
    home: "https://www.gelonghui.com",
    fetch: fetchGelonghui,
  },
  {
    id: "jin10",
    name: "金十数据",
    category: "财经",
    home: "https://www.jin10.com",
    fetch: fetchJin10,
  },
  {
    id: "aihot",
    name: "AIHOT",
    category: "科技",
    home: "https://aihot.news/all",
    fetch: fetchAIHot,
    fallbackRss: "https://aihot.news/feed/all.xml",
  },
  {
    id: "ithome",
    name: "IT之家",
    category: "科技",
    home: "https://www.ithome.com",
    fetch: () => fetchRssSource("ithome", "https://www.ithome.com/rss/"),
  },
  {
    id: "hackernews",
    name: "Hacker News",
    category: "科技",
    home: "https://news.ycombinator.com",
    fetch: fetchHackerNews,
    fallbackRss: "https://hnrss.org/frontpage?count=30",
  },
  {
    id: "producthunt",
    name: "Product Hunt",
    category: "科技",
    home: "https://www.producthunt.com",
    fetch: () => fetchRssSource("producthunt", "https://www.producthunt.com/feed"),
  },
  {
    id: "github",
    name: "GitHub Trending",
    category: "科技",
    home: "https://github.com/trending",
    fetch: fetchGithubTrending,
  },
  {
    id: "36kr-quick",
    name: "36氪 · 快讯",
    category: "科技",
    home: "https://www.36kr.com",
    fetch: fetchKrQuick,
  },
  {
    id: "36kr-renqi",
    name: "36氪 · 人气榜",
    category: "科技",
    home: "https://www.36kr.com",
    fetch: fetchKrHot,
  },
  {
    id: "v2ex-share",
    name: "V2EX · 最新分享",
    category: "科技",
    home: "https://www.v2ex.com",
    fetch: fetchV2ex,
  },
  {
    id: "sspai",
    name: "少数派",
    category: "科技",
    home: "https://sspai.com",
    fetch: () => fetchRssSource("sspai", "https://sspai.com/feed"),
  },
  {
    id: "juejin",
    name: "稀土掘金",
    category: "科技",
    home: "https://juejin.cn",
    fetch: fetchJuejin,
  },
  {
    id: "bbc-zh",
    name: "BBC 中文",
    category: "国际",
    home: "https://www.bbc.com/zhongwen/simp",
    fetch: () => fetchRssSource("bbc-zh", "https://feeds.bbci.co.uk/zhongwen/simp/rss.xml"),
  },
  {
    id: "zaobao",
    name: "联合早报",
    category: "国际",
    home: "https://www.zaobao.com.sg",
    fetch: fetchZaobao,
  },
  {
    id: "cankaoxiaoxi",
    name: "参考消息",
    category: "国际",
    home: "https://www.cankaoxiaoxi.com",
    fetch: fetchCankao,
  },
  {
    id: "kaopu",
    name: "靠谱新闻",
    category: "国际",
    home: "https://kaopu.news",
    fetch: () => fetchRssSource("kaopu", "https://kaopunews.com/feed.xml"),
  },
]

let clsHome

const results = await Promise.all(sources.map(async (source) => {
  try {
    const items = await fetchItems(source)
    if (!items.length) throw new Error("No usable items")
    const unique = new Map(items.map(item => [item.url, item]))
    return { source, items: [...unique.values()].slice(0, 30) }
  } catch (error) {
    return {
      source,
      items: [],
      error: error instanceof Error ? error.message : String(error),
    }
  }
}))

const errors = results
  .filter(result => result.error)
  .map(result => ({ source: result.source.name, message: result.error }))

const items = []
for (const result of results) {
  result.items.forEach((item, index) => {
    items.push({
      ...item,
      rank: index + 1,
    })
  })
}

if (!items.length) {
  throw new Error(`No news items fetched. Errors: ${JSON.stringify(errors)}`)
}

const output = {
  generatedAt: new Date().toISOString(),
  sourceProject: {
    name: "newsnext/newsnow",
    url: "https://github.com/newsnext/newsnow",
  },
  sources: results.map(result => ({
    id: result.source.id,
    name: result.source.name,
    category: result.source.category,
    home: result.source.home,
    count: result.items.length,
    ok: !result.error,
  })),
  items: sortItems(items),
  errors,
}

await mkdir(dirname(outFile), { recursive: true })
await writeFile(outFile, `${JSON.stringify(output, null, 2)}\n`)
console.log(`Wrote ${output.items.length} items from ${output.sources.filter(source => source.ok).length}/${sources.length} sources.`)
if (errors.length) {
  console.log(`Source errors: ${errors.map(error => `${error.source}: ${error.message}`).join("; ")}`)
}

async function fetchItems(source) {
  try {
    const items = normalizeItems(await source.fetch(), source)
    if (items.length || !source.fallbackRss) return items
    throw new Error("No usable items")
  } catch (error) {
    if (!source.fallbackRss) throw error
    console.warn(`${source.name}: ${error.message}, trying RSS`)
  }

  const feed = await fetchRssSource(source.id, source.fallbackRss)
  for (const item of feed) {
    if (source.id === "hackernews") {
      const points = item.summary.match(/Points: (\d+)/)?.[1]
      item.info = points ? `${points} points` : ""
      item.summary = ""
    } else if (source.id === "aihot") {
      item.summary = item.summary.split("🔗")[0].trim()
    }
  }
  const items = normalizeItems(feed, source)
  if (!items.length) throw new Error("No usable RSS items")
  return items
}

function sortItems(items) {
  const categoryWeight = new Map([
    ["国内", 0],
    ["财经", 1],
    ["科技", 2],
    ["国际", 3],
  ])
  return items.sort((a, b) => {
    const categoryDiff = (categoryWeight.get(a.category) ?? 9) - (categoryWeight.get(b.category) ?? 9)
    if (categoryDiff) return categoryDiff
    return a.rank - b.rank
  })
}

function normalizeItems(items, source) {
  return items
    .map((item) => {
      const title = cleanText(item.title)
      const url = absolutize(item.url, source.home)
      if (!title || !url) return null
      return {
        id: `${source.id}:${item.id ?? shortHash(`${title}${url}`)}`,
        title,
        url,
        summary: cleanText(item.summary || item.hover || ""),
        info: cleanText(item.info || ""),
        publishedAt: normalizeDate(item.publishedAt || item.pubDate || item.date),
        sourceId: source.id,
        sourceName: source.name,
        sourceHome: source.home,
        category: source.category,
        favicon: faviconUrl(source.home),
      }
    })
    .filter(Boolean)
}

function snapshotTime(date) {
  return date.toLocaleString("zh-CN", { timeZone: "Asia/Shanghai", dateStyle: "short", timeStyle: "short" })
}

async function fetchWeibo() {
  const page = await requestText("https://raw.githubusercontent.com/justjavac/weibo-trending-hot-search/master/README.md")
  const date = new Date(page.match(/最后更新时间 (.+? GMT\+0800)/)?.[1])
  const info = "热搜快照 " + snapshotTime(date)
  return Array.from(page.matchAll(/^\d+\. \[(.+?)\]\((https:\/\/s\.weibo\.com\/.+?)\)$/gm),
    ([, title, url]) => ({ title, url: url.replace(".com//", ".com/"), info }))
}

async function fetchDouyin() {
  const data = await requestJson("https://www.iesdouyin.com/web/api/v2/hotsearch/billboard/word/")
  return data.word_list.map(item => ({
    title: item.word,
    url: "https://www.douyin.com/search/" + encodeURIComponent(item.word),
    info: item.hot_value + " 热度",
  }))
}

async function fetchBiliSearch() {
  const data = await requestJson("https://s.search.bilibili.com/main/hotword?limit=30")
  return data.list.map(item => ({
    title: item.show_name || item.keyword,
    url: "https://search.bilibili.com/all?keyword=" + encodeURIComponent(item.keyword),
  }))
}

async function fetchBiliVideos(path) {
  const response = await fetch("https://api.bilibili.com/x/web-interface/" + path, { signal: AbortSignal.timeout(20000) })
  const { code, data } = await response.json()
  if (code !== 0) throw new Error("Bilibili API " + code)
  return data.list.filter(item => item.bvid).map(item => ({
    title: item.title,
    url: "https://www.bilibili.com/video/" + item.bvid,
    info: item.owner?.name,
    publishedAt: item.pubdate * 1000,
  }))
}

async function fetchTencent() {
  const { data } = await requestJson("https://i.news.qq.com/web_backend/v2/getTagInfo?tagId=aEWqxLtdgmQ%3D")
  return data.tabs[0].articleList.map(item => ({
    title: item.title,
    url: item.link_info.url,
    publishedAt: chinaTimeToIso(item.publish_time),
  }))
}

async function fetchIfeng() {
  const html = await requestText("https://www.ifeng.com/")
  const data = JSON.parse(html.match(/var\s+allData\s*=\s*(\{[\s\S]*?\});/)?.[1])
  return data.hotNews1.map(item => ({
    title: item.title,
    url: item.url,
    publishedAt: item.newsTime && chinaTimeToIso(item.newsTime),
  }))
}

async function fetchWallArticles(type) {
  const path = type === "hot" ? "articles/hot?period=all" : "information-flow?channel=global-channel&accept=article&limit=30"
  const { data } = await requestJson("https://api-one-wscn.awtmt.com/apiv1/content/" + path)
  const articles = type === "hot" ? data.day_items : data.items
    .filter(item => !["theme", "ad"].includes(item.resource_type) && item.resource?.type !== "live")
    .map(item => item.resource)
  return articles.filter(item => item?.uri).map(item => ({
    title: item.title || item.content_short,
    url: item.uri,
    publishedAt: item.display_time * 1000,
  }))
}

async function fetchCls(type) {
  let articles
  if (type === "telegraph") {
    const html = await requestText("https://m.cls.cn/telegraph")
    const data = JSON.parse(html.match(/__NEXT_DATA__\s*=\s*(\{[\s\S]*?\})\s*module\s*=/)?.[1])
    articles = data.props.initialState.roll_data
  } else {
    clsHome ??= requestText("https://www.cls.cn/").then(html =>
      JSON.parse(html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)?.[1]).props.pageProps)
    const page = await clsHome
    articles = type === "hot" ? page.hotArticleData : page.assembleData.depth_list
  }
  return articles.filter(item => item.id && !item.is_ad).map(item => ({
    title: stripTags(item.title || item.brief || item.content),
    url: "https://www.cls.cn/detail/" + item.id,
    publishedAt: item.ctime * 1000,
  }))
}

async function fetchXueqiu() {
  const snapshot = await requestJson("https://raw.githubusercontent.com/chenweihua/ths-hot-rank/main/data/xueqiu_hot.json")
  const info = "热股快照 " + snapshotTime(new Date(snapshot.update_time.replace(" ", "T") + "Z"))
  const stocks = snapshot.data.filter(item => /^[A-Z0-9.]+$/.test(item.code))
  const symbols = stocks.map(({ code }) => /^\d+$/.test(code) ? "hk" + code : code.toLowerCase())
  const names = new Map()
  try {
    const response = await fetch("https://qt.gtimg.cn/q=" + symbols.join(","), { signal: AbortSignal.timeout(8000) })
    const quotes = new TextDecoder("gb18030").decode(await response.arrayBuffer())
    for (const [, symbol, name] of quotes.matchAll(/v_(\w+)="[^~]*~([^~]+)~/g)) names.set(symbol, name)
  } catch (error) {
    console.warn("Stock names unavailable:", error.message)
  }
  return stocks.map(({ code }, index) => ({
    title: names.has(symbols[index]) ? names.get(symbols[index]) + " " + code : code,
    url: "https://xueqiu.com/s/" + code,
    info,
  }))
}

async function fetchGelonghui() {
  const html = await requestText("https://www.gelonghui.com/news/")
  return Array.from(html.matchAll(/class="detail-right"[^>]*>\s*<a href="([^"]+)"[^>]*>\s*<h2[^>]*>(.*?)<\/h2>/gs),
    ([, url, title]) => ({ url, title: stripTags(title) }))
}

async function fetchKrQuick() {
  const html = await requestText("https://www.36kr.com/newsflashes")
  return Array.from(html.matchAll(/class="item-title"[^>]+href="([^"]+)"[^>]*>(.*?)<\/a>/gs),
    ([, url, title]) => ({ url, title: stripTags(title) }))
}

async function fetchKrHot() {
  const { data } = await requestJson("https://gateway.36kr.com/api/mis/nav/home/nav/rank/hot", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ partner_id: "wap", param: { siteId: 1, platformId: 2 }, timestamp: Date.now() }),
  })
  return data.hotRankList.map(item => ({
    title: item.templateMaterial.widgetTitle,
    url: "https://www.36kr.com/p/" + item.itemId,
  }))
}

async function fetchV2ex() {
  const feeds = await Promise.all(["create", "ideas", "programmer", "share"].map(node =>
    requestJson("https://www.v2ex.com/feed/" + node + ".json")))
  return feeds.flatMap(feed => feed.items).map(item => ({
    title: item.title, url: item.url, publishedAt: item.date_published,
  })).sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
}

async function fetchJuejin() {
  const { data } = await requestJson("https://api.juejin.cn/content_api/v1/content/article_rank?category_id=1&type=hot&spider=0")
  return data.map(({ content }) => ({
    title: content.title,
    url: "https://juejin.cn/post/" + content.content_id,
  }))
}

async function fetchZaobao() {
  const html = await requestText("https://www.zaobao.com.sg/realtime")
  const links = html.matchAll(/href="(\/[^"]+\/story\d+-\d+)"(?: title="([^"]+)"|[^>]*>\s*<h2[^>]*>(.*?)<\/h2>)/gs)
  return Array.from(links, ([, url, title, heading]) => ({ url, title: title || stripTags(heading) }))
}

async function fetchCankao() {
  const { list } = await requestJson("https://china.cankaoxiaoxi.com/json/channel/gj/list.json")
    .catch(() => requestJson("https://www.cankaoxiaoxi.com/json/channel/gj/list.json"))
  return list.map(({ data }) => ({
    title: data.title,
    url: data.url,
    publishedAt: chinaTimeToIso(data.publishTime),
  }))
}

async function fetchBaidu() {
  const html = await requestText("https://top.baidu.com/board?tab=realtime")
  const match = html.match(/<!--s-data:(.*?)-->/s)
  if (!match) throw new Error("Cannot find Baidu embedded data")
  const data = JSON.parse(match[1])
  return data.data.cards[0].content
    .filter(item => !item.isTop)
    .map(item => ({
      id: item.rawUrl,
      title: item.word,
      url: item.rawUrl,
      summary: item.desc,
      info: item.hotScore ? `${item.hotScore}` : "",
    }))
}

async function fetchToutiao() {
  const data = await requestJson("https://www.toutiao.com/hot-event/hot-board/?origin=toutiao_pc")
  return data.data.map(item => ({
    id: item.ClusterIdStr || item.ClusterId,
    title: item.Title,
    url: `https://www.toutiao.com/trending/${item.ClusterIdStr || item.ClusterId}/`,
    info: item.HotValue,
  }))
}

async function fetchZhihu() {
  const data = await requestJson("https://www.zhihu.com/api/v3/feed/topstory/hot-list-web?limit=30&desktop=true")
  return data.data.map(item => ({
    id: item.target?.link?.url || item.id,
    title: item.target?.title_area?.text,
    url: item.target?.link?.url,
    summary: item.target?.excerpt_area?.text,
    info: item.target?.metrics_area?.text,
  }))
}

async function fetchThepaper() {
  const data = await requestJson("https://cache.thepaper.cn/contentapi/wwwIndex/rightSidebar")
  return data.data.hotNews.map(item => ({
    id: item.contId,
    title: item.name,
    url: `https://www.thepaper.cn/newsDetail_forward_${item.contId}`,
    publishedAt: Number(item.pubTimeLong) || undefined,
  }))
}

async function fetchWallstreetcn() {
  const data = await requestJson("https://api-one-wscn.awtmt.com/apiv1/content/lives?channel=global-channel&limit=30")
  return data.data.items.map(item => ({
    id: item.id,
    title: item.title || item.content_text,
    url: item.uri,
    summary: item.content_short,
    publishedAt: item.display_time ? item.display_time * 1000 : undefined,
  }))
}

async function fetchJin10() {
  const raw = await requestText(`https://www.jin10.com/flash_newest.js?t=${Date.now()}`)
  const data = JSON.parse(raw.replace(/^var\s+newest\s*=\s*/, "").replace(/;*$/, "").trim())
  return data
    .filter(item => (item.data?.title || item.data?.content) && !item.channel?.includes(5))
    .map((item) => {
      const text = stripTags(item.data.title || item.data.content)
      const [, title, summary] = text.match(/^【([^】]*)】(.*)$/) ?? []
      return {
        id: item.id,
        title: title || text,
        url: `https://flash.jin10.com/detail/${item.id}`,
        summary,
        info: item.important ? "重要" : "",
        publishedAt: chinaTimeToIso(item.time),
      }
    })
}

async function fetchAIHot() {
  const data = await requestJson("https://aihot.news/api/v1/items?mode=all&limit=30")
  return data.items.map(item => ({
    id: item.id,
    title: item.title,
    url: item.links.original || item.links.aihot,
    summary: item.summary,
    info: item.category ? `${item.source.name} · ${item.category}` : item.source.name,
    publishedAt: item.publishedAt,
  }))
}

async function fetchHackerNews() {
  const data = await requestJson("https://hn.algolia.com/api/v1/search?tags=front_page")
  return data.hits.map(item => ({
    id: item.objectID,
    title: item.title,
    url: item.url || `https://news.ycombinator.com/item?id=${item.objectID}`,
    info: item.points ? `${item.points} points` : "",
    publishedAt: item.created_at,
  }))
}

async function fetchGithubTrending() {
  const html = await requestText("https://github.com/trending?spoken_language_code=")
  const articles = html.match(/<article[\s\S]*?<\/article>/g) || []
  return articles.map((article) => {
    const link = article.match(/<h2[^>]*>[\s\S]*?<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/)
    if (!link) return null
    const title = cleanText(stripTags(link[2]).replace(/\s*\/\s*/, " / "))
    const desc = article.match(/<p[^>]*>([\s\S]*?)<\/p>/)
    const star = article.match(/href="[^"]*\/stargazers"[^>]*>([\s\S]*?)<\/a>/)
    return {
      id: link[1],
      title,
      url: `https://github.com${link[1]}`,
      summary: desc ? stripTags(desc[1]) : "",
      info: star ? `stars ${cleanText(stripTags(star[1]))}` : "",
    }
  }).filter(Boolean)
}

async function fetchRssSource(sourceId, url) {
  const xml = await requestText(url)
  return parseFeed(xml).map(item => ({
    ...item,
    id: item.id || `${sourceId}:${item.url}`,
  }))
}

async function requestJson(url, options) {
  const text = await requestText(url, options)
  return JSON.parse(text.replace(/^\uFEFF/, ""))
}

async function requestText(url, options) {
  const response = await fetch(url, { signal: AbortSignal.timeout(20000), ...options, headers: { ...headers, ...options?.headers } })
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`)
  return response.text()
}

function parseFeed(xml) {
  const itemBlocks = xml.match(/<item\b[\s\S]*?<\/item>/g)
  if (itemBlocks?.length) {
    return itemBlocks.map(block => ({
      id: getTag(block, "guid") || getTag(block, "link"),
      title: getTag(block, "title"),
      url: getTag(block, "link"),
      summary: getTag(block, "description"),
      publishedAt: getTag(block, "pubDate"),
    }))
  }

  const entryBlocks = xml.match(/<entry\b[\s\S]*?<\/entry>/g) || []
  return entryBlocks.map(block => ({
    id: getTag(block, "id") || getAtomLink(block),
    title: getTag(block, "title"),
    url: getAtomLink(block),
    summary: getTag(block, "summary") || getTag(block, "content"),
    publishedAt: getTag(block, "updated") || getTag(block, "published"),
  }))
}

function getTag(block, tag) {
  const match = block.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"))
  return match ? cleanText(stripTags(match[1])) : ""
}

function getAtomLink(block) {
  const alternate = block.match(/<link\b[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["'][^>]*\/?>/i)
  if (alternate) return decodeHtml(alternate[1])
  const first = block.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*\/?>/i)
  return first ? decodeHtml(first[1]) : ""
}

function stripTags(text) {
  return decodeHtml(String(text || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]*>/g, " "))
}

function cleanText(text) {
  return decodeHtml(String(text || "").replace(/\s+/g, " ").trim())
}

function decodeHtml(text) {
  return String(text || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number.parseInt(dec, 10)))
}

function absolutize(url, base) {
  if (!url) return ""
  try {
    const parsed = new URL(url, base)
    return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : ""
  } catch {
    return ""
  }
}

function normalizeDate(value) {
  if (!value) return null
  if (typeof value === "number") return new Date(value).toISOString()
  const date = new Date(value)
  return Number.isNaN(date.valueOf()) ? null : date.toISOString()
}

function chinaTimeToIso(value) {
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/)
  if (!match) return value
  const [, year, month, day, hour, minute, second] = match.map(Number)
  return new Date(Date.UTC(year, month - 1, day, hour - 8, minute, second)).toISOString()
}

function faviconUrl(home) {
  const domain = new URL(home).hostname
  return `https://www.google.com/s2/favicons?domain=${domain}&sz=64`
}

function shortHash(value) {
  return createHash("sha1").update(value).digest("hex").slice(0, 12)
}
