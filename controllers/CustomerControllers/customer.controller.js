const Customer = require("../../models/CustomerModels/customer.model");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require('google-auth-library');
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const { getAddressCoordinate, getAddressFromLatLng } = require("../../services/map.services");
const { formatDateToDDMMYYYY } = require("../../utils/dateFormat");
//✅ Helper Function Generate OTP
function generateOTP() {
  return Math.floor(1000 + Math.random() * 9000).toString(); // 4-digit OTP
}

//✅ login Customer
const loginCustomer = async (req, res) => {
  try {
    const { phoneNumber, referralCode } = req.body;

    if (!phoneNumber) {
      return res.status(400).json({ success: false, message: "Phone number is required" });
    }

    const otp = generateOTP();
    const otpExpiresAt = Date.now() + 5 * 60 * 1000;

    let customer = await Customer.findOne({ phoneNumber });

    if (customer) {
      // Existing customer - update OTP
      customer.otp = otp;
      customer.otpExpiresAt = otpExpiresAt;
      await customer.save();
    } else {
      // New customer
      let referredByUser = null;

      if (referralCode) {
        referredByUser = await Customer.findOne({ 
          phoneNumber: referralCode,
          isVerified: true 
        });
        if (!referredByUser) {
          return res.status(400).json({ 
            success: false, 
            message: "Invalid Referral Code" 
          });
        }
        referredByUser = referredByUser._id;
      }

      // Create new customer
      customer = new Customer({
        phoneNumber,
        otp,
        otpExpiresAt,
        referralCode: phoneNumber,
        referredBy: referredByUser, // Add referredBy if exists
        role: "Customer",
        loginMethod: "SelfLogin",
        isVerified: false,
      });

      await customer.save();
    }

    return res.status(200).json({
      success: true,
      message: "OTP sent successfully",
      customer: {
        phoneNumber,
        otp,
        role: "Customer",
        loginMethod: "SelfLogin",
      },
    });

  } catch (error) {
    console.error("Login/OTP Error:", error);
    return res.status(500).json({ 
      success: false, 
      message: "Failed To Send OTP",
      error: error.message // Include error message for debugging
    });
  }
};


//✅ Verify Customer OTP
const verifyCustomerOtp = async (req, res) => {
  try {
    const { phoneNumber, otp } = req.body;

    if (!phoneNumber || !otp) {
      return res.status(400).json({ success: false, message: "Phone number and OTP are required" });
    }

    const customer = await Customer.findOne({
      phoneNumber,
      otp,
      otpExpiresAt: { $gt: Date.now() }
    });

    // console.log("Customer",customer);
    if (!customer) {
      return res.status(400).json({ success: false, message: "Invalid or expired OTP" });
    }

    // Clear OTP after verification
    customer.otp = null;
    customer.otpExpiresAt = null;
    customer.isVerified = true;
    await customer.save();

    // Generate token
    const token = jwt.sign(
      { id: customer._id, role: customer.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || "7d" }
    );

    res.status(200).json({
      success: true,
      message: "OTP verified successfully",
      token,
      data: {
        id: customer._id,
        phoneNumber: customer.phoneNumber,
        name: customer.name,
        isVerified: customer.isVerified
      }
    });

  } catch (error) {
    console.error("OTP Verify Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

//✅ Resend OTP
const resendOtp = async (req, res) => {
  try {
    const { phoneNumber } = req.body;
    if (!phoneNumber)
      return res.status(400).json({ message: "Phone number is required" });

    const customer = await Customer.findOne({ phoneNumber });

    if (!customer) {
      return res.status(404).json({ message: "User not found" });
    }

    const otp = generateOTP();
    const otpExpiresAt = Date.now() + 5 * 60 * 1000; // 5 mins

    // Update OTP
    customer.otp = otp;
    customer.otpExpiresAt = otpExpiresAt;
    await customer.save();

    return res.status(200).json({
      message: "OTP resent successfully",
      success: true,
      data: { otp },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

//✅ Google Login
const googleLogin = async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ success: false, message: "Token missing" });
    }

    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const { email, name, picture, email_verified } = payload;

    if (!email_verified) {
      return res.status(403).json({ success: false, message: "Email not verified by Google" });
    }

    let customer = await Customer.findOne({ email });

    if (!customer) {
      customer = await Customer.create({
        name,
        email,
        loginMethod: 'google',
        isGoogleUser: true,
        isVerified: true,
        userProfile: picture || undefined
      });
    }

    const tokenJwt = customer.getJWTToken();

    res.status(200).json({
      success: true,
      message: "Login successful",
      token: `Bearer ${tokenJwt}`,
      customer: {
        _id: customer._id,
        name: customer.name,
        email: customer.email,
        userProfile: customer.userProfile,
        loginMethod: customer.loginMethod,
      },
    });

  } catch (error) {
    console.error("Google Login Error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

//✅ Get Customer Profile
const getCustomerProfile = async (req, res) => {
  try {
    const customerId = req.customer._id;
 
    const customer = await Customer.findById(customerId).select("-otp -otpExpire");
    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found" });
    }
 
    const selectedAddress = customer.addresses?.[customer.selectedAddressIndex];
    const customerData = customer.toObject();
    const formattedAddress = selectedAddress?.formattedAddress || "";
 
   
 
    // 🎯 Pick only selected fields
    const selectedFields = {
      _id: customerData._id,
      customerName: customerData.customerName,
      email: customerData.email,
     dateOfBirth: customerData.dateOfBirth
  ? formatDateToDDMMYYYY(customerData.dateOfBirth)
  : "",
      phoneNumber: customerData.phoneNumber,
      profileImage: customerData.profileImage,
      address: formattedAddress,
    };
 
    return res.status(200).json({
      success: true,
      message: "Customer profile fetched successfully",
      data: selectedFields,
    });
  } catch (error) {
    console.error("Get Profile Error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch customer profile" });
  }
};
 


//✅ Update Customer Profile
const updateCustomerProfile = async (req, res) => {
  try {
    const customerId = req.customer._id;
    const {
      customerName,
      email,
      phoneNumber,
      dateOfBirth,
    } = req.body;

    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found" });
    }

    if (customerName) customer.customerName = customerName;
    if (email) customer.email = email;
    if (phoneNumber) customer.phoneNumber = phoneNumber;

    const parseDDMMYYYYtoDate = (dateStr) => {
  const [day, month, year] = dateStr.split('/');
  return new Date(`${year}-${month}-${day}`);
};
    if (dateOfBirth) {
  customer.dateOfBirth = parseDDMMYYYYtoDate(dateOfBirth);
}

    if (req.file) {
      customer.profileImage = req.file?.path;
    }

    await customer.save();

   
    const formattedDOB = customer.dateOfBirth
      ? formatDateToDDMMYYYY(customer.dateOfBirth)
      : null;

    return res.status(200).json({
      success: true,
      message: "Customer profile updated successfully",
      updatedCustomer: {
        customerName: customer.customerName,
        email: customer.email,
        phoneNumber: customer.phoneNumber,
        dateOfBirth: formattedDOB,
        profileImage: customer.profileImage,
      }
    });
  } catch (error) {
    console.error("Update Profile Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

//✅ Add Customer Address
const addCustomerAddress = async (req, res) => {
  try {
    const customerId = req.customer._id;
    const {
      houseNumber,
      roadName,
      landMark,
      city,
      state,
      pinCode,
      useCurrentLocation = false,
      formattedAddress // optional
    } = req.body;
 
    if (!useCurrentLocation) {
      if (!houseNumber || !roadName || !city || !state || !pinCode) {
        return res.status(400).json({
          success: false,
          message: "Please provide all required address fields"
        });
      }
    }
 
    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found" });
    }
 
    let coordinates = null;
    let formatted = formattedAddress;
 
    if (useCurrentLocation) {
      const coords = req.body.coordinates;
      if (!coords || typeof coords.lat !== "number" || typeof coords.lng !== "number") {
        return res.status(400).json({ success: false, message: "Coordinates required for current location" });
      }
 
      coordinates = coords;
 
      try {
        formatted = await getAddressFromLatLng(coords.lat, coords.lng);
      } catch (err) {
        console.warn("Reverse geocoding failed:", err.message);
        formatted = `Lat: ${coords.lat}, Lng: ${coords.lng}`;
      }
 
      // Save only minimal fields
      const newAddress = {
        useCurrentLocation: true,
        coordinates,
        formattedAddress: formatted
      };
 
      customer.addresses.push(newAddress);
    } else {
      // Manual address — geocode
      const fullAddress = `${houseNumber}, ${roadName}, ${landMark || ""}, ${city}, ${state} - ${pinCode}`;
      try {
        const geo = await getAddressCoordinate(fullAddress);
        coordinates = geo;
        formatted = formatted || fullAddress;
      } catch (error) {
        console.error("Geocoding failed:", error.message);
        return res.status(400).json({
          success: false,
          message: "Could not fetch coordinates from address"
        });
      }
 
      // Save full address
      const newAddress = {
        useCurrentLocation: false,
        coordinates,
        formattedAddress: formatted,
        houseNumber,
        roadName,
        landMark,
        city,
        state,
        pinCode
      };
 
      customer.addresses.push(newAddress);
    }
 
    await customer.save();
    const updatedCustomer = await Customer.findById(customerId);
 
    return res.status(200).json({
      success: true,
      message: "Customer Address added successfully",
      addresses: updatedCustomer.addresses
    });
 
  } catch (err) {
    console.error("Add Address Error:", err);
    return res.status(500).json({ success: false, message: "Failed To Add Customer Address" });
  }
};
    
//✅ Remove Customer Address
const removeCustomerAddress = async (req, res) => {
  try {
    const customerId = req.customer._id;
    const { addressId } = req.params;

    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found" });
    }

    customer.addresses = customer.addresses.filter(
      (addr) => addr._id.toString() !== addressId
    );

    await customer.save();

    return res.status(200).json({
      success: true,
      message: "Customer Address removed successfully",
      addresses: customer.addresses
    });
  } catch (error) {
    console.error("Remove Address Error:", error);
    return res.status(500).json({ success: false, message: "Failed To Remove Customer Address" });
  }
};

//✅ Get All Customer Addresses
const getAllCustomerAddresses = async (req, res) => {
  try {
    const customerId = req.customer._id;

    const customer = await Customer.findById(customerId).select("addresses");
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Customer All Address Fetched Successfully",
      addresses: customer.addresses
    });
  } catch (error) {
    console.error("Get Addresses Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed To Fetch All Address"
    });
  }
};


const getCustomerAddressDropdown = async (req, res) => {
  try {
    const customerId = req.customer._id;

    const customer = await Customer.findById(customerId).select("addresses selectedAddressIndex");
    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found" });
    }

    const dropdownOptions = customer.addresses.map((address, index) => ({
      _id: address._id,
      label: address.formattedAddress,
      value: address._id,
      isSelected: index === customer.selectedAddressIndex
    }));

    return res.status(200).json({
      success: true,
      message: "Customer address dropdown fetched successfully",
      data: dropdownOptions
    });

  } catch (error) {
    console.error("Get Customer Address Dropdown Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

//✅ Logout
const logout = async(req, res) =>{
  try {
    res.clearCookie("token");
    return res.status(200).json({ success: true, message: "Customer Logout Successfully" });
  } catch (error) {
    console.error("Logout Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
}



module.exports = {
  loginCustomer,
  verifyCustomerOtp,
  resendOtp,
  googleLogin,
  getCustomerProfile,
  updateCustomerProfile,
  addCustomerAddress,
  removeCustomerAddress,
  getAllCustomerAddresses,
  getCustomerAddressDropdown,
  logout
}