const stages = [
  {
    name: '模型架构',
    question: '从 Token 如何交换信息，到现代大模型如何组织这些计算。',
    chapters: [
      { slug: 'transformer-w1', title: '认识 Transformer', topic: 'Attention、位置编码与因果掩码', question: '一个 Token 如何读到其他位置的信息？' },
      { slug: 'week2-3', title: '走进现代 Transformer', topic: 'RoPE、RMSNorm、SwiGLU、Pre-LN 与 GQA', question: '当模型变深、上下文变长，哪些组件需要改造？' }
    ]
  },
  {
    name: '模型训练',
    question: '理解参数怎样更新，再看单卡放不下时如何分摊训练开销。',
    chapters: [
      { slug: 'week4-optimizer-and-adamw', title: '从 SGD、AdamW 到 Muon', topic: '动量、自适应步长、权重衰减与矩阵正交化', question: '梯度算出来以后，参数该往哪走、走多远？' },
      { slug: 'week4-5-final-math', title: '分布式训练与显存分片', topic: 'DDP、Ring All-Reduce、FSDP 与 Accelerate', question: '当训练状态超过单卡容量，多张 GPU 如何分工？' }
    ]
  },
  {
    name: '推理与部署',
    question: '从 GPU 访存与逐 Token 解码出发，理解推理引擎如何提高吞吐。',
    chapters: [
      { slug: 'llm-inference-deployment-notes', title: '大模型推理与部署', topic: 'Prefill、Decode、KV Cache、vLLM 与 SGLang', question: '训练好的模型怎样高效地响应并发请求？' }
    ]
  }
];

const chapters = stages.flatMap(stage => stage.chapters);
const chapterNumber = chapter => String(chapters.indexOf(chapter) + 1).padStart(2, '0');
const track = document.querySelector('#track-stages');

if (track) {
  track.innerHTML = stages.map(stage => `
    <section class="track-stage">
      <div class="track-stage-heading">
        <h3>${stage.name}</h3>
        <p>${stage.question}</p>
      </div>
      <ol class="track-list">
        ${stage.chapters.map(chapter => `
          <li><a href="notes/${chapter.slug}.html">
            <span class="track-number" aria-hidden="true">${chapterNumber(chapter)}</span>
            <div><strong>${chapter.title}</strong><p>${chapter.question}</p><small>${chapter.topic}</small></div>
            <span class="track-arrow" aria-hidden="true">→</span>
          </a></li>
        `).join('')}
      </ol>
    </section>
  `).join('');
}

const slug = document.body.dataset.chapter;
if (slug) {
  const index = chapters.findIndex(chapter => chapter.slug === slug);
  const previous = chapters[index - 1];
  const next = chapters[index + 1];
  const route = document.querySelector('#route-list');
  route.innerHTML = stages.map(stage => `
    <div class="reader-stage">
      <p>${stage.name}</p>
      ${stage.chapters.map(chapter => `
        <a href="${chapter.slug}.html"${chapter.slug === slug ? ' aria-current="page"' : ''}>
          <span class="track-number" aria-hidden="true">${chapterNumber(chapter)}</span><span>${chapter.title}</span>
        </a>
      `).join('')}
    </div>
  `).join('');

  const pager = document.querySelector('#chapter-links');
  const articleLink = (label, chapter) =>
    `<a href="${chapter.slug}.html"><small>${label}</small><strong>${chapter.title}</strong></a>`;
  pager.innerHTML = `
    ${previous ? articleLink('← 上一篇', previous) : '<a href="../index.html#notes">← 学习航线</a>'}
    ${next ? articleLink('下一篇 →', next) : '<a href="../index.html#notes">返回学习航线 ↗</a>'}
  `;

  const headings = [...document.querySelectorAll('.note-article [data-outline]')];
  const toc = document.querySelector('#outline-list');
  toc.innerHTML = headings.map(heading =>
    `<li><a href="#${heading.dataset.outline}"></a></li>`
  ).join('');
  const tocLinks = [...toc.querySelectorAll('a')];
  headings.forEach((heading, i) => { tocLinks[i].textContent = heading.textContent.trim(); });

  function highlightSection() {
    const sections = headings.map(heading => document.getElementById(heading.dataset.outline));
    const active = sections.findLastIndex(section => section.getBoundingClientRect().top <= 120);
    tocLinks.forEach((link, i) => {
      if (i === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  let scrollFrame;
  window.addEventListener('scroll', () => {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      highlightSection();
      scrollFrame = undefined;
    });
  }, { passive: true });
  highlightSection();

  const wide = matchMedia('(min-width: 1120px)');
  const panels = document.querySelectorAll('.reader-panel');
  function setPanelLayout() {
    panels.forEach(panel => { panel.open = wide.matches; });
  }
  setPanelLayout();
  const outlinePanel = document.querySelector('.reader-outline');
  function openOutlineFromHash() {
    if (location.hash === '#contents') outlinePanel.open = true;
  }
  openOutlineFromHash();
  window.addEventListener('hashchange', openOutlineFromHash);
  wide.addEventListener('change', setPanelLayout);
  outlinePanel.addEventListener('click', event => {
    if (!wide.matches && event.target.closest('a')) {
      outlinePanel.open = false;
    }
  });

  document.querySelectorAll('.note-table, .diagram-card, .code-block, pre').forEach(element => {
    element.tabIndex = 0;
  });
}
