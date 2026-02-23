# 交付文档 — 特斯拉线圈互动科普网页应用

**交付日期**：2026-02-23
**开发基准**：spec.md

---

## 一、项目概述

基于 **Three.js** 的 3D 特斯拉线圈互动科普网页应用。通过 **WebSocket + OSC** 接收来自 **Max/MSP** 的 MIDI 音符信息，实时触发电弧放电动画，并提供结构化科普知识面板。

---

## 二、启动方式

```bash
cd tesla-coil-app
npm install        # 首次运行需要
npm run dev        # 启动服务（nodemon 自动重启）
```

一行启动（已安装依赖后）：

```bash
cd "E:/GitHub/Tesla_MaxMsp/TeslaCoil_MaxMsp/tesla-coil-app" && npm run dev
```

浏览器访问：`http://localhost:3000`

---

## 三、文件清单

```
tesla-coil-app/
├── package.json                    # 依赖配置（express / ws / osc / nodemon）
├── server.js                       # Node.js 后端主服务
├── public/
│   ├── index.html                  # 主页面（HTML + CDN 引入 Three.js）
│   ├── css/
│   │   └── style.css               # 全局样式（深色科技风 UI）
│   └── js/
│       ├── main.js                 # 场景入口：Three.js + WebSocket 事件中枢
│       ├── tesla-coil.js           # 3D 线圈几何体建模
│       ├── lightning.js            # 电弧/闪电动画系统
│       ├── websocket.js            # WebSocket 客户端（含自动重连）
│       ├── ui.js                   # 消息日志面板 + 状态仪表盘
│       └── science-panel.js        # 科普内容面板（折叠/标签切换）
└── maxmsp/
    └── tesla-controller.maxpat     # Max/MSP 示例 Patch
```

---

## 四、各模块功能说明

### server.js — 后端主服务
- **Express HTTP**：静态文件托管 `public/`，主页 `GET /`
- **API 端点**：
  - `GET /api/status` → 服务器状态（客户端数、OSC 端口、运行时间）
  - `GET /api/test/note?pitch=60&velocity=100` → 模拟音符触发（含 500ms 后自动 note_off）
  - `GET /api/test/cc?cc=1&value=64` → 模拟 CC 消息
  - `GET /api/test/mode?mode=chord` → 模拟模式切换
- **WebSocket 服务**：与 HTTP 共用端口 3000，收到消息广播所有客户端，心跳 ping/pong 30s 间隔
- **OSC 接收**：监听 UDP `0.0.0.0:8000`，解析 `/note/on`、`/note/off`、`/control`、`/tesla/mode`，容错处理防止崩溃

### tesla-coil.js — 3D 线圈模型
- **底座平台**：CylinderGeometry，金属材质
- **初级线圈**：5 圈 TorusGeometry 螺旋排列，铜材质
- **次级线圈管**：透明玻璃质感圆柱
- **螺旋绕线**：CatmullRomCurve3 + TubeGeometry 生成 200 圈螺旋，铜材质
- **顶部环形电极**（Toroid）：TorusGeometry，高反射金属
- **放电球**：SphereGeometry，顶部放电端点
- **支撑杆**：4 根均匀分布
- **粒子背景**：800 个点粒子球形分布，蓝紫色调，缓慢旋转
- **地面**：CircleGeometry + 同心环装饰线

### lightning.js — 电弧动画系统
- 每条电弧为程序生成的折线（12-20 段随机折点），从线圈顶部发出
- **音高 → 颜色**：HSL 映射，低音（0）→ 蓝紫（hue 0.70），高音（127）→ 白黄（hue 0.13）
- **力度 → 长度**：velocity 0-127 映射到弧长 1.5-5.0 单位
- **存活时间**：600-1108ms（力度越大越持久），带闪烁效果
- **持续抖动**：note_on 期间每 40ms 重新生成路径模拟等离子体随机性
- **发光叠加**：每条弧有主线 + 半透明辉光副线
- **最大上限**：10 条，超出自动移除最旧的
- **note_off**：触发快速 fade-out（300ms 内消失）

### websocket.js — WebSocket 客户端
- 自动重连，断线后每 3 秒重试
- 客户端主动 ping（25s 间隔）保活
- 状态回调接口（connected / connecting / disconnected）

### ui.js — 状态 UI
- **连接状态指示器**：右上角圆点 + 文字，绿/黄/红，呼吸动画
- **实时消息日志**：最近 50 条，含毫秒级时间戳，类型彩色标记，可折叠，自动滚底
- **仪表盘**：活跃音符 chip 列表、消息频率（msg/s）、最后收到的消息
- **模式指示器**：底部居中显示当前 SINGLE / CHORD / ARPEGGIO

### science-panel.js — 科普面板
- 4 个标签页：**原理**（谐振变压器、LC振荡）/ **特斯拉**（生平、发明）/ **音乐**（SSTC/DRSSTC、MIDI 映射原理）/ **安全**（危险警告、操作规范）
- 可折叠/展开，收起时显示小按钮，不遮挡 3D 场景

---

## 五、通信协议

### Max/MSP → Node.js（OSC over UDP）

| OSC 地址 | 参数 | 类型 |
|---------|------|------|
| `/note/on` | pitch, velocity | int, int |
| `/note/off` | pitch | int |
| `/control` | cc, value | int, int |
| `/tesla/mode` | mode | string |

### Node.js → 浏览器（WebSocket JSON）

```json
{ "type": "note_on",       "pitch": 60, "velocity": 100, "timestamp": 1700000000000 }
{ "type": "note_off",      "pitch": 60, "timestamp": 1700000000000 }
{ "type": "control_change","cc": 1,     "value": 64,     "timestamp": 1700000000000 }
{ "type": "mode_change",   "mode": "chord",               "timestamp": 1700000000000 }
```

---

## 六、技术栈

| 层级 | 技术 |
|------|------|
| 前端 3D | Three.js r128 + UnrealBloomPass |
| 前端框架 | 原生 HTML5 / CSS3 / ES6 JS |
| 后端 | Node.js + Express 4.18 |
| 实时通信 | WebSocket（ws 8.16） |
| Max/MSP 通信 | OSC over UDP（osc 2.4） |
| 开发工具 | nodemon 3.0 |

---

## 七、CC 控制器映射

| CC 编号 | 功能 |
|--------|------|
| CC 1 (Mod Wheel) | UnrealBloomPass 发光强度（0.8 ~ 2.3） |

---

## 八、已实现的 spec.md 需求对照

| 需求项 | 状态 |
|--------|------|
| Node.js + Express 服务器 | ✅ |
| WebSocket 服务（共用 3000 端口） | ✅ |
| OSC UDP:8000 接收与转发 | ✅ |
| 心跳检测（ping/pong 30s） | ✅ |
| 自动重连（3s 间隔） | ✅ |
| 测试 API 端点 | ✅ |
| Three.js 3D 线圈建模 | ✅ |
| 电弧动画（pitch→颜色，velocity→长度/亮度） | ✅ |
| 同时多条电弧（和弦，最多 10 条） | ✅ |
| Bloom 泛光后处理 | ✅ |
| 粒子背景 | ✅ |
| OrbitControls 鼠标交互 | ✅ |
| 连接状态指示器（三态） | ✅ |
| 实时消息日志（50条，可折叠） | ✅ |
| 状态仪表盘 | ✅ |
| 科普内容面板（4个标签，可折叠） | ✅ |
| Max/MSP 示例 Patch | ✅ |
| OSC 容错处理 | ✅ |
| MIDI pitch 到音名转换 | ✅ |
