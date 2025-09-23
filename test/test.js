const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');

const SERVER_URL = 'http://127.0.0.1:3000';
const TEST_FILE_PATH = './test.rar';
const TEST_PDF_PATH = './test_real.pdf';
const EXTRACT_PASSWORD = '';

async function testUpload(filePath, endpoint = '/api/upload') {
  try {
    const form = new FormData();
    form.append('file', fs.createReadStream(filePath));
    const response = await axios.post(`${SERVER_URL}${endpoint}`, form, {
      headers: form.getHeaders(),
    });
    console.log('✅ 上传成功:', response.data);
    return response.data;
  } catch (error) {
    console.error('❌ 上传失败:', error.response?.data || error.message);
    throw error;
  }
}

async function testExtract(filename, password = '') {
  try {
    const response = await axios.post(`${SERVER_URL}/api/extract`, {
      filename: filename,
      password,
    });
    console.log('✅ 解压成功:', response.data);
    return response.data.outputDir;
  } catch (error) {
    console.error('❌ 解压失败:', error.response?.data || error.message);
    throw error;
  }
}

async function testConvertPdf(filename, pageNumber = 1) {
  try {
    const response = await axios.post(`${SERVER_URL}/api/convert/pdf/page`, {
      filename: filename,
      pageNumber: pageNumber,
    });
    console.log('✅ 转换成功:', response.data);
    return response.data.imagePath;
  } catch (error) {
    console.error('❌ 转换失败:', error.response?.data || error.message);
    throw error;
  }
}

async function checkPdfAutoConversion(filename) {
  try {
    console.log('📋 检查PDF自动转换状态...');
    const response = await axios.get(`${SERVER_URL}/api/uploaded-files`);
    const files = response.data.data;
    const pdfFile = files.find(f => f.filename === filename);
    
    if (pdfFile && pdfFile.conversion) {
      console.log('✅ PDF自动转换完成:');
      console.log(`   总页数: ${pdfFile.conversion.totalPages}`);
      console.log(`   成功转换: ${pdfFile.conversion.convertedPages}页`);
      console.log(`   输出目录: ${pdfFile.conversion.outputPath}`);
      return pdfFile.conversion;
    } else {
      console.log('ℹ️  PDF文件未找到或未自动转换');
      return null;
    }
  } catch (error) {
    console.error('❌ 检查转换状态失败:', error.response?.data || error.message);
    return null;
  }
}

async function runTests() {
  try {
    console.log('🚀 开始测试文件上传...');
    const uploadResult = await testUpload(TEST_FILE_PATH);
    const filename = uploadResult.data.filename;
    
    // 测试RAR解压
    if (TEST_FILE_PATH.endsWith('.rar')) {
      console.log('🚀 开始测试RAR解压...');
      await testExtract(filename, EXTRACT_PASSWORD);
    }
    
    // 测试PDF自动转换
    if (fs.existsSync(TEST_PDF_PATH)) {
      console.log('🚀 开始测试PDF自动转换...');
      const pdfUploadResult = await testUpload(TEST_PDF_PATH);
      const pdfFilename = pdfUploadResult.data.filename;
      
      // 等待一会让转换完成
      console.log('⏳ 等待PDF自动转换完成...');
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // 检查自动转换结果
      await checkPdfAutoConversion(pdfFilename);
      
      // 可选：测试单页转换（如果需要）
      // await testConvertPdf(pdfFilename, 1);
    }
    
    console.log('🎉 所有测试完成！');
  } catch (error) {
    console.error('🔴 测试流程中断:', error.message);
  }
}

runTests();