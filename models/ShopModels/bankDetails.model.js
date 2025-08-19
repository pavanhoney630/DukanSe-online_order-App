const mongoose = require("mongoose");
 
const bankDetailsSchema = new mongoose.Schema(
  {
    shopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ShopAuth",
      required: true,
    },
    bankName: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Bank",
      required: true,
    },
    accountType: {
      type: String,
      enum: ["Savings", "Current"],
      required: true,
    },
    accountNumber: {
      type: String,
      required: true,
      trim: true,
    },
    IFSCCode: {
      type: String,
      required: true,
      trim: true,
    },
    accountHolderName: {
      type: String,
      required: true,
      trim: true,
    },
    bankPassbookImage: {
      type: String,
      required: true,
      trim: true,
    }
  },
  { timestamps: true }
);
 
module.exports = mongoose.model("BankDetails", bankDetailsSchema);