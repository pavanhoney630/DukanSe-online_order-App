const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  productName: {
    type: String,
    required: true,
    trim: true
  },
  productType: {
    type: String,
    required: true
  },
  brand: {
    type: String
  },
  shopId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "ShopAuth", 
  required: false
  },

  packOf: {
    type: Number,
    default: 1
  },
  netWeight: {
    type: String 
  },
  shelfLife: {
    type: String 
  },
  nutrientContent: {
    type: String
  },
  productDescription: {
    type: String
  },
  price: {
    type: Number,
    required: true
  },
  // isActive: {
  //   type: Boolean,
  //   default: false
  // },
  unitsAvailable: {
    type: Number,
    default: 0
  },
  productPhotoFront: {
    type: String, 
    default: ""
  },
  productPhotoBack: {
    type: String, 
    default: ""
  },
  isDeleted:{
    type:Boolean,
    default:false
  },
  barCodeImage: {
    type: String,
    default: ""
  },
  barCodeValue: {
    type: String,
    unique: true, // Ensure no duplicates
    // required: true // if barcode is mandatory
  },
   
    addedByUser: {
    userType: {
      type: String,
      enum: ['AdminAdded', 'shopAdded'],
    },
}, 
variants: [
  {
    label: { type: String, required: true },
    price: { type: Number, required: true }  
  }
],
  
}, { timestamps: true });

module.exports = mongoose.model("Product", productSchema);