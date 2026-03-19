# Java2Python 学习工具

一个帮助 Java 开发者快速学习 Python 的交互式学习工具，通过 AI 智能转换 Java 代码为 Python 并提供详细注解。

# 优势
能随时在输入框问出你的疑惑,而学习资料无法做到

## ✨ 功能特性

- **📚 9 大知识分类** - 涵盖基础知识、数据结构、异常处理、多线程、文件处理、Web 开发、配置读写、数据库操作、网络请求
- **🤖 AI 智能转换** - 将 Java 代码转换为 Python 并提供关键差异注解
- **📝 笔记收藏** - 收藏学习内容，支持导出为 Markdown 文件
- **📈 难度递进** - 支持生成更复杂的代码示例
- **🎯 新手引导** - 首次使用自动展示功能引导

## 🚀 快速开始

### 环境要求

- Python 3.6+（用于启动本地服务器）
- 现代浏览器（Chrome、Firefox、Safari、Edge）
- AI API 密钥（支持 OpenAI 兼容接口）

### 说明
- 由于本地启动要调用AI地址，存在端口不一致，前端无法跨域,所以加了一个静态代理服务器 固定9000端口,前端8080端口调用代理9000端口,代理服务再调用AI地址

### 一键启动

**macOS / Linux:**
```bash
chmod +x start.sh
./start.sh
```

**Windows:**
```cmd
start.bat
```

启动成功后会自动打开浏览器访问 `http://localhost:8080`

### 手动启动

如需自定义端口或调试，可手动启动：

```bash
# 启动代理服务器（端口 9000）
python3 proxy.py

# 新开终端，启动前端服务器（端口 8080）
python3 -m http.server 8080
```

然后访问 `http://localhost:8080`

## ⚙️ 配置说明

### API 配置

首次使用需要配置 API：

1. 点击右上角 ⚙️ 设置按钮
2. 填写以下信息：
   - **Endpoint**: `http://localhost:9000`（使用本地代理）
   - **API Key**: 你的 AI API 密钥
   - **模型**: 模型名称（如 `glm-5`、`gpt-4`）

### 修改代理目标

编辑 `proxy.conf` 文件修改代理目标地址：

```ini
# 目标 API 地址
API_BASE=http://your-api-server:port/api

# 代理端口
PROXY_PORT=9000

# 默认模型
DEFAULT_MODEL=glm-5
```

也可通过环境变量覆盖：
```bash
API_BASE=https://api.openai.com python3 proxy.py
```

## 📖 使用指南

### 基本流程

1. **选择知识点** - 左侧知识库选择要学习的 Java 知识点
2. **查看代码** - 中间答题区显示 Java 示例代码
3. **编辑修改** - 可修改代码或添加疑问
4. **发送转换** - 点击发送，AI 生成 Python 代码和注解
5. **收藏笔记** - 点击收藏按钮保存学习内容

### 快捷键

- `Ctrl/Cmd + Enter` - 快速发送

### 笔记管理

- 点击右上角笔记按钮查看所有收藏
- 支持导出单个笔记或全部笔记（Markdown 格式）

## 📁 目录结构

```
java2python/
├── index.html          # 主页面
├── proxy.py            # API 代理服务器
├── proxy.conf          # 代理配置文件
├── start.sh            # macOS/Linux 启动脚本
├── start.bat           # Windows 启动脚本
├── css/
│   └── style.css       # 样式文件
├── js/
│   ├── app.js          # 主应用逻辑
│   ├── ai.js           # AI 交互模块
│   ├── editor.js       # 编辑器模块
│   ├── knowledge.js    # 知识库模块
│   └── storage.js      # 本地存储模块
└── data/
    └── knowledge.json  # 知识库数据（90+ 示例）
```

## 🔧 高级配置

### 使用外部 API 服务

如果使用外部 API 服务（无需本地代理）：

1. 直接在设置中填写完整的 API 地址
   - 例如：`https://api.openai.com/v1/chat/completions`
2. 填写对应的 API Key 和模型名称

**注意**：外部 API 可能遇到 CORS 跨域问题，建议使用本地代理。

### 代理服务器支持的格式

代理服务器自动转换：
- OpenAI 格式 → Anthropic 格式（Claude API）
- 路径映射：`/v1/chat/completions` → `/v1/messages`

## ❓ 常见问题

### 1. 启动失败，提示端口占用

修改 `proxy.conf` 中的 `PROXY_PORT` 和启动脚本中的前端端口（默认 8080）。

### 2. 连接超时或失败

- 检查 `proxy.conf` 中的 `API_BASE` 是否正确
- 确认 API 服务可访问
- 查看终端错误日志

### 3. CORS 跨域错误

确保：
- 使用本地代理（Endpoint 填写 `http://localhost:9000`）
- 代理服务器已启动

### 4. 首次使用没有反应

- 点击设置按钮配置 API
- 检查浏览器控制台是否有错误信息

## 🛠️ 技术栈

- **前端**: 纯 HTML/CSS/JavaScript（无框架依赖）
- **后端**: Python 3 标准库（http.server）
- **API**: OpenAI 兼容格式，支持流式输出

## python学习资料
这个仓库有系统性的学习资料
https://github.com/walter201230/Python

## 📄 许可证

MIT License

---

**提示**：本项目仅供学习交流使用，请勿用于商业目的。API 密钥请妥善保管，不要泄露给他人。
