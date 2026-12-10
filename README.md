# dsh-yolo-marker

[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 插件 —— 在 DSH 界面内完成 YOLO 目标检测的数据标注，从框选到导出训练集一步到位。

<p align="center">
  <a href="https://www.npmjs.com/package/dsh-yolo-marker"><img src="https://img.shields.io/npm/v/dsh-yolo-marker?label=npm&color=4D6BFE&style=flat-square" alt="npm version" /></a>
  <img src="https://img.shields.io/badge/Node-%E2%89%A520-4D6BFE?style=flat-square" alt="Node ≥ 20" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-4D6BFE?style=flat-square" alt="MIT" /></a>
</p>

<p align="center">
  <samp><a href="./README.en.md">English</a> · <strong>中文</strong></samp>
</p>

> **dsh-yolo-marker 是 DeepSeek Harness 的插件，不是独立应用。**
> 需要先安装 DSH，再通过插件市场或 CLI 安装到某个 profile。

## 界面预览

### 标注页面

<img src="./docs/screenshot-annotate.png" alt="标注页面" width="800" />

### 设置页面

<img src="./docs/screenshot-settings.png" alt="设置页面" width="600" />

## 标注效果

<table>
  <tr>
    <td><img src="./docs/annotation-example-1.png" alt="标注示例 1" width="400" /></td>
    <td><img src="./docs/annotation-example-2.png" alt="标注示例 2" width="400" /></td>
  </tr>
</table>

## 功能

- **Canvas 框选标注** — 在图片上拖拽绘制矩形边界框，实时预览，支持 HiDPI 屏幕
- **多类别管理** — 自由增删改类别列表，每个类别有独立颜色标识，支持中英文类别名
- **图片浏览** — 左侧列表切换图片，绿点标记已标注、灰点标记未标注，显示每张图的标注框数量
- **快捷键操作** — `← →` 切换图片、`1-9` 切换类别、`Ctrl+S` 保存、`Delete` 删除最后一个框
- **原生文件夹选择** — 设置页通过系统原生对话框选择输入/输出目录
- **一键导出** — 自动拆分 train/val 数据集、复制图片和标注文件、生成 `data.yaml`，直接喂给 YOLO 训练
- **配置持久化** — 类别列表、文件夹路径、验证集比例等配置自动保存到本地，重启不丢失

## 安装

### 方式一：插件市场（推荐）

在 DSH 的「插件市场」中搜索 `dsh-yolo-marker`，点击安装。

### 方式二：CLI 安装

```bash
# 从 npm 安装
dsh plugin --profile web add dsh-yolo-marker

# 从 GitHub 安装
dsh plugin --profile web add github:https://github.com/danielwf8726/dsh-yolo-marker
```

### 方式三：本地开发

```bash
# 克隆仓库
git clone https://github.com/danielwf8726/dsh-yolo-marker.git
cd dsh-yolo-marker

# 链接到 DSH profile
dsh plugin --profile web add link:$(pwd)
```

## 使用方法

### 1. 配置

打开 DSH 侧栏的「YOLO 标注」面板，点击工具栏的 **⚙ 设置**：

| 配置项 | 说明 |
|--------|------|
| 输入文件夹 | 存放原始图片的目录（支持 jpg/png/bmp/webp） |
| 输出文件夹 | 标注数据和导出数据集的存放目录 |
| 验证集比例 | train/val 拆分比例，默认 0.2（即 20% 作为验证集） |
| 类别列表 | 标注目标的类别名称，可增删改，支持中英文 |

点击 **📂 选择** 按钮可通过系统原生对话框浏览选择文件夹。

配置完成后点击 **保存配置** 或 **保存并刷新图片**。

### 2. 标注

返回标注界面后：

1. 左侧列表选择一张图片
2. 底部类别栏选择当前要标注的类别（或按数字键 `1-9` 快速切换）
3. 在图片上按住鼠标左键拖拽绘制边界框
4. 右侧面板实时显示所有标注框的坐标和类别
5. 点击 **💾 保存** 或按 `Ctrl+S` 保存当前图片的标注
6. 按 `→` 切换到下一张继续标注

### 3. 导出

所有图片标注完成后，点击工具栏的 **📦 导出数据集**，插件会自动：

1. 扫描所有已标注的图片
2. 按比例随机拆分为 train/val
3. 复制图片和标注文件到对应目录
4. 生成 `data.yaml` 配置文件

### 输出目录结构

```
output/
├── data.yaml              # YOLO 训练配置文件
├── images/
│   ├── train/             # 训练集图片
│   └── val/               # 验证集图片
└── labels/
    ├── train/             # 训练集标注 (.txt)
    └── val/               # 验证集标注 (.txt)
```

每个 `.txt` 标注文件每行一个目标：

```
<class_id> <cx> <cy> <w> <h>
```

其中 `cx, cy` 是边界框中心点坐标，`w, h` 是宽高，均为归一化值（0-1）。

### `data.yaml` 示例

```yaml
path: /Users/you/yolo-dataset
train: images/train
val: images/val

nc: 3
names:
  0: sofa
  1: table
  2: chair
```

## 快捷键

| 按键 | 功能 |
|------|------|
| `←` / `A` | 上一张图片 |
| `→` / `D` | 下一张图片 |
| `1` - `9` | 切换到第 N 个类别 |
| `Ctrl+S` | 保存当前标注 |
| `Delete` / `Backspace` | 删除最后一个标注框 |

## 技术细节

- **纯前端 Canvas 渲染**：标注界面使用 HTML5 Canvas 绘制，支持 HiDPI（Retina）屏幕自动适配
- **零外部依赖**：服务端仅使用 Node.js 内置模块（fs/path/os），无需安装任何 npm 依赖
- **DSH 插件规范**：遵循 cordis patch + client bundle 架构，通过 `sidebar.panellist` 注册侧栏入口，`main` 注册主面板
- **配置持久化**：运行时配置保存在 `~/.dsh/yolo-marker/config.json`，与 DSH 的 cordis config 分离，支持运行时动态修改

## License

[MIT](./LICENSE)
