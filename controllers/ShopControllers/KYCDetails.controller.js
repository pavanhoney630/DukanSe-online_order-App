const KycDetails = require("../../models/ShopModels/KYCDetails.model");
const { extractTextFromImage,extractPanNumber,extractGstNumber,extractAadharNumber } = require("../../utils/extractTextFromImage");


// ✅ Upload KYC Images – only if not already uploaded
const uploadKycDetails = async (req, res) => {
  try {
    const shopId = req.shop._id;

    const panCardImage = req.files?.panCardImage?.[0]?.path;
    const gstDetailsImage = req.files?.gstDetailsImage?.[0]?.path;
    const shopLicenseImage = req.files?.shopLicenseImage?.[0]?.path;
    const aadharCardImage = req.files?.aadharCardImage?.[0]?.path;

    if (!panCardImage || !gstDetailsImage || !shopLicenseImage) {
      return res.status(400).json({
        success: false,
        message: "All KYC images (PAN, GST, License) are required.",
      });
    }

    const existing = await KycDetails.findOne({ shopId });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "KYC already exists. Use the update API instead.",
      });
    }

    const kycData = {
      shopId,
      panCardImage,
      gstDetailsImage,
      shopLicenseImage,
      aadharCardImage
    };

    // ✅ OCR validations with per-image error messages
    const ocrPromises = [];

    if (panCardImage) {
      ocrPromises.push(
        extractTextFromImage(panCardImage).then(text => {
          const number = extractPanNumber(text);
          if (!number) throw new Error("Invalid PAN card image.");
          kycData.panCardNumber = number;
        })
      );
    }

    if (gstDetailsImage) {
      ocrPromises.push(
        extractTextFromImage(gstDetailsImage).then(text => {
          const number = extractGstNumber(text);
          if (!number) throw new Error("Invalid GST image.");
          kycData.gstNumber = number;
        })
      );
    }

    if (aadharCardImage) {
      ocrPromises.push(
        extractTextFromImage(aadharCardImage).then(text => {
          const number = extractAadharNumber(text);
          if (!number) throw new Error("Invalid Aadhaar image.");
          kycData.aadharCardNumber = number;
        })
      );
    }

    // Run all OCR in parallel — stop if any fails
    await Promise.all(ocrPromises);

    const kyc = await KycDetails.create(kycData);

    return res.status(201).json({
      success: true,
      message: "KYC details uploaded successfully.",
      data: kyc,
    });

  } catch (error) {
    console.error("Upload KYC Error:", error);
    return res.status(400).json({
      success: false,
      message: error.message || "Failed to upload KYC details.",
    });
  }
};

//✅Get KYC Details by logged-in shop
const getKycDetails = async (req, res) => {
  try {
    const shopId = req.shop._id;
 
    const kyc = await KycDetails.findOne({ shopId });
    if (!kyc) {
      return res.status(404).json({
        success: false,
        message: "KYC details not found.",
      });
    }
 
    return res.status(200).json({
      success: true,
      message:"Get All KYC Details Successfully",
      kycDetails: {
        panCardImage: kyc.panCardImage,
        gstDetailsImage: kyc.gstDetailsImage,
        shopLicenseImage: kyc.shopLicenseImage,
      },
    });
  } catch (error) {
    console.error("Get KYC Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed To Get KYC Details",
    });
  }
};


//✅ Update KYC Images – only if record already exists
const updateKycDetails = async (req, res) => {
  try {
    const shopId = req.shop._id;
 
    const kyc = await KycDetails.findOne({ shopId });
    if (!kyc) {
      return res.status(404).json({
        success: false,
        message: "KYC record not found. Use upload API first.",
      });
    }
 
    const updatedData = {};
    const ocrPromises = [];
 
    if (req.files?.panCardImage) {
      const path = req.files.panCardImage[0].path;
      updatedData.panCardImage = path;
      ocrPromises.push(
        extractTextFromImage(path).then(text => {
          const number = extractPanNumber(text);
          if (!number) throw new Error("Invalid PAN card image.");
          updatedData.panCardNumber = number;
        })
      );
    }
 
    if (req.files?.gstDetailsImage) {
      const path = req.files.gstDetailsImage[0].path;
      updatedData.gstDetailsImage = path;
      ocrPromises.push(
        extractTextFromImage(path).then(text => {
          const number = extractGstNumber(text);
          if (!number) throw new Error("Invalid GST image.");
          updatedData.gstNumber = number;
        })
      );
    }
 
    if (req.files?.aadharCardImage) {
      const path = req.files.aadharCardImage[0].path;
      updatedData.aadharCardImage = path;
      ocrPromises.push(
        extractTextFromImage(path).then(text => {
          const number = extractAadharNumber(text);
          if (!number) throw new Error("Invalid Aadhaar image.");
          updatedData.aadharCardNumber = number;
        })
      );
    }
 
    if (req.files?.shopLicenseImage) {
      updatedData.shopLicenseImage = req.files.shopLicenseImage[0].path;
    }
 
    // Run all OCR validations in parallel
    await Promise.all(ocrPromises);
 
    const updatedKyc = await KycDetails.findOneAndUpdate(
      { shopId },
      { $set: updatedData },
      { new: true, runValidators: true }
    );
 
    return res.status(200).json({
      success: true,
      message: "KYC details updated successfully.",
      updatedKycDetails: updatedKyc,
    });
 
  } catch (error) {
    console.error("Update KYC Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to update KYC details.",
    });
  }
};
 
 

 
module.exports = {
  uploadKycDetails,
  getKycDetails,
  updateKycDetails,

};