const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);

async function testUnrarPath() {
  try {
    console.log('🧪 测试 /tmp/rar/unrar 命令...');
    
    // 测试版本
    const version = await execAsync('/tmp/rar/unrar --version');
    console.log('✅ 版本测试成功:', version.stdout.trim());
    
    // 测试列表
    const list = await execAsync('/tmp/rar/unrar l test.rar');
    console.log('✅ 列表测试成功');
    
    // 测试解压
    const extract = await execAsync('mkdir -p test_extract_path && /tmp/rar/unrar x test.rar test_extract_path/');
    console.log('✅ 解压测试成功');
    
    console.log('🎉 所有路径测试通过！');
    
  } catch (error) {
    console.error('❌ 路径测试失败:', error.message);
    console.error('stderr:', error.stderr);
  }
}

testUnrarPath();