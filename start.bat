@echo off
chcp 65001 >nul
title Java2Python 学习工具

echo ╔══════════════════════════════════════════════════════╗
echo ║        Java2Python 学习工具 - 启动中...              ║
echo ╚══════════════════════════════════════════════════════╝

REM 检查 Python3
python3 --version >nul 2>&1
if errorlevel 1 (
    python --version >nul 2>&1
    if errorlevel 1 (
        echo ❌ 错误: 未找到 Python，请先安装 Python3
        pause
        exit /b 1
    )
    set PYTHON_CMD=python
) else (
    set PYTHON_CMD=python3
)

REM 切换到脚本所在目录
cd /d "%~dp0"

REM 启动代理服务器
echo 🚀 启动代理服务器 (端口 9000)...
start /b %PYTHON_CMD% proxy.py

REM 等待代理启动
timeout /t 2 /nobreak >nul

REM 启动前端服务器
echo 🌐 启动前端服务器 (端口 8080)...
start /b %PYTHON_CMD% -m http.server 8080

echo.
echo ╔══════════════════════════════════════════════════════╗
echo ║  ✅ 启动成功！                                       ║
echo ╠══════════════════════════════════════════════════════╣
echo ║  访问地址: http://localhost:8080                     ║
echo ║                                                      ║
echo ║  首次使用请在设置中配置:                              ║
echo ║  - Endpoint: http://localhost:9000                   ║
echo ║  - API Key: 你的密钥                                 ║
echo ║  - 模型: glm-5 或其他模型                             ║
echo ╠══════════════════════════════════════════════════════╣
echo ║  关闭此窗口即可停止所有服务                          ║
echo ╚══════════════════════════════════════════════════════╝

REM 自动打开浏览器
timeout /t 2 /nobreak >nul
start http://localhost:8080

REM 保持运行
pause
