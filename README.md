# SaveFQL 介绍页（学习练习作品）

> ⚠️ **本页为网页制作学习练习作品，非官方页面。**
> 内容整理自 [PangBaiWork/SaveFQL](https://github.com/PangBaiWork/SaveFQL)，
> 一切信息以原仓库与官方筹款页为准。本页不收集、不转达任何捐款。

## 这是什么

一次「从零写一个静态介绍页并部署到国外免费托管平台」的完整练习。
用同一个仓库，分别部署到 GitHub Pages / Vercel / Netlify，对比三者差异。

## 技术栈

纯手写，零依赖、零构建步骤：

| 文件 | 作用 |
|---|---|
| `index.html` | 页面结构，语义化标签 + 无障碍属性 |
| `styles.css` | 视觉与布局，CSS 变量驱动双主题 |
| `content.js` | 所有文字数据，**日常更新只改这个文件** |
| `main.js` | 渲染时间线、复制转发文案、滚动渐入 |
| `404.html` | 独立的自定义 404 页 |
| `assets/` | favicon 与预览截图 |

## 本地预览

不要直接双击 `index.html`（`file://` 协议下 Clipboard API 会失败）。
起一个本地服务器：

```bash
python3 -m http.server 8788
# 然后访问 http://127.0.0.1:8788
```

## 如何更新内容

编辑 `content.js` 里的 `TIMELINE` 数组，在**最前面**加一条：

```js
{ date: "2026-12-07", text: "今天的进展……" }
```

保存刷新即可，不需要动 HTML。

## 质量指标

Lighthouse（本地 http.server，未压缩、无缓存头）：

- 性能 **100** / 无障碍 **100** / 最佳实践 **100** / SEO **100**
