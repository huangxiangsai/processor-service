const express = require('express');
const path = require('path');
const fs = require('fs-extra');
const archiver = require('archiver');
const { asyncHandler } = require('../middleware/errorHandler');
const rarService = require('../services/rarService');
const pdfService = require('../services/pdfService');
const docService = require('../services/docService');
const { fileExists, readDirRecursive } = require('../utils/fileUtils');
const config = require('../config/config');

const router = express.Router();

// RAR解压接口
router.post('/extract', asyncHandler(async (req, res) => {
  const { filename, password, outputSubDir } = req.body;
  
  if (!filename) {
    return res.status(400).json({
      error: '缺少文件名参数',
      message: '请提供要解压的RAR文件名'
    });
  }

  const rarPath = path.join(config.upload.uploadDir, filename);
  
  if (!(await fileExists(rarPath))) {
    return res.status(404).json({
      error: '文件不存在',
      message: `找不到文件: ${filename}`
    });
  }

  try {
    const result = await rarService.extractRar(rarPath, {
      password: password,
      outputSubDir: outputSubDir
    });

    res.json({
      message: 'RAR解压成功',
      data: result
    });
  } catch (error) {
    throw { code: 'FILE_PROCESS_ERROR', message: error.message };
  }
}));

// 获取RAR文件信息
router.post('/extract/info', asyncHandler(async (req, res) => {
  const { filename } = req.body;
  
  if (!filename) {
    return res.status(400).json({
      error: '缺少文件名参数'
    });
  }

  const rarPath = path.join(config.upload.uploadDir, filename);
  
  if (!(await fileExists(rarPath))) {
    return res.status(404).json({
      error: '文件不存在'
    });
  }

  try {
    const info = await rarService.getRarInfo(rarPath);
    res.json({
      message: '获取RAR信息成功',
      data: info
    });
  } catch (error) {
    throw { code: 'FILE_PROCESS_ERROR', message: error.message };
  }
}));

// PDF转图片接口
router.post('/convert/pdf', asyncHandler(async (req, res) => {
  const { filename, options = {} } = req.body;
  
  if (!filename) {
    return res.status(400).json({
      error: '缺少文件名参数',
      message: '请提供要转换的PDF文件名'
    });
  }

  const pdfPath = path.join(config.upload.uploadDir, filename);
  
  if (!(await fileExists(pdfPath))) {
    return res.status(404).json({
      error: '文件不存在',
      message: `找不到文件: ${filename}`
    });
  }

  try {
    const result = await pdfService.convertPdfToImages(pdfPath, options);

    res.json({
      message: 'PDF转图片成功',
      data: result
    });
  } catch (error) {
    throw { code: 'FILE_PROCESS_ERROR', message: error.message };
  }
}));

// 获取PDF文件信息
router.post('/convert/pdf/info', asyncHandler(async (req, res) => {
  const { filename } = req.body;
  
  if (!filename) {
    return res.status(400).json({
      error: '缺少文件名参数'
    });
  }

  const pdfPath = path.join(config.upload.uploadDir, filename);
  
  if (!(await fileExists(pdfPath))) {
    return res.status(404).json({
      error: '文件不存在'
    });
  }

  try {
    const info = await pdfService.getPdfInfo(pdfPath);
    res.json({
      message: '获取PDF信息成功',
      data: info
    });
  } catch (error) {
    throw { code: 'FILE_PROCESS_ERROR', message: error.message };
  }
}));

// PDF单页转换
router.post('/convert/pdf/page', asyncHandler(async (req, res) => {
  const { filename, pageNumber, options = {} } = req.body;
  
  if (!filename || !pageNumber) {
    return res.status(400).json({
      error: '缺少必要参数',
      message: '请提供文件名和页码'
    });
  }

  const pdfPath = path.join(config.upload.uploadDir, filename);
  
  if (!(await fileExists(pdfPath))) {
    return res.status(404).json({
      error: '文件不存在'
    });
  }

  try {
    const result = await pdfService.convertSinglePage(pdfPath, parseInt(pageNumber), options);

    res.json({
      message: `PDF第${pageNumber}页转换成功`,
      data: result
    });
  } catch (error) {
    throw { code: 'FILE_PROCESS_ERROR', message: error.message };
  }
}));

// DOC转图片接口
router.post('/convert/doc', asyncHandler(async (req, res) => {
  const { filename, options = {} } = req.body;
  
  if (!filename) {
    return res.status(400).json({
      error: '缺少文件名参数',
      message: '请提供要转换的DOC文件名'
    });
  }

  const docPath = path.join(config.upload.uploadDir, filename);
  
  if (!(await fileExists(docPath))) {
    return res.status(404).json({
      error: '文件不存在',
      message: `找不到文件: ${filename}`
    });
  }

  try {
    const result = await docService.convertDocToImages(docPath, options);

    res.json({
      message: 'DOC转图片成功',
      data: result
    });
  } catch (error) {
    throw { code: 'FILE_PROCESS_ERROR', message: error.message };
  }
}));

// 获取DOC文件信息
router.post('/convert/doc/info', asyncHandler(async (req, res) => {
  const { filename } = req.body;
  
  if (!filename) {
    return res.status(400).json({
      error: '缺少文件名参数'
    });
  }

  const docPath = path.join(config.upload.uploadDir, filename);
  
  if (!(await fileExists(docPath))) {
    return res.status(404).json({
      error: '文件不存在'
    });
  }

  try {
    const info = await docService.getDocInfo(docPath);
    res.json({
      message: '获取DOC信息成功',
      data: info
    });
  } catch (error) {
    throw { code: 'FILE_PROCESS_ERROR', message: error.message };
  }
}));

// 批量转换接口
router.post('/convert/batch', asyncHandler(async (req, res) => {
  const { files, type, options = {} } = req.body;
  
  if (!files || !Array.isArray(files) || files.length === 0) {
    return res.status(400).json({
      error: '缺少文件列表参数'
    });
  }

  if (!['pdf', 'doc'].includes(type)) {
    return res.status(400).json({
      error: '不支持的转换类型',
      message: '支持的类型: pdf, doc'
    });
  }

  const filePaths = files.map(filename => path.join(config.upload.uploadDir, filename));
  
  try {
    let results;
    if (type === 'pdf') {
      results = await pdfService.convertMultiplePdfs(filePaths, options);
    } else {
      results = await docService.convertMultipleDocs(filePaths, options);
    }

    res.json({
      message: `批量${type.toUpperCase()}转换完成`,
      data: {
        total: files.length,
        successful: results.filter(r => r.success).length,
        failed: results.filter(r => !r.success).length,
        results: results
      }
    });
  } catch (error) {
    throw { code: 'FILE_PROCESS_ERROR', message: error.message };
  }
}));

// 获取处理状态接口
router.get('/status', (req, res) => {
  res.json({
    message: '文件处理服务状态',
    data: {
      status: 'running',
      supportedFormats: {
        extract: ['rar'],
        convert: ['pdf', 'doc', 'docx']
      },
      limits: {
        maxFileSize: `${config.upload.maxFileSize / (1024 * 1024)}MB`,
        maxBatchFiles: 10
      }
    }
  });
});

// 获取解压文件列表
router.get('/extracted-files', asyncHandler(async (req, res) => {
  try {
    const extractDir = path.join(config.upload.outputDir, 'extracted');
    if (!(await fs.pathExists(extractDir))) {
      return res.json({
        message: '没有解压文件',
        data: []
      });
    }

    const extractionDirs = await fs.readdir(extractDir);
    const extractedFiles = [];

    for (const dir of extractionDirs) {
      const dirPath = path.join(extractDir, dir);
      const stat = await fs.stat(dirPath);
      
      const files = await readDirRecursive(dirPath);
      
      extractedFiles.push({
        extractionId: dir,
        directory: dirPath,
        fileCount: files.length,
        extractedAt: stat.mtime,
        files: files
      });
    }

    res.json({
      message: '解压文件列表获取成功',
      data: extractedFiles
    });
  } catch (error) {
    res.status(500).json({
      error: '获取解压文件列表失败',
      message: error.message
    });
  }
}));

// 访问解压文件
router.get('/extracted-files/:extractionId/*', asyncHandler(async (req, res) => {
  const { extractionId } = req.params;
  const filePath = req.params[0];
  
  const fullPath = path.join(config.upload.outputDir, 'extracted', extractionId, filePath);
  
  if (!(await fileExists(fullPath))) {
    return res.status(404).json({
      error: '文件不存在',
      message: '找不到指定的文件'
    });
  }

  res.sendFile(fullPath);
}));

// 获取转换的图片文件列表
router.get('/converted-images', asyncHandler(async (req, res) => {
  try {
    const convertDir = path.join(config.upload.outputDir, 'converted');
    if (!(await fs.pathExists(convertDir))) {
      return res.json({
        message: '没有转换的图片文件',
        data: []
      });
    }

    const conversionDirs = await fs.readdir(convertDir);
    const convertedImages = [];

    for (const dir of conversionDirs) {
      const dirPath = path.join(convertDir, dir);
      const stat = await fs.stat(dirPath);
      
      const images = await readDirRecursive(dirPath);
      
      convertedImages.push({
        conversionId: dir,
        directory: dirPath,
        imageCount: images.length,
        convertedAt: stat.mtime,
        images: images
      });
    }

    res.json({
      message: '转换图片列表获取成功',
      data: convertedImages
    });
  } catch (error) {
    res.status(500).json({
      error: '获取转换图片列表失败',
      message: error.message
    });
  }
}));

// 下载转换的图片包
router.get('/converted-images/:conversionId/download', asyncHandler(async (req, res) => {
  const { conversionId } = req.params;
  
  const conversionDir = path.join(config.upload.outputDir, 'converted', conversionId);
  
  if (!(await fs.pathExists(conversionDir))) {
    return res.status(404).json({
      error: '转换目录不存在',
      message: '找不到指定的转换目录'
    });
  }

  const archive = archiver('zip', {
    zlib: { level: 9 }
  });

  res.attachment(`${conversionId}.zip`);

  archive.pipe(res);
  archive.directory(conversionDir, false);
  archive.finalize();
}));

// 访问转换的图片文件
router.get('/converted-images/:conversionId/*', asyncHandler(async (req, res) => {
  const { conversionId } = req.params;
  const filePath = req.params[0];
  
  const fullPath = path.join(config.upload.outputDir, 'converted', conversionId, filePath);
  
  if (!(await fileExists(fullPath))) {
    return res.status(404).json({
      error: '文件不存在',
      message: '找不到指定的文件'
    });
  }

  res.sendFile(fullPath);
}));

// 删除解压文件
router.delete('/extracted-files/:extractionId', asyncHandler(async (req, res) => {
  const { extractionId } = req.params;
  
  const extractionDir = path.join(config.upload.outputDir, 'extracted', extractionId);
  
  if (!(await fs.pathExists(extractionDir))) {
    return res.status(404).json({
      error: '解压目录不存在',
      message: '找不到指定的解压目录'
    });
  }

  await fs.remove(extractionDir);
  
  res.json({
    message: '解压文件删除成功',
    data: { extractionId }
  });
}));

// 删除转换的图片文件
router.delete('/converted-images/:conversionId', asyncHandler(async (req, res) => {
  const { conversionId } = req.params;
  
  const conversionDir = path.join(config.upload.outputDir, 'converted', conversionId);
  
  if (!(await fs.pathExists(conversionDir))) {
    return res.status(404).json({
      error: '转换目录不存在',
      message: '找不到指定的转换目录'
    });
  }

  await fs.remove(conversionDir);
  
  res.json({
    message: '转换图片删除成功',
    data: { conversionId }
  });
}));

module.exports = router;