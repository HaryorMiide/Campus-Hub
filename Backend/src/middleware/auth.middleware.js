const jwt = require("jsonwebtoken");
const { StatusCodes } = require("http-status-codes");
const { sendError } = require("../utils/response");

const authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";

    if (!authHeader.startsWith("Bearer ")) {
      return sendError(
        res,
        StatusCodes.UNAUTHORIZED,
        "Missing token. Please login again.",
        {},
      );
    }

    const token = authHeader.substring(7).trim();

    if (!token) {
      return sendError(
        res,
        StatusCodes.UNAUTHORIZED,
        "Missing token. Please login again.",
        {},
      );
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET);

    req.user = {
      id: payload.userId,
      role: payload.role,
      departmentId: payload.departmentId ?? null,
    };

    next();
  } catch (error) {
    return sendError(
      res,
      StatusCodes.UNAUTHORIZED,
      "Invalid or expired token",
      {},
    );
  }
};

const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(
        res,
        StatusCodes.UNAUTHORIZED,
        "Authentication required",
        {},
      );
    }

    if (!allowedRoles.includes(req.user.role)) {
      return sendError(
        res,
        StatusCodes.FORBIDDEN,
        "You are not allowed to perform this action",
        {},
      );
    }

    next();
  };
};

module.exports = {
  authMiddleware,
  requireRole,
};
