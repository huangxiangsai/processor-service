const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');
const path = require('path');

const SERVER_URL = 'http://127.0.0.1:3000';
const TEST_PDF_PATH = './test_real.pdf';

async function uploadPdf(filePath) {
  try {
    console.log(`📤 上传PDF文件: ${path.basename(filePath)}`);
    const form = new FormData();
    form.append('file', fs.createReadStream(filePath));
    
    const response = await axios.post(`${SERVER_URL}/api/upload`, form, {
      headers: form.getHeaders(),
      timeout: 60000 // 60秒超时
    });
    
    console.log('✅ PDF上传成功');
    return response.data;
  } catch (error) {
    console.error('❌ PDF上传失败:', error.response?.data || error.message);
    throw error;
  }
}

async function checkUploadedFiles() {
  try {
    const response = await axios.get(`${SERVER_URL}/api/uploaded-files`);
    return response.data.data;
  } catch (error) {
    console.error('❌ 获取上传文件列表失败:', error.message);
    return [];
  }
}

async function getPdfAutoConversionStatus(filename) {
  const files = await checkUploadedFiles();
  const pdfFile = files.find(f => f.filename === filename);
  
  if (pdfFile && pdfFile.conversion) {
    return {
      exists: true,
      conversion: pdfFile.conversion,
      fileInfo: pdfFile
    };
  }
  
  return { exists: false };
}

async function waitForConversion(filename, timeoutMs = 30000, checkIntervalMs = 2000) {
  console.log('⏳ 等待PDF自动转换完成...');
  
  const startTime = Date.now();
  
  while (Date.now() - startTime < timeoutMs) {
    const status = await getPdfAutoConversionStatus(filename);
    
    if (status.exists && status.conversion) {
      if (status.conversion.success) {
        console.log('✅ PDF自动转换完成');
        return status;
      } else {
        console.log('❌ PDF自动转换失败:', status.conversion.error);
        return status;
      }
    }
    
    console.log('🔄 转换进行中，继续等待...');
    await new Promise(resolve => setTimeout(resolve, checkIntervalMs));
  }
  
  throw new Error(`PDF自动转换超时 (${timeoutMs}ms)`);
}

async function testBatchUpload() {
  if (!fs.existsSync(TEST_PDF_PATH)) {
    console.log('ℹ️  测试PDF文件不存在，跳过批量上传测试');
    return;
  }
  
  try {
    console.log('🚀 开始测试批量上传...');
    
    const form = new FormData();
    form.append('files', fs.createReadStream(TEST_PDF_PATH));
    form.append('files', fs.createReadStream(TEST_PDF_PATH));
    
    const response = await axios.post(`${SERVER_URL}/api/upload/batch`, form, {
      headers: form.getHeaders(),
      timeout: 120000 // 120秒超时
    });
    
    console.log('✅ 批量上传成功:', response.data.message);
    
    // 检查批量上传的转换状态
    for (const fileInfo of response.data.data) {
      if (fileInfo.conversion) {
        console.log(`📄 文件 ${fileInfo.originalName} 转换状态:`);
        console.log(`   成功: ${fileInfo.conversion.success}`);
        if (fileInfo.conversion.success) {
          console.log(`   页数: ${fileInfo.conversion.totalPages}`);
          console.log(`   输出: ${fileInfo.conversion.outputPath}`);
        } else {
          console.log(`   错误: ${fileInfo.conversion.error}`);
        }
      }
    }
    
  } catch (error) {
    console.error('❌ 批量上传失败:', error.response?.data || error.message);
  }
}

async function main() {
  console.log('='.repeat(50));
  console.log('📋 PDF自动转换功能测试');
  console.log('='.repeat(50));
  
  if (!fs.existsSync(TEST_PDF_PATH)) {
    console.log('❌ 测试文件不存在:', TEST_PDF_PATH);
    console.log('   请确保 test_real.pdf 文件存在于测试目录');
    return;
  }
  
  try {
    // 测试单文件上传和自动转换
    console.log('\n1. 测试单文件上传和自动转换');
    const uploadResult = await uploadPdf(TEST_PDF_PATH);
    const filename = uploadResult.data.filename;
    
    // 等待并检查自动转换结果
    const conversionStatus = await waitForConversion(filename);
    
    if (conversionStatus.conversion.success) {
      console.log('🎉 单文件自动转换测试通过!');
      console.log(`   总页数: ${conversionStatus.conversion.totalPages}`);
      console.log(`   转换页数: ${conversionStatus.conversion.convertedPages}`);
      console.log(`   图片格式: ${conversionStatus.conversion.format}`);
    }
    
    // 测试批量上传
    console.log('\n2. 测试批量上传');
    await testBatchUpload();
    
    console.log('\n' + '='.repeat(50));
    console.log('🎉 所有PDF自动转换测试完成!');
    console.log('='.repeat(50));
    
  } catch (error) {
    console.error('\n🔴 测试失败:', error.message);
    console.log('='.repeat(50));
  }
}

// 运行测试
main().catch(console.error);