# 特斯拉线圈互动科普网页应用 — 需求文档

## 1. 项目概述

一个基于 Three.js 的 3D 特斯拉线圈科普互动网页应用。用户可以在页面上查看特斯拉线圈的 3D 模型和科普知识，同时通过 WebSocket 接口接收来自 Max/MSP 的 MIDI/音符信息，实时触发特斯拉线圈的放电动画效果。

---

## 2. 技术栈

| 层级 | 技术 |
|------|------|
| 前端 3D | Three.js (r128+) |
| 前端框架 | 原生 HTML/CSS/JS（或可选 React） |
| 后端 | Node.js + Express |
| 实时通信 | WebSocket（ws 库） |
| Max/MSP 通信 | Max/MSP → OSC → Node.js 或 Max/MSP → WebSocket 直连 |

---

## 3. 系统架构

```
┌──────────────┐     OSC/UDP        ┌──────────────────┐    WebSocket     ┌──────────────┐
│   Max/MSP    │ ──────────────────→ │  Node.js Server  │ ───────────────→ │  浏览器前端   │
│  (音符弹奏)   │   port: 8000       │  (Express + WS)  │   port: 3000    │  (Three.js)  │
└──────────────┘                     └──────────────────┘                  └──────────────┘
```

### 通信方案（二选一，推荐方案 A）

**方案 A：Max/MSP → OSC → Node.js → WebSocket → 前端（推荐）**
- Max/MSP 使用 `udpsend` 对象发送 OSC 消息到 Node.js
- Node.js 用 `osc` 库解析 OSC，通过 WebSocket 转发给前端
- 优点：OSC 是 Max/MSP 原生支持的协议，延迟低、稳定

**方案 B：Max/MSP → WebSocket 直连前端**
- Max/MSP 使用 `jweb` 或第三方 WebSocket external 直接连接
- 优点：少一层中转；缺点：Max/MSP WebSocket 支持不如 OSC 成熟

---

## 4. Max/MSP 发送的消息格式

### 4.1 OSC 消息地址与参数（方案 A）

Max/MSP 端使用 `udpsend` 对象，目标地址 `127.0.0.1:8000`。

| OSC 地址 | 参数 | 类型 | 说明 |
|---------|------|------|------|
| `/note/on` | `pitch`, `velocity` | int, int | 音符触发（pitch: 0-127 MIDI, velocity: 0-127） |
| `/note/off` | `pitch` | int | 音符释放 |
| `/control` | `cc`, `value` | int, int | 控制器消息（如旋钮控制电弧强度） |
| `/tesla/mode` | `mode` | string | 切换模式：`"single"`, `"chord"`, `"arpeggio"` |

### 4.2 Max/MSP Patch 参考连接方式

```
[kslider] / [notein]
    |
[pack i i]          ← pitch, velocity
    |
[prepend /note/on]  ← 添加 OSC 地址前缀
    |
[udpsend 127.0.0.1 8000]
```

### 4.3 WebSocket 传输的 JSON 格式

Node.js 将 OSC 解析后转为 JSON 广播给前端：

```json
{
  "type": "note_on",
  "pitch": 60,
  "velocity": 100,
  "timestamp": 1700000000000
}
```

```json
{
  "type": "note_off",
  "pitch": 60,
  "timestamp": 1700000000000
}
```

```json
{
  "type": "control_change",
  "cc": 1,
  "value": 64,
  "timestamp": 1700000000000
}
```

```json
{
  "type": "mode_change",
  "mode": "chord",
  "timestamp": 1700000000000
}
```

---

## 5. 前端功能需求

### 5.1 3D 特斯拉线圈场景

- 使用 Three.js 构建特斯拉线圈 3D 模型（几何体拼接：圆柱底座 + 螺旋线圈 + 顶部圆环/球体）
- 电弧/闪电效果：收到音符时从线圈顶部生成电弧动画
  - 音高（pitch）→ 映射为电弧颜色（低音蓝紫 → 高音白黄）
  - 力度（velocity）→ 映射为电弧长度 / 亮度 / 粗细
  - 可同时存在多条电弧（和弦）
- 环境效果：粒子背景、地面反射、辉光/泛光后处理（Bloom）
- OrbitControls 支持鼠标旋转查看

### 5.2 科普内容面板

- 侧边栏或浮层显示特斯拉线圈科普知识：
  - 原理简介（谐振变压器、空气放电）
  - 尼古拉·特斯拉简史
  - 音乐特斯拉线圈（Musical Tesla Coil）的工作原理
  - 安全注意事项
- 可折叠/展开，不遮挡 3D 场景

### 5.3 Max/MSP 连接状态与消息显示 UI

**连接状态指示器（必须）：**
- 页面右上角显示 WebSocket 连接状态
  - 🟢 已连接 / 🔴 未连接 / 🟡 重连中
- 自动重连机制（断线后每 3 秒重试）

**实时消息监视器面板（必须）：**
- 可展开/折叠的消息日志面板
- 显示最近 50 条收到的消息（滚动显示）
- 每条消息显示：时间戳、类型、参数值
- 示例显示：
  ```
  [12:30:15.023] NOTE ON  | pitch: 60 (C4) | velocity: 100
  [12:30:15.500] NOTE OFF | pitch: 60 (C4)
  [12:30:16.100] CC       | cc: 1 | value: 64
  ```

**当前状态仪表盘（必须）：**
- 当前活跃音符列表（哪些键正在按下）
- 最后一次收到的消息
- 消息接收频率（msg/sec）
- 当前模式显示

---

## 6. 后端功能需求

### 6.1 Express HTTP 服务

- 静态文件托管（前端页面）
- `GET /` → 主页面
- `GET /api/status` → 返回服务器和连接状态

### 6.2 OSC 接收服务

- 监听 UDP 端口 `8000`
- 使用 `osc` 或 `node-osc` 库解析 OSC 消息
- 解析后转为 JSON 格式

### 6.3 WebSocket 服务

- 与 HTTP 共用端口 `3000`（upgrade）
- 收到 OSC 消息后广播给所有 WebSocket 客户端
- 支持心跳检测（ping/pong，30秒间隔）
- 提供模拟测试端点：
  - `GET /api/test/note?pitch=60&velocity=100` → 模拟发送音符消息
  - 方便在没有 Max/MSP 时测试前端

---

## 7. 文件结构

```
tesla-coil-app/
├── package.json
├── server.js                  # Node.js 主服务（Express + WebSocket + OSC）
├── public/                    # 前端静态文件
│   ├── index.html             # 主页面
│   ├── css/
│   │   └── style.css          # 样式
│   ├── js/
│   │   ├── main.js            # 入口：初始化场景和 WebSocket
│   │   ├── tesla-coil.js      # 特斯拉线圈 3D 模型构建
│   │   ├── lightning.js       # 电弧/闪电效果
│   │   ├── websocket.js       # WebSocket 客户端管理
│   │   ├── ui.js              # 消息面板、状态 UI
│   │   └── science-panel.js   # 科普内容面板
│   └── assets/
│       └── textures/          # 贴图资源
├── maxmsp/
│   └── tesla-controller.maxpat  # Max/MSP 示例 Patch
└── README.md
```

---

## 8. 开发阶段

### Phase 1：基础搭建
- [ ] Node.js + Express 服务器
- [ ] WebSocket 服务搭建
- [ ] OSC 接收与转发
- [ ] 前端 WebSocket 连接 + 消息日志面板
- [ ] 测试 API 端点

### Phase 2：3D 场景
- [ ] Three.js 场景初始化（参考 index.html 的结构）
- [ ] 特斯拉线圈几何体建模
- [ ] 基础电弧/闪电动画
- [ ] 音符→电弧参数映射
- [ ] Bloom 后处理

### Phase 3：科普内容 + UI 完善
- [ ] 科普面板内容填充
- [ ] 连接状态指示器
- [ ] 消息仪表盘完善
- [ ] 响应式布局

### Phase 4：Max/MSP 联调
- [ ] 编写 Max/MSP 示例 Patch
- [ ] 端到端测试（弹奏→电弧）
- [ ] 延迟优化
- [ ] 多客户端同步

---

## 9. 关键依赖（package.json）

```json
{
  "name": "tesla-coil-app",
  "version": "1.0.0",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  },
  "dependencies": {
    "express": "^4.18.0",
    "ws": "^8.16.0",
    "osc": "^2.4.4"
  },
  "devDependencies": {
    "nodemon": "^3.0.0"
  }
}
```

---

## 10. 启动方式

```bash
# 1. 安装依赖
npm install

# 2. 启动服务
npm run dev

# 3. 打开浏览器
# http://localhost:3000

# 4. Max/MSP 中配置 udpsend 目标为 127.0.0.1:8000

# 5. （可选）无 Max/MSP 时使用测试 API
# http://localhost:3000/api/test/note?pitch=60&velocity=100
```

---

## 11. 注意事项

- Three.js 从 CDN 引入（同 index.html 的做法），或用 npm 安装后打包
- WebSocket 重连逻辑必须健壮，Max/MSP 可能频繁重启
- OSC 消息解析要做容错处理（格式不对时不能崩溃）
- 电弧动画性能要注意——同时太多电弧时需要做上限控制（建议最多 10 条）
- MIDI pitch 到音名的转换参考：`C4 = 60`，公式 `noteNames[pitch % 12] + Math.floor(pitch / 12 - 1)`


  OSC 地址   │                        参数                         │ 转发给前端的消息类型 │                                                                                                                             ├─────────────┼─────────────────────────────────────────────────────┼──────────────────────┤                                                                                                                           
  │ /note/on    │ args[0] = pitch (0-127), args[1] = velocity (0-127) │ note_on              │                                                                                                                           
  ├─────────────┼─────────────────────────────────────────────────────┼──────────────────────┤
  │ /note/off   │ args[0] = pitch (0-127)                             │ note_off             │
  ├─────────────┼─────────────────────────────────────────────────────┼──────────────────────┤
  │ /control    │ args[0] = cc (0-127), args[1] = value (0-127)       │ control_change       │
  ├─────────────┼─────────────────────────────────────────────────────┼──────────────────────┤
  │ /tesla/mode │ args[0] = mode (字符串, 如 'single')                │ mode_change     