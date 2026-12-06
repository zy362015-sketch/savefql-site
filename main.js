/* ============================================================
   main.js · 页面行为
   ------------------------------------------------------------
   做三件事：
   1) 把 content.js 里的 TIMELINE 数组渲染成页面上的时间线
   2) 点击按钮复制转发文案
   3) 时间线滚动渐入（尊重减少动效偏好）
   全部用原生 JS，不引入任何框架——先知道框架替你做了什么。
   ============================================================ */

(function () {
  'use strict';   // 严格模式：把一些"静默失败"变成显式报错

  /* ---------- 工具：转义 HTML ---------- */
  /* 为什么必须转义：如果把数据直接塞进 innerHTML，
     数据里只要有一个 < 就可能破坏结构，甚至注入脚本（XSS）。
     用 textContent 或者转义，是两条正确路径，这里选转义。 */
  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ---------- 1. 渲染时间线 ---------- */
  function renderTimeline() {
    const list = document.getElementById('timeline-list');
    if (!list) return;   // 页面上没这个元素就直接退出，避免报错

    // 防御：content.js 没加载成功时，TIMELINE 会是 undefined
    if (typeof TIMELINE === 'undefined' || !Array.isArray(TIMELINE)) {
      list.innerHTML = '<li class="timeline-empty">数据加载失败：content.js 未正确引入。</li>';
      console.error('[SaveFQL] TIMELINE 未定义，请检查 content.js 是否在 main.js 之前引入。');
      return;
    }

    if (TIMELINE.length === 0) {
      list.innerHTML = '<li class="timeline-empty">暂无进展记录。</li>';
      return;
    }

    // DocumentFragment：先在内存里拼好，再一次性插入 DOM。
    // 比在循环里逐个 appendChild 少触发多次重排（reflow），性能更好。
    const frag = document.createDocumentFragment();

    TIMELINE.forEach(function (item) {
      const li = document.createElement('li');
      li.className = 'timeline-item';

      const date = document.createElement('time');
      date.className = 'timeline-date';
      date.setAttribute('datetime', item.date);   // 机器可读的日期格式
      date.textContent = formatDate(item.date);   // 人眼看的格式

      const p = document.createElement('p');
      p.className = 'timeline-text';
      p.innerHTML = escapeHTML(item.text);        // 转义后再插入

      li.appendChild(date);
      li.appendChild(p);
      frag.appendChild(li);
    });

    list.innerHTML = '';       // 清掉"正在加载"的占位
    list.appendChild(frag);
  }

  /* 把 "2026-12-05" 变成 "2026 年 12 月 05 日" */
  function formatDate(iso) {
    const parts = String(iso).split('-');
    if (parts.length !== 3) return iso;   // 格式不对就原样返回，不崩
    return parts[0] + ' 年 ' + parts[1] + ' 月 ' + parts[2] + ' 日';
  }

  /* ---------- 2. 复制转发文案 ---------- */
  function setupCopyButton() {
    const btn = document.getElementById('copy-btn');
    const textEl = document.getElementById('share-text');
    const status = document.getElementById('copy-status');
    if (!btn || !textEl || !status) return;

    btn.addEventListener('click', async function () {
      // textContent 会拿到纯文本，正好符合"复制一段话"的需求
      const text = textEl.textContent.trim();

      try {
        // Clipboard API 只在 HTTPS 或 localhost 下可用。
        // 本地用 file:// 打开时这一步会抛错，属于正常现象。
        await navigator.clipboard.writeText(text);
        flash(status, '已复制 ✓');
      } catch (err) {
        // 兜底方案：创建临时 textarea + execCommand
        if (legacyCopy(text)) {
          flash(status, '已复制 ✓');
        } else {
          flash(status, '复制失败，请手动全选文本复制');
          console.warn('[SaveFQL] 复制失败：', err);
        }
      }
    });
  }

  function legacyCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  /* 在状态区显示一句话，1.8 秒后清空 */
  function flash(el, msg) {
    el.textContent = msg;
    clearTimeout(flash._timer);
    flash._timer = setTimeout(function () {
      el.textContent = '';
    }, 1800);
  }

  /* ---------- 3. 滚动渐入 ---------- */
  /* IntersectionObserver：元素进入视口时才触发，不用监听 scroll 事件，
     性能好得多。不支持的浏览器会直接跳过，内容本来就在，不影响阅读。 */
  function setupReveal() {
    const items = document.querySelectorAll('.timeline-item');
    if (!items.length) return;

    // 尊重系统"减少动效"设置：偏好减少动效就完全不做动画
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !('IntersectionObserver' in window)) return;

    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
          io.unobserve(entry.target);   // 出现一次就够了，取消观察
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    items.forEach(function (el) {
      el.style.opacity = '0';
      el.style.transform = 'translateY(12px)';
      el.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
      io.observe(el);
    });
  }

  /* ---------- 启动 ---------- */
  /* 放在 DOMContentLoaded 里：保证脚本执行时 DOM 已经就绪。
     脚本本来就在 </body> 前，通常已经就绪，但显式等待更稳妥。 */
  document.addEventListener('DOMContentLoaded', function () {
    renderTimeline();
    setupCopyButton();
    setupReveal();   // 必须在 renderTimeline 之后，否则拿不到新生成的元素
  });
})();
