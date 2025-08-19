const mongoose = require("mongoose");
  
// Schema for each shop in the cart
const shopCartSchema = new mongoose.Schema({
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "ShopAuth",
    required: true,
  },
  items: [
    {
      productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true,
      },
      variantId: {
        type: mongoose.Schema.Types.ObjectId,
      },
      variantLabel: {
        type: String,
      },
      quantity: {
        type: Number,
        required: true,
        default: 1,
      },
      price: {
        type: Number,
        required: true,
      },
    },
  ],
  shopItemsTotalAmount: {
    type: Number,
    required: true,
    default: 0,
  },
});
 
// Main cart schema
const cartSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CustomerAuth",
      required: true,
      unique: true,
    },
    shopCart: [shopCartSchema],
    finalAmount: {
      type: Number,
      required: true,
      default: 0,
    },
  },
  { timestamps: true }
);
 
module.exports = mongoose.model("Cart", cartSchema);