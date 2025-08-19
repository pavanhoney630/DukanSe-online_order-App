const ShopAuth = require("../../models/ShopModels/shop.model");
const jwt = require("jsonwebtoken");
const { getAddressCoordinate, getAddressFromLatLng } = require("../../services/map.services");
const CityName = require("../../models/ShopModels/cityNames.model");
//✅ Helper Function Generate OTP
function generateOTP() {
  return Math.floor(1000 + Math.random() * 9000).toString(); // 4-digit OTP
}

//✅ Register Shop
const defaultShopTime = {
  openingTime: "08:00 AM",
  closingTime: "10:00 PM"
}

const registerShop = async (req, res) => {
  try {
    const {
      shopName,
      city,
      ownerName,
      phoneNumber,
      referralCode,
    } = req.body;
 
    const missingFields = [];
    if (!shopName) missingFields.push("shopName");
    if (!city) missingFields.push("city");
    if (!ownerName) missingFields.push("ownerName");
    if (!phoneNumber) missingFields.push("phoneNumber");
 
    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(", ")}`,
      });
    }
 
    const isValidPhone = /^[6-9]\d{9}$/.test(phoneNumber);
    if (!isValidPhone) {
      return res.status(400).json({
        success: false,
        message: "Invalid mobile number format.",
      });
    }
 
    const existingVerifiedShop = await ShopAuth.findOne({
      phoneNumber,
      isVerified: true,
    });
    if (existingVerifiedShop) {
      return res.status(400).json({
        success: false,
        message: "Shop already exists with this mobile number",
      });
    }
 
    const otp = generateOTP();
    const otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
 
    let referredBy = null;
    if (referralCode) {
      const referredShop = await ShopAuth.findOne({ phoneNumber: referralCode, isVerified: true });
      if (!referredShop) {
        return res.status(400).json({
          success: false,
          message: "Invalid referral Phone Number",
        });
      }
      referredBy = referredShop._id;
    }
 
    // ✅ Get the city _id from CityName collection
    const cityDoc = await CityName.findOne({
      cityNames: { $regex: new RegExp(`^${city.trim()}$`, "i") }
    });
 
    if (!cityDoc) {
      return res.status(400).json({
        success: false,
        message: "Invalid city name",
      });
    }
 
    const existingNotVerifiedShop = await ShopAuth.findOne({
      phoneNumber,
      isVerified: false,
    });
 
    if (existingNotVerifiedShop) {
      await ShopAuth.updateOne(
        { phoneNumber },
        {
          // shopName,
          // city,
          // ownerName,
          referralCode:phoneNumber,
          // referredBy,
          // otp,
          // otpExpiresAt,
          shopTime: defaultShopTime,
        }
      );
    } else {
      const newShop = new ShopAuth({
        shopName,
        city:cityDoc._id,
        ownerName,
        phoneNumber,
        referralCode: phoneNumber,
        referredBy,
        otp,
        otpExpiresAt,
        role: "Seller",
        isVerified: false,
        shopTime: defaultShopTime,
      });
 
      await newShop.save();
    }
 
    return res.status(201).json({
      success: true,
      message: "OTP sent successfully to shopkeeper",
      data: {
        otp,
        phoneNumber,
      },
    });
  } catch (error) {
    console.error("Shop Registration Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to register shop",
    });
  }
};

//✅ Login Shop
const loginShop = async (req, res) => {
  try {
    const { phoneNumber } = req.body;
    if (!phoneNumber)
      return res.status(400).json({ message: "Phone number is required" });

    const isValidPhone = /^[6-9]\d{9}$/.test(phoneNumber);
    if (!isValidPhone) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid mobile number format." });
    }

    // Check if user exists
    const shop = await ShopAuth.findOne({ phoneNumber });

    if (!shop) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    if (!shop.isVerified) {
      return res.status(403).json({
        success: false,
        message:
          "Shop is not verified. Please complete OTP verification during registration.",
      });
    }

    const otp = generateOTP();
    const otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes expiry

    shop.otp = otp;
    shop.otpExpiresAt = otpExpiresAt;
    await shop.save();

    return res
      .status(200)
      .json({
        message: "OTP sent successfully",
        success: true,
        data: { otp, phoneNumber },
      });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

//✅ verify Otp
const verifyShopOtp = async (req, res) => {
  try {
    const { phoneNumber, otp } = req.body;

    if (!phoneNumber || !otp) {
      return res.status(400).json({ success: false, message: "Phone number and OTP are required" });
    }

    const shop = await ShopAuth.findOne({
      phoneNumber,
      otp,
      otpExpiresAt: { $gt: Date.now() }
    });
    // console.log("Shop:", shop)

    if (!shop) {
      return res.status(400).json({ success: false, message: "Invalid or expired OTP" });
    }

    // Clear OTP fields
    shop.otp = null;
    shop.otpExpiresAt = null;
    shop.isVerified = true;

    await shop.save();

    const token = jwt.sign(
      { id: shop._id, role: shop.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || "7d" }
    );

    return res.status(200).json({
      success: true,
      message: "OTP verified successfully",
      token,
      data: {
        id: shop._id,
        phoneNumber: shop.phoneNumber,
        name: shop.ownerName,
        isVerified: shop.isVerified
      }
    });

  } catch (error) {
    console.error("OTP Verify Error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// ✅ Resend Otp
const resendShopOtp = async (req, res) => {
  try {
    const { phoneNumber } = req.body;
    if (!phoneNumber)
      return res.status(400).json({ message: "Phone number is required" });

    const shop = await ShopAuth.findOne({ phoneNumber });
    

    if (!shop) {
      return res.status(404).json({ message: "Shop not found" });
    }

    const otp = generateOTP();
    const otpExpiresAt = Date.now() + 5 * 60 * 1000; // 5 mins

    // Update OTP
    shop.otp = otp;
    shop.otpExpiresAt = otpExpiresAt;
    await shop.save();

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

//✅ getShop
const getShopProfile = async(req, res) =>{
  try {
    const shopId = req?.shop?._id
    if(!shopId){
      return res.status(404).json({ success: false, message: "Shop not found" });
    }
    const shop = await ShopAuth.findById(shopId).select("image shopName gstinNumber ownerName phoneNumber email optionsAvailable shopTime preferredPickupTimes address")
    if(!shop){
      return res.status(404).json({ success: false, message: "Shop not found" });
    }

    const formattedAddress = shop.address?.[0]?.formattedAddress || "";
    const optionsAvailable = shop.optionsAvailable || [];
    const preferredPickupTimes = shop.preferredPickupTimes || [];
    return res.status(200).json({ 
      success: true, 
      message: "Shop Profile Fetched Successfully", 
      shopProfile:{
        _id:shop._id,
        image:shop.image,
        shopName:shop.shopName,
        gstinNumber:shop.gstinNumber,
        ownerName:shop.ownerName,
        phoneNumber:shop.phoneNumber,
        email:shop.email,
        address:formattedAddress,
        shopTime:shop.shopTime,
        optionsAvailable:optionsAvailable,
        preferredPickupTimes:preferredPickupTimes,
      } 
    });
    
  } catch (error) {
    console.error("Get Shop Error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch shop" });
  }
}

//✅ Update Shop Profile
const parseFullAddress = (address) => {
  const result = {
    houseNumber: "",
    roadName: "",
    landMark: "",
    city: "",
    state: "",
    pinCode: "",
    formattedAddress: address,
  };

  // Extract pin code
  const pinMatch = address.match(/\b\d{6}\b/);
  if (pinMatch) {
    result.pinCode = pinMatch[0];
    address = address.replace(result.pinCode, "").trim();
  }

  const parts = address.split(",").map(p => p.trim()).filter(Boolean);

  // Expecting: [house no, road, landmark, city, state]
  if (parts.length >= 5) {
    result.houseNumber = parts[0];        // e.g. "Plot No 41"
    result.roadName = parts[1];           // e.g. "Kamal Nagar"
    result.landMark = parts[2];           // e.g. "Kharbi T-point"
    result.city = parts[3];               // e.g. "Nagpur"
    result.state = parts[4];              // e.g. "Maharashtra"
  } else {
    console.warn("Unexpected address format:", parts);
  }

  return result;
};

const updateShopProfile = async (req, res) => {
  try {
    const shopId = req.shop._id;
    const {
      shopName,
      gstinNumber,
      ownerName,
      phoneNumber,
      email,
      preferredPickupTimes,
      address,
      optionsAvailable,
    } = req.body || {};

    const shop = await ShopAuth.findById(shopId);
    if (!shop) {
      return res.status(404).json({ success: false, message: "Shop not found" });
    }

    // Update basic info
    if (shopName) shop.shopName = shopName;
    if (gstinNumber) shop.gstinNumber = gstinNumber;
    if (ownerName) shop.ownerName = ownerName;
    if (phoneNumber) shop.phoneNumber = phoneNumber;
    if (email) shop.email = email;

    // Update shop time (form-data dot notation)
    if (req.body["shopTime.openingTime"]) {
      shop.shopTime.openingTime = req.body["shopTime.openingTime"];
    }
    if (req.body["shopTime.closingTime"]) {
      shop.shopTime.closingTime = req.body["shopTime.closingTime"];
    }

    // preferredPickupTimes handling
    if (preferredPickupTimes) {
      if (Array.isArray(preferredPickupTimes)) {
        shop.preferredPickupTimes = preferredPickupTimes;
      } else if (typeof preferredPickupTimes === "string") {
        try {
          shop.preferredPickupTimes = JSON.parse(preferredPickupTimes);
        } catch {
          shop.preferredPickupTimes = preferredPickupTimes.split(",").map(t => t.trim());
        }
      }
    }

    // Address parsing and coordinates
    if (address) {
      const parsed = parseFullAddress(address);
      try {
        const coords = await getAddressCoordinate(parsed.formattedAddress);
        parsed.coordinates = coords;
      } catch (err) {
        console.warn("Geocode error:", err.message);
        parsed.coordinates = null;
      }

      if (!Array.isArray(shop.address)) shop.address = [];

      // Replace first address or push new
      if (shop.address.length > 0) {
        shop.address[0] = parsed;
      } else {
        shop.address.push(parsed);
      }
    }
    if (optionsAvailable) {
      if (Array.isArray(optionsAvailable)) {
        shop.optionsAvailable = optionsAvailable;
      } else if (typeof optionsAvailable === "string") {
        try {
          shop.optionsAvailable = JSON.parse(optionsAvailable);
        } catch {
          shop.optionsAvailable = optionsAvailable.split(",").map(t => t.trim());
        }
      }
    }

    // Image upload
    if (req.file) {
      shop.image = req.file.path;
    }

    await shop.save();

    return res.status(200).json({
      success: true,
      message: "Shop Details Updated Successfully",
      updatedShop: shop
    });

  } catch (error) {
    console.error("Update Shop Error:", error);
    return res.status(500).json({ success: false, message: "Failed to update shop details" });
  }
};

//✅ Add Shop Address
const addShopAddress = async (req, res) => {
  try {
    const shopId = req.shop._id;
 
    const {
      houseNumber,
      roadName,
      landMark,
      city,
      state,
      pinCode,
      useCurrentLocation = false,
      formattedAddress,
      coordinates: providedCoordinates
    } = req.body;
 
    if (!useCurrentLocation && (!houseNumber || !roadName || !city || !state || !pinCode)) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required address fields for manual address entry."
      });
    }
 
    const shop = await ShopAuth.findById(shopId);
    if (!shop) {
      return res.status(404).json({ success: false, message: "Shop not found" });
    }
 
    let coordinates = null;
    let finalFormattedAddress = formattedAddress;
 
    if (useCurrentLocation) {
      // Must receive coordinates from frontend
      if (
        !providedCoordinates ||
        typeof providedCoordinates.lat !== "number" ||
        typeof providedCoordinates.lng !== "number"
      ) {
        return res.status(400).json({
          success: false,
          message: "Valid coordinates are required when using current location."
        });
      }
 
      coordinates = {
        lat: providedCoordinates.lat,
        lng: providedCoordinates.lng
      };
 
      // Try to fetch human-readable address from frontend coordinates
      try {
        finalFormattedAddress = await getAddressFromLatLng(coordinates.lat, coordinates.lng);
      } catch (error) {
        console.warn("Reverse geocoding failed:", error.message);
        finalFormattedAddress = `Lat: ${coordinates.lat}, Lng: ${coordinates.lng}`;
      }
 
    } else {
      // Manual entry - forward geocode
      const fullAddress = `${houseNumber}, ${roadName}, ${landMark || ""}, ${city}, ${state} - ${pinCode}`;
      try {
        const geo = await getAddressCoordinate(fullAddress);
        coordinates = geo;
        finalFormattedAddress = formattedAddress || fullAddress;
      } catch (error) {
        console.error("Geocoding failed:", error.message);
        return res.status(400).json({
          success: false,
          message: "Could not fetch coordinates from address."
        });
      }
    }

    // Save the address
    const newAddress = {
      useCurrentLocation,
      coordinates,
      formattedAddress: finalFormattedAddress,
      houseNumber,
      roadName,
      landMark,
      city,
      state,
      pinCode
    };

    if(!Array.isArray(shop.addresses)){
      shop.addresses = [];
    }
    shop.addresses.push(newAddress);
    await shop.save();

    const updatedShop = await ShopAuth.findById(shopId);

    return res.status(200).json({
      success: true,
      message: "shop Address added successfully",
      address: updatedShop.addresses
    });

  } catch (err) {
    console.error("Add Address Error:", err);
    return res.status(500).json({ success: false, message: "Failed To Add Shop Address" });
  }
};

//✅ Logout
const logout = async(req, res) =>{
  try {
    res.clearCookie("token");
    return res.status(200).json({ success: true, message: "Shop Logout Successfully" });
  } catch (error) {
    console.error("Logout Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
}


 
module.exports = {
  registerShop,
  loginShop,
  verifyShopOtp,
  resendShopOtp,
  getShopProfile,
  updateShopProfile,
  logout,
  addShopAddress,
};
