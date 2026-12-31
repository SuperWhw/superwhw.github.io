'use strict';

const byId = id => document.getElementById(id);
const isChinese = () => root.lang === 'zh-CN';
const localize = (english, chinese) => isChinese() ? chinese : english;
const save = (key, value) => {
  try { localStorage.setItem(`hw-${key}`, value); } catch { /* Private browsing can disable storage. */ }
};

const bayClock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit', timeZoneName: 'short'
});
const bayClock24 = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles', hourCycle: 'h23', hour: '2-digit', minute: '2-digit', timeZoneName: 'short'
});

function updateClock() {
  const now = new Date();
  byId('bay-time').dateTime = now.toISOString();
  byId('bay-time').textContent = localize(bayClock, bayClock24).format(now);
  byId('year').textContent = now.getFullYear();
}

function updateThemeLabels() {
  const night = root.dataset.theme === 'dark';
  const action = night ? localize('Switch to light mode', '切换到浅色模式') : localize('Switch to dark mode', '切换到深色模式');
  for (const button of [byId('theme'), byId('sky-theme')]) {
    button.setAttribute('aria-label', action);
    button.title = action;
  }
  document.querySelector('meta[name="theme-color"]').content = night ? '#191a1c' : '#fcfbf8';
}

function toggleTheme() {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  save('theme', root.dataset.theme);
  updateThemeLabels();
}

byId('theme').addEventListener('click', toggleTheme);
byId('sky-theme').addEventListener('click', toggleTheme);
systemDark.addEventListener('change', event => {
  if (!saved('theme')) {
    root.dataset.theme = event.matches ? 'dark' : 'light';
    updateThemeLabels();
  }
});

const englishTitle = document.title;
const description = document.querySelector('meta[name="description"]');
const englishDescription = description.content;
const languageButtons = document.querySelectorAll('#language button');

function updateLanguage() {
  document.title = localize(englishTitle, 'Hanwei Wang — Google 软件工程师');
  description.content = localize(englishDescription, 'Hanwei Wang，现居旧金山湾区，任职于 Google Geo 团队。工作与科研经历、教育背景及联系方式。');
  byId('language').setAttribute('aria-label', localize('Language switch', '语言切换'));
  languageButtons.forEach(button => {
    button.setAttribute('aria-pressed', String(button.lang === root.lang));
  });
  byId('nav').setAttribute('aria-label', localize('Main navigation', '主导航'));
  byId('menu').setAttribute('aria-label', localize('Menu', '菜单'));

  const email = localize('wanghanwei19@gmail.com', 'wanghanwei7@163.com');
  byId('email').textContent = email;
  byId('email').href = `mailto:${email}`;
  byId('get-in-touch').href = `mailto:${email}`;
  byId('copy').setAttribute('aria-label', localize('Copy email address', '复制邮箱地址'));
  byId('copy-status').textContent = '';
  updateThemeLabels();
  updateClock();
}

languageButtons.forEach(button => {
  button.addEventListener('click', () => {
    root.lang = button.lang;
    save('language', root.lang);
    updateLanguage();
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      const url = new URL(location.href);
      if (isChinese()) url.searchParams.set('lang', 'zh');
      else url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
  });
});

updateLanguage();
setInterval(updateClock, 10000);

// Use real section links for deep linking and native back/forward navigation.
const nav = byId('nav');
const menu = byId('menu');
const header = byId('header');
const links = [...nav.querySelectorAll('a')];
const sections = links.map(link => byId(link.hash.slice(1)));

function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}

menu.addEventListener('click', event => {
  const open = !nav.classList.contains('open');
  setMenu(open);
  if (open && event.detail === 0) links[0].focus();
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
header.addEventListener('focusout', event => {
  if (!header.contains(event.relatedTarget)) setMenu(false);
});
matchMedia('(max-width: 760px)').addEventListener('change', () => setMenu(false));

function updateNavigation() {
  const edge = header.offsetHeight + 42;
  const atEnd = window.scrollY + innerHeight >= root.scrollHeight - 3;
  let current = sections.findLastIndex(section => section.getBoundingClientRect().top <= edge);
  // The final sections can share a viewport, especially on tall screens.
  if (atEnd) current = location.hash === '#education' ? 2 : 3;
  header.classList.toggle('scrolled', scrollY > 5);
  links.forEach((link, index) => {
    if (index === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

window.addEventListener('scroll', updateNavigation, { passive: true });
window.addEventListener('hashchange', updateNavigation);
new ResizeObserver(updateNavigation).observe(document.body);
updateNavigation();

// Each disclosure group owns its controls, so school and job states stay independent.
document.querySelectorAll('.disclosure-toggle').forEach(button => {
  const group = byId(button.getAttribute('aria-controls'));
  const rows = [...group.querySelectorAll('details')];
  function syncExpand() {
    const expanded = rows.every(row => row.open);
    button.setAttribute('aria-expanded', String(expanded));
    button.querySelector('path').setAttribute('d', expanded ? 'm7 3 5 5 5-5M7 21l5-5 5 5' : 'm7 8 5-5 5 5M7 16l5 5 5-5');
  }
  rows.forEach(row => row.addEventListener('toggle', syncExpand));
  button.addEventListener('click', () => {
    const expand = rows.some(row => !row.open);
    rows.forEach(row => { row.open = expand; });
    syncExpand();
  });
  syncExpand();
});

const tabs = [...document.querySelectorAll('[role="tab"]')];
function showPanel(active) {
  byId('expand-schools').hidden = active.id !== 'schools-tab';
  tabs.forEach(tab => {
    const selected = tab === active;
    tab.tabIndex = selected ? 0 : -1;
    tab.setAttribute('aria-selected', String(selected));
    byId(tab.getAttribute('aria-controls')).hidden = !selected;
  });
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => showPanel(tab));
  tab.addEventListener('keydown', event => {
    const target = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    showPanel(tabs[target]);
    tabs[target].focus();
  });
});

let feedbackTimer;
byId('copy').addEventListener('click', async () => {
  const address = byId('email');
  const status = byId('copy-status');
  try {
    await navigator.clipboard.writeText(address.textContent);
    status.textContent = localize('Copied!', '已复制');
  } catch {
    // Some embedded browsers deny clipboard access. Leave the address ready to copy.
    const selection = window.getSelection();
    selection.selectAllChildren(address);
    status.textContent = localize('Selected — copy manually', '已选中，请手动复制');
  }
  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => { status.textContent = ''; }, 2200);
});
