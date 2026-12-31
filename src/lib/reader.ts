const zoom = document.querySelector<HTMLDialogElement>('#zoom')!;
const zoomImg = zoom.querySelector('img')!;
const zoomCaption = zoom.querySelector('p')!;
zoom.onclick = event => {
  if ((event.target as Element).closest('p')) return;
  zoom.close();
};
zoom.addEventListener('close', () => {
  zoomImg.removeAttribute('src');
  zoomCaption.textContent = '';
});
for (const image of document.querySelectorAll<HTMLImageElement>(
  '.prose img:not(.image-viewer img, .cbct-viewer img, .comparison-pair img, a img)'
)) {
  const cell = image.closest('td');
  const caption = cell
    ? [
        cell.parentElement?.firstElementChild?.textContent,
        cell.closest('table')?.tHead?.rows[0]?.cells[cell.cellIndex]?.textContent,
      ]
        .map(s => s?.trim())
        .filter(Boolean)
        .join(' · ') || image.alt
    : image.alt;
  const link = document.createElement('a');
  link.href = image.src;
  link.className = 'expand';
  link.setAttribute('aria-label', caption ? '放大查看：' + caption : '放大查看图片');
  link.onclick = event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    zoomImg.src = image.src;
    zoomImg.alt = caption;
    zoomCaption.textContent = caption;
    zoom.showModal();
  };
  image.replaceWith(link);
  link.append(image);
}

for (const table of document.querySelectorAll('.prose table')) {
  if (table.parentElement?.classList.contains('table-wrap')) continue;
  const wrap = document.createElement('div');
  wrap.className = 'table-wrap';
  table.replaceWith(wrap);
  wrap.append(table);
}

for (const pre of document.querySelectorAll('.prose pre')) {
  const block = document.createElement('div');
  const copy = document.createElement('button');
  let resetTimer = 0;
  block.className = 'code';
  copy.type = 'button';
  copy.textContent = '复制';
  copy.setAttribute('aria-label', '复制代码');
  copy.dataset.pagefindIgnore = '';
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(pre.textContent ?? '');
      copy.textContent = '已复制';
    } catch {
      copy.textContent = '复制失败';
    }
    clearTimeout(resetTimer);
    resetTimer = window.setTimeout(() => { copy.textContent = '复制'; }, 1600);
  };
  pre.replaceWith(block);
  block.append(pre, copy);
}

const contents = document.querySelector<HTMLDetailsElement>('.reader aside details');
if (contents) {
  const desktop = matchMedia('(width > 960px)');
  const links = Array.from(contents.querySelectorAll('a'));
  const headings = links.map(link => document.getElementById(decodeURIComponent(link.hash.slice(1))));
  const chapters = contents.querySelector<HTMLElement>('.chapters')!;
  let current: HTMLAnchorElement | undefined;
  let raf = 0;
  function update() {
    raf = 0;
    const last = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    const index = last ? links.length - 1 : headings.findLastIndex(h => h && h.getBoundingClientRect().top <= 90);
    const active = links[index];
    if (current !== active) {
      current?.removeAttribute('aria-current');
      current = active;
      current?.setAttribute('aria-current', 'location');
    }
    if (current && desktop.matches && contents?.open) {
      const top = current.getBoundingClientRect().top - chapters.getBoundingClientRect().top;
      if (top < 0 || top + current.offsetHeight > chapters.clientHeight) {
        chapters.scrollTop += top - chapters.clientHeight / 3;
      }
    }
  }
  const scheduleUpdate = () => {
    if (!raf) raf = requestAnimationFrame(update);
  };
  contents.open = desktop.matches;
  desktop.onchange = () => contents.open = desktop.matches;
  contents.addEventListener('click', event => {
    if (!desktop.matches && (event.target as Element).closest('a')) contents.open = false;
  });
  document.addEventListener('click', event => {
    if (!desktop.matches && !contents.contains(event.target as Node)) contents.open = false;
  });
  contents.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    contents.open = false;
    contents.querySelector('summary')!.focus();
  });
  const observer = new IntersectionObserver(scheduleUpdate, { rootMargin: '-90px 0px 0px' });
  for (const heading of headings) if (heading) observer.observe(heading);
  new ResizeObserver(scheduleUpdate).observe(chapters);
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate, { passive: true });
  window.addEventListener('scrollend', scheduleUpdate);
  update();
}
