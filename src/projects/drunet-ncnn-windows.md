# DruNet ncnn Windows

DRUNet（TPAMI 2021）在 Windows 下的非官方 `ncnn` 简化推理实现，主要用来在无 Python 依赖的 C++ 环境里测试轻量去噪推理和 Vulkan 加速表现。

## 编译环境与调用

- Visual Studio 2019 / 2022
- NCNN 预编译库
- OpenCV 4.6.0

编译后按命令行调用：

```bash
./<xxx.exe> <image-path>
```

## 运行耗时

在 `AMD Ryzen 5 5600G` 核显 + Vulkan 条件下测得的一组基础耗时（单位：秒）：

| 分辨率 | 核显 + Vulkan |
| --- | ---: |
| 256 × 256 | 2.62 |
| 1200 × 1600 | 19.73 |

同一硬件下 `1200 × 1600` 的 Vulkan 推理耗时比 [DeamNet](./deamnet-ncnn-windows.mdx) 略低。仓库里暂未上传对应对比图，这里先只保留实测数据。

## 参考与链接

- 论文：Zhang et al., *Plug-and-Play Image Restoration with Deep Denoiser Prior*, TPAMI 2021
- 技术栈：C++ · ncnn · Vulkan · OpenCV
- GitHub：<https://github.com/PC-Gao/DruNet-ncnn-windows>
