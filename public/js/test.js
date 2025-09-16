const API_BASE = 'https://m.devsai.com';
let currentUploadedFile = null;

// 显示结果
function showResult(elementId, message, isSuccess = true) {
    const resultDiv = document.getElementById(elementId);
    resultDiv.style.display = 'block';
    resultDiv.innerHTML = `
        <h4>${isSuccess ? '✅ 成功' : '❌ 失败'} <span class="status ${isSuccess ? 'success' : 'error'}">${isSuccess ? '成功' : '失败'}</span></h4>
        <pre>${JSON.stringify(message, null, 2)}</pre>
    `;
}

// 显示处理中状态
function showProcessing(elementId, message) {
    const resultDiv = document.getElementById(elementId);
    resultDiv.style.display = 'block';
    resultDiv.innerHTML = `
        <h4>⏳ 处理中 <span class="status processing">处理中</span></h4>
        <div class="progress">
            <div class="progress-bar" style="width: 50%"></div>
        </div>
        <p>${message}</p>
    `;
}

// 文件上传
async function uploadFile() {
    const fileInput = document.getElementById('uploadFile');
    const file = fileInput.files[0];
    
    if (!file) {
        alert('请选择文件');
        return;
    }

    showProcessing('uploadResult', '文件上传中...');

    try {
        const formData = new FormData();
        formData.append('file', file);

        const response = await fetch(`${API_BASE}/api/upload`, {
            method: 'POST',
            body: formData
        });

        const result = await response.json();
        
        if (response.ok) {
            currentUploadedFile = result.data;
            showResult('uploadResult', result, true);
        } else {
            showResult('uploadResult', result, false);
        }
    } catch (error) {
        showResult('uploadResult', { error: '上传失败', message: error.message }, false);
    }
}

// RAR解压测试
async function testExtract() {
    const fileInput = document.getElementById('rarFile');
    const passwordInput = document.getElementById('rarPassword');
    const file = fileInput.files[0];
    
    if (!file && !currentUploadedFile) {
        alert('请先上传RAR文件或选择文件');
        return;
    }

    showProcessing('extractResult', 'RAR解压中...');

    try {
        let filename;
        
        if (file) {
            // 先上传文件
            const uploadFormData = new FormData();
            uploadFormData.append('file', file);
            
            const uploadResponse = await fetch(`${API_BASE}/api/upload`, {
                method: 'POST',
                body: uploadFormData
            });
            
            const uploadResult = await uploadResponse.json();
            filename = uploadResult.data.filename;
        } else {
            filename = currentUploadedFile.filename;
        }

        const extractData = {
            filename: filename,
            password: passwordInput.value || undefined
        };

        const response = await fetch(`${API_BASE}/api/extract`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(extractData)
        });

        const result = await response.json();
        
        if (response.ok) {
            showResult('extractResult', result, true);
        } else {
            showResult('extractResult', result, false);
        }
    } catch (error) {
        showResult('extractResult', { error: '解压失败', message: error.message }, false);
    }
}

// PDF转换测试
async function testPdfConvert() {
    const fileInput = document.getElementById('pdfFile');
    const pageNumberInput = document.getElementById('pageNumber');
    const file = fileInput.files[0];
    
    if (!file && !currentUploadedFile) {
        alert('请先上传PDF文件或选择文件');
        return;
    }

    showProcessing('convertResult', 'PDF转换中...');

    try {
        let filename;
        
        if (file) {
            // 先上传文件
            const uploadFormData = new FormData();
            uploadFormData.append('file', file);
            
            const uploadResponse = await fetch(`${API_BASE}/api/upload`, {
                method: 'POST',
                body: uploadFormData
            });
            
            const uploadResult = await uploadResponse.json();
            filename = uploadResult.data.filename;
        } else {
            filename = currentUploadedFile.filename;
        }

        const convertData = {
            filename: filename,
            pageNumber: parseInt(pageNumberInput.value) || 1
        };

        const response = await fetch(`${API_BASE}/api/convert/pdf/page`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(convertData)
        });

        const result = await response.json();
        
        if (response.ok) {
            showResult('convertResult', result, true);
        } else {
            showResult('convertResult', result, false);
        }
    } catch (error) {
        showResult('convertResult', { error: '转换失败', message: error.message }, false);
    }
}

// 运行完整测试
async function runFullTest() {
    showProcessing('fullTestResult', '开始完整测试流程...');
    
    try {
        // 这里可以添加完整的测试流程
        const statusResponse = await fetch(API_BASE);
        const statusResult = await statusResponse.json();
        
        showResult('fullTestResult', {
            message: '服务状态检查完成',
            status: statusResult
        }, true);
        
    } catch (error) {
        showResult('fullTestResult', { error: '完整测试失败', message: error.message }, false);
    }
}

// 检查服务状态
async function checkServiceStatus() {
    showProcessing('serviceStatus', '检查服务状态...');
    
    try {
        const response = await fetch(API_BASE);
        const result = await response.json();
        
        if (response.ok) {
            showResult('serviceStatus', result, true);
        } else {
            showResult('serviceStatus', result, false);
        }
    } catch (error) {
        showResult('serviceStatus', { error: '服务状态检查失败', message: error.message }, false);
    }
}

// 绑定按钮事件监听器
document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('uploadBtn').addEventListener('click', uploadFile);
    document.getElementById('extractBtn').addEventListener('click', testExtract);
    document.getElementById('convertBtn').addEventListener('click', testPdfConvert);
    document.getElementById('fullTestBtn').addEventListener('click', runFullTest);
    document.getElementById('statusBtn').addEventListener('click', checkServiceStatus);
    
    // 页面加载时检查服务状态
    checkServiceStatus();
});