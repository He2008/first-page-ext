'use strict';

// 快捷链接配置，数组为空时不渲染容器
const LINKS = [
  { title: 'GitHub', url: 'https://github.com' },
  { title: 'Google', url: 'https://www.google.com' },
];

const clockEl = document.getElementById('clock');
const linksEl = document.getElementById('links');

function renderClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  clockEl.textContent = `${hh}:${mm}`;
  return now;
}

// 对齐整分节点调度，避免每秒轮询
let timer = null;

function scheduleNext() {
  clearTimeout(timer);
  const now = renderClock();
  timer = setTimeout(scheduleNext, 60000 - (now.getTime() % 60000));
}

// 休眠唤醒或切回标签页时立即校准
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) scheduleNext();
});

function renderLinks() {
  const frag = document.createDocumentFragment();
  for (const { title, url } of LINKS) {
    const a = document.createElement('a');
    a.href = url;
    a.textContent = title;
    frag.appendChild(a);
  }
  linksEl.appendChild(frag);
}

scheduleNext();
renderLinks();
