#!/bin/bash

# 文件处理服务启动脚本
# 使用方法: ./start.sh [start|stop|restart|status|dev]

SERVICE_NAME="file-processor-service"
NODE_APP="src/app.js"
PID_FILE="/tmp/${SERVICE_NAME}.pid"
LOG_FILE="app.log"

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 打印带颜色的信息
print_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 检查服务是否运行
is_running() {
    if [ -f "$PID_FILE" ]; then
        local pid=$(cat "$PID_FILE")
        if ps -p $pid > /dev/null 2>&1; then
            return 0
        else
            rm -f "$PID_FILE"
            return 1
        fi
    fi
    return 1
}

# 获取服务PID
get_pid() {
    if [ -f "$PID_FILE" ]; then
        cat "$PID_FILE"
    else
        echo ""
    fi
}

# 启动服务
start_service() {
    if is_running; then
        print_warning "服务已在运行中 (PID: $(get_pid))"
        return 1
    fi
    
    print_info "启动 $SERVICE_NAME..."
    
    # 检查依赖
    if ! command -v node &> /dev/null; then
        print_error "Node.js 未安装"
        return 1
    fi
    
    # 安装依赖（如果需要）
    if [ ! -d "node_modules" ]; then
        print_info "安装依赖包..."
        npm install
    fi
    
    # 启动服务
    nohup node "$NODE_APP" > "$LOG_FILE" 2>&1 &
    local pid=$!
    echo $pid > "$PID_FILE"
    
    # 等待一下检查是否启动成功
    sleep 2
    if is_running; then
        print_success "$SERVICE_NAME 启动成功 (PID: $pid)"
        print_info "日志文件: $LOG_FILE"
    else
        print_error "$SERVICE_NAME 启动失败"
        return 1
    fi
}

# 停止服务
stop_service() {
    if ! is_running; then
        print_warning "服务未运行"
        return 1
    fi
    
    local pid=$(get_pid)
    print_info "停止 $SERVICE_NAME (PID: $pid)..."
    
    kill $pid
    
    # 等待进程结束
    local count=0
    while is_running && [ $count -lt 10 ]; do
        sleep 1
        count=$((count + 1))
    done
    
    if is_running; then
        print_warning "正常停止失败，强制终止..."
        kill -9 $pid
        sleep 1
    fi
    
    rm -f "$PID_FILE"
    print_success "$SERVICE_NAME 已停止"
}

# 重启服务
restart_service() {
    print_info "重启 $SERVICE_NAME..."
    stop_service
    sleep 1
    start_service
}

# 查看服务状态
status_service() {
    echo "=== $SERVICE_NAME 状态 ==="
    if is_running; then
        local pid=$(get_pid)
        print_success "服务运行中 (PID: $pid)"
        
        # 显示内存使用情况
        if command -v ps &> /dev/null; then
            echo ""
            echo "内存使用情况:"
            ps -p $pid -o pid,ppid,cmd,%mem,%cpu --no-headers
        fi
        
        # 显示端口监听情况
        if command -v netstat &> /dev/null; then
            echo ""
            echo "端口监听情况:"
            netstat -tlnp 2>/dev/null | grep $pid || echo "无法获取端口信息"
        fi
    else
        print_error "服务未运行"
    fi
    
    # 显示最近的日志
    if [ -f "$LOG_FILE" ]; then
        echo ""
        echo "最近日志 (最后10行):"
        echo "===================="
        tail -n 10 "$LOG_FILE"
    fi
}

# 开发模式启动
dev_service() {
    if is_running; then
        print_warning "请先停止生产服务"
        return 1
    fi
    
    print_info "以开发模式启动 $SERVICE_NAME..."
    
    if ! command -v nodemon &> /dev/null; then
        print_warning "nodemon 未安装，使用普通模式启动"
        node "$NODE_APP"
    else
        nodemon "$NODE_APP"
    fi
}

# 查看日志
logs_service() {
    if [ -f "$LOG_FILE" ]; then
        print_info "实时查看日志 (Ctrl+C 退出):"
        tail -f "$LOG_FILE"
    else
        print_error "日志文件不存在: $LOG_FILE"
    fi
}

# 清理日志
clean_logs() {
    if [ -f "$LOG_FILE" ]; then
        > "$LOG_FILE"
        print_success "日志文件已清理"
    else
        print_warning "日志文件不存在"
    fi
}

# 显示帮助信息
show_help() {
    echo "用法: $0 {start|stop|restart|status|dev|logs|clean-logs|help}"
    echo ""
    echo "命令说明:"
    echo "  start      启动服务"
    echo "  stop       停止服务"
    echo "  restart    重启服务"
    echo "  status     查看服务状态"
    echo "  dev        开发模式启动"
    echo "  logs       实时查看日志"
    echo "  clean-logs 清理日志文件"
    echo "  help       显示帮助信息"
    echo ""
    echo "示例:"
    echo "  $0 start     # 启动服务"
    echo "  $0 restart   # 重启服务"
    echo "  $0 status    # 查看状态"
}

# 主程序
case "${1:-help}" in
    start)
        start_service
        ;;
    stop)
        stop_service
        ;;
    restart)
        restart_service
        ;;
    status)
        status_service
        ;;
    dev)
        dev_service
        ;;
    logs)
        logs_service
        ;;
    clean-logs)
        clean_logs
        ;;
    help|--help|-h)
        show_help
        ;;
    *)
        print_error "未知命令: $1"
        show_help
        exit 1
        ;;
esac