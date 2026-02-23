# ⚡ Tesla Coil App — 特斯拉线圈互动科普网页应用

基于 **Three.js** 的 3D 特斯拉线圈互动科普应用，通过 **WebSocket + OSC** 接收来自 **Max/MSP** 的 MIDI/音符信息，实时触发电弧放电动画。

---

## 截图预览

3D 特斯拉线圈场景：初级线圈、次级螺旋线圈、顶部环形电极；音符触发电弧，颜色随音高变化，亮度随力度变化。

---

## 系统架构

```
┌──────────────┐   OSC/UDP:8000   ┌──────────────────┐  WebSocket:3000  ┌──────────────┐
│   Max/MSP    │ ──────────────→  │  Node.js Server  │ ──────────────→  │  浏览器前端   │
│  (音符弹奏)   │                  │  Express + WS    │                  │  Three.js    │
└──────────────┘                  └──────────────────┘                  └──────────────┘
```

---

## 快速开始

### 1. 安装依赖

```bash
cd tesla-coil-app
npm install
```

### 2. 启动服务

```bash
npm run dev        # 开发模式 (nodemon 自动重启)
# 或
npm start          # 生产模式
```

### 3. 打开浏览器

```
http://localhost:3000
```

### 4. 配置 Max/MSP

打开 `maxmsp/tesla-controller.maxpat`，确保 `udpsend` 目标为 `127.0.0.1 8000`。

### 5. 无 Max/MSP 时测试

使用 HTTP 测试 API 模拟音符：

```bash
# 触发音符 (pitch=60, velocity=100)
curl "http://localhost:3000/api/test/note?pitch=60&velocity=100"

# 控制器消息
curl "http://localhost:3000/api/test/cc?cc=1&value=80"

# 切换模式
curl "http://localhost:3000/api/test/mode?mode=chord"
```

或直接在浏览器地址栏访问上述 URL。

---

## 文件结构

```
tesla-coil-app/
├── package.json              # 依赖配置
├── server.js                 # Node.js 主服务（Express + WebSocket + OSC）
├── public/
│   ├── index.html            # 主页面
│   ├── css/
│   │   └── style.css         # 全局样式（深色科技风）
│   └── js/
│       ├── main.js           # 入口：Three.js 场景 + WebSocket 集成
│       ├── tesla-coil.js     # 特斯拉线圈 3D 模型构建
│       ├── lightning.js      # 电弧/闪电效果（音高→颜色，力度→长度）
│       ├── websocket.js      # WebSocket 客户端（含自动重连）
│       ├── ui.js             # 消息日志面板 + 状态仪表盘
│       └── science-panel.js  # 科普内容面板（折叠/展开）
└── maxmsp/
    └── tesla-controller.maxpat  # Max/MSP 示例 Patch
```

---

## OSC 消息格式（Max/MSP → Node.js）

| OSC 地址 | 参数 | 说明 |
|---------|------|------|
| `/note/on` | `pitch velocity` | 音符触发（int, int） |
| `/note/off` | `pitch` | 音符释放（int） |
| `/control` | `cc value` | 控制器消息（int, int） |
| `/tesla/mode` | `mode` | 模式切换（string: single/chord/arpeggio） |

---

## 前端功能

- **3D 特斯拉线圈**：几何体拼接（底座 + 初级线圈 + 螺旋次级线圈 + 顶部环形电极）
- **电弧动画**：音高 → 颜色渐变（蓝紫→白黄），力度 → 长度和亮度，最多 10 条同时存在
- **Bloom 泛光**：UnrealBloomPass 后处理，增强发光效果
- **粒子背景**：800 粒子星场缓慢旋转
- **OrbitControls**：鼠标拖拽旋转、滚轮缩放
- **连接状态指示器**：🟢已连接 / 🟡重连中 / 🔴未连接，自动重连（3秒间隔）
- **实时消息日志**：最近 50 条消息滚动显示，含时间戳
- **状态仪表盘**：活跃音符、消息频率、最后消息、当前模式
- **科普内容面板**：可折叠，4 个标签（原理/特斯拉/音乐/安全）

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 3D | Three.js r128 + UnrealBloomPass |
| 前端框架 | 原生 HTML/CSS/JS |
| 后端 | Node.js + Express 4 |
| 实时通信 | WebSocket (ws 库) |
| Max/MSP 通信 | OSC via UDP (osc 库) |

---

## CC 映射（控制器）

| CC 编号 | 功能 |
|--------|------|
| CC 1 (Mod Wheel) | Bloom 强度（发光效果强弱） |

---

## 注意事项

- Three.js 从 CDN 加载（jsDelivr），首次加载需网络连接
- 最多同时显示 10 条电弧，超出自动移除最旧的
- OSC 解析有容错处理，格式错误不会导致服务崩溃
- WebSocket 断线后每 3 秒自动重连
