require('dotenv').config();

const config = {
  port: process.env.PORT || 3000,
  env: process.env.NODE_ENV || 'development',
  
  // 文件上传配置
  upload: {
    maxFileSize: 50 * 1024 * 1024, // 50MB
    allowedTypes: {
      rar: ['application/x-rar-compressed', 'application/vnd.rar', 'application/x-rar'],
      pdf: ['application/pdf'],
      doc: ['application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
    },
    uploadDir: './uploads',
    tempDir: './temp',
    outputDir: './public'
  },
  
  // 图片转换配置
  imageConversion: {
    format: 'png',
    quality: 85,
    density: 150,
    maxWidth: 1200,
    maxHeight: 1600
  },
  
  // 速率限制
  rateLimit: {
    windowMs: 15 * 60 * 1000, // 15分钟
    max: 100 // 每个IP最多100次请求
  },
  
  // 文件清理配置
  cleanup: {
    tempFileMaxAge: 60 * 60 * 1000, // 1小时
    outputFileMaxAge: 24 * 60 * 60 * 1000 // 24小时
  }
};

module.exports = config;