const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);

async function testUnrar() {
  try {
    console.log('Testing unrar command...');
    
    // 测试版本检查
    const versionResult = await execAsync('unrar --version');
    console.log('✅ unrar version:', versionResult.stdout.trim());
    
    // 测试文件列表
    const listResult = await execAsync('unrar l test.rar');
    console.log('✅ unrar list test successful');
    
    // 测试解压
    const extractResult = await execAsync('mkdir -p test_node_extract && unrar x test.rar test_node_extract/');
    console.log('✅ unrar extract test successful');
    
    console.log('🎉 All unrar tests passed!');
    
  } catch (error) {
    console.error('❌ unrar test failed:', error.message);
    console.error('stderr:', error.stderr);
  }
}

testUnrar();