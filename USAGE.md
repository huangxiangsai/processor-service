# 服务管理使用说明

## 🚀 快速使用

### 最简单的方式
```bash
# 启动服务
./run.sh start

# 重启服务  
./restart.sh

# 查看状态
./run.sh status

# 停止服务
./run.sh stop
```

## 📋 所有可用命令

### 1. 使用 run.sh 脚本（推荐）
```bash
./run.sh start    # 启动服务
./run.sh stop     # 停止服务
./run.sh restart  # 重启服务
./run.sh status   # 查看服务状态
./run.sh logs     # 实时查看日志
./run.sh dev      # 开发模式启动
./run.sh help     # 显示帮助
```

### 2. 使用快速重启脚本
```bash
./restart.sh      # 快速重启服务
```

### 3. 使用 npm 命令
```bash
npm start         # 启动服务（前台运行）
npm run dev       # 开发模式
npm run restart   # 重启服务
npm run stop      # 停止服务
npm run status    # 查看状态
npm run logs      # 查看日志
npm run serve     # 后台启动服务
```

### 4. 使用 PM2（生产环境推荐）
```bash
# 安装 PM2（如果没有）
npm install -g pm2

# PM2 命令
npm run pm2:start    # 启动
npm run pm2:restart  # 重启
npm run pm2:stop     # 停止
npm run pm2:logs     # 查看日志

# 或直接使用 PM2
pm2 start src/app.js --name file-processor-service
pm2 restart file-processor-service
pm2 logs file-processor-service
```

## 🔧 故障排除

### 服务启动失败
```bash
# 1. 检查端口是否被占用
netstat -tlnp | grep 3000

# 2. 查看详细日志
cat app.log

# 3. 检查依赖是否安装
npm install

# 4. 强制停止所有相关进程
pkill -f "node src/app.js"
```

### 权限问题
```bash
# 确保脚本有执行权限
chmod +x run.sh restart.sh

# 如果仍有问题，直接使用 bash
bash run.sh start
bash restart.sh
```

### 端口冲突
```bash
# 查找占用端口3000的进程
lsof -i :3000

# 杀死占用进程
kill -9 <PID>

# 或修改 .env 文件中的端口
echo "PORT=3001" >> .env
```

## 📊 监控和日志

### 查看服务状态
```bash
./run.sh status     # 详细状态信息
ps aux | grep node  # 查看所有 Node.js 进程
```

### 查看日志
```bash
./run.sh logs       # 实时日志
tail -f app.log     # 直接查看日志文件
tail -100 app.log   # 查看最近100行日志
```

### 清理日志
```bash
> app.log           # 清空日志文件
rm -f service.pid   # 清理PID文件
```

## 🎯 推荐使用方式

### 开发环境
```bash
./run.sh dev        # 自动重启开发模式
```

### 测试环境
```bash
./run.sh start      # 启动服务
./run.sh logs       # 监控日志
```

### 生产环境
```bash
# 方式1: 使用 PM2
npm install -g pm2
npm run pm2:start

# 方式2: 使用脚本
./run.sh start
```

### 快速重启（最常用）
```bash
./restart.sh        # 一键重启
```

## ⚡ 常用组合命令

### 重启并查看日志
```bash
./restart.sh && ./run.sh logs
```

### 部署新版本
```bash
git pull && npm install && ./restart.sh
```

### 检查服务健康状态
```bash
./run.sh status && curl -s http://localhost:3000/api/status
```