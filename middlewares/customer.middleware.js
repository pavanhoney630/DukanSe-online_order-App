const jwt = require("jsonwebtoken");
const Customer = require("../models/CustomerModels/customer.model");
 
if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is not defined in environment variables");
}
 
// Helper to decode Bearer token
const decodeToken = async (authHeader) => {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null; // No token provided - treat as public access
  }
  const token = authHeader.split(" ")[1];
  return jwt.verify(token, process.env.JWT_SECRET);
};
 
// 🔐 Middleware: Optional authentication (soft auth)
const validateCustomerToken = async (req, res, next) => {
  try {
    const authHeader = req.header("Authorization") || req.header("authorization");
    const decoded = await decodeToken(authHeader);
 
    if (!decoded) {
      req.customer = null; // No token = no customer
      return next();
    }
 
    const customer = await Customer.findById(decoded.id);
    if (!customer) {
      return res.status(401).json({ success: false, message: "Unauthorized: Customer not found" });
    }
 
    req.customer = customer;
    req.auth = {
      id: customer._id,
      type: "Customer"
    };
 
    next();
  } catch (error) {
    console.error("Customer Token Error:", error);
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({ success: false, message: "Token has expired" });
    }
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({ success: false, message: "Invalid token" });
    }
    return res.status(401).json({ success: false, message: error.message || "Unauthorized" });
  }
};
 
// 🔍 Optional: Extract limited customer fields
const extractCustomer = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || req.headers.Authorization;
    const decoded = await decodeToken(authHeader);
 
    if (!decoded) {
      req.customer = null;
      return next();
    }
 
    const customer = await Customer.findById(decoded.id).select("name email");
    req.customer = customer;
 
    next();
  } catch (error) {
    console.error("Extract Customer Error:", error);
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
};
 
module.exports = { validateCustomerToken, extractCustomer };
