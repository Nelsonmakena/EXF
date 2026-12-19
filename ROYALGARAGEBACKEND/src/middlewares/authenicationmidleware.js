import jwt from "jsonwebtoken";
import { ENV } from "../../env.js";

export const authenticateMiddleware = (req, res, next) => {
  const token = req.cookies.token;

  if (!token) {
    return res.status(400).json({ success: false, message: "access denied" });
  }

  // decoding the token info
  try {
    const decodedToken = jwt.verify(token, ENV.JWT_SECRET_KEY);
    if (!decodedToken) {
      return res
        .status(401)
        .json({ success: false, message: "inavid token info" });
    }
    req.userinfo = decodedToken;
    next();
  } catch (error) {
    console.log(error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
};

//normal admin

export const adminChecker = (req, res, next) => {
  const { role } = req.userinfo;

  try {
    if (role === "admin") {
      return next();
    }
    return res.status(401).json({
      success: false,
      message: "access denied you don't have the privileges",
    });
  } catch (error) {
    console.log(error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/// admin authentication role based
export const superAdminChecker = (req, res, next) => {
  const { role } = req.userinfo;

  try {
    if (role === "super_admin") {
      return next();
    }
    return res.status(401).json({
      success: false,
      message: "access denied you don't have the privileges",
    });
  } catch (error) {
    console.log(error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/// worker authentication role based

export const workerChecker = (req, res, next) => {
  const { role } = req.userinfo;

  try {
    if (role === "employee") {
      return next();
    }
    return res.status(401).json({
      success: false,
      message: "access denied you don't have the privileges",
    });
  } catch (error) {
    console.log(error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
};
export const assessmentRole = (req, res, next) => {
  const { employee_role } = req.userinfo;

  try {
    if (employee_role === "assessments") {
      return next();
    }
    return res.status(401).json({
      success: false,
      message: "access denied you don't have the privileges",
    });
  } catch (error) {
    console.log(error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// shared admin asn system Routes

export const CommonChecker = (req, res, next) => {
  const { role } = req.userinfo;

  try {
    if (role === "super_admin" || role === "admin") {
      return next();
    }
    return res.status(401).json({
      success: false,
      message: "access denied you don't have the privileges",
    });
  } catch (error) {
    console.log(error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
};
