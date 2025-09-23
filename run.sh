#!/bin/bash

# 简化的文件处理服务管理脚本
SERVICE_NAME="file-processor-service"
NODE_APP="src/app.js"
PID_FILE="service.pid"

# 检查服务是否运行
is_running() {
    if [ -f "$PID_FILE" ]; then
        PID=$(cat "$PID_FILE")
        if kill -0 "$PID" 2>/dev/null; then
            return 0
        else
            rm -f "$PID_FILE"
        fi
    fi
    return 1
}

# 启动服务
start() {
    if is_running; then
        echo "服务已在运行中 (PID: $(cat $PID_FILE))"
        return 1
    fi
    
    echo "启动 $SERVICE_NAME..."
    
    # 检查 Node.js
    if ! command -v node >/dev/null 2>&1; then
        echo "错误: Node.js 未安装"
        return 1
    fi
    
    # 检查应用文件
    if [ ! -f "$NODE_APP" ]; then
        echo "错误: 找不到应用文件 $NODE_APP"
        return 1
    fi
    
    # 启动服务
    nohup node "$NODE_APP" > app.log 2>&1 &
    PID=$!
    echo $PID > "$PID_FILE"
    
    sleep 2
    if is_running; then
        echo "服务启动成功 (PID: $PID)"
        echo "日志文件: app.log"
    else
        echo "服务启动失败"
        return 1
    fi
}

# 停止服务
stop() {
    if ! is_running; then
        echo "服务未运行"
        return 1
    fi
    
    PID=$(cat "$PID_FILE")
    echo "停止服务 (PID: $PID)..."
    
    kill "$PID"
    
    # 等待进程结束
    for i in {1..10}; do
        if ! kill -0 "$PID" 2>/dev/null; then
            break
        fi
        sleep 1
    done
    
    if kill -0 "$PID" 2>/dev/null; then
        echo "强制终止进程..."
        kill -9 "$PID"
    fi
    
    rm -f "$PID_FILE"
    echo "服务已停止"
}

# 重启服务
restart() {
    echo "重启服务..."
    stop
    sleep 1
    start
}

# 查看状态
status() {
    echo "=== 服务状态 ==="
    if is_running; then
        PID=$(cat "$PID_FILE")
        echo "服务运行中 (PID: $PID)"
        
        # 显示进程信息
        if command -v ps >/dev/null; then
            echo ""
            echo "进程信息:"
            ps -p "$PID" -o pid,ppid,cmd,%mem,%cpu 2>/dev/null || echo "无法获取进程信息"
        fi
    else
        echo "服务未运行"
    fi
    
    # 显示最近日志
    if [ -f "app.log" ]; then
        echo ""
        echo "最近日志:"
        echo "=========="
        tail -n 5 app.log
    fi
}

# 查看日志
logs() {
    if [ -f "app.log" ]; then
        echo "实时查看日志 (按 Ctrl+C 退出):"
        tail -f app.log
    else
        echo "日志文件不存在"
    fi
}

# 开发模式
dev() {
    if is_running; then
        echo "请先停止生产服务: $0 stop"
        return 1
    fi
    
    echo "以开发模式启动服务..."
    if command -v nodemon >/dev/null 2>&1; then
        nodemon "$NODE_APP"
    else
        echo "nodemon 未安装，使用普通模式"
        node "$NODE_APP"
    fi
}

# 显示帮助
help() {
    echo "用法: $0 {start|stop|restart|status|logs|dev|help}"
    echo ""
    echo "命令:"
    echo "  start   - 启动服务"
    echo "  stop    - 停止服务"  
    echo "  restart - 重启服务"
    echo "  status  - 查看状态"
    echo "  logs    - 查看日志"
    echo "  dev     - 开发模式"
    echo "  help    - 显示帮助"
}

# 主程序
case "${1:-help}" in
    start)
        start
        ;;
    stop)
        stop
        ;;
    restart)
        restart
        ;;
    status)
        status
        ;;
    logs)
        logs
        ;;
    dev)
        dev
        ;;
    help|--help|-h)
        help
        ;;
    *)
        echo "未知命令: $1"
        help
        exit 1
        ;;
esac