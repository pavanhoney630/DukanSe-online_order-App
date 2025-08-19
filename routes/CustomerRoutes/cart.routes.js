const express = require("express");
const router = express.Router();
const {
  addToCart,
  getCart,
  getCartItemCount,
  removeParticularItemFromCart ,
  incrementCartItem,
  decrementCartItem,
  clearCart,
  saveForLater,
  moveToCart
} = require("../../controllers/CustomerControllers/cart.controller");
const { validateCustomerToken } = require("../../middlewares/customer.middleware");
 
 
router.post("/addtoCart/:productId", validateCustomerToken, addToCart);
router.get("/getCarts", validateCustomerToken, getCart);
router.get("/getCartItemCount", validateCustomerToken, getCartItemCount);
router.put("/increment/:productId", validateCustomerToken, incrementCartItem);
router.put("/decrement/:productId", validateCustomerToken, decrementCartItem);
router.delete("/remove/:productId", validateCustomerToken, removeParticularItemFromCart );
router.post("/saveForLater/:productId", validateCustomerToken, saveForLater);
router.post("/moveToCart/:productId", validateCustomerToken, moveToCart);
router.delete("/clearCart", validateCustomerToken, clearCart);
 
 
 
module.exports = router;