const categories = ["全部", "国内", "财经", "科技", "国际"]
const state = {
  data: null,
  category: "全部",
  sourceId: "all",
  query: "",
}

const els = {
  updatedAt: document.querySelector("#updatedAt"),
  refreshButton: document.querySelector("#refreshButton"),
  searchInput: document.querySelector("#searchInput"),
  categoryTabs: document.querySelector("#categoryTabs"),
  sourceCount: document.querySelector("#sourceCount"),
  sourceToggle: document.querySelector("#sourceToggle"),
  sourceList: document.querySelector("#sourceList"),
  feedTitle: document.querySelector("#feedTitle"),
  itemCount: document.querySelector("#itemCount"),
  errorCount: document.querySelector("#errorCount"),
  newsList: document.querySelector("#newsList"),
  emptyState: document.querySelector("#emptyState"),
}

init()

function init() {
  renderTabs()
  els.sourceToggle.addEventListener("click", () => {
    els.sourceToggle.ariaExpanded = String(els.sourceToggle.ariaExpanded !== "true")
  })
  els.refreshButton.addEventListener("click", () => loadData(true))
  els.searchInput.addEventListener("input", (event) => {
    state.query = event.target.value.trim().toLowerCase()
    render()
  })
  loadData()
}

async function loadData(force = false) {
  els.updatedAt.textContent = force ? "正在刷新" : "正在读取"
  els.refreshButton.disabled = true
  try {
    const suffix = force ? `?t=${Date.now()}` : ""
    const response = await fetch(`./data/news.json${suffix}`, { cache: force ? "reload" : "default" })
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`)
    state.data = await response.json()
    render()
  } catch (error) {
    els.newsList.innerHTML = `<div class="notice">读取失败：${escapeHtml(error.message)}</div>`
    els.updatedAt.textContent = "读取失败"
  } finally {
    els.refreshButton.disabled = false
  }
}

function renderTabs() {
  els.categoryTabs.innerHTML = categories.map(category => `
    <button class="tab ${category === state.category ? "active" : ""}" type="button" data-category="${category}" aria-pressed="${category === state.category}">
      ${category}
    </button>
  `).join("")

  els.categoryTabs.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      state.category = button.dataset.category
      state.sourceId = "all"
      els.sourceToggle.ariaExpanded = "false"
      els.sourceList.scrollTop = 0
      renderTabs()
      els.categoryTabs.querySelector(".active").focus({ preventScroll: true })
      render()
    })
  })
}

function render() {
  if (!state.data) return

  const generated = state.data.generatedAt ? new Date(state.data.generatedAt) : null
  els.updatedAt.textContent = generated ? `更新于 ${formatDate(generated)}` : "暂无更新时间"

  const matches = state.data.items.filter((item) => {
    const categoryMatch = state.category === "全部" || item.category === state.category
    const queryText = `${item.title} ${item.sourceName} ${item.summary} ${item.info}`.toLowerCase()
    const queryMatch = !state.query || queryText.includes(state.query)
    return categoryMatch && queryMatch
  })

  const visibleSources = state.data.sources.filter(source => state.category === "全部" || source.category === state.category)
  els.sourceCount.textContent = visibleSources.length
  const seen = new Set()
  const unique = matches.filter(item => {
    if (seen.has(item.url)) return false
    seen.add(item.url)
    return true
  })
  els.sourceList.innerHTML = sourceButtons(visibleSources, matches, unique.length)
  els.sourceList.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      state.sourceId = button.dataset.source
      els.sourceToggle.ariaExpanded = "false"
      render()
      const target = els.sourceToggle.offsetWidth ? els.sourceToggle : els.sourceList.querySelector(".active")
      target.focus({ preventScroll: true })
    })
  })

  const filtered = state.sourceId === "all" ? unique : matches.filter(item => item.sourceId === state.sourceId)
  const selectedSource = state.data.sources.find(source => source.id === state.sourceId)
  els.sourceToggle.querySelector("span").textContent = selectedSource?.name || "全部来源"
  els.feedTitle.textContent = selectedSource ? selectedSource.name : `${state.category}热点`
  els.itemCount.textContent = `${filtered.length} 条`
  const failures = state.data.errors || []
  els.errorCount.hidden = !failures.length
  els.errorCount.title = failures.map(error => error.source).join("、")
  els.errorCount.textContent = failures.length === 1 ? failures[0].source + " 暂不可用" : `${failures.length} 个源失败`
  els.emptyState.hidden = filtered.length !== 0
  els.newsList.innerHTML = filtered.map(renderItem).join("")
}

function sourceButtons(sources, matches, total) {
  const counts = new Map()
  for (const item of matches) {
    counts.set(item.sourceId, (counts.get(item.sourceId) ?? 0) + 1)
  }

  const rows = [
    `<button class="source-row ${state.sourceId === "all" ? "active" : ""}" type="button" data-source="all" aria-pressed="${state.sourceId === "all"}">
      <svg class="source-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/></svg>
      <span>全部来源</span>
      <strong>${total}</strong>
    </button>`,
  ]

  sources.forEach((source) => {
    rows.push(`
      <button class="source-row ${state.sourceId === source.id ? "active" : ""}" type="button" data-source="${source.id}" aria-pressed="${state.sourceId === source.id}">
        <img class="source-icon" src="${favicon(source.home)}" alt="" loading="lazy">
        <span>${escapeHtml(source.name)}</span>
        <strong>${counts.get(source.id) ?? 0}</strong>
      </button>
    `)
  })

  return rows.join("")
}

function renderSummary(text) {
  if (!text) return ""
  if (text.length <= 120) return `<p>${escapeHtml(text)}</p>`
  return `
    <details class="summary">
      <summary><span>${escapeHtml(Array.from(text).slice(0, 82).join(""))}… </span><b>展开摘要</b><b>收起摘要</b></summary>
      <p>${escapeHtml(text)}</p>
    </details>
  `
}

function renderItem(item) {
  const detail = /^\d+$/.test(item.info) ? Number(item.info).toLocaleString("zh-CN") + " 热度" : item.info
  const info = [detail, relativeTime(item.publishedAt)].filter(Boolean).join(" · ")
  return `
    <article class="news-item">
      <div class="item-main">
        <div class="item-meta">
          <img src="${item.favicon}" alt="" loading="lazy">
          <span>${escapeHtml(item.sourceName)}</span>
          <span class="rank">#${item.rank}</span>
          <span>${escapeHtml(item.category)}</span>
          ${info ? `<span class="item-info">${escapeHtml(info)}</span>` : ""}
        </div>
        <a class="item-title" href="${escapeHtml(item.url)}" target="_blank" rel="noreferrer">${escapeHtml(item.title)}</a>
        ${renderSummary(item.summary)}
      </div>
      <a class="open-link" href="${escapeHtml(item.url)}" target="_blank" rel="noreferrer" aria-label="打开原文" title="打开原文" tabindex="-1">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M6 5h13v13"/></svg>
      </a>
    </article>
  `
}

function formatDate(date) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date)
}

function relativeTime(value) {
  if (!value) return ""
  const date = new Date(value)
  if (Number.isNaN(date.valueOf())) return ""
  const diffMinutes = Math.round((date.valueOf() - Date.now()) / 60000)
  const abs = Math.abs(diffMinutes)
  const formatter = new Intl.RelativeTimeFormat("zh-CN", { numeric: "auto" })
  if (abs < 60) return formatter.format(diffMinutes, "minute")
  const diffHours = Math.round(diffMinutes / 60)
  if (Math.abs(diffHours) < 24) return formatter.format(diffHours, "hour")
  return formatter.format(Math.round(diffHours / 24), "day")
}

function favicon(home) {
  return `https://www.google.com/s2/favicons?domain=${new URL(home).hostname}&sz=64`
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}
