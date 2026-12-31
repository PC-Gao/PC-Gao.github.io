export const groups = [
  ['A', '极简动效', '箭头接力', '分区反转', '下划线', '圆角展开', '虚线描边', '状态灯'],
  ['B', '光学材质', '冰蓝流光', '极光边框', '追光玻璃', '全息棱镜', '磨砂透镜', '轨道光环'],
  ['C', '仪器界面', '对焦框', '扫描线', '像素快门', '信号轨道', '终端光标', '切角面板'],
  ['D', '机械触感', '键帽', '硬边投影', '金属拉丝', '滑动开关', '磁吸倾斜', '折页翻面'],
  ['E', '流动填充', '横向灌注', '圆波扩散', '斜切滑幕', '上下合拢', '百叶窗', '液面上升'],
  ['F', '动态排印', '字幕滚动', '字距拉伸', '色差故障', '逐字跃动', '文字擦亮', '光标打字'],
];
export const effects = groups.flatMap(([group, , ...titles]) =>
  titles.map((name, i) => ({ id: group + String(i+1).padStart(2,'0'), name, group }))
);
export const initial = 'B01';
const key = 'pc-gao:button-lab';
const valid = (id: unknown) => effects.some(item => item.id === id);

export function preferences() {
  const state = { active: initial, stars: new Set<string>() };
  try {
    const data = JSON.parse(localStorage.getItem(key) || '{}');
    if (valid(data.active)) state.active = data.active;
    if (Array.isArray(data.stars)) state.stars = new Set(data.stars.filter(valid));
  } catch { /* Storage is optional. */ }
  return state;
}

export function save({ active, stars }: ReturnType<typeof preferences>) {
  try {
    localStorage.setItem(key, JSON.stringify({ active, stars: [...stars] }));
    return true;
  } catch { return false; }
}

export function selected() {
  const query = new URLSearchParams(location.search).get('fx');
  return query && valid(query) ? query : preferences().active;
}
