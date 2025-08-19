const mongoose = require("mongoose");
const validator = require("validator");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

 //✅ Address Schema
const addressSchema = new mongoose.Schema({
  useCurrentLocation: { type: Boolean, default: false }, // ✅ tracks if GPS was used
  coordinates: {
    lat: { type: Number },
    lng: { type: Number }
  },
  formattedAddress: { type: String }, // ✅ readable address from Google Maps API

  // Optional physical address fields (useful if user edits manually)
  houseNumber: { type: String },
  roadName: { type: String },
  landMark: { type: String },
  city: { type: String },
  state: { type: String },
  pinCode: { type: String }
}); 

//✅ Shop Schema
const shopSchema = new mongoose.Schema(
  {
    shopName: {
      type: String,
      trim: true,
      required:true
    },
   city: {
      type: String,
      ref:"CityNames",
      // required:true
    },
    ownerName: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: false,
      unique: true,
      validate: [validator.isEmail, "Please enter a valid email"]
    },
    phoneNumber: {
      type: Number,
      required: true,
      unique: true,
      match: [/^[6-9]\d{9}$/, 'Please enter a valid mobile number']
    },
    shopStatus: {
      type: String,
      enum: ["active", "suspended", "rejected", "pending"],
      default: "pending"
    },
    pickup: {
      type: Boolean,
      default: false
    },
    referredBy: { type: mongoose.Schema.Types.ObjectId, ref: "ShopAuth",},
    referralCode: { type: String, unique: false, sparse: true, default:"" },
    otp: {
      type: String
    },
    otpExpiresAt: {
      type: Date
    },
    
    isVerified: {
      type: Boolean,
      default: false
    },
    role: {
      type: String,
    },
    shopTime: {
      openingTime: {
        type: String, // Example: "09:00 AM"
        required: false
      },
      closingTime: {
        type: String, // Example: "09:00 PM"
        required: false
      }
    },
    optionsAvailable: {
      type: [String],
      enum: ["Pickup", "Delivery"],
    },
    preferredPickupTimes: {
      type: [String],
      default:[],
    },
    image: {
      type: String,
      default:"https://static.vecteezy.com/system/resources/previews/020/911/740/non_2x/user-profile-icon-profile-avatar-user-icon-male-icon-face-icon-profile-icon-free-png.png"
    },
    ratings: [
      {
        customerId: { type: mongoose.Schema.Types.ObjectId, ref: "CustomerAuth" },
        rating: { type: Number, required: true, min: 1, max: 5 },
        // review: { type: String },
        createdAt: { type: Date, default: Date.now }
      }
    ],
    averageRating: { type: Number, default: 2.5 },
    // totalReviews: { type: Number, default: 0 },
    address: [addressSchema],
    selectedAddressIndex: { type: Number, default: 0 },
  },
  {
    timestamps: true
  }
);
 
 
// Remove duplicate pre-save hook
shopSchema.pre("save", async function (next) {
  if (this.isModified("password")) {
 
    // Hash the password
    this.password = await bcrypt.hash(this.password, 10);
  }
 
  next();
});
// Compare password method for login
shopSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};
 
// Generate JWT Token
shopSchema.methods.getJWTToken = function () {
  return jwt.sign({ id: this._id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE,
  });
};

module.exports = mongoose.model("ShopAuth", shopSchema);