# 文件处理服务 API 文档

## 服务概述

文件处理服务提供 RAR 解压、PDF/DOC 转图片等文件处理功能。

## 基础信息

**服务地址**: `http://127.0.0.1:3000`  
**支持格式**: RAR, PDF, DOC/DOCX  
**最大文件大小**: 50MB

## API 端点

### 1. 服务状态检查
```http
GET /
```

### 2. 文件上传
```http
POST /api/upload
Content-Type: multipart/form-data
```

### 3. RAR 文件解压
```http
POST /api/extract
Content-Type: application/json
```

### 4. PDF 单页转换
```http
POST /api/convert/pdf/page
Content-Type: application/json
```

详细文档请参考前端使用文档。