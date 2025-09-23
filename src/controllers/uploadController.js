const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');
const config = require('../config/config');
const { validateFileType, generateUniqueFileName, readDirRecursive } = require('../utils/fileUtils');
const { asyncHandler } = require('../middleware/errorHandler');
const pdfService = require('../services/pdfService');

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

  // 如果是PDF文件，自动转换为图片
  if (config.upload.allowedTypes.pdf.includes(path.extname(file.originalname).toLowerCase())) {
    try {
      const conversionResult = await pdfService.convertPdfToImages(file.path);
      fileInfo.conversion = {
        success: true,
        outputPath: conversionResult.outputPath,
        totalPages: conversionResult.totalPages,
        convertedPages: conversionResult.convertedPages,
        images: conversionResult.images
      };
    } catch (conversionError) {
      fileInfo.conversion = {
        success: false,
        error: conversionError.message
      };
    }
  }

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

  const filesInfo = [];
  
  for (const file of req.files) {
    const fileInfo = {
      fileId: path.basename(file.filename, path.extname(file.filename)),
      originalName: file.originalname,
      filename: file.filename,
      mimetype: file.mimetype,
      size: file.size,
      uploadTime: new Date().toISOString(),
      path: file.path
    };

    // 如果是PDF文件，自动转换为图片
    if (config.upload.allowedTypes.pdf.includes(path.extname(file.originalname).toLowerCase())) {
      try {
        const conversionResult = await pdfService.convertPdfToImages(file.path);
        fileInfo.conversion = {
          success: true,
          outputPath: conversionResult.outputPath,
          totalPages: conversionResult.totalPages,
          convertedPages: conversionResult.convertedPages,
          images: conversionResult.images
        };
      } catch (conversionError) {
        fileInfo.conversion = {
          success: false,
          error: conversionError.message
        };
      }
    }

    filesInfo.push(fileInfo);
  }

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

// 获取已上传文件列表
router.get('/uploaded-files', asyncHandler(async (req, res) => {
  try {
    const files = await fs.readdir(config.upload.uploadDir);
    const filesInfo = [];
    
    for (const file of files) {
      const filePath = path.join(config.upload.uploadDir, file);
      const stat = await fs.stat(filePath);
      
      filesInfo.push({
        fileId: path.basename(file, path.extname(file)),
        originalName: file,
        filename: file,
        size: stat.size,
        uploadTime: stat.mtime,
        path: filePath
      });
    }
    
    res.json({
      message: '文件列表获取成功',
      data: filesInfo
    });
  } catch (error) {
    res.status(500).json({
      error: '获取文件列表失败',
      message: error.message
    });
  }
}));

// 删除上传的文件
router.delete('/uploaded-files/:fileId', asyncHandler(async (req, res) => {
  const { fileId } = req.params;
  
  try {
    const files = await fs.readdir(config.upload.uploadDir);
    const fileToDelete = files.find(f => path.basename(f, path.extname(f)) === fileId);
    
    if (!fileToDelete) {
      return res.status(404).json({
        error: '文件不存在',
        message: '找不到指定的文件'
      });
    }
    
    const filePath = path.join(config.upload.uploadDir, fileToDelete);
    await fs.remove(filePath);
    
    res.json({
      message: '文件删除成功',
      data: { fileId }
    });
  } catch (error) {
    res.status(500).json({
      error: '删除文件失败',
      message: error.message
    });
  }
}));

module.exports = router;