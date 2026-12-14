/* PokerLab · Private Card Room — Design System showcase interactions.
   Zero dependencies; opens directly from file:// or any static server. */

(function () {
  'use strict';

  const THEME_KEY = 'poker-design-system-theme';

  const COLOR_GROUPS = [
    {
      title: 'Felt · 绒布绿呢',
      hint: '画布 · 页面底 / 面板 / 牌桌',
      tokens: [
        ['--felt-deep', '页面底 / 最深暗角'],
        ['--felt', '卡片、面板底'],
        ['--felt-raised', '悬停 / 次级表面'],
        ['--felt-light', '边框亮侧'],
        ['--felt-center', '牌桌中心最亮绿'],
      ],
    },
    {
      title: 'Walnut · 胡桃木',
      hint: '房间 · 侧栏 / 顶栏 / 木框',
      tokens: [
        ['--walnut', '侧栏、深色面板'],
        ['--walnut-raised', '面板抬升 / hover 底'],
        ['--walnut-border', '所有 1px 边框'],
        ['--walnut-light', '边框亮侧 / 刻印文字'],
      ],
    },
    {
      title: 'Ivory · 象牙',
      hint: '文字三阶与牌面',
      tokens: [
        ['--ivory', '主文字 / 牌面'],
        ['--ivory-dim', '次级文字 / 按钮默认'],
        ['--ivory-muted', '说明 / 占位 / 禁用'],
      ],
    },
    {
      title: 'Brass · 黄铜（唯一强调色）',
      hint: '主 CTA / 发线 / 焦点环 / 图标',
      tokens: [
        ['--brass', '主强调'],
        ['--brass-bright', '高亮 / active / glow'],
        ['--brass-deep', '按压 / 渐变停靠'],
        ['--brass-dark', '最深 / 暗纹'],
        ['--brass-text', '黄铜文字专用阶'],
      ],
    },
    {
      title: '语义 · 低饱和牌室化',
      hint: '反馈与状态，绝不做主 CTA',
      tokens: [
        ['--poker-success', '正确 / +EV / 已掌握'],
        ['--poker-danger', '错误 / -EV / 弃牌'],
        ['--poker-warning', '注意 / 计时紧迫'],
        ['--poker-info', '提示 / 中性说明'],
        ['--poker-frost', '冻结 / 保护态'],
        ['--clay-text', '陶土文字专用阶'],
        ['--sage-text', '鼠尾草文字专用阶'],
      ],
    },
    {
      title: '金属填充 · Metal fills',
      hint: '主 CTA 与选中态的实底 / 墨字',
      tokens: [
        ['--brass-fill', '蜜金实底'],
        ['--brass-fill-ink', '实底上的墨色文字'],
        ['--brass-fill-border', '实底 1px 描边'],
        ['--progress-track', '进度条轨道'],
      ],
    },
  ];

  const SUBNAV_PARENT = {
    buttons: 'components', inputs: 'components', surfaces: 'components',
    status: 'components', navigation: 'components', data: 'components',
    poker: 'components', overlays: 'components', content: 'components',
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function tokenValue(name) {
    const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return value || '—';
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  function renderSwatches() {
    const host = $('#swatch-groups');
    if (!host) return;
    host.innerHTML = COLOR_GROUPS.map((group) => `
      <div class="panel palette-group">
        <div class="between" style="margin-bottom:10px">
          <h3 class="panel-title" style="margin:0">
            <svg class="icon" aria-hidden="true"><use href="#i-palette"></use></svg>${escapeHtml(group.title)}
          </h3>
          <span class="muted" style="font-size:11px">${escapeHtml(group.hint)}</span>
        </div>
        <div class="swatch-grid">
          ${group.tokens.map(([token, role]) => `
            <button type="button" class="swatch" data-token="${token}" title="点击复制 ${token}">
              <span class="swatch-chip" style="background: var(${token})"></span>
              <span class="swatch-text">
                <span class="swatch-name">${token}</span>
                <span class="swatch-value" data-token-value="${token}"></span>
                <span class="swatch-role">${escapeHtml(role)}</span>
              </span>
            </button>`).join('')}
        </div>
      </div>`).join('');
    refreshSwatchValues();
  }

  function refreshSwatchValues() {
    $$('[data-token-value]').forEach((el) => {
      el.textContent = tokenValue(el.dataset.tokenValue);
    });
  }

  function renderPaperSwatches() {
    const host = $('#paper-swatches');
    if (!host) return;
    const tokens = [
      ['--paper', '纸条底'], ['--paper-raised', '抬升块'], ['--paper-edge', '边 / 分隔'],
      ['--paper-ink', '主文字'], ['--paper-ink-dim', '次级文字'], ['--paper-ink-muted', '说明'],
      ['--paper-brass', '纸上黄铜'], ['--paper-success', '成功'], ['--paper-danger', '危险'],
    ];
    host.innerHTML = tokens.map(([token, label]) =>
      `<span class="paper-swatch" title="${label}"><i style="background: var(${token})"></i>${token}</span>`,
    ).join('');
  }

  /* ---------------- Theme ---------------- */
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const btn = $('#theme-toggle');
    if (btn) {
      const isLight = theme === 'light';
      btn.setAttribute('aria-pressed', String(isLight));
      btn.setAttribute('aria-label', isLight ? '切换到深色主题' : '切换到浅色主题');
      const use = $('use', btn);
      if (use) use.setAttribute('href', isLight ? '#i-moon' : '#i-sun');
    }
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* ignore */ }
    refreshSwatchValues();
  }

  function initTheme() {
    let initial = 'dark';
    try {
      if (localStorage.getItem(THEME_KEY) === 'light') initial = 'light';
    } catch { /* ignore */ }
    applyTheme(initial);
    const btn = $('#theme-toggle');
    btn?.addEventListener('click', () => {
      applyTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
    });
  }

  /* ---------------- Toast ---------------- */
  function showToast(message) {
    let stack = $('.toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'toast-stack';
      stack.setAttribute('role', 'status');
      stack.setAttribute('aria-live', 'polite');
      document.body.appendChild(stack);
    }
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span class="toast-dot" aria-hidden="true"></span><span>${escapeHtml(message)}</span>`;
    stack.appendChild(toast);
    while (stack.children.length > 3) stack.firstElementChild.remove();
    setTimeout(() => {
      toast.classList.add('leaving');
      setTimeout(() => toast.remove(), 200);
    }, 2200);
  }

  /* ---------------- Copy token ---------------- */
  async function copyText(text) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch { /* fall through to legacy path */ }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }

  /* ---------------- Dialog ---------------- */
  function initDialog() {
    const dialog = $('#slip-dialog');
    if (!dialog) return;
    $$('[data-open-dialog]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (typeof dialog.showModal === 'function') dialog.showModal();
        else dialog.setAttribute('open', '');
      });
    });
    $$('[data-close-dialog]', dialog).forEach((btn) => {
      btn.addEventListener('click', () => dialog.close());
    });
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside = event.clientX >= rect.left && event.clientX <= rect.right
        && event.clientY >= rect.top && event.clientY <= rect.bottom;
      if (!inside) dialog.close();
    });
  }

  /* ---------------- Scroll spy ---------------- */
  function initScrollSpy() {
    const ids = ['overview', 'colors', 'typography', 'layout', 'elevation', 'components',
      'buttons', 'inputs', 'surfaces', 'status', 'navigation', 'data', 'poker', 'overlays', 'content', 'rules'];
    const sections = ids.map((id) => document.getElementById(id)).filter(Boolean);
    if (!sections.length) return;

    const setActive = (id) => {
      const subnavTarget = SUBNAV_PARENT[id] || id;
      $$('.side-link').forEach((a) => {
        const active = a.getAttribute('href') === `#${id}`;
        a.classList.toggle('active', active);
        if (active) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
      $$('.subnav a').forEach((a) => {
        const active = a.getAttribute('href') === `#${subnavTarget}`;
        a.classList.toggle('active', active);
        if (active) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    };

    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) setActive(visible[0].target.id);
    }, { rootMargin: '-88px 0px -62% 0px', threshold: 0 });

    sections.forEach((section) => observer.observe(section));
  }

  /* ---------------- Global click actions ---------------- */
  function initActions() {
    document.addEventListener('click', async (event) => {
      const swatch = event.target.closest('.swatch[data-token]');
      if (swatch) {
        const token = swatch.dataset.token;
        const ok = await copyText(`${token}: ${tokenValue(token)}`);
        showToast(ok ? `已复制 ${token}` : `复制失败：${token}`);
        return;
      }
      const toggle = event.target.closest('[data-toggle-group] .pill');
      if (toggle) {
        $$('.pill', toggle.parentElement).forEach((btn) =>
          btn.classList.toggle('active', btn === toggle));
        return;
      }
      const toastBtn = event.target.closest('[data-toast]');
      if (toastBtn) {
        showToast(toastBtn.dataset.toast);
        return;
      }
      const copyBtn = event.target.closest('[data-copy]');
      if (copyBtn) {
        const ok = await copyText(copyBtn.dataset.copy);
        showToast(ok ? `已复制：${copyBtn.dataset.copy}` : '复制失败');
      }
    });
  }

  initTheme();
  renderSwatches();
  renderPaperSwatches();
  initDialog();
  initScrollSpy();
  initActions();
})();
