export const studies = [
  {
    id: 'intraoral', kind: '2D', title: '口内照片的牙齿分区',
    text: '对比正面咬合、侧面咬合与侧面张口三种视角的参考标注和推理结果，查看相邻牙冠边缘分离及侧面遮挡处的漏检情况。',
    samples: [['front', '正面咬合'], ['side', '侧面咬合'], ['open', '侧面张口']],
  },
  {
    id: 'radiograph', kind: 'DR', title: '从全景牙列到局部轮廓',
    text: '依次查看全景轮廓、局部牙齿轮廓、牙冠牙髓与修复区域四类 DR 分割任务的标注和预测掩膜对照（四组来自各自任务的独立样本）。',
    samples: [['panorama', '全景轮廓'], ['outline', '局部牙齿'], ['crown', '牙冠与牙髓'], ['region', '修复区域']],
  },
  {
    id: 'volume', kind: 'CBCT', title: '三维牙列的空间关系',
    text: '对照三组 CBCT 逐牙三维重建结果，同时提供第一组预测结果的交互点云预览，方便旋转查看后牙和牙根形态。',
    samples: [['volume', '牙列一'], ['volume-b', '牙列二'], ['volume-c', '牙列三']],
  },
];
