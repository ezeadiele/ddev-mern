// wraps an async route handler so a rejected promise reaches the error handler
// in server.js (Express 4 does not do this, and the unhandled error stops the server)
const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

module.exports = asyncHandler;
