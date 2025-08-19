const mongoose = require("mongoose");
 
const bankSchema = new mongoose.Schema(
  {
    bankName: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true }
);
 
module.exports = mongoose.model("Bank", bankSchema);