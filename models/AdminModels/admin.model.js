const { Schema, model } = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Admin Schema
const adminSchema = new Schema(
  {
    firstName: {
      type: String,
      required: false,
      trim: true,
    },
    lastName: {
      type: String,
      required: false,
      trim: true,
    },
    fullName: {
      type: String,
      required: false,
      trim: true,
    },
    userName: {
      type: String,
      required: false,
      trim: true,
    },
    gender: {
      type: String,
      enum: ["Male", "Female", "Other"],
      default: "Other",
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,

      lowercase: true,
    },
    phoneNumber: {
      type: String,
      required: false,
      unique: false,

      maxlength: [10, "Phone number cannot be longer than 15 characters"],
    },
    password: {
      type: String,
      required: false,
      minlength: [8, "Password should be at least 8 characters"],
      select: false,
    },

    profileImage: {
      type: String,
      default:
        "https://static.vecteezy.com/system/resources/previews/020/911/740/non_2x/user-profile-icon-profile-avatar-user-icon-male-icon-face-icon-profile-icon-free-png.png",
    },
    otp: {
      type: String,
    },
    otpExpires: {
      type: Date,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    resetToken: {
      type: String,
    },
    resetTokenExpiry: {
      type: Date,
    },
    role:{
        type:String,
        enum:["Admin","SuperAdmin"],
        default:"Admin"
    }
 
  },
  { timestamps: true }
);

adminSchema.methods.generateToken = async function () {
  const token = jwt.sign({ id: this._id }, process.env.JWT_SECRET, {
    expiresIn: "1d",
  });
  return token;
};

adminSchema.methods.comparePassword = async function (password) {
  return await bcrypt.compare(password, this.password);
};

adminSchema.statics.hashPassword = async function (password) {
  return await bcrypt.hash(password, 10);
};

module.exports = model("AdminAuth", adminSchema);
