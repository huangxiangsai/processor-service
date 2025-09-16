const path = require('path');
const fs = require('fs-extra');
const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);
const sharp = require('sharp');
const config = require('../config/config');
const { ensureDirectory } = require('../utils/fileUtils');

class PdfService {
  constructor() {
    this.outputDir = config.upload.outputDir;
    this.imageConfig = config.imageConversion;
  }

  // 获取PDF信息
  async getPdfInfo(pdfPath) {
    try {
      // 使用ImageMagick identify命令获取PDF信息
      const command = `identify -format "%n" "${pdfPath}[0]"`;
      const { stdout } = await execAsync(command);
      
      // 从输出中提取页数信息
      const pageCount = parseInt(stdout.trim()) || 1;

      return {
        pageCount: pageCount,
        format: 'PDF'
      };
    } catch (error) {
      // 如果identify失败，使用更简单的方法
      try {
        // 尝试使用pdfinfo命令（如果可用）
        const { stdout } = await execAsync(`pdfinfo "${pdfPath}" | grep 'Pages:' | awk '{print $2}'`);
        const pageCount = parseInt(stdout.trim()) || 1;
        return { pageCount, format: 'PDF' };
      } catch (fallbackError) {
        // 如果都失败，返回默认值
        return { pageCount: 1, format: 'PDF' };
      }
    }
  }

  // 转换PDF为图片
  async convertPdfToImages(pdfPath, options = {}) {
    const {
      format = this.imageConfig.format,
      quality = this.imageConfig.quality,
      density = this.imageConfig.density,
      outputSubDir,
      pageRange
    } = options;

    // 创建输出目录
    const baseOutputPath = path.join(this.outputDir, 'pdf-images');
    const outputPath = outputSubDir 
      ? path.join(baseOutputPath, outputSubDir)
      : path.join(baseOutputPath, `pdf_${Date.now()}`);
    
    await ensureDirectory(outputPath);

    try {
      // 获取PDF信息
      const pdfInfo = await this.getPdfInfo(pdfPath);
      
      // 配置pdf2pic
      const convert = pdf2pic.fromPath(pdfPath, {
        density: density,
        saveFilename: "page",
        savePath: outputPath,
        format: format,
        width: this.imageConfig.maxWidth,
        height: this.imageConfig.maxHeight
      });

      const results = [];
      const startPage = pageRange?.start || 1;
      const endPage = pageRange?.end || pdfInfo.pageCount;

      // 转换指定页面范围
      for (let pageNum = startPage; pageNum <= endPage; pageNum++) {
        try {
          const result = await convert(pageNum);
          
          // 使用sharp优化图片
          const optimizedPath = path.join(outputPath, `page_${pageNum}_optimized.${format}`);
          await this.optimizeImage(result.path, optimizedPath, quality);
          
          // 删除原始文件，保留优化后的文件
          await fs.remove(result.path);
          
          results.push({
            page: pageNum,
            filename: `page_${pageNum}_optimized.${format}`,
            path: optimizedPath,
            size: (await fs.stat(optimizedPath)).size
          });
        } catch (pageError) {
          console.warn(`转换第${pageNum}页失败:`, pageError.message);
        }
      }

      return {
        success: true,
        outputPath: outputPath,
        totalPages: pdfInfo.pageCount,
        convertedPages: results.length,
        images: results,
        format: format
      };

    } catch (error) {
      // 清理失败的输出目录
      await fs.remove(outputPath);
      throw new Error(`PDF转换失败: ${error.message}`);
    }
  }

  // 优化图片
  async optimizeImage(inputPath, outputPath, quality) {
    try {
      await sharp(inputPath)
        .jpeg({ quality: quality })
        .png({ quality: quality })
        .toFile(outputPath);
    } catch (error) {
      // 如果优化失败，直接复制原文件
      await fs.copy(inputPath, outputPath);
    }
  }

  // 使用ImageMagick转换单页PDF
  async convertSinglePage(pdfPath, pageNumber, options = {}) {
    const {
      format = this.imageConfig.format,
      quality = this.imageConfig.quality,
      density = this.imageConfig.density
    } = options;

    const outputDir = path.join(this.outputDir, 'single-pages');
    await ensureDirectory(outputDir);

    const outputFile = path.join(outputDir, `page_${pageNumber}.${format}`);
    
    try {
      // 使用ImageMagick convert命令直接转换PDF
      const command = `convert -density ${density} "${pdfPath}[${
        pageNumber - 1
      }]" -quality ${quality} -units PixelsPerInch "${outputFile}"`;
      
      const { stdout, stderr } = await execAsync(command);

      return {
        success: true,
        page: pageNumber,
        filename: `page_${pageNumber}.${format}`,
        path: outputFile,
        size: (await fs.stat(outputFile)).size
      };

    } catch (error) {
      throw new Error(`转换第${pageNumber}页失败: ${error.message}`);
    }
  }

  // 批量转换多个PDF文件
  async convertMultiplePdfs(pdfPaths, options = {}) {
    const results = [];
    
    for (const pdfPath of pdfPaths) {
      try {
        const result = await this.convertPdfToImages(pdfPath, options);
        results.push({
          pdfPath: pdfPath,
          success: true,
          result: result
        });
      } catch (error) {
        results.push({
          pdfPath: pdfPath,
          success: false,
          error: error.message
        });
      }
    }

    return results;
  }
}

module.exports = new PdfService();