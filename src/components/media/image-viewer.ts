function enableFullscreen(viewer: HTMLElement) {
  const button = viewer.querySelector<HTMLButtonElement>('.iv-expand')!;
  let dialog: HTMLDialogElement | undefined;
  function update() {
    const expanded = !!dialog?.open;
    button.title = expanded ? '退出全屏' : '全屏查看';
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-pressed', String(expanded));
    viewer.toggleAttribute('data-expanded', expanded);
  }
  button.setAttribute('aria-pressed', 'false');
  button.onclick = () => {
    if (dialog?.open) return dialog.close();
    dialog = document.createElement('dialog');
    dialog.className = 'image-viewer iv-dialog';
    dialog.setAttribute('aria-label', viewer.getAttribute('aria-label') || '全屏查看');
    viewer.before(dialog);
    dialog.append(viewer);
    dialog.onclose = () => {
      dialog!.replaceWith(viewer);
      dialog = undefined;
      update();
      button.focus({ preventScroll: true });
    };
    dialog.showModal();
    update();
  };
}

function enableSelection(viewer: HTMLElement, stage: HTMLElement) {
  const frames = Array.from(stage.querySelectorAll<HTMLElement>(viewer.dataset.mode === 'series' ? '.iv-series' : 'img'));
  const tabs = Array.from(viewer.querySelectorAll<HTMLButtonElement>('[data-index]'));
  const output = viewer.querySelector('output');
  const count = tabs.length || frames.length;
  if (!count) return;
  let index = 0;
  function select(next: number) {
    if (next !== index && frames[index]?.hasAttribute('data-reset-zoom')) {
      viewer.querySelector<HTMLButtonElement>('[data-zoom="1"]')?.click();
    }
    index = (next + count) % count;
    const diff = index === frames.length;
    stage.toggleAttribute('data-difference', diff);
    frames.forEach((frame, i) => {
      const visible = diff ? i >= frames.length - 2 : i === index;
      frame.setAttribute('aria-hidden', String(!visible));
    });
    tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === index)));
    if (output) output.value = `${index + 1} / ${count}　${frames[index].dataset.name}`;
  }
  tabs.forEach((button, i) => button.onclick = () => select(i));
  viewer.querySelectorAll<HTMLButtonElement>('[data-step]').forEach(button => {
    button.disabled = count <= 1;
    button.onclick = () => select(index + Number(button.dataset.step));
  });
  viewer.addEventListener('keydown', event => {
    if (event.defaultPrevented || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    const target = event.target as HTMLElement | null;
    const allowed = target === stage || (target instanceof HTMLButtonElement && tabs.includes(target)) || !!target?.closest('.iv-pager');
    if (!allowed) return;
    event.preventDefault();
    select(index + (event.key === 'ArrowLeft' ? -1 : 1));
    if (target instanceof HTMLButtonElement && tabs.includes(target)) tabs[index].focus();
  });
  const initial = Number(viewer.dataset.initial);
  select(Number.isInteger(initial) && initial >= 0 && initial < count ? initial : 0);
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

function enableZoom(viewer: HTMLElement, stage: HTMLElement, sync: boolean) {
  const buttons = viewer.querySelectorAll<HTMLButtonElement>('[data-zoom]');
  const details = Array.from(viewer.querySelectorAll<HTMLButtonElement>('[data-detail]'));
  let zoom = 1;
  let x = 0.5, y = 0.5;
  function clearDetailPressed() {
    for (const btn of details) btn.setAttribute('aria-pressed', 'false');
  }
  function move(u: number, v: number) {
    x = clamp(u);
    y = clamp(v);
    stage.style.setProperty('--iv-x', x * 100 + '%');
    stage.style.setProperty('--iv-y', y * 100 + '%');
  }
  function scale(factor: number) {
    // x and y are fractions of the available travel, not of the whole image.
    const ratio = factor === 1 ? 0 : (1 - 1 / zoom) / (1 - 1 / factor);
    move(0.5 + (x - 0.5) * ratio, 0.5 + (y - 0.5) * ratio);
    zoom = factor;
    stage.style.setProperty('--iv-scale', String(zoom));
    stage.toggleAttribute('data-zoomed', zoom > 1);
    buttons.forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.zoom) === zoom)));
  }
  buttons.forEach(button => {
    button.onclick = () => scale(Number(button.dataset.zoom));
    if (button.getAttribute('aria-pressed') === 'true') scale(Number(button.dataset.zoom));
  });
  details.forEach(button => {
    button.setAttribute('aria-pressed', 'false');
    button.onclick = () => {
      // Map a point in the source image to the center of the shared viewport.
      const [u, v, factor] = button.dataset.detail!.split(',').map(Number);
      scale(factor);
      move((u * zoom - 0.5) / (zoom - 1), (v * zoom - 0.5) / (zoom - 1));
      details.forEach(d => d.setAttribute('aria-pressed', String(d === button)));
    };
  });
  if (sync) details[0]?.click();
  stage.tabIndex = 0;
  stage.setAttribute('role', 'group');
  stage.setAttribute('aria-label', '放大后用方向键移动观察区域，Home 键居中');
  stage.addEventListener('keydown', event => {
    if (zoom === 1) return;
    switch (event.key) {
      case 'ArrowUp': move(x, y - 0.05); break;
      case 'ArrowDown': move(x, y + 0.05); break;
      case 'ArrowLeft': move(x - 0.05, y); break;
      case 'ArrowRight': move(x + 0.05, y); break;
      case 'Home': move(0.5, 0.5); break;
      default: return;
    }
    clearDetailPressed();
    event.preventDefault();
  });
  const panels = stage.querySelectorAll<HTMLElement>('.iv-overview, .iv-detail, .iv-window');
  const surfaces = panels.length ? panels : [stage];
  surfaces.forEach(surface => {
    const directMap = sync && surface.classList.contains('iv-overview');
    surface.onpointerdown = event => {
      if (zoom === 1 || !event.isPrimary || event.button !== 0) return;
      const { width, height, left, top } = surface.getBoundingClientRect();
      if (!width || !height) return;
      const startX = x, startY = y;
      const drag = (e: PointerEvent) => {
        if (e.pointerId !== event.pointerId) return;
        clearDetailPressed();
        if (directMap) {
          move(((e.clientX - left) / width * zoom - 0.5) / (zoom - 1),
               ((e.clientY - top) / height * zoom - 0.5) / (zoom - 1));
        } else {
          move(startX - (e.clientX - event.clientX) / width / (zoom - 1),
               startY - (e.clientY - event.clientY) / height / (zoom - 1));
        }
      };
      surface.setPointerCapture(event.pointerId);
      surface.onpointermove = drag;
      surface.onlostpointercapture = () => surface.onpointermove = null;
      drag(event);
    };
  });
}

class ImageInspector extends HTMLElement {
  connectedCallback() {
    if (this.hasAttribute('data-ready')) return;
    const stage = this.querySelector<HTMLElement>('.iv-stage')!;
    const mode = this.dataset.mode;
    if (mode === 'model' || mode === 'gallery' || mode === 'series') enableSelection(this, stage);
    if (mode === 'model' || mode === 'sync' || mode === 'series') enableZoom(this, stage, mode === 'sync');
    const range = this.querySelector<HTMLInputElement>('input');
    if (range) {
      const output = this.querySelector('output');
      const render = () => {
        const value = range.value + '%';
        stage.style.setProperty('--iv-value', value);
        range.setAttribute('aria-valuetext', value);
        if (output) output.value = value;
      };
      range.oninput = render;
      render();
      if (mode === 'compare') {
        const setFromClientX = (clientX: number) => {
          const { left, width } = stage.getBoundingClientRect();
          if (!width) return;
          const pct = Math.min(100, Math.max(0, ((clientX - left) / width) * 100));
          range.value = (Math.round(pct * 5) / 5).toFixed(1).replace(/\.0$/, '');
          render();
        };
        range.addEventListener('pointerdown', event => {
          if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
          range.setPointerCapture(event.pointerId);
          setFromClientX(event.clientX);
        });
        range.addEventListener('pointermove', event => {
          if (!range.hasPointerCapture(event.pointerId)) return;
          setFromClientX(event.clientX);
        });
      }
    }
    enableFullscreen(this);
    this.setAttribute('data-ready', '');
  }
}

if (!customElements.get('image-inspector')) customElements.define('image-inspector', ImageInspector);
