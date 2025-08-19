

const mongoose = require("mongoose");

const shopProductStatusSchema = new mongoose.Schema({
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "ShopAuth",
    required: true
  },
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true
  },
  variantId: {
    type: mongoose.Schema.Types.ObjectId,
    default: "" // optional, used only if the product has variants
  },
  isActiveForShop: {
    type: Boolean,
    default: false
  },
  variantId: {
    type: mongoose.Schema.Types.ObjectId,
    default: "" // optional, used only if the product has variants
  },
  customPrice: {
    type: Number
  },
  customUnitsAvailable: {
    type: Number
  }
}, {
  timestamps: true
});
 
shopProductStatusSchema.index(
  { shopId: 1, productId: 1, variantId: 1 },
  { unique: true }
);
module.exports = mongoose.model("ShopProductStatus", shopProductStatusSchema);
