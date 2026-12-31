const dwell = 4000;
const duration = 600;

export function setupProjectRail() {
  const work = document.querySelector<HTMLElement>('#work')!;
  const rail = work.querySelector<HTMLElement>('.rail')!;
  const controls = work.querySelector<HTMLElement>('.rail-controls')!;
  const projects = Array.from(rail.querySelectorAll<HTMLAnchorElement>('.project'));
  const count = projects.length;
  if (count < 2) return;

  // Keep a full swipe buffer on each side, but only one set of links in the tab order.
  function buffer() {
    return projects.map(project => {
      const copy = project.cloneNode(true) as HTMLAnchorElement;
      copy.setAttribute('aria-hidden', 'true');
      copy.tabIndex = -1;
      return copy;
    });
  }
  rail.prepend(...buffer());
  rail.append(...buffer());

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Keep an explicit smooth-motion preference from the previous homepage.
  let optedIn = false;
  try { optedIn = localStorage.getItem('pc-rail-motion') === 'smooth'; } catch {}
  const reduceMotion = () => reduced.matches && !optedIn;
  let inView = false;
  let hovering = work.matches(':hover');
  let touching = false;
  let index = 0;
  let step = 0;
  let perView = 1;
  let timer = 0;
  let frame = 0;
  let slide: { from: number; target: number; elapsed: number; last: number; auto: boolean } | undefined;
  let drag: { id: number; x: number; left: number; page: number } | undefined;
  let dragged = false;

  const pitch = () => projects[1].getBoundingClientRect().left - projects[0].getBoundingClientRect().left;
  const nearest = () => Math.round(rail.scrollLeft / step);
  const paused = () => !inView || document.hidden || hovering || touching || drag ||
    work.matches(':focus-within') || reduceMotion() || count <= perView;

  function schedule() {
    clearTimeout(timer);
    if (slide) {
      if (slide.auto && paused()) {
        cancelAnimationFrame(frame);
        frame = 0;
        slide.last = 0;
      } else if (!frame) frame = requestAnimationFrame(tick);
    } else if (!paused()) {
      timer = window.setTimeout(() => go(nearest() + 1, true), dwell);
    }
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    slide = undefined;
    rail.classList.remove('sliding');
  }

  function settle(page: number) {
    index = (page + count) % count;
    // The equivalent frame in the middle has the same neighbors, even at the seam.
    const left = (count + index) * step;
    if (Math.abs(rail.scrollLeft - left) > 1) rail.scrollLeft = left;
    stop();
    schedule();
  }

  // Work in card widths so a zoom change preserves even a half-finished slide.
  function paintSlide() {
    if (!slide) return;
    const t = Math.min(slide.elapsed / duration, 1);
    const eased = t * t * (3 - 2 * t);
    rail.scrollLeft = (slide.from + (slide.target - slide.from) * eased) * step;
  }

  function tick(now: number) {
    frame = 0;
    if (!slide) return;
    if (slide.last) slide.elapsed += now - slide.last;
    slide.last = now;
    paintSlide();
    if (slide.elapsed < duration) frame = requestAnimationFrame(tick);
    else settle(slide.target);
  }

  function go(page: number, auto = false) {
    const target = Math.max(0, Math.min(count * 3 - perView, page));
    if (document.documentElement.dataset.scene !== 'b' || reduceMotion() ||
        Math.abs(target * step - rail.scrollLeft) < 2) return settle(target);
    rail.classList.add('sliding');
    slide = { from: rail.scrollLeft / step, target, elapsed: 0, last: 0, auto };
    schedule();
  }

  function move(delta: number) {
    // While paused between cards, finish or reverse that step instead of skipping one.
    if (slide?.auto) return go(delta > 0 ? slide.target : slide.target - 1);
    go((slide?.target ?? nearest()) + delta);
  }

  function measure() {
    step = pitch();
    perView = Number(getComputedStyle(rail).getPropertyValue('--per-view')) || 1;
    controls.hidden = count <= perView;
    if (slide) return paintSlide();
    const focused = projects.indexOf(document.activeElement as HTMLAnchorElement);
    if (focused >= 0 && (focused < index || focused >= index + perView)) index = focused;
    settle(count + index);
  }
  measure();
  new ResizeObserver(measure).observe(projects[0]);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    schedule();
  }).observe(rail);
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', () => {
    if (reduceMotion() && slide) settle(slide.target);
    else schedule();
  });
  work.addEventListener('pointerenter', event => {
    if (event.pointerType === 'touch') return;
    hovering = true;
    schedule();
  });
  work.addEventListener('pointerleave', event => {
    if (event.pointerType === 'touch') return;
    hovering = false;
    schedule();
  });
  work.addEventListener('focusin', schedule);
  work.addEventListener('focusout', () => queueMicrotask(schedule));
  controls.onmousedown = event => event.preventDefault();
  controls.querySelectorAll<HTMLButtonElement>('[data-delta]').forEach(button => {
    button.onclick = () => move(Number(button.dataset.delta));
  });

  rail.onkeydown = event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const focused = projects.indexOf(event.target as HTMLAnchorElement);
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    if (focused < 0 && event.key.startsWith('Arrow')) return move(delta);
    const target = event.key === 'Home' ? count : event.key === 'End' ? 2 * count - 1 :
      count + focused + delta;
    if (focused < 0) return go(target);
    const item = (target + count) % count;
    projects[item].focus({ preventScroll: true });
    if (slide || item < index || item >= index + perView) go(target);
  };

  // Leave vertical wheel events to the page; a circular carousel has no end stop.
  rail.addEventListener('wheel', event => {
    if (event.deltaX || event.shiftKey) stop();
  }, { passive: true });
  rail.addEventListener('touchstart', () => {
    touching = true;
    schedule();
  }, { passive: true });
  rail.addEventListener('touchmove', () => {
    if (slide) stop();
  }, { passive: true });
  function releaseTouch() {
    touching = false;
    schedule();
  }
  rail.addEventListener('touchend', releaseTouch);
  rail.addEventListener('touchcancel', releaseTouch);
  const onScrollSettle = () => {
    if (slide || drag) return;
    // A browser can re-snap after zoom before notifying ResizeObserver.
    if (Math.abs(pitch() - step) > .01) return measure();
    settle(nearest());
  };
  rail.onscrollend = onScrollSettle;
  if (!('onscrollend' in window)) {
    let settleTimer = 0;
    rail.addEventListener('scroll', () => {
      if (slide || drag) return;
      clearTimeout(settleTimer);
      settleTimer = window.setTimeout(onScrollSettle, 120);
    }, { passive: true });
  }
  rail.ondragstart = event => event.preventDefault();
  rail.onpointerdown = event => {
    dragged = false;
    if (event.pointerType === 'touch' || event.button !== 0 || !event.isPrimary) return;
    event.preventDefault();
    drag = { id: event.pointerId, x: event.clientX, left: rail.scrollLeft, page: nearest() };
    const link = (event.target as Element).closest('a');
    (link ?? rail).setPointerCapture(event.pointerId);
    schedule();
  };
  rail.onpointermove = event => {
    if (event.pointerId !== drag?.id) return;
    const distance = drag.x - event.clientX;
    if (!dragged) {
      if (Math.abs(distance) < 6) return;
      dragged = true;
      rail.classList.add('dragging');
      stop();
    }
    rail.scrollLeft = drag.left + distance;
  };
  rail.onlostpointercapture = event => {
    if (event.pointerId !== drag?.id) return;
    const { page, left } = drag;
    drag = undefined;
    if (!dragged) return schedule();
    const distance = rail.scrollLeft - left;
    const target = nearest();
    go(target === page && Math.abs(distance) > 40 ? page + Math.sign(distance) : target);
    rail.classList.remove('dragging');
  };
  rail.addEventListener('click', event => {
    if (dragged && event.detail) event.preventDefault();
  }, true);
}
