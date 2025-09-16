const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs-extra');

const config = require('./config/config');
const uploadRoutes = require('./controllers/uploadController');
const processRoutes = require('./controllers/processController');
const { errorHandler } = require('./middleware/errorHandler');
const { cleanupFiles } = require('./utils/fileUtils');

const app = express();

// 安全中间件
app.use(helmet());
app.use(cors());
app.use(compression());
app.use((req, res, next) => {
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  next();
});

// 速率限制
const limiter = rateLimit(config.rateLimit);
app.use(limiter);

// 基础中间件
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 静态文件服务
app.use('/public', express.static(path.join(__dirname, '../public')));

// 确保必要目录存在
async function ensureDirectories() {
  const dirs = [config.upload.uploadDir, config.upload.tempDir, config.upload.outputDir];
  for (const dir of dirs) {
    await fs.ensureDir(dir);
  }
}

// 路由
app.get('/', (req, res) => {
  res.json({
    message: '文件处理服务运行中',
    version: '1.0.0',
    endpoints: {
      upload: '/api/upload',
      extract: '/api/extract',
      convert: '/api/convert'
    }
  });
});

app.use('/api', uploadRoutes);
app.use('/api', processRoutes);

// 错误处理中间件
app.use(errorHandler);

// 404处理
app.use('*', (req, res) => {
  res.status(404).json({
    error: '接口不存在',
    path: req.originalUrl
  });
});

// 启动服务器
async function startServer() {
  try {
    await ensureDirectories();
    
    // 启动定期清理任务
    setInterval(() => {
      cleanupFiles(config.upload.tempDir, config.cleanup.tempFileMaxAge);
      cleanupFiles(config.upload.outputDir, config.cleanup.outputFileMaxAge);
    }, 60 * 60 * 1000); // 每小时清理一次
    
    app.listen(config.port, () => {
      console.log(`文件处理服务启动成功，端口: ${config.port}`);
      console.log(`环境: ${config.env}`);
    });
  } catch (error) {
    console.error('服务启动失败:', error);
    process.exit(1);
  }
}

startServer();

module.exports = app;
