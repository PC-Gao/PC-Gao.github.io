import { drSamples } from './dr-samples';

const sources = import.meta.glob<string>([
  '../{blog,projects,notes,maintenance}/**/*.{md,mdx}',
  '../{about,archive,site-migration-log}.md',
], { query: '?raw', import: 'default', eager: true });

export const posts = Object.entries(sources).map(([file, source]) => {
  const id = file.slice(3).replace(/\.mdx?$/, '');
  const title = source.match(/^\uFEFF?# (.+)$/m)?.[1].trim();
  if (!title) throw new Error(`Missing H1: ${file}`);
  const date = source.match(/^> Updated: (\d{4}-\d{2}-\d{2})/m)?.[1];
  return { file, id, url: '/' + id + '.html', title, date };
}).sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));

export const recentProjects = [
  {
    id: 'blog/hdr', title: 'HDR ImageCorrect', topic: '图像处理',
    images: ['/media/hdr-calibration/fixed-window.png'],
    description: '双增益平场校正、随机坏点过滤与 SSE2 加速',
    stack: 'C++ · SSE2 · CTest',
  },
  {
    id: 'blog/mabinogi-studio', title: 'Mabinogi Studio', topic: '个人项目',
    images: ['/media/mabinogi-studio/home-panel.png'],
    description: '本地协议监测、战斗伤害复盘与技能提醒工具',
    stack: '.NET 10 · WinUI 3 · SQLite',
  },
  {
    id: 'blog/design-alg', title: '图像增强算法迭代', topic: '图像处理',
    images: drSamples[0]?.images.map(image => image.src) ?? ['/media/dental/dr/panorama-15/input.jpg'],
    description: '牙科 16 位 DR RAW 从最初路径到最终版本的四轮增强迭代与对照',
    stack: 'C++ · AVX2 · 16-bit RAW',
  },
  {
    id: 'blog/algorithm-testing-tools', title: 'Raw Image Process', topic: '桌面工具',
    images: ['/media/algorithm-testing-tools/cbct-slices-vtk.png'],
    crop: { left: 205, top: 260, width: 1220, height: 635 },
    description: '16 位 RAW 双窗对比、一键方案与 VTK 三维重建',
    stack: '.NET 10 · WinUI 3 · VTK',
  },
].map(({ images, ...project }) => ({
  ...project, url: '/' + project.id + '.html',
  cover: images.map((src, i) => ({ src, slug: project.id.split('/').pop() + '-cover-' + i })),
}));

export const earlierProjects = [
  ['blog/ai-studio', 'AI Studio', '从 Vue + pywebview 第一版演进到原生 Qt 桌面与多模型复原合成第二版', '桌面工具'],
  ['blog/video-stt', 'Video STT', '本地视频语音转录、字幕编辑、切分与硬字幕烧录', '桌面工具'],
  ['projects/deamnet-ncnn-windows', 'DeamNet', 'Windows 下基于 ncnn / Vulkan 的去噪推理与对比', '图像处理'],
  ['blog/cbct-tooth-reconstruction', 'CBCT 牙齿重建', '按 FDI 牙位逐颗分割并重建牙冠与牙根三维网格', '分割与重建'],
  ['blog/panorama-tooth-segmentation', '全景片逐牙轮廓分割', '第一阶段：全口逐牙轮廓实例分割，含 4 组典型场景对照与 15 图定量统计', '分割与重建'],
  ['blog/cr-dr-segmentation-log', 'CR/DR 牙齿分割迭代', '从第一/二/三版迭代测试到局部牙片四任务多模型评估', '分割与重建'],
  ['blog/intraoral-tooth-analysis', '口腔内窥镜牙齿分析', '15 张多视角口内照逐牙分割、FDI 序列校正与原始单牙五分类', '分割与重建'],
  ['projects/raw-image-process', 'Raw Image Process · Python', '早期 Python 版 16 位 RAW 图像处理实验工具', '桌面工具'],
  ['projects/drunet-ncnn-windows', 'DruNet ncnn Windows', 'Windows 下 DRUNet 的 ncnn / Vulkan 简化推理实现', '图像处理'],
  ['projects/low-light-image-enhancement', 'Low Light Image Enhancement', '低照度图像增强方法代码与实验整理', '图像处理'],
  ['blog/stock-tech-analysis', 'Stock Tech Analysis', '基于 eltdx 与 SQLite 的 Codex A 股技术分析 Skill', '个人项目'],
].map(([id, title, description, topic]) => ({ id, title, description, topic, url: '/' + id + '.html' }));

export const studies = [
  {
    id: 'blog/image-super-resolution', title: '图像超分辨率',
    description: '绕线、电路板、BGA 键合线与牙片四组 2× 实测对照',
    before: '/media/image-super-resolution/coil-input.webp', after: '/media/image-super-resolution/coil-result.webp',
    beforeLabel: '普通放大 2×', afterLabel: '超分放大 2×',
    headline: '多场景 2× 超分对比',
    intro: '同尺度对照绕线元件、电路板引脚、BGA 键合线与牙科牙片的常规 2× 放大与超分结果，检查边缘收窄与细节边界。',
  },
  {
    id: 'blog/image-denoising', title: '图像去噪',
    description: '封装芯片、BGA 阵列、绕线与牙片四组去噪对照',
    before: '/media/image-denoising/board-input.webp', after: '/media/image-denoising/board-output.webp',
    beforeLabel: '原图', afterLabel: '去噪后',
    headline: '多场景透视图去噪对比',
    intro: '对照四组工业与牙科 X 射线透视图去噪前后，检查平坦区噪声抑制与细键合线、微孔及骨小梁的保留情况。',
  },
  {
    id: 'blog/hdr-calibration', title: '采集与校准', parent: 'blog/image-calibration',
    description: '12 位与 14 位传感器新旧采集校准实拍对照',
    before: '/media/hdr-calibration/new-raw.png', after: '/media/hdr-calibration/new-calibrated.png',
    beforeLabel: '新版原图', afterLabel: '新版校准后',
    headline: '新旧采集端与校准代码实拍对照',
    intro: '对比 12 位牙片校准前后的竖向固定条纹，并检查新旧版输出动态范围、空拍平坦度与 14 位混合增益融合效果。',
  },
  {
    id: 'blog/hdr-random-pixels', title: '随机坏点', parent: 'blog/image-calibration',
    description: '浮点域逐帧自适应异常点过滤',
    before: '/media/hdr-random-pixels/pair-before.png', after: '/media/hdr-random-pixels/pair-fixed.png',
    beforeLabel: '过滤前', afterLabel: '过滤后',
    headline: '逐帧自适应随机坏点过滤',
    intro: '针对位置不固定的单帧随机异常点，在融合浮点域按动态范围缩放阈值逐帧过滤，仅修异常点并保留正常背景颗粒，不写回永久 Pixel Map。',
  },
].map(item => ({ ...item, topic: '图像处理', url: '/' + item.id + '.html' }));

const pack = {
  id: 'blog/mabi-pack2', title: 'mabi-pack2', topic: '个人项目', url: '/blog/mabi-pack2.html',
  description: 'Mabinogi .it 资源包多盐值适配与目录批量解包',
};
export type ProjectCover = typeof recentProjects[number]['cover'];
type Project = typeof earlierProjects[number] & { cover?: ProjectCover };
export const projects: Project[] = [...recentProjects, ...studies, pack, ...earlierProjects];

const work = new Set([
  'blog/cbct-tooth-reconstruction', 'blog/intraoral-tooth-analysis',
  'blog/panorama-tooth-segmentation', 'blog/dr-dental-segmentation',
  'blog/image-calibration', 'blog/hdr', 'blog/design-alg', 'blog/algorithm-testing-tools',
  ...studies.map(item => item.id),
  'blog/ai-studio', 'blog/ai-studio-v2', 'blog/cr-dr-segmentation-log', 'blog/ppocrv5-ncnn-mobile-test',
]);
if (import.meta.env.PUBLIC_STUDIO) {
  posts.unshift({
    file: 'imaging', id: 'imaging', title: '从二维分割到三维重建',
    date: undefined, url: '/imaging.html',
  });
  work.add('imaging');
}
const subpages: Record<string, string[]> = {
  'blog/image-calibration': ['blog/hdr', 'blog/hdr-calibration', 'blog/hdr-random-pixels'],
  'blog/ai-studio': ['blog/image-demo-playground', 'blog/ai-studio-architecture', 'blog/ai-studio-v2'],
  'blog/cr-dr-segmentation-log': [
    'blog/cr-dr-issue-test-v2',
    'blog/cr-dr-resolution-compare-v3',
    'blog/dr-dental-segmentation',
  ],
};

const articles = posts.filter(({ id }) => id === 'imaging' || (id.startsWith('blog/') && id !== 'blog/index'));
for (const project of projects) {
  if (!posts.some(post => post.id === project.id)) throw new Error('Missing project: ' + project.id);
}
const highlights = ['imaging', 'blog/image-calibration', ...studies.map(item => item.id), pack.id];
const priority = (id: string) => highlights.includes(id) ? highlights.indexOf(id) : highlights.length;
const summaries: Record<string, string> = {
  'blog/ai-studio': '从第一版 Vue + pywebview 多任务推理界面，升级至第二版原生 Qt 桌面工作台与多模型复原合成。',
  'blog/design-alg': '记录牙科 16 位 DR RAW 增强从最初路径经四轮筛选、局部降噪 14× 提速重构到最终 SDK 封装的完整过程。',
  'blog/image-calibration': '牙科平板传感器双增益协议改造、12/14 位校准实拍对照与逐帧随机坏点过滤。',
  'blog/mabi-pack2': '基于 10 组盐值适配新版 .it 资源包，并补充目录级批量解包命令。',
  'blog/image-super-resolution': '四组工业与牙科 X 射线 2× 超分实测：绕线边缘、引脚缝隙、BGA 键合线与牙片对比。',
  'blog/image-denoising': '四组工业与牙科 X 射线去噪实测：平坦区噪声统计、细键合线与骨小梁保留。',
  'blog/panorama-tooth-segmentation': '第一阶段仅做全口逐牙轮廓实例分割，含全口恒牙、替牙期、缺牙义齿桥等 4 组实拍对照。',
  'blog/cr-dr-segmentation-log': '按时间顺序梳理局部 CR/DR 牙片从第二版问题修复、第三版分辨率对照到四任务多模型评估的迭代过程。',
  'blog/cbct-tooth-reconstruction': '按 FDI 牙位逐颗提取 CBCT 牙齿网格，对照全牙 Dice 与逐牙编号误差。',
  'blog/intraoral-tooth-analysis': '15 张多视角口内照逐牙分割、FDI 序列校正（74.2% → 98.0%）及原始单牙裁片五分类评估。',
  'blog/ppocrv5-ncnn-mobile-test': '数字验证码小样本微调、SHA-256 标注排查与 ONNX CPU 推理耗时记录。',
};
export const thumbnails: Record<string, string> = {
  ...Object.fromEntries(studies.filter(item => !item.parent).map(item => [item.id, item.after])),
  'blog/ai-studio': '/media/ai-studio-v2/studio-native.png',
  'blog/image-calibration': '/media/hdr-calibration/fixed-window.png',
  'blog/cbct-tooth-reconstruction': '/media/dental/cbct/test-1/prediction.png',
  'blog/panorama-tooth-segmentation': '/media/dental/dr/panorama-15/prediction.png',
  'blog/cr-dr-segmentation-log': '/media/dental/dr/repair-12/prediction.png',
  'blog/intraoral-tooth-analysis': '/media/dental/oral/o14/prediction.png',
};
const children = new Set(Object.values(subpages).flat());
export const writing = articles.filter(post => !children.has(post.id)).map(post => {
  const parts = (subpages[post.id] ?? []).map(id => {
    const child = articles.find(item => item.id === id);
    if (!child) throw new Error(`Missing subpage of ${post.id}: ${id}`);
    return child;
  });
  // Sort a series by its last update, without changing the main article's own date.
  const latest = [post, ...parts].map(item => item.date).sort().filter(Boolean).at(-1);
  const project = projects.find(item => item.id === post.id);
  const summary = summaries[post.id] ?? project?.description;
  return { ...post, latest, summary, category: work.has(post.id) ? '工作项目' : '个人项目', children: parts };
}).sort((a, b) => Number(b.id === 'imaging') - Number(a.id === 'imaging')
  || (b.latest ?? '').localeCompare(a.latest ?? '') || priority(a.id) - priority(b.id));

if (writing.reduce((count, post) => count + post.children.length + 1, 0) !== articles.length) {
  throw new Error('Writing: each article must appear once, either as a parent or as a subpage.');
}
const inWriting = (id: string) => writing.some(post => post.id === id || post.children.some(child => child.id === id));
for (const study of studies) {
  if (!inWriting(study.id)) throw new Error('Study missing from main article list: ' + study.id);
  if (study.parent && !inWriting(study.parent)) throw new Error('Missing study parent: ' + study.parent);
}
