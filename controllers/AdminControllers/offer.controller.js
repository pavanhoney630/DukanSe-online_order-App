// controllers/offerController.js
const Offer = require("../../models/AdminModels/offer.model");
const Product = require("../../models/AdminModels/product.model");
const { formatDateForOfferToDDMMYYYY, parseDDMMYYYY } = require("../../utils/dateFormat");

//✅ Get all products (name and ID only)
const getProducts = async (req, res) => {
  try {
    const products = await Product.find({}, "productName _id");
    res.status(200).json({
      success: true,
      message: "ALL Products fetched successfully",
      products,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching products",
      error: error.message,
    });
  }
};

//✅ Create offer
const createOffer = async (req, res) => {

  // ✅ Utility to validate dd/mm/yyyy format
  function isValidDDMMYYYY(dateStr) {
    const regex = /^\d{2}\/\d{2}\/\d{4}$/; // strict format check
    if (!regex.test(dateStr)) return false;

    const [day, month, year] = dateStr.split('/').map(Number);
    if (month < 1 || month > 12) return false;

    const daysInMonth = new Date(year, month, 0).getDate();
    if (day < 1 || day > daysInMonth) return false;

    return true;
  }

  // ✅ Convert dd/mm/yyyy -> Date object
  function parseDDMMYYYY(dateStr) {
    const [day, month, year] = dateStr.split('/').map(Number);
    return new Date(year, month - 1, day); // local date creation
  }

  function formatDDMMYYYY(dateObj) {
    const day = String(dateObj.getDate()).padStart(2, '0'); // local date
    const month = String(dateObj.getMonth() + 1).padStart(2, '0'); // local month
    const year = dateObj.getFullYear(); // local year
    return `${day}/${month}/${year}`;
  }


  try {
    const {
      customerType,
      offerFor,
      products,
      discountRate,
      discountAmount,
      offerStartDate,
      offerExpireDate,
      offerText,
      offerTerms,
    } = req.body;

    const bannerImage = req.file?.path;
    if (!bannerImage) {
      return res.status(400).json({ success: false, message: "Banner image is required" });
    }

    const validCustomerTypes = ["New Customer", "Old Customer"];
    if (!validCustomerTypes.includes(customerType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer type. Must be 'New Customer' or 'Old Customer'",
      });
    }

    let productNames = [];
    try {
      productNames =
        typeof products === "string"
          ? JSON.parse(products.replace(/'/g, '"'))
          : products;
      if (!Array.isArray(productNames) || productNames.length === 0) throw new Error();
    } catch {
      return res.status(400).json({
        success: false,
        message: 'Products must be an array of names like: ["Product1", "Product2"]',
      });
    }

    if (!discountRate && !discountAmount) {
      return res.status(400).json({
        success: false,
        message: "Either discountRate or discountAmount is required",
      });
    }

    if (discountRate && (isNaN(discountRate) || discountRate < 0 || discountRate > 100)) {
      return res.status(400).json({
        success: false,
        message: "Discount rate must be a number between 0-100",
      });
    }

    // ✅ Strictly check dd/mm/yyyy format
    if (!isValidDDMMYYYY(offerStartDate) || !isValidDDMMYYYY(offerExpireDate)) {
      return res.status(400).json({
        success: false,
        message: "Please pass the date in dd/mm/yyyy format",
      });
    }

    const startDate = parseDDMMYYYY(offerStartDate);
    const expireDate = parseDDMMYYYY(offerExpireDate);

    if (expireDate <= startDate) {
      return res.status(400).json({
        success: false,
        message: "Expiry date must be after start date",
      });
    }

    const productDetails = await Product.find({
      productName: { $in: productNames },
    });

    if (productDetails.length !== productNames.length) {
      const foundNames = productDetails.map((p) => p.productName);
      const missing = productNames.filter((name) => !foundNames.includes(name));
      return res.status(404).json({
        success: false,
        message: `Products not found: ${missing.join(", ")}`,
      });
    }

    const offerData = {
      offerFor,
      customerType,
      products: productDetails.map((product) => ({
        productId: product._id,
        productName: product.productName,
      })),
      offerStartDate: startDate,
      offerExpireDate: expireDate,
      offerText,
      bannerImage,
      offerTerms,
    };

    if (discountRate) {
      offerData.discountRate = Number(discountRate);
    } else if (discountAmount) {
      offerData.discountAmount = Number(discountAmount);
    }

    const newOffer = new Offer(offerData);
    await newOffer.save();

    const responseOffer = {
      _id: newOffer._id,
      offerFor: newOffer.offerFor,
      customerType: newOffer.customerType,
      products: newOffer.products,
      offerStartDate: formatDDMMYYYY(newOffer.offerStartDate),
      offerExpireDate: formatDDMMYYYY(newOffer.offerExpireDate),
      offerText: newOffer.offerText,
      bannerImage: newOffer.bannerImage,
    };

    if (newOffer.discountRate != null) {
      responseOffer.discountRate = `${newOffer.discountRate} %`;
    } else if (newOffer.discountAmount != null) {
      responseOffer.discountAmount = `${newOffer.discountAmount} ₹`;
    }

    return res.status(201).json({
      success: true,
      message: "New Offer created successfully",
      offer: responseOffer,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed To Create New Offer",
      error: error.message,
    });
  }
};


//✅ Get all offers 
const getAllOffers = async (req, res) => {
  try {

    let { page = 1, limit = 10, sortOrder = "" } = req.query;
    page = parseInt(page);
    limit = parseInt(limit);
    const skip = (page - 1) * limit;
    const sort = sortOrder === "asc" ? { createdAt: 1 } : { createdAt: -1 };

    const offers = await Offer.find({}, "_id discountRate discountAmount offerText products")
      .sort(sort)
      .skip(skip)
      .limit(limit);
    const simplifiedOffers = offers.map((offer) => {
      const result = {
        id: offer._id,
        offerText: offer.offerText,
        offer: offer.products.map((p) => p.productName),
      };

      if (offer.discountRate !== undefined && offer.discountRate !== null) {
        result.discountRate = offer.discountRate;
      } else if (offer.discountAmount !== undefined && offer.discountAmount !== null) {
        result.discountAmount = offer.discountAmount;
      }

      return result;
    });

    const totalOffers = await Offer.countDocuments();
    const totalPages = Math.ceil(totalOffers / limit);
    const hasPrevious = page > 1;
    const hasNext = page < totalPages;

    res.status(200).json({
      success: true,
      message: "All Offers Fetched Successfully",
      totalOffers,
      totalPages,
      currentPage: page,
      previous: hasPrevious,
      next: hasNext,
      offers: simplifiedOffers.map((offer) => ({
        id: offer.id,
        offer: offer.offer,
        discountRate: offer.discountRate,
        offerText: offer.offerText,
        discountAmount: offer.discountAmount,
      })),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed To Fetch All Offers",
      error: error.message,
    });
  }
};

//✅ Get offer by id
const getOfferById = async (req, res) => {
  try {
    const { offerId } = req.params;

    const offer = await Offer.findById(offerId).populate("products", "productName");

    if (!offer) {
      return res.status(404).json({
        success: false,
        message: "Offer not found",
      });
    }

    const responseOffer = {
      offerFor: offer.offerFor,
      customerType: offer.customerType,
      offerOn: offer.products.map((product) => product.productName),
      discountRate: offer.discountRate,
      // discountAmount: offer.discountAmount,
      startDate: `${new Date(offer.offerStartDate).getUTCDate().toString().padStart(2, '0')}/${(new Date(offer.offerStartDate).getUTCMonth() + 1).toString().padStart(2, '0')}/${new Date(offer.offerStartDate).getUTCFullYear()}`,
      expireDate: `${new Date(offer.offerExpireDate).getUTCDate().toString().padStart(2, '0')}/${(new Date(offer.offerExpireDate).getUTCMonth() + 1).toString().padStart(2, '0')}/${new Date(offer.offerExpireDate).getUTCFullYear()}`,
      offerText: offer.offerText,
      bannerImage: offer.bannerImage,
    };

    // Include only the available discount type
    if (offer.discountRate !== undefined && offer.discountRate !== null) {
      responseOffer.discountRate = offer.discountRate;
    } else if (offer.discountAmount !== undefined && offer.discountAmount !== null) {
      responseOffer.discountAmount = offer.discountAmount;
    }

    res.status(200).json({
      success: true,
      message: "Offer Fetched Successfully By Id",
      offer: responseOffer,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed To Fetch Offer By Id",
      error: error.message,
    });
  }
};

//✅ Update offer
const updateOffer = async (req, res) => {
  // ✅ Utility to validate dd/mm/yyyy format
  function isValidDDMMYYYY(dateStr) {
    const regex = /^\d{2}\/\d{2}\/\d{4}$/; // strict format check
    if (!regex.test(dateStr)) return false;

    const [day, month, year] = dateStr.split('/').map(Number);
    if (month < 1 || month > 12) return false;

    const daysInMonth = new Date(year, month, 0).getDate();
    if (day < 1 || day > daysInMonth) return false;

    return true;
  }

  // ✅ Convert dd/mm/yyyy -> Date object (local timezone)
  function parseDDMMYYYY(dateStr) {
    const [day, month, year] = dateStr.split('/').map(Number);
    return new Date(year, month - 1, day);
  }

  // ✅ Format Date -> dd/mm/yyyy string (local timezone)
  function formatDDMMYYYY(dateObj) {
    const day = String(dateObj.getDate()).padStart(2, '0');
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const year = dateObj.getFullYear();
    return `${day}/${month}/${year}`;
  }

  try {
    const { offerId } = req.params;
    const {
      customerType,
      discountRate,
      discountAmount,
      offerStartDate,
      offerExpireDate,
      offerText,
      offerTerms,
      products
    } = req.body;

    const bannerImage = req.file?.path;

    // ✅ Check if offer exists
    const existingOffer = await Offer.findById(offerId);
    if (!existingOffer) {
      return res.status(404).json({ success: false, message: "Offer not found" });
    }

    // ✅ Validate customerType if provided
    if (customerType !== undefined) {
      const validCustomerTypes = ["New Customer", "Old Customer"];
      if (!validCustomerTypes.includes(customerType)) {
        return res.status(400).json({
          success: false,
          message: "Invalid customer type. Must be 'New Customer' or 'Old Customer'",
        });
      }
    }

    // ✅ Validate and build products array if provided
    let productDetails = [];
    if (products !== undefined) {
      let productNames = [];
      try {
        productNames =
          typeof products === "string"
            ? JSON.parse(products.replace(/'/g, '"'))
            : products;
        if (!Array.isArray(productNames) || productNames.length === 0) throw new Error();
      } catch {
        return res.status(400).json({
          success: false,
          message: 'Products must be an array of names like: ["Product1", "Product2"]',
        });
      }

      const foundProducts = await Product.find({ productName: { $in: productNames } });
      if (foundProducts.length !== productNames.length) {
        const foundNames = foundProducts.map((p) => p.productName);
        const missing = productNames.filter((name) => !foundNames.includes(name));
        return res.status(404).json({
          success: false,
          message: `Products not found: ${missing.join(", ")}`,
        });
      }

      productDetails = foundProducts.map((product) => ({
        productId: product._id,
        productName: product.productName
      }));
    }

    // ✅ Prepare update object with only provided fields
    const updates = {};
    if (customerType !== undefined) updates.customerType = customerType;

    if (discountRate !== undefined) {
      if (isNaN(discountRate) || discountRate < 0 || discountRate > 100) {
        return res.status(400).json({
          success: false,
          message: "Discount rate must be a number between 0-100",
        });
      }
      updates.discountRate = Number(discountRate);
      updates.discountAmount = undefined; // clear amount if rate is set
    }

    if (discountAmount !== undefined) {
      if (isNaN(discountAmount) || discountAmount < 0) {
        return res.status(400).json({
          success: false,
          message: "Discount amount must be a positive number",
        });
      }
      updates.discountAmount = Number(discountAmount);
      updates.discountRate = undefined; // clear rate if amount is set
    }

    if (offerStartDate !== undefined) {
      if (!isValidDDMMYYYY(offerStartDate)) {
        return res.status(400).json({
          success: false,
          message: "Please pass the date in dd/mm/yyyy format",
        });
      }
      updates.offerStartDate = parseDDMMYYYY(offerStartDate);
    }

    if (offerExpireDate !== undefined) {
      if (!isValidDDMMYYYY(offerExpireDate)) {
        return res.status(400).json({
          success: false,
          message: "Please pass the date in dd/mm/yyyy format",
        });
      }
      updates.offerExpireDate = parseDDMMYYYY(offerExpireDate);
    }

    // ✅ Check expiry date logic if both provided
    if (updates.offerStartDate && updates.offerExpireDate) {
      if (updates.offerExpireDate <= updates.offerStartDate) {
        return res.status(400).json({
          success: false,
          message: "Expiry date must be after start date",
        });
      }
    }

    if (offerText !== undefined) updates.offerText = offerText;
    if (productDetails.length) updates.products = productDetails;
    if (bannerImage) updates.bannerImage = bannerImage;
    if (offerTerms !== undefined) updates.offerTerms = offerTerms;

    // ✅ Update and fetch updated document
    const updatedOffer = await Offer.findByIdAndUpdate(
      offerId,
      { $set: updates },
      { new: true }
    );

    // ✅ Build full response with formatted dates
    const responseOffer = {
      _id: updatedOffer._id,
      customerType: updatedOffer.customerType,
      offerFor: updatedOffer.offerFor,
      products: updatedOffer.products,
      offerStartDate: formatDDMMYYYY(updatedOffer.offerStartDate),
      offerExpireDate: formatDDMMYYYY(updatedOffer.offerExpireDate),
      offerText: updatedOffer.offerText,
      bannerImage: updatedOffer.bannerImage,
      offerTerms: updatedOffer.offerTerms,
    };

    if (updatedOffer.discountRate != null) {
      responseOffer.discountRate = `${updatedOffer.discountRate} %`;
    } else if (updatedOffer.discountAmount != null) {
      responseOffer.discountAmount = `${updatedOffer.discountAmount} ₹`;
    }

    return res.status(200).json({
      success: true,
      message: "Offer Details Updated Successfully",
      offer: responseOffer
    });

  } catch (error) {
    console.error("Error updating offer:", error);
    return res.status(500).json({ success: false, message: "Failed To Update Offer Details", error: error.message });
  }
};

//✅ Delete offer
const deleteOffer = async (req, res) => {
  try {
    const { offerId } = req.params;

    // Validate ID format
    if (!offerId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        message: "Invalid offer ID format",
      });
    }

    // Find and delete
    const deletedOffer = await Offer.findByIdAndDelete(offerId);

    if (!deletedOffer) {
      console.log(`Offer with ID ${offerId} not found`);
      return res.status(404).json({
        success: false,
        message: "Offer not found",
      });
    }

    console.log("Deleted Offer:", deletedOffer);

    return res.status(200).json({
      success: true,
      message: "Offer deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting offer:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while deleting offer",
      error: error.message,
    });
  }
};


//✅ Dropdown Api's For Offer For
const getOfferForDropDown = async (req, res) => {
  try {
    const offerForOptions = await Offer.schema.path("offerFor").enumValues;
    return res.status(200).json({
      success: true,
      message: "DropDown For Offers Fetched Successfully",
      offerForOptions,
    })
  } catch (error) {
    console.log(error)
    return res.status(500).json({
      success: false,
      message: "Failed To Get Offer For DropDown",
      error: error.message,
    })
  }
}

//✅ Dropdown Api's For Customer Type
const getCustomerTypeDropDown = async (req, res) => {
  try {
    const customerTypeOptions = await Offer.schema.path("customerType").enumValues;
    return res.status(200).json({
      success: true,
      message: "Customer Type DropDown Fetched Successfully",
      customerTypeOptions,
    })
  } catch (error) {
    console.log(error)
    return res.status(500).json({
      success: false,
      message: "Failed To Get Customer Type DropDown",
      error: error.message,
    })
  }
}



module.exports = {
  getAllOffers,
  createOffer,
  getProducts,
  updateOffer,
  getOfferById,
  deleteOffer,
  getOfferForDropDown,
  getCustomerTypeDropDown,
};
