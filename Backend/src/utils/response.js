const sendSuccess = (res, statusCode, message, data = {}) => {
  return res.status(statusCode).json({
    success: true,
    statusCode,
    message,
    data,
  });
};

const sendError = (res, statusCode, message, data = {}) => {
  return res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    data,
  });
};

module.exports = { sendSuccess, sendError };
