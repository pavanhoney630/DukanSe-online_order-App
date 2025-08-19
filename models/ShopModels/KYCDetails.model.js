const mongoose = require("mongoose");
 
const kycDetailsSchema = new mongoose.Schema(
  {
    shopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ShopAuth",
      required: true,
    },
    panCardImage: {
      type: String,
      required: true,
      trim: true,
    },
    panCardNumber: {
      type: String,
      required: true,
      trim: true,
    },
    gstDetailsImage: {
      type: String,
      trim: true,
    },
    gstNumber: {
      type: String,
      trim: true,
    },
    shopLicenseImage: {
      type: String,
      required: true,
      trim: true,
    },
    aadharCardImage: {
      type: String,
      required: true,
      trim: true,
    },
    aadharCardNumber: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true }
);
 
module.exports = mongoose.model("KycDetails", kycDetailsSchema);