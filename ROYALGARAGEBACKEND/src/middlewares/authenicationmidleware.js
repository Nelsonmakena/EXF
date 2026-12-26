import jwt from "jsonwebtoken";
import { ENV } from "../../env.js";

export const authenticateMiddleware = (req, res, next) => {
  const token = req.cookies.token;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Access denied",
    });
  }

  try {
    const decodedToken = jwt.verify(token, ENV.JWT_SECRET_KEY);

    req.userinfo = decodedToken;

    return next();
  } catch (error) {
    if (error.name === "TokenExpiredError" || error.name === "JsonWebTokenError" || error.name === "NotBeforeError") {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token",
      });
    }

    return next(error);
  }
};

//client checker
export const clientChecker = (req, res, next) => {
  const { role } = req.userinfo;

  if (role === "client") {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: "access denied you don't have the privileges",
  });
};

//normal admin

export const adminChecker = (req, res, next) => {
  const { role } = req.userinfo;

  if (role === "admin") {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: "access denied you don't have the privileges",
  });
};

/// admin authentication role based
export const superAdminChecker = (req, res, next) => {
  const { role } = req.userinfo;

  if (role === "super_admin") {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: "access denied you don't have the privileges",
  });
};

/// worker authentication role based

export const workerChecker = (req, res, next) => {
  const { role } = req.userinfo;

  if (role === "employee") {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: "access denied you don't have the privileges",
  });
};

export const assessmentRole = (req, res, next) => {
  const { employee_role } = req.userinfo;

  if (employee_role === "assessments") {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: "access denied you don't have the privileges",
  });
};

// shared admin asn system Routes

export const CommonChecker = (req, res, next) => {
  const { role } = req.userinfo;

  if (role === "super_admin" || role === "admin") {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: "access denied you don't have the privileges",
  });
};
