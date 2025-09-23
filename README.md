# 文件处理服务

为微信小程序提供RAR解压、PDF/DOC转图片功能的Node.js后端服务。

## 功能特性

- ✅ RAR文件解压（支持密码保护）
- ✅ PDF按页转图片
- ✅ DOC/DOCX按页转图片
- ✅ 批量文件处理
- ✅ 文件上传管理
- ✅ 自动清理临时文件
- ✅ 速率限制和安全防护

## 系统要求

### 必需软件
- Node.js >= 16.0.0
- npm 或 yarn

### 系统依赖
- **unrar** 或 **7z** (用于RAR解压)
- **LibreOffice** (用于DOC转换)

#### Ubuntu/Debian 安装依赖
```bash
# 安装unrar和7z
sudo apt-get update
sudo apt-get install unrar p7zip-full

# 安装LibreOffice
sudo apt-get install libreoffice
```

#### CentOS/RHEL 安装依赖
```bash
# 安装unrar和7z
sudo yum install epel-release
sudo yum install unrar p7zip

# 安装LibreOffice
sudo yum install libreoffice
```

#### macOS 安装依赖
```bash
# 使用Homebrew
brew install unrar p7zip libreoffice
```

## 快速开始

### 1. 克隆并安装
```bash
git clone <repository-url>
cd file-processor-service
npm install
```

### 2. 环境配置
```bash
cp .env.example .env
# 编辑 .env 文件配置参数
```

### 3. 启动服务

#### 方式一：使用启动脚本（推荐）
```bash
# 启动服务
./start.sh start

# 重启服务
./start.sh restart

# 停止服务
./start.sh stop

# 查看状态
./start.sh status

# 开发模式
./start.sh dev

# 查看日志
./start.sh logs
```

#### 方式二：使用 npm 命令
```bash
# 开发模式
npm run dev

# 生产模式
npm start

# 重启服务
npm run restart

# 停止服务
npm run stop

# 查看状态
npm run status
```

#### 方式三：使用服务管理脚本
```bash
# PM2 方式
./service.sh pm2 start
./service.sh pm2 restart
./service.sh pm2 status

# SystemD 方式（需要 root 权限）
./service.sh systemd install
./service.sh systemd start
./service.sh systemd status

# Docker 方式
./service.sh docker build
./service.sh docker start
./service.sh docker status
```

服务将在 http://localhost:3000 启动

## API 接口

### 文件上传

#### 单文件上传
```
POST /api/upload
Content-Type: multipart/form-data

参数:
- file: 文件 (支持 .rar, .pdf, .doc, .docx)
```

#### 批量上传
```
POST /api/upload/batch
Content-Type: multipart/form-data

参数:
- files: 文件数组 (最多10个)
```

### RAR解压

#### 解压RAR文件
```
POST /api/extract
Content-Type: application/json

{
  "filename": "example.rar",
  "password": "optional_password",
  "outputSubDir": "optional_subdir"
}
```

#### 获取RAR信息
```
POST /api/extract/info
Content-Type: application/json

{
  "filename": "example.rar"
}
```

### PDF转图片

#### 转换整个PDF
```
POST /api/convert/pdf
Content-Type: application/json

{
  "filename": "example.pdf",
  "options": {
    "format": "png",
    "quality": 85,
    "density": 150,
    "outputSubDir": "optional_subdir",
    "pageRange": {
      "start": 1,
      "end": 10
    }
  }
}
```

#### 转换单页
```
POST /api/convert/pdf/page
Content-Type: application/json

{
  "filename": "example.pdf",
  "pageNumber": 1,
  "options": {
    "format": "png",
    "quality": 85
  }
}
```

### DOC转图片

#### 转换DOC文件
```
POST /api/convert/doc
Content-Type: application/json

{
  "filename": "example.docx",
  "options": {
    "format": "png",
    "quality": 85,
    "density": 150,
    "outputSubDir": "optional_subdir"
  }
}
```

#### 批量转换
```
POST /api/convert/batch
Content-Type: application/json

{
  "files": ["file1.pdf", "file2.docx"],
  "type": "pdf",
  "options": {
    "format": "png",
    "quality": 85
  }
}
```

### 服务状态
```
GET /api/status
```

## 配置说明

### 环境变量
- `PORT`: 服务端口 (默认: 3000)
- `NODE_ENV`: 环境模式 (development/production)
- `MAX_FILE_SIZE`: 最大文件大小 (字节)
- `UPLOAD_DIR`: 上传目录
- `TEMP_DIR`: 临时目录
- `OUTPUT_DIR`: 输出目录

### 文件限制
- 单文件最大: 50MB
- 支持格式: RAR, PDF, DOC, DOCX
- 批量上传最多: 10个文件

## 目录结构

```
file-processor-service/
├── src/                 # 源代码
│   ├── config/         # 配置文件
│   ├── controllers/    # 路由控制器
│   ├── services/       # 业务逻辑
│   ├── middleware/     # 中间件
│   ├── utils/          # 工具函数
│   └── app.js          # 应用入口
├── test/               # 测试相关
│   ├── test.js         # 主测试脚本
│   ├── test_*.js       # 功能测试脚本
│   └── test.*          # 测试文件
├── docs/               # 文档
│   ├── CODEBUDDY.md    # 开发文档
│   └── API.md         # API接口文档
├── uploads/            # 上传文件目录
├── temp/               # 临时文件目录
├── public/             # 输出文件目录
└── package.json
```

## 错误处理

服务返回标准的HTTP状态码和JSON错误信息：

```json
{
  "error": "错误类型",
  "message": "详细错误信息"
}
```

常见错误码：
- 400: 请求参数错误
- 404: 文件不存在
- 413: 文件大小超限
- 422: 文件处理失败
- 500: 服务器内部错误

## 开发

### 运行测试
```bash
npm test
```

### 代码格式化
```bash
npm run lint
```

## 部署

### 1. 简单部署（推荐）
使用内置的启动脚本，支持自动重启和状态监控：
```bash
# 启动服务
./start.sh start

# 设置开机自启动（可选）
echo "$(pwd)/start.sh start" >> ~/.bashrc
```

### 2. PM2 部署（生产环境推荐）
```bash
# 安装 PM2
npm install -g pm2

# 使用配置文件启动
pm2 start pm2.config.js --env production

# 或使用脚本管理
./service.sh pm2 start

# 设置开机启动
pm2 startup
pm2 save
```

### 3. SystemD 部署（Linux 系统服务）
```bash
# 安装为系统服务
./service.sh systemd install

# 启动服务
./service.sh systemd start

# 设置开机启动（自动完成）
```

### 4. Docker 部署
```bash
# 构建镜像
./service.sh docker build

# 启动容器
./service.sh docker start

# 或使用 docker-compose
docker-compose up -d
```

### 5. 手动部署
```dockerfile
FROM node:18-alpine

# 安装系统依赖
RUN apk add --no-cache \
    imagemagick \
    poppler-utils \
    p7zip \
    && rm -rf /var/cache/apk/*

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

## 服务管理

### 启动脚本命令
```bash
./start.sh start      # 启动服务
./start.sh stop       # 停止服务
./start.sh restart    # 重启服务
./start.sh status     # 查看状态
./start.sh dev        # 开发模式
./start.sh logs       # 查看日志
./start.sh clean-logs # 清理日志
```

### 服务管理脚本命令
```bash
# PM2 管理
./service.sh pm2 start|stop|restart|status|logs|delete

# SystemD 管理
./service.sh systemd install|start|stop|restart|status|logs|uninstall

# Docker 管理
./service.sh docker build|start|stop|restart|status|logs|remove

# 手动管理
./service.sh manual start|stop|restart|status|logs
```

### NPM 脚本命令
```bash
npm start           # 启动服务
npm run dev         # 开发模式
npm run restart     # 重启服务
npm run stop        # 停止服务
npm run status      # 查看状态
npm run pm2:start   # PM2 启动
npm run pm2:restart # PM2 重启
npm run pm2:logs    # PM2 日志
```

## 许可证

MIT License