#!/bin/bash
# Java2Python 学习工具 - 一键启动脚本

echo "╔══════════════════════════════════════════════════════╗"
echo "║        Java2Python 学习工具 - 启动中...              ║"
echo "╚══════════════════════════════════════════════════════╝"

# 检查 Python3
if ! command -v python3 &> /dev/null; then
    echo "❌ 错误: 未找到 python3，请先安装 Python3"
    exit 1
fi

# 获取脚本所在目录
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

# 检查配置文件
if [ ! -f "proxy.conf" ]; then
    echo "⚠️  未找到 proxy.conf，将使用默认配置"
fi

# 清理旧进程
echo "📋 清理旧进程..."
lsof -ti:8080 | xargs kill -9 2>/dev/null
lsof -ti:9000 | xargs kill -9 2>/dev/null

# 启动代理服务器
echo "🚀 启动代理服务器..."
python3 proxy.py &
PROXY_PID=$!
sleep 2

# 启动前端服务器
echo "🌐 启动前端服务器..."
python3 -m http.server 8080 &
FRONTEND_PID=$!

sleep 1

echo ""
echo "╔══════════════════════════════════════════════════════╗"
echo "║  ✅ 启动成功！                                       ║"
echo "╠══════════════════════════════════════════════════════╣"
echo "║  🌐 访问地址: http://localhost:8080                  ║"
echo "║                                                      ║"
echo "║  📝 首次使用请在设置中配置:                           ║"
echo "║     - Endpoint: http://localhost:9000                ║"
echo "║     - API Key: 你的密钥                              ║"
echo "║     - 模型: 你使用的模型名称                          ║"
echo "║                                                      ║"
echo "║  ⚙️  修改代理目标: 编辑 proxy.conf 后重启            ║"
echo "╠══════════════════════════════════════════════════════╣"
echo "║  按 Ctrl+C 停止所有服务                              ║"
echo "╚══════════════════════════════════════════════════════╝"

# 尝试自动打开浏览器
if command -v open &> /dev/null; then
    open http://localhost:8080
elif command -v xdg-open &> /dev/null; then
    xdg-open http://localhost:8080
fi

# 等待用户中断
trap "echo ''; echo '🛑 正在停止服务...'; kill $PROXY_PID $FRONTEND_PID 2>/dev/null; exit 0" INT TERM

# 保持运行
wait