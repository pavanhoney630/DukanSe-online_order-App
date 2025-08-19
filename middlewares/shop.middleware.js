const jwt = require("jsonwebtoken");
const ShopAuth = require("../models/ShopModels/shop.model");

const authShop = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
 
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Please login to access this resource",
      });
    }
 
    const token = authHeader.split(" ")[1];
    
    try {
      const decodedData = jwt.verify(token, process.env.JWT_SECRET);
      
      const shop = await ShopAuth.findById(decodedData.id);
      if (!shop) {
        return res.status(401).json({
          success: false,
          message: "Shop not found. Please login again.",
        });
      }

      req.shop = shop;
      next();
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: "Session expired. Please login again.",
          expiredAt: error.expiredAt
        });
      }
      if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({
          success: false,
          message: "Invalid token. Please login again."
        });
      }
      throw error;
    }
  } catch (error) {
    console.error("Auth error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to authenticate shop",
    });
  }
};

module.exports = {
  authShop,
};
