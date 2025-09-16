const path = require('path');
const fs = require('fs-extra');
const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);
const sharp = require('sharp');
const config = require('../config/config');
const { ensureDirectory } = require('../utils/fileUtils');

class DocService {
  constructor() {
    this.outputDir = config.upload.outputDir;
    this.tempDir = config.upload.tempDir;
    this.imageConfig = config.imageConversion;
  }

  // 检查LibreOffice是否安装
  async checkLibreOfficeInstalled() {
    try {
      await execAsync('libreoffice --version');
      return true;
    } catch (error) {
      throw new Error('系统未安装LibreOffice，无法转换DOC文件');
    }
  }

  // 将DOC转换为PDF
  async convertDocToPdf(docPath, outputDir) {
    await this.checkLibreOfficeInstalled();
    
    const command = `libreoffice --headless --convert-to pdf --outdir "${outputDir}" "${docPath}"`;
    
    try {
      const { stdout, stderr } = await execAsync(command);
      
      // 查找生成的PDF文件
      const docName = path.basename(docPath, path.extname(docPath));
      const pdfPath = path.join(outputDir, `${docName}.pdf`);
      
      if (await fs.pathExists(pdfPath)) {
        return pdfPath;
      } else {
        throw new Error('PDF转换失败，未找到输出文件');
      }
    } catch (error) {
      throw new Error(`DOC转PDF失败: ${error.message}`);
    }
  }

  // 使用LibreOffice直接转换为图片
  async convertDocToImages(docPath, options = {}) {
    const {
      format = this.imageConfig.format,
      quality = this.imageConfig.quality,
      density = this.imageConfig.density,
      outputSubDir
    } = options;

    // 创建临时目录和输出目录
    const tempOutputDir = path.join(this.tempDir, `doc_temp_${Date.now()}`);
    await ensureDirectory(tempOutputDir);

    const baseOutputPath = path.join(this.outputDir, 'doc-images');
    const finalOutputPath = outputSubDir 
      ? path.join(baseOutputPath, outputSubDir)
      : path.join(baseOutputPath, `doc_${Date.now()}`);
    
    await ensureDirectory(finalOutputPath);

    try {
      // 第一步：DOC转PDF
      const pdfPath = await this.convertDocToPdf(docPath, tempOutputDir);
      
      // 第二步：PDF转图片
      const pdfService = require('./pdfService');
      const pdfResult = await pdfService.convertPdfToImages(pdfPath, {
        format: format,
        quality: quality,
        density: density,
        outputSubDir: path.basename(finalOutputPath)
      });

      // 移动文件到最终目录
      const images = [];
      for (const image of pdfResult.images) {
        const newPath = path.join(finalOutputPath, image.filename);
        await fs.move(image.path, newPath);
        images.push({
          ...image,
          path: newPath
        });
      }

      // 清理临时文件
      await fs.remove(tempOutputDir);
      await fs.remove(path.dirname(pdfResult.outputPath));

      return {
        success: true,
        outputPath: finalOutputPath,
        totalPages: pdfResult.totalPages,
        convertedPages: images.length,
        images: images,
        format: format
      };

    } catch (error) {
      // 清理临时文件和失败的输出目录
      await fs.remove(tempOutputDir);
      await fs.remove(finalOutputPath);
      throw new Error(`DOC转换失败: ${error.message}`);
    }
  }

  // 获取文档信息
  async getDocInfo(docPath) {
    try {
      // 先转换为PDF来获取页数信息
      const tempDir = path.join(this.tempDir, `info_${Date.now()}`);
      await ensureDirectory(tempDir);
      
      const pdfPath = await this.convertDocToPdf(docPath, tempDir);
      const pdfService = require('./pdfService');
      const pdfInfo = await pdfService.getPdfInfo(pdfPath);
      
      // 清理临时文件
      await fs.remove(tempDir);
      
      return {
        pageCount: pdfInfo.pageCount,
        format: 'DOC/DOCX',
        supportedConversions: ['PDF', 'Images']
      };
    } catch (error) {
      throw new Error(`获取DOC信息失败: ${error.message}`);
    }
  }

  // 转换单页DOC
  async convertSinglePage(docPath, pageNumber, options = {}) {
    try {
      // 先转换整个文档，然后提取指定页面
      const result = await this.convertDocToImages(docPath, options);
      
      // 查找指定页面
      const targetPage = result.images.find(img => img.page === pageNumber);
      
      if (!targetPage) {
        throw new Error(`页面 ${pageNumber} 不存在`);
      }

      return {
        success: true,
        page: pageNumber,
        filename: targetPage.filename,
        path: targetPage.path,
        size: targetPage.size
      };
    } catch (error) {
      throw new Error(`转换第${pageNumber}页失败: ${error.message}`);
    }
  }

  // 批量转换多个DOC文件
  async convertMultipleDocs(docPaths, options = {}) {
    const results = [];
    
    for (const docPath of docPaths) {
      try {
        const result = await this.convertDocToImages(docPath, options);
        results.push({
          docPath: docPath,
          success: true,
          result: result
        });
      } catch (error) {
        results.push({
          docPath: docPath,
          success: false,
          error: error.message
        });
      }
    }

    return results;
  }

  // 支持的DOC格式检查
  isSupportedDocFormat(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    return ['.doc', '.docx', '.odt', '.rtf'].includes(ext);
  }
}

module.exports = new DocService();