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
    
    // 测试PDF转换
    if (fs.existsSync(TEST_PDF_PATH)) {
      console.log('🚀 开始测试PDF转换...');
      const pdfUploadResult = await testUpload(TEST_PDF_PATH);
      const pdfFilename = pdfUploadResult.data.filename;
      await testConvertPdf(pdfFilename, 1);
    }
    
    console.log('🎉 所有测试完成！');
  } catch (error) {
    console.error('🔴 测试流程中断:', error.message);
  }
}

runTests();