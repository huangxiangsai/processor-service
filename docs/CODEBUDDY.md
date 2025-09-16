# CODEBUDDY.md

## 常用命令

- **开发模式**: `npm run dev`
- **生产模式**: `npm start`
- **运行测试**: `npm test`
- **代码格式化**: `npm run lint`

## 架构概述

1. **核心功能**:
   - RAR文件解压（支持密码保护）
   - PDF/DOC按页转图片
   - 批量文件处理

2. **目录结构**:
   - `src/controllers/`: 路由控制器
   - `src/services/`: 业务逻辑
   - `src/utils/`: 工具函数
   - `uploads/`: 上传文件目录
   - `temp/`: 临时文件目录

3. **API入口**: `src/app.js`

4. **依赖工具**:
   - **unrar** 或 **7z**: RAR解压
   - **LibreOffice**: DOC转换

5. **环境变量**:
   - `PORT`: 服务端口
   - `UPLOAD_DIR`: 上传目录
   - `TEMP_DIR`: 临时目录
