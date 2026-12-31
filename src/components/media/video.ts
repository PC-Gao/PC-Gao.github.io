export interface VideoOptions {
  caption?: string;
  aspectRatio?: string;
  preload?: 'none' | 'metadata' | 'auto';
  autoplay?: boolean;
  muted?: boolean;
  loop?: boolean;
}

function clock(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}

function toggle(button: HTMLButtonElement, active: boolean, label: string) {
  button.toggleAttribute('data-active', active);
  button.setAttribute('aria-label', label);
  button.title = label;
}

class ProjectVideo extends HTMLElement {
  private observer?: IntersectionObserver;
  private frame = 0;

  connectedCallback() {
    const videos = Array.from(this.querySelectorAll('video'));
    const [primary, secondary] = videos;
    const play = this.querySelector<HTMLButtonElement>('.play')!;
    const cover = this.querySelector<HTMLButtonElement>('.cover');
    const mute = this.querySelector<HTMLButtonElement>('.mute')!;
    const speed = this.querySelector('select')!;
    const expand = this.querySelector<HTMLButtonElement>('.expand')!;
    const timeline = this.querySelector<HTMLInputElement>('.timeline')!;
    const time = this.querySelector<HTMLElement>('.time')!;
    const notice = this.querySelector<HTMLElement>('.notice')!;
    const split = this.querySelector<HTMLInputElement>('.split input');
    const autoSize = !this.style.getPropertyValue('--ratio');
    let manual = false;
    let playing = false;
    let buffering = false;
    let session = 0;

    const refresh = () => {
      const duration = Math.min(...videos.map(v => v.duration));
      if (autoSize && primary.videoWidth) {
        this.style.setProperty('--ratio', primary.videoWidth + ' / ' + primary.videoHeight);
      }
      if (!Number.isFinite(duration)) return;
      timeline.disabled = false;
      timeline.max = String(duration);
      timeline.valueAsNumber = primary.currentTime;
      time.textContent = clock(primary.currentTime) + ' / ' + clock(duration);
      timeline.setAttribute('aria-valuetext', time.textContent);
    };

    const seek = (seconds: number) => {
      for (const video of videos) video.currentTime = seconds;
      refresh();
    };

    // Keep the primary audio clock stable. Nudge the muted track rather than
    // forcing another keyframe decode for every small timing difference.
    const sync = () => {
      if (!playing || !secondary) return;
      if (!primary.seeking && !secondary.seeking) {
        const delta = primary.currentTime - secondary.currentTime;
        if (Math.abs(delta) > .12) secondary.currentTime = primary.currentTime;
        const correction = Math.abs(delta) > .025 ? Math.sign(delta) * .05 : 0;
        const rate = Math.max(.25, primary.playbackRate * (1 + correction));
        if (Math.abs(secondary.playbackRate - rate) > .001) secondary.playbackRate = rate;
      }
      this.frame = requestAnimationFrame(sync);
    };

    const setPlaying = async (active: boolean) => {
      const id = ++session;
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      playing = active;
      buffering = false;
      toggle(play, active, active ? '暂停' : '播放');
      if (cover) toggle(cover, active, play.title);
      if (!active) {
        notice.textContent = '';
        for (const video of videos) video.pause();
        if (secondary?.readyState) secondary.currentTime = primary.currentTime;
        return;
      }
      if (videos.some(v => v.ended)) seek(0);
      notice.textContent = '正在加载…';
      try {
        for (const video of videos) if (video.error) video.load();
        await Promise.all(videos.map(v => v.play()));
        if (id !== session) return;
        notice.textContent = '';
        sync();
      } catch {
        if (id !== session) return;
        void setPlaying(false);
        notice.textContent = '无法播放，点击播放重试';
      }
    };

    for (const video of videos) {
      video.controls = false;
      video.ondurationchange = video.onloadedmetadata = refresh;
      video.onended = () => {
        if (!playing) return;
        void setPlaying(this.hasAttribute('data-loop'));
      };
      video.onwaiting = () => {
        if (!this.frame || buffering || video.readyState >= 3 || video.seeking) return;
        // Don't let the unblocked side run ahead during a network stall.
        buffering = true;
        session++;
        cancelAnimationFrame(this.frame);
        notice.textContent = '正在加载…';
        for (const track of videos) {
          track.preload = 'auto';
          track.pause();
        }
      };
      video.oncanplay = () => {
        if (buffering && videos.every(v => v.readyState >= 3)) void setPlaying(true);
      };
      video.onerror = () => {
        void setPlaying(false);
        notice.textContent = '视频加载失败';
      };
    }
    primary.ontimeupdate = refresh;
    primary.onpause = () => {
      if (playing && !buffering && primary.paused && !primary.ended) void setPlaying(false);
    };
    primary.onvolumechange = () => toggle(mute, primary.muted, primary.muted ? '取消静音' : '静音');
    toggle(mute, primary.muted, primary.muted ? '取消静音' : '静音');
    mute.onclick = () => { primary.muted = !primary.muted; };
    speed.onchange = () => {
      for (const video of videos) video.playbackRate = Number(speed.value);
    };
    timeline.oninput = () => seek(timeline.valueAsNumber);
    if (split) {
      split.oninput = () => this.style.setProperty('--split', split.value + '%');
    }
    play.onclick = () => {
      manual = true;
      void setPlaying(!playing);
    };
    if (cover) cover.onclick = play.onclick;

    const fullscreen = () => {
      const active = document.fullscreenElement === this || this.hasAttribute('data-expanded');
      toggle(expand, active, active ? '退出全屏' : '全屏');
    };
    this.onfullscreenchange = fullscreen;
    expand.onclick = async () => {
      if (document.fullscreenElement === this) await document.exitFullscreen();
      else if (document.fullscreenEnabled && !this.hasAttribute('data-expanded')) {
        try {
          await this.requestFullscreen();
        } catch {
          this.setAttribute('data-expanded', '');
        }
      } else this.toggleAttribute('data-expanded');
      fullscreen();
    };
    this.onkeydown = (event) => {
      if (event.key === 'Escape') {
        this.removeAttribute('data-expanded');
        fullscreen();
      }
    };

    this.setAttribute('data-ready', '');
    refresh();
    if (this.hasAttribute('data-autoplay') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.observer = new IntersectionObserver(([entry]) => {
        if (!manual && entry.isIntersecting !== playing) void setPlaying(entry.isIntersecting);
      });
      this.observer.observe(this);
    }
  }

  disconnectedCallback() {
    this.observer?.disconnect();
    cancelAnimationFrame(this.frame);
    this.querySelectorAll('video').forEach(video => video.pause());
  }
}

customElements.define('project-video', ProjectVideo);
