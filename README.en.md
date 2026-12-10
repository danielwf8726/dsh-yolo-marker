# dsh-yolo-marker

A [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) plugin for YOLO object detection annotation — label bounding boxes and export training datasets entirely within the DSH interface.

<p align="center">
  <a href="https://www.npmjs.com/package/dsh-yolo-marker"><img src="https://img.shields.io/npm/v/dsh-yolo-marker?label=npm&color=4D6BFE&style=flat-square" alt="npm version" /></a>
  <img src="https://img.shields.io/badge/Node-%E2%89%A520-4D6BFE?style=flat-square" alt="Node ≥ 20" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-4D6BFE?style=flat-square" alt="MIT" /></a>
</p>

<p align="center">
  <samp><strong>English</strong> · <a href="./README.md">中文</a></samp>
</p>

> **dsh-yolo-marker is a DeepSeek Harness plugin, not a standalone application.**
> Install DSH first, then add this plugin via the Plugin Marketplace or CLI.

## UI Preview

### Annotation Page

<img src="./docs/screenshot-annotate.png" alt="Annotation page" width="800" />

### Settings Page

<img src="./docs/screenshot-settings.png" alt="Settings page" width="600" />

## Annotation Examples

<table>
  <tr>
    <td><img src="./docs/annotation-example-1.png" alt="Annotation example 1" width="400" /></td>
    <td><img src="./docs/annotation-example-2.png" alt="Annotation example 2" width="400" /></td>
  </tr>
</table>

## Features

- **Canvas bounding-box annotation** — drag to draw rectangles on images with real-time preview; HiDPI-aware
- **Multi-class management** — add, remove, and rename classes freely; each class gets a distinct color; supports any language
- **Image browser** — left sidebar lists all images with annotation status indicators (green = labeled, gray = unlabeled) and per-image box counts
- **Keyboard shortcuts** — `← →` navigate images, `1-9` switch classes, `Ctrl+S` save, `Delete` remove last box
- **Native folder picker** — select input/output directories via the OS file dialog
- **One-click export** — automatically splits train/val, copies images and labels, and generates `data.yaml` ready for YOLO training
- **Persistent configuration** — class list, folder paths, and val ratio are saved locally and survive restarts

## Installation

### Option 1: Plugin Marketplace (recommended)

Search for `dsh-yolo-marker` in the DSH Plugin Marketplace and click Install.

### Option 2: CLI

```bash
# From npm
dsh plugin --profile web add dsh-yolo-marker

# From GitHub
dsh plugin --profile web add github:https://github.com/danielwf8726/dsh-yolo-marker
```

### Option 3: Local development

```bash
git clone https://github.com/danielwf8726/dsh-yolo-marker.git
cd dsh-yolo-marker
dsh plugin --profile web add link:$(pwd)
```

## Usage

### 1. Configure

Open the **YOLO Marker** panel from the DSH sidebar, then click **⚙ Settings**:

| Setting | Description |
|---------|-------------|
| Input folder | Directory containing source images (jpg/png/bmp/webp) |
| Output folder | Directory for annotation data and exported dataset |
| Validation ratio | Train/val split ratio, default 0.2 (20% validation) |
| Class list | Target class names; add, remove, or rename; any language supported |

Click **📂 Browse** to open the native OS folder picker.

After configuring, click **Save Config** or **Save & Refresh Images**.

### 2. Annotate

Back in the annotation view:

1. Select an image from the left sidebar
2. Choose the active class from the bottom class bar (or press `1`–`9`)
3. Click and drag on the image to draw a bounding box
4. The right panel shows all boxes with coordinates and class labels in real time
5. Click **💾 Save** or press `Ctrl+S` to save annotations for the current image
6. Press `→` to move to the next image

### 3. Export

When all images are annotated, click **📦 Export Dataset**. The plugin will:

1. Scan all annotated images
2. Randomly split into train/val by the configured ratio
3. Copy images and label files into the appropriate subdirectories
4. Generate a `data.yaml` configuration file

### Output directory structure

```
output/
├── data.yaml              # YOLO training config
├── images/
│   ├── train/             # Training images
│   └── val/               # Validation images
└── labels/
    ├── train/             # Training labels (.txt)
    └── val/               # Validation labels (.txt)
```

Each `.txt` label file contains one line per object:

```
<class_id> <cx> <cy> <w> <h>
```

Where `cx, cy` are the normalized center coordinates and `w, h` are the normalized width and height (all values in 0–1).

### Example `data.yaml`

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

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `←` / `A` | Previous image |
| `→` / `D` | Next image |
| `1` – `9` | Switch to class N |
| `Ctrl+S` | Save current annotations |
| `Delete` / `Backspace` | Remove last bounding box |

## Technical Details

- **Pure Canvas rendering** — the annotation UI uses HTML5 Canvas with automatic HiDPI (Retina) scaling
- **Zero external dependencies** — the server side uses only Node.js built-in modules (fs/path/os); no npm install required
- **DSH plugin conventions** — follows the cordis patch + client bundle architecture; registers a `sidebar.panellist` entry for the sidebar icon and a `main` slot for the panel content
- **Persistent config** — runtime settings are stored in `~/.dsh/yolo-marker/config.json`, separate from DSH's cordis config, allowing dynamic updates without restart

## License

[MIT](./LICENSE)
