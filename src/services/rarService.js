const path = require('path');
const fs = require('fs-extra');
const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);
const config = require('../config/config');
const { ensureDirectory } = require('../utils/fileUtils');

class RarService {
  constructor() {
    this.tempDir = config.upload.tempDir;
    this.outputDir = config.upload.outputDir;
  }

  // 检查系统是否安装了unrar
  async checkUnrarInstalled() {
    try {
      await execAsync('/usr/local/bin/unrar-new -v');
      return true;
    } catch (error) {
      // 如果unrar不存在，尝试使用7z
      try {
        await execAsync('7z --help');
        return '7z';
      } catch (error2) {
        throw new Error('系统未安装unrar或7z工具，无法解压RAR文件');
      }
    }
  }

  // 使用unrar解压文件
  async extractWithUnrar(rarPath, outputPath, password = null) {
    let command = `/usr/local/bin/unrar-new x "${rarPath}" "${outputPath}/" -o+`;
    
    if (password) {
      command += ` -p${password}`;
    }
    
    try {
      const { stdout, stderr } = await execAsync(command);
      return {
        success: true,
        output: stdout,
        error: stderr
      };
    } catch (error) {
      throw new Error(`RAR解压失败: ${error.message}`);
    }
  }

  // 使用7z解压文件
  async extractWith7z(rarPath, outputPath, password = null) {
    let command = `7z x "${rarPath}" -o"${outputPath}" -y`;
    
    if (password) {
      command += ` -p${password}`;
    }
    
    try {
      const { stdout, stderr } = await execAsync(command);
      return {
        success: true,
        output: stdout,
        error: stderr
      };
    } catch (error) {
      throw new Error(`RAR解压失败: ${error.message}`);
    }
  }

  // 获取RAR文件信息
  async getRarInfo(rarPath) {
    try {
      const tool = await this.checkUnrarInstalled();
      let command;
      
      if (tool === '7z') {
        command = `7z l "${rarPath}"`;
      } else {
        command = `/usr/local/bin/unrar-new l "${rarPath}"`;
      }
      
      const { stdout } = await execAsync(command);
      
      // 解析文件列表
      const files = this.parseFileList(stdout, tool);
      
      return {
        totalFiles: files.length,
        files: files,
        hasPassword: stdout.includes('*') || stdout.includes('encrypted')
      };
    } catch (error) {
      throw new Error(`获取RAR信息失败: ${error.message}`);
    }
  }

  // 解析文件列表
  parseFileList(output, tool) {
    const files = [];
    const lines = output.split('\n');
    
    if (tool === '7z') {
      // 7z格式解析
      let inFileList = false;
      for (const line of lines) {
        if (line.includes('------------------- ----- ------------ ------------')) {
          inFileList = true;
          continue;
        }
        if (inFileList && line.trim()) {
          const parts = line.trim().split(/\s+/);
          if (parts.length >= 6) {
            files.push({
              name: parts.slice(5).join(' '),
              size: parts[3],
              date: parts[0] + ' ' + parts[1]
            });
          }
        }
      }
    } else {
      // unrar格式解析
      let inFileList = false;
      for (const line of lines) {
        if (line.includes('Name      Size   Packed Ratio')) {
          inFileList = true;
          continue;
        }
        if (inFileList && line.trim() && !line.includes('----')) {
          const parts = line.trim().split(/\s+/);
          if (parts.length >= 4) {
            files.push({
              name: parts[0],
              size: parts[1],
              packed: parts[2],
              ratio: parts[3]
            });
          }
        }
      }
    }
    
    return files;
  }

  // 主要解压方法
  async extractRar(rarPath, options = {}) {
    const { password, outputSubDir } = options;
    
    // 创建输出目录
    const baseOutputPath = path.join(this.outputDir, 'extracted');
    const outputPath = outputSubDir 
      ? path.join(baseOutputPath, outputSubDir)
      : path.join(baseOutputPath, `extract_${Date.now()}`);
    
    await ensureDirectory(outputPath);
    
    try {
      // 检查工具可用性
      const tool = await this.checkUnrarInstalled();
      
      // 获取文件信息
      const rarInfo = await this.getRarInfo(rarPath);
      
      // 执行解压
      let result;
      if (tool === '7z') {
        result = await this.extractWith7z(rarPath, outputPath, password);
      } else {
        result = await this.extractWithUnrar(rarPath, outputPath, password);
      }
      
      // 获取解压后的文件列表
      const extractedFiles = await this.getExtractedFiles(outputPath);
      
      return {
        success: true,
        outputPath: outputPath,
        totalFiles: rarInfo.totalFiles,
        extractedFiles: extractedFiles,
        info: rarInfo
      };
      
    } catch (error) {
      // 清理失败的输出目录
      await fs.remove(outputPath);
      throw error;
    }
  }

  // 获取解压后的文件列表
  async getExtractedFiles(outputPath) {
    const files = [];
    
    async function scanDirectory(dir, relativePath = '') {
      const items = await fs.readdir(dir);
      
      for (const item of items) {
        const fullPath = path.join(dir, item);
        const stats = await fs.stat(fullPath);
        const relPath = path.join(relativePath, item);
        
        if (stats.isDirectory()) {
          await scanDirectory(fullPath, relPath);
        } else {
          files.push({
            name: item,
            path: relPath,
            fullPath: fullPath,
            size: stats.size,
            mtime: stats.mtime
          });
        }
      }
    }
    
    await scanDirectory(outputPath);
    return files;
  }
}

module.exports = new RarService();