const AdminAuth = require("../../models/AdminModels/admin.model");
const bcrypt = require("bcryptjs");
const {sendPasswordResetEmail} = require("../../utils/sendEmail");


//✅ Register Admin
const registerAdmin = async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      userName,
      gender,
      email,
      password,
      phoneNumber,
    } = req.body;

    const profileImage = req.files?.profileImage?.[0]?.path;

    // Validate required fields
    if (!firstName || !lastName || !userName || !email || !password || !phoneNumber) {
      return res.status(400).json({ msg: "All fields are required." });
    }

    // Check if admin already exists
    const existingAdmin = await AdminAuth.findOne({ email });
    if (existingAdmin) {
      return res.status(400).json({ msg: "Admin already exists" });
    }

    // Hash password
    const hashedPassword = await AdminAuth.hashPassword(password);



    // Create admin
    const admin = await AdminAuth.create({
      firstName,
      lastName,
      userName,
      gender,
      email,
      password: hashedPassword,
      phoneNumber,
      profileImage,
    });

    return res.status(201).json({
      success: true,
      message: "Admin Registered Successfully",
      admin,
    });
  } catch (error) {
    console.error("Register Admin Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed To Register Admin",
    });
  }
};

//✅ Login Admin
const loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    // Find admin by email and include password (select: false by default)
    const admin = await AdminAuth.findOne({ email }).select("+password");

    if (!admin) {
      return res.status(404).json({ message: "Admin not found" });
    }

    // Compare password
    const isMatch = await admin.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Generate JWT token
    const token = await admin.generateToken();

    res.status(200).json({
      success: true,
      message: "Admin Logged In Successfully",
      token,
      admin
    });
  } catch (error) {
    console.error("Login Admin Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed To Login Admin",
     });
  }
};

//✅ Get Admin Profile
const getAdminProfile = async (req, res) => {
  try {
    const adminId = req.admin?._id;
    if (!adminId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const admin = await AdminAuth.findById(adminId).select(
      "_id firstName lastName userName email phoneNumber profileImage gender"
    );
    if (!admin) {
      return res.status(404).json({ message: "Admin not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Admin Data Fetched Successfully",
      admin:{
        _id: admin._id,
        fullName: admin.firstName + " " + admin.lastName,
        userName: admin.userName,
        gender: admin.gender,
        email: admin.email,
        phoneNumber: admin.phoneNumber,
        profileImage: admin.profileImage,
      },
    });
  } catch (error) {
    console.error("Get Admin Data Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Something went wrong" });
  }
};

//✅ Edit Admin Profile
const editAdminProfile = async (req, res) => {
  try {
    const adminId = req.admin?._id;
    if (!adminId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const { firstName, lastName, userName, gender, email, phoneNumber, password } = req.body;
    const profileImage = req.file?.path;

    const existingAdmin = await AdminAuth.findById(adminId);
    if (!existingAdmin) {
      return res.status(404).json({ message: "Admin not found" });
    }

    const updateData = {};

    if (firstName) updateData.firstName = firstName;
    if (lastName) updateData.lastName = lastName;
    if (userName) updateData.userName = userName;
    if (gender) updateData.gender = gender;
    if (email) updateData.email = email;
    if (phoneNumber) updateData.phoneNumber = phoneNumber;
    if (profileImage) updateData.profileImage = profileImage;

    if (password) {
      const salt = await bcrypt.genSalt(10);
      updateData.password = await bcrypt.hash(password, salt);
    }

    const updatedAdmin = await AdminAuth.findByIdAndUpdate(
      adminId,
      updateData,
      { new: true }
    )

    return res.status(200).json({
      success: true,
      message: "Admin data updated successfully",
      admin: updatedAdmin,
    });
  } catch (error) {
    console.error("Edit Admin Data Error:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while updating admin data",
    });
  }
};

//✅ Forget Password
const forgetPassword = async (req, res) => {
  const { email } = req.body;
  try {
    const admin = await AdminAuth.findOne({ email });
    if (!admin) {
      return res.status(400).json({
        success: false,
        message: "Admin not Found",
      });
    }

    const result = await sendPasswordResetEmail(admin); // <-- Pass the admin object here

    if (result.success) {
      return res.status(200).json({
        success: true,
        message: result.message, // You were mistakenly returning 'res' here
        otp: result.otp,
      });
    } else {
      return res.status(500).json({
        success: false,
        message: result.message,

      });
    }
  } catch (error) {
    console.error("Error in forgotPassword:", error);
    return res.status(500).json({ message: "Server Error" });
  }
};


//✅ verify OTP
const verifyOtp = async (req, res) => {
  const { email, otp } = req.body;
  try {
    const admin = await AdminAuth.findOne({ email });
    if (!admin) {
      return res.status(400).json({
        success: false,
        message: "Admin not Found",
      });
    }
    if (!admin.otp || admin.otpExpires < Date.now()) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP",
      });
    }
    if (admin.otp !== otp) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP",
      });
    }

    admin.isVerified = true;
    admin.otp = undefined;
    admin.otpExpires = undefined;
    await admin.save();
    return res.status(200).json({
      success: true,
      message: "OTP Verified Successfully",
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Failed To Verify OTP",
    });
  }
};

//✅ Reset Password
const resetPassword = async (req, res) => {
  const { email, newPassword, confirmPassword } = req.body;

  // Validate that both fields are provided
  if (!newPassword || !confirmPassword) {
    return res.status(400).json({
      message: "Both newPassword and confirmPassword are required.",
    });
  }

  // Validate that passwords match
  if (newPassword !== confirmPassword) {
    return res.status(400).json({
      message: "Passwords do not match.",
    });
  }

  try {
    const admin = await AdminAuth.findOne({ email });
    if (!admin || !admin.isVerified) {
      return res.status(400).json({
        message: "OTP not verified. Reset password not allowed.",
      });
    }

    // Set new password and save
    const hashedPassword = await AdminAuth.hashPassword(newPassword);
    admin.password = hashedPassword;
    admin.isVerified = false;
    await admin.save();

    return res
      .status(200)
      .json({ success: true, message: "Password reset successful." });
  } catch (error) {
    console.error("Error in resetPassword:", error);
    return res.status(500).json({ success: false, message: "Server Error." });
  }
};

//✅ Logout
const logout = async(req, res) =>{
  try {
    res.clearCookie("token");
    return res.status(200).json({ success: true, message: "Admin Logout Successfully" });
  } catch (error) {
    console.error("Logout Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
}

module.exports = {
  registerAdmin,
  loginAdmin,
  getAdminProfile,
  editAdminProfile,
  forgetPassword,
  resetPassword,
  verifyOtp,
  logout
};