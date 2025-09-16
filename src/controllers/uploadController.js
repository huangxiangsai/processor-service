const express = require('express');
const multer = require('multer');
const path = require('path');
const config = require('../config/config');
const { validateFileType, generateUniqueFileName } = require('../utils/fileUtils');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// 配置multer存储
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, config.upload.uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = generateUniqueFileName(file.originalname);
    cb(null, uniqueName);
  }
});

// 文件过滤器
const fileFilter = (req, file, cb) => {
  try {
    validateFileType(file, config.upload.allowedTypes);
    cb(null, true);
  } catch (error) {
    cb(error, false);
  }
};

// 配置multer
const upload = multer({
  storage: storage,
  limits: {
    fileSize: config.upload.maxFileSize
  },
  fileFilter: fileFilter
});

// 文件上传接口
router.post('/upload', upload.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      error: '没有上传文件',
      message: '请选择要上传的文件'
    });
  }

  const file = req.file;
  const fileInfo = {
    fileId: path.basename(file.filename, path.extname(file.filename)),
    originalName: file.originalname,
    filename: file.filename,
    mimetype: file.mimetype,
    size: file.size,
    uploadTime: new Date().toISOString(),
    path: file.path
  };

  res.json({
    message: '文件上传成功',
    data: fileInfo
  });
}));

// 批量文件上传接口
router.post('/upload/batch', upload.array('files', 10), asyncHandler(async (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({
      error: '没有上传文件',
      message: '请选择要上传的文件'
    });
  }

  const filesInfo = req.files.map(file => ({
    fileId: path.basename(file.filename, path.extname(file.filename)),
    originalName: file.originalname,
    filename: file.filename,
    mimetype: file.mimetype,
    size: file.size,
    uploadTime: new Date().toISOString(),
    path: file.path
  }));

  res.json({
    message: `成功上传${filesInfo.length}个文件`,
    data: filesInfo
  });
}));

// 获取支持的文件类型
router.get('/supported-types', (req, res) => {
  res.json({
    message: '支持的文件类型',
    data: {
      rar: {
        types: config.upload.allowedTypes.rar,
        description: 'RAR压缩文件'
      },
      pdf: {
        types: config.upload.allowedTypes.pdf,
        description: 'PDF文档文件'
      },
      doc: {
        types: config.upload.allowedTypes.doc,
        description: 'Word文档文件'
      }
    },
    limits: {
      maxFileSize: `${config.upload.maxFileSize / (1024 * 1024)}MB`,
      maxFiles: 10
    }
  });
});

module.exports = router;