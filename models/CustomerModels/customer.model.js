const mongoose = require("mongoose");
const validator = require("validator");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

 
// Address Schema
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

// Customer Schema
const customerSchema = new mongoose.Schema(
  {
    customerName: {
      type: String,
      trim: false
    },
    email: {
      type: String,
      validate: [validator.isEmail, "Please enter a valid email address"],
      lowercase: true,
      index: true
    },
    phoneNumber: {
      type: Number,
      unique: true,
      match: [
        /^\+?[1-9]\d{1,14}$/,
        "Please provide a valid phone number with country code"
      ],
      maxlength: 15
    },
    password: {
      type: String,
      minlength: 8,
      select: false
    },
    dateOfBirth: {
      type: Date,
      required: false
    },
    gender: {
      type: String,
      enum: ['Male', 'Female', 'Other'],
      default: 'Male'
    },
    referralCode: {
      type: String,
      unique: false,
      sparse: true,
      default: ""
    },
    referredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CustomerAuth",
    },
    loginMethod: {
      type: String,
      enum: ['SelfLogin', 'GoogleLogin'],
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true
    },
    gullakPoints: {
      type: Number,
      default: 0
    },
    hasPlacedFirstOrder: {
      type: Boolean,
      default: false
    },
    role: {
      type: String,
    },
    status: {
      type: String,
      enum: ["active", "inactive", "fraud"],
      default: "active"
    },
    profileImage: {
      type: String,
      default:
        "https://static.vecteezy.com/system/resources/previews/020/911/740/non_2x/user-profile-icon-profile-avatar-user-icon-male-icon-face-icon-profile-icon-free-png.png"
    },
    otp: { type: String },
    otpExpiresAt: { type: Date },
    addresses: [addressSchema],  // all saved addresses
    selectedAddressIndex: { type: Number, default: 0 }
  },
  { timestamps: true }
);




// Compare Password
customerSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// JWT Token
customerSchema.methods.getJWTToken = function () {
  return jwt.sign({ id: this._id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
};




module.exports = mongoose.model("CustomerAuth", customerSchema);