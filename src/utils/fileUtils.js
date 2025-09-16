const fs = require('fs-extra');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const mime = require('mime-types');

// 生成唯一文件名
const generateUniqueFileName = (originalName) => {
  const ext = path.extname(originalName);
  const baseName = path.basename(originalName, ext);
  const timestamp = Date.now();
  const uuid = uuidv4().substring(0, 8);
  return `${baseName}_${timestamp}_${uuid}${ext}`;
};

// 验证文件类型
const validateFileType = (file, allowedTypes) => {
  const fileType = file.mimetype;
  const isAllowed = Object.values(allowedTypes).flat().includes(fileType);
  
  if (!isAllowed) {
    const error = new Error(`不支持的文件类型: ${fileType}`);
    error.code = 'UNSUPPORTED_FILE_TYPE';
    throw error;
  }
  
  return true;
};

// 获取文件扩展名
const getFileExtension = (filename) => {
  return path.extname(filename).toLowerCase().substring(1);
};

// 清理过期文件
const cleanupFiles = async (directory, maxAge) => {
  try {
    const files = await fs.readdir(directory);
    const now = Date.now();
    
    for (const file of files) {
      const filePath = path.join(directory, file);
      const stats = await fs.stat(filePath);
      
      if (now - stats.mtime.getTime() > maxAge) {
        await fs.remove(filePath);
        console.log(`清理过期文件: ${filePath}`);
      }
    }
  } catch (error) {
    console.error('文件清理失败:', error);
  }
};

// 确保目录存在
const ensureDirectory = async (dirPath) => {
  await fs.ensureDir(dirPath);
  return dirPath;
};

// 获取文件大小（格式化）
const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// 检查文件是否存在
const fileExists = async (filePath) => {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
};

module.exports = {
  generateUniqueFileName,
  validateFileType,
  getFileExtension,
  cleanupFiles,
  ensureDirectory,
  formatFileSize,
  fileExists
};