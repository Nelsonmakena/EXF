import { validate as isUUID } from "uuid";

export function validateUUID(paramName = "id") {
  return (req, res, next) => {
    const id = req.params[paramName];

    if (!isUUID(id)) {
      return res.status(400).json({
        message: `Invalid ${paramName}`,
      });
    }

    next();
  };
}
