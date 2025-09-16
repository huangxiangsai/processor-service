const errorHandler = (err, req, res, next) => {
  console.error('错误详情:', err);

  // 文件大小超限
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      error: '文件大小超出限制',
      message: '单个文件不能超过50MB'
    });
  }

  // 文件类型不支持
  if (err.code === 'UNSUPPORTED_FILE_TYPE') {
    return res.status(400).json({
      error: '不支持的文件类型',
      message: err.message
    });
  }

  // 文件处理错误
  if (err.code === 'FILE_PROCESS_ERROR') {
    return res.status(422).json({
      error: '文件处理失败',
      message: err.message
    });
  }

  // 默认服务器错误
  res.status(500).json({
    error: '服务器内部错误',
    message: process.env.NODE_ENV === 'development' ? err.message : '请稍后重试'
  });
};

const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = {
  errorHandler,
  asyncHandler
};