#!/bin/bash

# 快速重启脚本
echo "正在重启文件处理服务..."

# 停止现有进程
pkill -f "node src/app.js"
sleep 2

# 确保进程完全停止
pkill -9 -f "node src/app.js" 2>/dev/null
sleep 1

# 清理PID文件
rm -f service.pid

# 启动新进程
echo "启动服务..."
nohup node src/app.js > app.log 2>&1 &
NEW_PID=$!

# 保存PID
echo $NEW_PID > service.pid

echo "服务已重启 (新PID: $NEW_PID)"
echo "日志文件: app.log"

# 检查是否启动成功
sleep 3
if kill -0 $NEW_PID 2>/dev/null; then
    echo "✅ 服务启动成功"
else
    echo "❌ 服务启动失败，请检查日志"
    tail -10 app.log
fi