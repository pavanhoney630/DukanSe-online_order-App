const ShopAuth = require("../../models/ShopModels/shop.model");
const KycDetails = require("../../models/ShopModels/KYCDetails.model");
const BankDetails = require("../../models/ShopModels/bankDetails.model");
const{ getAddressCoordinate } = require("../../services/map.services");


// ✅ GET: Shops pending approval
const getRegisterPendingShops = async (req, res) => {
  try {
    const shops = await ShopAuth.find({ status: "pending" })
 
    return res.status(200).json({ 
      success: true, 
      message: "All New Registered Shops Fetched Successfully",
      newRegisterdShops:shops.map(shop => ({
        _id: shop._id,
        shopName: shop.shopName,
        ownerName: shop.ownerName,
        phoneNumber: shop.phoneNumber,
        email: shop.email,
        status: shop.status,
        date: new Date(shop.createdAt).toLocaleDateString("en-GB"),
        createdAt: shop.createdAt,
        updatedAt: shop.updatedAt
      }))
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
 

// ✅ Update Status to Approve Shop
const approveShop = async (req, res) => {
  try {
    const { shopId } = req.params;
    const{shopStatus} = req.body;

    const shop = await ShopAuth.findById(shopId);
    if(!shop){
      return res.status(404).json({ success: false, message: "Shop not found" });
    }
    shop.shopStatus = shopStatus;

    const updatedShop = await shop.save();
 
   const fieldsToRemove=[
    "otp",
    "otpExpiresAt",
    "referredBy",
    "referralCode",
    "pickup",
    "optionsAvailable",
    "preferredPickupTimes",
    "averageRating",
    "totalReviews",
    "selectedAddressIndex",
    "ratings",
    "__v"
   ]

   fieldsToRemove.forEach((fields) => delete[fields])
 
    return res.status(200).json({ success: true,
      message: "Shop Approved By Admin Successfully", 
      approvedShops: updatedShop 
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
 
// ✅ get All Approved and Suspended Shops
const getAllApprovedShops = async (req, res) => {
  try {
    let {
      page = 1,
      limit = 10,
      search = "",
      from,
      to
    } = req.query;

    page = parseInt(page);
    limit = parseInt(limit);
    const skip = (page - 1) * limit;

    const filter = { status: "active" };

    // Search filter on shopName
    if (search.trim() !== "") {
      filter.shopName = { $regex: search, $options: "i" };
    }

    // Date filter (expects dd/mm/yyyy format)
    if (from && to) {
      const [fromDay, fromMonth, fromYear] = from.split('/');
      const [toDay, toMonth, toYear] = to.split('/');

      const fromDate = new Date(`${fromYear}-${fromMonth}-${fromDay}T00:00:00.000Z`);
      const toDate = new Date(`${toYear}-${toMonth}-${toDay}T23:59:59.999Z`);

      filter.createdAt = {
        $gte: fromDate,
        $lte: toDate
      };
    }

    // Get total and paginated shops
    const [totalShops, shops] = await Promise.all([
      ShopAuth.countDocuments(filter),
      ShopAuth.find(filter)
        .select("shopName ownerName phoneNumber email isSuspended createdAt")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
    ]);

    const formattedShops = shops.map(shop => ({
      _id: shop._id,
      shopName: shop.shopName,
      ownerName: shop.ownerName,
      phoneNumber: shop.phoneNumber,
      email: shop.email,
      status: shop.isSuspended ? "Suspended" : "Active",
      date: new Date(shop.createdAt).toLocaleDateString("en-GB")
    }));

    const totalPages = Math.ceil(totalShops / limit);
    const hasPrevious = page > 1;
    const hasNext = page < totalPages;

    return res.status(200).json({
      success: true,
      message: "All Approved Shops fetched successfully",
      totalShops,
      totalPages,
      currentPage: page,
      previous: hasPrevious,
      next: hasNext,
      allApprovedShops: formattedShops,
    
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch approved shops",
      error: error.message
    });
  }
};


//✅ Get Approved Shop By Id By Admin
const getApprovedShopById = async(req, res) =>{
  try {
    const {shopId} = req.params;
    const shop = await ShopAuth.findById(shopId);
    const kyc = await KycDetails.findOne({ shopId });
    const bankDetails = await BankDetails.findOne({ shopId }).populate("bankName", "bankName");
    if(!shop){
      return res.status(404).json({ success: false, message: "Shop not found" });
    }


    return res.status(200).json({ 
      success: true,
      message: "Shop By Id Fetched Successfully", 
      shop:{
        _id:shop._id,
        image:shop.image,
        shopName:shop.shopName,
        gstinNumber:shop.gstinNumber,
        ownerName:shop.ownerName,
        mobileNumber:shop.phoneNumber,
        email:shop.email,
        shopAddress:shop.address[0].formattedAddress,
        optionsAvailable:shop.optionsAvailable[0],
        preferredPickupTimes:shop.preferredPickupTimes,
        status:shop.status,
        createdAt:shop.createdAt,
        updatedAt:shop.updatedAt
      }, kycDetails: kyc
      ? {
          panCardImage: kyc.panCardImage,
          gstDetailsImage: kyc.gstDetailsImage,
          shopLicenseImage: kyc.shopLicenseImage,
        }
      : null,
    bankDetails: bankDetails
      ? {
          bankName: bankDetails.bankName?.bankName || null,
          IFSCCode: bankDetails.IFSCCode,
          accountNumber: bankDetails.accountNumber,
          accountHolderName: bankDetails.accountHolderName,
          accountType: bankDetails.accountType,
          bankPassbookImage: bankDetails.bankPassbookImage,
        }
      : null,

    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: error.message });
  }
}

//✅ Update Approved Shop details By Admin
const updateApprovedShopDetails = async (req, res) => {
  try {
    const {shopId} = req.params;
    const {
      shopName,
      gstinNumber,
      ownerName,
      phoneNumber,
      email,
      address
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

    // Image upload
    if (req.file) {
      shop.image = req.file.path;
    }

    await shop.save();

    return res.status(200).json({
      success: true,
      message: "Shop Details Updated Successfully",
      updatedShop:shop
    });

  } catch (error) {
    console.error("Update Shop Error:", error);
    return res.status(500).json({ success: false, message: "Failed to update shop details" });
  }
};

//✅ Delete Approved Shop By Admin
const deleteApprovedShop = async (req, res) => {
  try {
    const { shopId } = req.params;
    const shop = await KycDetails.findByIdAndDelete(shopId);
    if (!shop) {
      return res.status(404).json({ success: false, message: "Shop not found" });
    }
    return res.status(200).json({ success: true, message: "Shop Owner Shop Deleted Successfully" });
  } catch (error) {
    console.error("Delete Shop Error:", error);
    return res.status(500).json({ success: false, message: "Failed to delete shop" });
  }
};

 module.exports = { getRegisterPendingShops, approveShop, getApprovedShopById, getAllApprovedShops, updateApprovedShopDetails, deleteApprovedShop };