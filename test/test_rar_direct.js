const rarService = require('./src/services/rarService');

async function testRarDirect() {
  try {
    console.log('🚀 直接测试RAR服务...');
    
    // 测试工具检测
    console.log('🔧 检查unrar工具...');
    const tool = await rarService.checkUnrarInstalled();
    console.log('✅ 检测到的工具:', tool);
    
    // 测试RAR文件信息获取
    console.log('📁 获取RAR文件信息...');
    const rarInfo = await rarService.getRarInfo('test.rar');
    console.log('✅ RAR文件信息:', JSON.stringify(rarInfo, null, 2));
    
    // 测试RAR解压
    console.log('📦 解压RAR文件...');
    const extractResult = await rarService.extractRar('test.rar', {
      outputSubDir: 'direct_test'
    });
    console.log('✅ 解压结果:', JSON.stringify({
      success: extractResult.success,
      outputPath: extractResult.outputPath,
      totalFiles: extractResult.totalFiles
    }, null, 2));
    
    console.log('🎉 直接测试完成！');
    
  } catch (error) {
    console.error('❌ 直接测试失败:', error.message);
    if (error.stack) {
      console.error('堆栈:', error.stack);
    }
  }
}

testRarDirect();