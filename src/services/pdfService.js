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
      // 使用pdfinfo命令获取PDF信息
      const { stdout } = await execAsync(`pdfinfo "${pdfPath}" | grep 'Pages:' | awk '{print $2}'`);
      const pageCount = parseInt(stdout.trim()) || 1;
      
      return {
        pageCount: pageCount,
        format: 'PDF'
      };
    } catch (error) {
      // 如果pdfinfo不可用，使用ImageMagick identify
      try {
        const { stdout } = await execAsync(`identify -format "%n" "${pdfPath}[0]"`);
        const pageCount = parseInt(stdout.trim()) || 1;
        return { pageCount, format: 'PDF' };
      } catch (fallbackError) {
        return { pageCount: 1, format: 'PDF' };
      }
    }
  }

  // 转换PDF为图片 - 修复版
  async convertPdfToImages(pdfPath, options = {}) {
    const {
      format = this.imageConfig.format,
      quality = this.imageConfig.quality,
      density = this.imageConfig.density,
      outputSubDir
    } = options;

    // 创建输出目录
    const baseOutputPath = path.join(this.outputDir, 'converted');
    const outputPath = outputSubDir 
      ? path.join(baseOutputPath, outputSubDir)
      : path.join(baseOutputPath, `pdf_${Date.now()}`);
    
    await ensureDirectory(outputPath);

    try {
      // 获取PDF信息
      const pdfInfo = await this.getPdfInfo(pdfPath);
      const results = [];

      // 转换所有页面
      for (let pageNum = 0; pageNum < pdfInfo.pageCount; pageNum++) {
        try {
          const outputFile = path.join(outputPath, `page_${pageNum + 1}.${format}`);
          
          // 使用ImageMagick convert命令转换PDF页面
          // -trim 参数移除多余白边
          // -background none 设置透明背景
          // -alpha remove 移除alpha通道（避免白底问题）
          const command = `convert -density ${density} "${pdfPath}[${pageNum}]" \
            -trim \
            -background white \
            -alpha remove \
            -quality ${quality} \
            -resize ${this.imageConfig.maxWidth}x${this.imageConfig.maxHeight} \
            "${outputFile}"`;
          
          await execAsync(command);
          
          // 使用sharp进一步优化图片（移除Alpha通道）
          const optimizedPath = path.join(outputPath, `page_${pageNum + 1}_optimized.${format}`);
          await sharp(outputFile)
            .flatten({ background: '#FFFFFF' }) // 确保白色背景
            .toFile(optimizedPath);
          
          // 删除中间文件
          await fs.remove(outputFile);
          
          const finalSize = (await fs.stat(optimizedPath)).size;
          
          results.push({
            page: pageNum + 1,
            filename: `page_${pageNum + 1}_optimized.${format}`,
            path: optimizedPath,
            size: finalSize
          });
          
        } catch (pageError) {
          console.warn(`转换第${pageNum + 1}页失败:`, pageError.message);
        }
      }

      if (results.length === 0) {
        throw new Error('所有页面转换都失败了');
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
      await fs.remove(outputPath).catch(() => {});
      throw new Error(`PDF转换失败: ${error.message}`);
    }
  }

  // 转换单页PDF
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
      // 使用ImageMagick convert命令转换单页
      const command = `convert -density ${density} "${pdfPath}[${pageNumber - 1}]" \
        -trim \
        -background white \
        -alpha remove \
        -quality ${quality} \
        -resize ${this.imageConfig.maxWidth}x${this.imageConfig.maxHeight} \
        "${outputFile}"`;
      
      await execAsync(command);

      // 优化图片
      const optimizedPath = path.join(outputDir, `page_${pageNumber}_optimized.${format}`);
      await sharp(outputFile)
        .flatten({ background: '#FFFFFF' })
        .toFile(optimizedPath);
      
      await fs.remove(outputFile);

      return {
        success: true,
        page: pageNumber,
        filename: `page_${pageNumber}_optimized.${format}`,
        path: optimizedPath,
        size: (await fs.stat(optimizedPath)).size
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