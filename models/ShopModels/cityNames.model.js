const mongoose = require("mongoose");
 
const citySchema = new mongoose.Schema(
  {
    cityNames: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true }
);
 
module.exports = mongoose.model("CityNames", citySchema);
