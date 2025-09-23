#!/bin/bash

# 文件处理服务管理脚本 - 支持多种部署方式
# 使用方法: ./service.sh [method] [action]
# method: pm2, systemd, docker, manual
# action: start, stop, restart, status, logs

SERVICE_NAME="file-processor-service"
WORK_DIR=$(pwd)

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
print_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
print_warning() { echo -e "${YELLOW}[WARNING]${NC} $1"; }
print_error() { echo -e "${RED}[ERROR]${NC} $1"; }

# PM2 方式管理
pm2_manage() {
    local action=$1
    
    if ! command -v pm2 &> /dev/null; then
        print_error "PM2 未安装，请先安装: npm install -g pm2"
        return 1
    fi
    
    case $action in
        start)
            print_info "使用 PM2 启动服务..."
            pm2 start pm2.config.js --env production
            ;;
        stop)
            print_info "停止 PM2 服务..."
            pm2 stop $SERVICE_NAME
            ;;
        restart)
            print_info "重启 PM2 服务..."
            pm2 restart $SERVICE_NAME
            ;;
        status)
            pm2 status $SERVICE_NAME
            ;;
        logs)
            pm2 logs $SERVICE_NAME --lines 50
            ;;
        delete)
            print_info "删除 PM2 服务..."
            pm2 delete $SERVICE_NAME
            ;;
        *)
            print_error "未知的 PM2 操作: $action"
            return 1
            ;;
    esac
}

# SystemD 方式管理
systemd_manage() {
    local action=$1
    local service_file="/etc/systemd/system/${SERVICE_NAME}.service"
    
    case $action in
        install)
            print_info "安装 SystemD 服务..."
            sudo tee $service_file > /dev/null <<EOF
[Unit]
Description=File Processor Service
After=network.target

[Service]
Type=simple
User=$USER
WorkingDirectory=$WORK_DIR
Environment=NODE_ENV=production
ExecStart=/usr/bin/node src/app.js
Restart=on-failure
RestartSec=10
StandardOutput=syslog
StandardError=syslog
SyslogIdentifier=$SERVICE_NAME

[Install]
WantedBy=multi-user.target
EOF
            sudo systemctl daemon-reload
            sudo systemctl enable $SERVICE_NAME
            print_success "SystemD 服务安装完成"
            ;;
        start)
            print_info "启动 SystemD 服务..."
            sudo systemctl start $SERVICE_NAME
            ;;
        stop)
            print_info "停止 SystemD 服务..."
            sudo systemctl stop $SERVICE_NAME
            ;;
        restart)
            print_info "重启 SystemD 服务..."
            sudo systemctl restart $SERVICE_NAME
            ;;
        status)
            sudo systemctl status $SERVICE_NAME
            ;;
        logs)
            sudo journalctl -u $SERVICE_NAME -f --lines=50
            ;;
        uninstall)
            print_info "卸载 SystemD 服务..."
            sudo systemctl stop $SERVICE_NAME
            sudo systemctl disable $SERVICE_NAME
            sudo rm -f $service_file
            sudo systemctl daemon-reload
            print_success "SystemD 服务已卸载"
            ;;
        *)
            print_error "未知的 SystemD 操作: $action"
            return 1
            ;;
    esac
}

# Docker 方式管理
docker_manage() {
    local action=$1
    local container_name=$SERVICE_NAME
    local image_name="${SERVICE_NAME}:latest"
    
    if ! command -v docker &> /dev/null; then
        print_error "Docker 未安装"
        return 1
    fi
    
    case $action in
        build)
            print_info "构建 Docker 镜像..."
            if [ ! -f "Dockerfile" ]; then
                create_dockerfile
            fi
            docker build -t $image_name .
            ;;
        start)
            print_info "启动 Docker 容器..."
            docker run -d \
                --name $container_name \
                -p 3000:3000 \
                -v $(pwd)/uploads:/app/uploads \
                -v $(pwd)/temp:/app/temp \
                -v $(pwd)/public:/app/public \
                --restart unless-stopped \
                $image_name
            ;;
        stop)
            print_info "停止 Docker 容器..."
            docker stop $container_name
            ;;
        restart)
            print_info "重启 Docker 容器..."
            docker restart $container_name
            ;;
        status)
            docker ps -f name=$container_name
            ;;
        logs)
            docker logs -f --tail=50 $container_name
            ;;
        remove)
            print_info "删除 Docker 容器..."
            docker stop $container_name 2>/dev/null || true
            docker rm $container_name 2>/dev/null || true
            ;;
        *)
            print_error "未知的 Docker 操作: $action"
            return 1
            ;;
    esac
}

# 创建 Dockerfile
create_dockerfile() {
    cat > Dockerfile <<EOF
FROM node:18-alpine

# 安装系统依赖
RUN apk add --no-cache \\
    imagemagick \\
    poppler-utils \\
    p7zip \\
    && rm -rf /var/cache/apk/*

WORKDIR /app

# 复制依赖文件
COPY package*.json ./

# 安装依赖
RUN npm ci --only=production

# 复制源代码
COPY . .

# 创建必要目录
RUN mkdir -p uploads temp public/extracted public/single-pages logs

# 暴露端口
EXPOSE 3000

# 启动命令
CMD ["npm", "start"]
EOF
    print_success "Dockerfile 已创建"
}

# 手动方式管理（使用内置启动脚本）
manual_manage() {
    local action=$1
    ./start.sh $action
}

# 显示帮助信息
show_help() {
    echo "文件处理服务管理脚本"
    echo ""
    echo "用法: $0 [method] [action]"
    echo ""
    echo "管理方式 (method):"
    echo "  pm2      - 使用 PM2 进程管理器"
    echo "  systemd  - 使用 SystemD 系统服务"
    echo "  docker   - 使用 Docker 容器"
    echo "  manual   - 手动管理 (默认)"
    echo ""
    echo "操作 (action):"
    echo "  start    - 启动服务"
    echo "  stop     - 停止服务"
    echo "  restart  - 重启服务"
    echo "  status   - 查看状态"
    echo "  logs     - 查看日志"
    echo ""
    echo "特殊操作:"
    echo "  pm2 delete       - 删除 PM2 服务"
    echo "  systemd install  - 安装 SystemD 服务"
    echo "  systemd uninstall- 卸载 SystemD 服务"
    echo "  docker build     - 构建 Docker 镜像"
    echo "  docker remove    - 删除 Docker 容器"
    echo ""
    echo "示例:"
    echo "  $0 pm2 start     # 使用 PM2 启动"
    echo "  $0 systemd install # 安装为系统服务"
    echo "  $0 docker build  # 构建 Docker 镜像"
    echo "  $0 manual restart # 手动重启"
}

# 主程序
METHOD=${1:-manual}
ACTION=${2:-help}

case $METHOD in
    pm2)
        pm2_manage $ACTION
        ;;
    systemd)
        systemd_manage $ACTION
        ;;
    docker)
        docker_manage $ACTION
        ;;
    manual)
        manual_manage $ACTION
        ;;
    help|--help|-h)
        show_help
        ;;
    *)
        if [ -z "$2" ]; then
            # 如果只有一个参数，当作 action 处理，使用默认的 manual 方式
            manual_manage $METHOD
        else
            print_error "未知的管理方式: $METHOD"
            show_help
            exit 1
        fi
        ;;
esac