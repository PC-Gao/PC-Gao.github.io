// Project the small surface directly, without a WebGL dependency or an idle render loop.
export async function mountCloud(root: HTMLElement) {
  const canvas = root.querySelector('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const response = await fetch('/samples/surface.bin');
  if (!response.ok || !ctx) throw new Error('Surface unavailable');
  const points = new Uint16Array(await response.arrayBuffer());
  const min = [Infinity, Infinity, Infinity], max = [0, 0, 0];
  for (let i = 0; i < points.length; i += 4) {
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], points[i+k]);
      max[k] = Math.max(max[k], points[i+k]);
    }
  }
  const [cx, cy, cz] = min.map((n,k) => (n+max[k])/2);
  const diameter = Math.max(...max.map((n,k) => n-min[k]));
  const palette = [[117,219,255], [173,153,255], [65,238,198], [255,187,129], [253,137,192]];
  const buttons = root.querySelectorAll<HTMLButtonElement>('[data-mode]');
  let mode = 'cloud';
  let yaw = -.49, pitch = -.12;
  let frame = 0;
  let bitmap: ImageData;
  let depth: Float32Array;

  function render() {
    frame = 0;
    const { width: w, height: h } = canvas;
    const rgba = bitmap.data;
    rgba.fill(0);
    depth.fill(-Infinity);
    const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch);
    const scale = h * (.97 - .22 * Math.abs(Math.sin(pitch*2))) / diameter;
    const color = mode === 'color', contour = mode === 'contour';
    for (let i = 0; i < points.length; i += 4) {
      if (contour && points[i+2] % 4 !== 0) continue;
      const x = points[i]-cx, y = points[i+1]-cy, z = points[i+2]-cz;
      const u = a*x - b*y, v = b*x + a*y;
      const front = -(c*v - d*z)/diameter;
      const zoom = scale * (1 + front*.18);
      const sx = Math.floor(w*.5 + u*zoom);
      const sy = Math.floor(h*.5 + (z*c + v*d)*zoom);
      if (sx < 1 || sy < 1 || sx >= w-2 || sy >= h-2) continue;
      const index = sy*w + sx;
      const bright = Math.max(.16, .58 + front*.95);
      const tint = palette[points[i+3] % palette.length];
      // Small additive dots for the X-ray view; nearest surface wins in color mode.
      for (let j = 0; j < 4; j++) {
        const pixel = index + (j&1) + (j>>1)*w;
        const p = pixel*4;
        if (color) {
          if (depth[pixel] >= front) continue;
          depth[pixel] = front;
          rgba[p] = tint[0]*bright;
          rgba[p+1] = tint[1]*bright;
          rgba[p+2] = tint[2]*bright;
          rgba[p+3] = 255;
        } else {
          const intensity = (contour ? 158 : 91) * bright;
          rgba[p] += intensity*.53;
          rgba[p+1] += intensity*1.4;
          rgba[p+2] += intensity*2.4;
          rgba[p+3] += intensity*2.2;
        }
      }
    }
    ctx.putImageData(bitmap, 0, 0);
  }
  function draw() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  function resize() {
    const width = Math.max(940, Math.min(1050, Math.round(canvas.clientWidth*1.7)));
    if (bitmap && width === canvas.width) return;
    canvas.width = width;
    canvas.height = Math.round(width/1.48);
    bitmap = ctx.createImageData(width, canvas.height);
    depth = new Float32Array(width*canvas.height);
    draw();
  }
  function reset() { yaw = -.49; pitch = -.12; draw(); }
  function rotate(x: number, y: number) {
    yaw += x;
    pitch = Math.max(-1.57, Math.min(1.57, pitch+y));
    draw();
  }
  let lastX = 0, lastY = 0;
  canvas.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    lastX = e.clientX;
    lastY = e.clientY;
  };
  canvas.onpointermove = e => {
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    rotate((e.clientX-lastX)*.012, (lastY-e.clientY)*.012);
    lastX = e.clientX;
    lastY = e.clientY;
  };
  canvas.onkeydown = e => {
    switch (e.key) {
      case 'ArrowLeft': rotate(-.12,0); break;
      case 'ArrowRight': rotate(.12,0); break;
      case 'ArrowUp': rotate(0,.12); break;
      case 'ArrowDown': rotate(0,-.12); break;
      case 'Home': reset(); break;
      default: return;
    }
    e.preventDefault();
  };
  root.querySelector<HTMLButtonElement>('.reset')!.onclick = reset;
  buttons.forEach(button => button.onclick = () => {
    mode = button.dataset.mode!;
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    draw();
  });
  canvas.hidden = false;
  root.querySelector('img')!.hidden = true;
  root.querySelector('figcaption')!.hidden = false;
  resize();
  new ResizeObserver(resize).observe(canvas);
}
