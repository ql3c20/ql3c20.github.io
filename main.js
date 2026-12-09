const root = document.documentElement;
const language = document.querySelector('#language');
const theme = document.querySelector('#theme');
const messages = {
  en: {language:'中文', dark:'Switch to dark mode', light:'Switch to light mode', copied:'BibTeX copied', failed:'Select the citation and copy it manually.'},
  'zh-CN': {language:'EN', dark:'切换至深色模式', light:'切换至浅色模式', copied:'已复制 BibTeX', failed:'请选择引文并手动复制。'}
};
function save(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Preferences still apply in this tab. */ }
}
function refreshControls() {
  const words = messages[root.lang];
  const chinese = root.lang === 'zh-CN';
  document.title = chinese ? '林泉葆 | 具身智能与机器人' : 'Quanbao Lin 林泉葆 | Embodied AI & Robotics';
  language.textContent = words.language;
  language.lang = root.lang === 'en' ? 'zh-CN' : 'en';
  const dark = root.dataset.theme === 'dark';
  document.querySelector('meta[name="theme-color"]').content = dark ? '#0d1014' : '#faf9f6';
  theme.textContent = dark ? '☀' : '☾';
  theme.setAttribute('aria-label', dark ? words.light : words.dark);
  theme.title = theme.getAttribute('aria-label');
}
refreshControls();
language.addEventListener('click', () => {
  root.lang = root.lang === 'en' ? 'zh-CN' : 'en';
  save('ql-language', root.lang);
  refreshControls();
});
theme.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  save('ql-theme', root.dataset.theme);
  refreshControls();
});
let toastTimer;
document.querySelectorAll('.copy').forEach(button => {
  button.addEventListener('click', async () => {
    const citation = button.nextElementSibling;
    let copied = false;
    const range = document.createRange();
    range.selectNodeContents(citation);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    try { copied = document.execCommand('copy'); } catch { /* Try the async API below. */ }
    if (!copied) {
      try {
        await navigator.clipboard.writeText(citation.textContent);
        copied = true;
      } catch { /* Keep the citation selected for manual copying. */ }
    }
    if (copied) selection.removeAllRanges();
    const toast = document.querySelector('#toast');
    toast.textContent = messages[root.lang][copied ? 'copied' : 'failed'];
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.textContent = ''; }, 2400);
  });
});
const dialog = document.querySelector('#lightbox');
const view = document.querySelector('#media-view');
const caption = document.querySelector('#media-caption');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const visible = new Set();
const previews = document.querySelectorAll('.paper-media video');
let opener;

function syncPlayback() {
  for (const video of previews) {
    if (visible.has(video) && !document.hidden && !dialog.open && !motion.matches) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }
}

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting && entry.intersectionRatio >= 0.25) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    syncPlayback();
  }, {threshold: 0.25});
  previews.forEach(video => observer.observe(video));
} else {
  previews.forEach(video => visible.add(video));
  syncPlayback();
}
motion.addEventListener('change', syncPlayback);
document.addEventListener('visibilitychange', syncPlayback);

document.querySelectorAll('.paper-media button').forEach(button => {
  button.addEventListener('click', () => {
    opener = button;
    const media = button.querySelector('video, img').cloneNode(true);
    caption.textContent = button.closest('.paper').querySelector('h4').innerText;
    if (media instanceof HTMLVideoElement) {
      media.controls = true;
      media.muted = true;
      media.loop = false;
    }
    view.replaceChildren(media);
    dialog.showModal();
    syncPlayback();
    if (media instanceof HTMLVideoElement && !motion.matches) media.play().catch(() => {});
  });
});
document.querySelector('#close-lightbox').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) dialog.close();
});
dialog.addEventListener('close', () => {
  view.querySelector('video')?.pause();
  view.replaceChildren();
  opener?.focus({preventScroll: true});
  syncPlayback();
});
