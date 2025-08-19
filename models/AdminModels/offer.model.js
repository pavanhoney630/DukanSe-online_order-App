// models/Offer.js
const mongoose = require("mongoose");

const offerSchema = new mongoose.Schema(
  {
    offerFor: {
      type: String,
      enum:["Customer"],
      required: true,
      default: "Customer",
    },
    customerType: {
      type: String,
      enum: ["New Customer", "Old Customer"],
      required: true,
    },
    products: [
      {
        productId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        productName: {
          type: String,
          required: true,
        },
      },
    ],
    discountRate: {
      type: Number,
      default: null
    },
    discountAmount: {
      type: Number,
      default: null
    },
    offerStartDate: {
      type: Date,
      required: true,
    },
    offerExpireDate: {
      type: Date,
      required: true,
      validate: {
        validator: function (value) {
          return value > this.offerStartDate;
        },
        message: "Expiration date must be after start date",
      },
    },
    offerText: {
      type: String,
      trim: true,
      required: true,
    },
    bannerImage: {
      type: String,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    offerTerms: {
      type: String,
      trim: true,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Offer", offerSchema);
