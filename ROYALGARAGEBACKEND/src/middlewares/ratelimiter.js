import rateLimit from "express-rate-limit";

export const loginIpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: {
    success: false,
    message: "Too many login requests. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

export const loginAccountLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,

  keyGenerator: (req) => {
    const identifier = req.body.email ?? req.body.username;

    return String(identifier ?? "")
      .trim()
      .toLowerCase();
  },

  skipSuccessfulRequests: true,

  message: {
    success: false,
    message: "Too many failed login attempts. Try again later.",
  },

  standardHeaders: true,
  legacyHeaders: false,
});
