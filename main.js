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
// The focus rectangles use [left, top, width, height] in each original PNG.
const diagrams = {
  mossac: {
    alt: {
      en: 'Risk-aware eVTOL path planning framework: prior maps, real-time observations and proprioception feed the MOSSAC policy. In the urban simulator, the next state is assessed for potential, static and dynamic risk.',
      'zh-CN': '风险感知的 eVTOL 路径规划框架：先验地图、实时观测和本体感知输入 MOSSAC 策略，在城市仿真环境中评估潜在风险、静态风险与动态风险。'
    },
    steps: [
      ['Prior map', '先验地图', [29, 69, 598, 263]],
      ['Real-time observations', '实时观测', [29, 340, 598, 263]],
      ['Proprioception', '本体感知', [29, 612, 598, 259]],
      ['Multimodal perception', '多模态感知', [29, 24, 599, 849]],
      ['Policy learning & planning (MOSSAC)', '策略学习与规划（MOSSAC 算法）', [648, 70, 564, 390]],
      ['Urban simulation', '城市环境仿真', [648, 463, 564, 409]],
      ['Multidimensional risk assessment', '多维风险评估', [1226, 24, 606, 849]],
      ['Potential risk', '潜在风险', [1230, 71, 598, 279]],
      ['Static risk', '静态风险', [1230, 329, 598, 285]],
      ['Dynamic risk', '动态风险', [1194, 593, 634, 279]],
      ['Risk feedback to the planner', '风险奖励反馈至规划器', [648, 70, 564, 390]]
    ]
  },
  fusionDqn: {
    alt: {
      en: 'Multimodal marine information fusion path planning framework: electronic charts, wind and currents feed the integrated simulator. Fusion DQN learns from the simulator and state space, and uses prioritized experience replay.',
      'zh-CN': '多模态海洋信息融合路径规划框架：电子海图、风场与海流输入综合仿真环境，Fusion DQN 基于仿真环境与状态空间学习并使用优先经验回放。'
    },
    steps: [
      ['Electronic nautical chart', '电子海图', [48, 109, 1124, 357]],
      ['Wind and current fields', '风场与海流场', [48, 479, 1125, 407]],
      ['Simulation, actions and states', '仿真、动作与状态', [1226, 202, 929, 175]],
      ['Multimodal learning (Fusion DQN)', '多模态信息学习（Fusion DQN）', [1224, 373, 930, 95]],
      ['Double DQN and Q values', 'Double DQN 与 Q 值', [1236, 458, 573, 385]],
      ['Prioritized experience replay', '优先经验回放', [1799, 463, 332, 377]]
    ]
  }
};
const walkthroughs = new Map(Array.from(document.querySelectorAll('[data-diagram]'), figure => [
  figure.querySelector('button'), createWalkthrough(figure)
]));
let opener;

function createWalkthrough(figure) {
  const frame = figure.querySelector('.method-frame');
  const focus = figure.querySelector('.method-focus');
  const image = frame.querySelector('img');
  const labels = figure.querySelectorAll('.method-caption span');
  const overview = Array.from(labels, label => label.textContent);
  const {steps} = diagrams[figure.dataset.diagram];
  const imageWidth = Number(image.getAttribute('width'));
  const imageHeight = Number(image.getAttribute('height'));
  image.addEventListener('load', syncPlayback, {once: true});
  let timer;
  let nextStep = 0;

  function show(step) {
    frame.classList.toggle('is-focused', Boolean(step));
    labels.forEach((label, index) => { label.textContent = step ? step[index] : overview[index]; });
    if (!step) {
      frame.removeAttribute('style');
      return;
    }

    const [left, top, width, height] = step[2];
    const {clientWidth, clientHeight} = frame.parentElement;
    const zoom = Math.min(3.4, 0.94 * imageWidth / Math.max(width, height * clientWidth / clientHeight));
    const percent = value => `${value * 100}%`;
    frame.style.setProperty('--pan-x', percent((0.5 - (left + width / 2) / imageWidth) * zoom));
    frame.style.setProperty('--pan-y', percent((0.5 - (top + height / 2) / imageHeight) * zoom));
    frame.style.setProperty('--zoom', zoom);
    focus.style.inset = [top / imageHeight, 1 - (left + width) / imageWidth,
      1 - (top + height) / imageHeight, left / imageWidth].map(percent).join(' ');
  }

  function advance() {
    if (nextStep === steps.length) {
      show(null);
      nextStep = 0;
      timer = setTimeout(advance, 1800);
      return;
    }
    const step = steps[nextStep++];
    show(step);
    timer = setTimeout(advance, step ? 1900 : 850);
  }

  return playing => {
    playing = playing && image.naturalWidth > 0;
    if (playing === (timer !== undefined)) return;
    figure.classList.toggle('is-guided', playing);
    if (playing) {
      timer = setTimeout(advance, 1100);
    } else {
      clearTimeout(timer);
      timer = undefined;
      nextStep = 0;
      show(null);
    }
  };
}

function syncPlayback() {
  const canPlay = !document.hidden && !dialog.open && !motion.matches;
  for (const video of previews) {
    if (canPlay && visible.has(video)) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }
  for (const [button, setPlaying] of walkthroughs) {
    setPlaying(canPlay && visible.has(button));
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
  walkthroughs.forEach((_, button) => observer.observe(button));
} else {
  previews.forEach(video => visible.add(video));
  syncPlayback();
}
motion.addEventListener('change', syncPlayback);
document.addEventListener('visibilitychange', syncPlayback);

document.querySelectorAll('.paper-media button, .result-card button').forEach(button => {
  button.addEventListener('click', () => {
    opener = button;
    const figure = button.closest('figure');
    const media = button.querySelector('video, img').cloneNode(true);
    const diagram = figure.dataset.diagram ? diagrams[figure.dataset.diagram] : null;
    const resultCaption = root.lang === 'zh-CN' ? button.dataset.captionZh : button.dataset.captionEn;
    const fallbackCaption = figure.querySelector(`figcaption span[lang="${root.lang}"]`)?.textContent.trim();
    if (media instanceof HTMLVideoElement) {
      caption.textContent = button.closest('.paper').querySelector('h4').innerText;
      media.controls = true;
      media.muted = true;
      media.loop = false;
    } else {
      media.loading = 'eager';
      if (diagram) {
        caption.textContent = button.closest('.paper').querySelector('h4').innerText;
        media.alt = diagram.alt[root.lang];
      } else {
        caption.textContent = resultCaption || fallbackCaption || button.closest('.paper').querySelector('h4').innerText;
        media.alt = caption.textContent;
      }
    }
    const minWidth = Number(button.dataset.minWidth);
    view.classList.toggle('is-wide', minWidth > 0);
    if (minWidth > 0) view.style.setProperty('--min-view-width', `${minWidth}px`);
    else view.style.removeProperty('--min-view-width');
    view.scrollLeft = 0;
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
  view.classList.remove('is-wide');
  view.style.removeProperty('--min-view-width');
  view.replaceChildren();
  opener?.focus({preventScroll: true});
  syncPlayback();
});
