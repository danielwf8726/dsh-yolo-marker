# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-10

### Added

- Canvas bounding-box annotation with real-time preview and HiDPI support
- Multi-class management with color-coded labels (add/remove/rename)
- Image browser with annotation status indicators and per-image box counts
- Keyboard shortcuts: arrow keys for navigation, number keys for class switching, Ctrl+S to save, Delete to remove last box
- Native OS folder picker for input/output directory selection
- One-click dataset export with automatic train/val split and `data.yaml` generation
- Persistent configuration saved to `~/.dsh/yolo-marker/config.json`
- Sidebar panel entry via DSH `sidebar.panellist` slot
- Settings page entry via DSH `settings.section` slot
- Plugin detail page entry via DSH `plugins.bundle.config` slot
- Bilingual README (Chinese + English)
- MIT license
- SVG plugin icon
