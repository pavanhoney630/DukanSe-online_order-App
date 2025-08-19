const BankDetails = require("../../models/ShopModels/bankDetails.model");
const Bank = require("../../models/ShopModels/bankNames.model");
 
// ✅ Upload Bank Details 
const uploadBankDetails = async (req, res) => {
  try {
    const { bankName, accountType, accountNumber, IFSCCode, accountHolderName } = req.body;
    const bankPassbookImage = req.file?.path;
    const shopId = req.shop._id; 
 
    if (!bankName || !accountType || !accountNumber || !IFSCCode || !accountHolderName) {
      return res.status(400).json({
        success: false,
        message: "All fields are required.",
      });
    }

    if(!bankPassbookImage){
      return res.status(400).json({
        success: false,
        message: "Bank passbook image is required.",
      });
    }
 
    const bank = await Bank.findOne({ bankName });
    if (!bank) {
      return res.status(400).json({
        success: false,
        message: `Bank '${bankName}' not found.`,
      });
    }
 
    const existing = await BankDetails.findOne({ shopId });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Bank details already exist. Please use update API.",
      });
    }
 
    const bankDetails = await BankDetails.create({
      shopId,
      bankName: bank._id,
      accountType,
      accountNumber,
      IFSCCode,
      accountHolderName,
      bankPassbookImage,
    });
 
    const populated = await BankDetails.findById(bankDetails._id).populate("bankName");
 
    return res.status(201).json({
      success: true,
      message: "Bank details uploaded successfully.",
      bankDetails: {
        _id: populated._id,
        shopId: populated.shopId,
        bankName: populated.bankName.bankName,
        accountType: populated.accountType,
        accountNumber: populated.accountNumber,
        IFSCCode: populated.IFSCCode,
        accountHolderName: populated.accountHolderName,
        bankPassbookImage: populated.bankPassbookImage,
      },
    });
  } catch (error) {
    console.error("Upload Bank Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Upload failed. Please try again.",
    });
  }
};
 
// ✅ Get Bank Details by shopId
const getBankDetails = async (req, res) => {
  try {
    const shopId = req.shop._id; // from token
 
    const bankDetails = await BankDetails.findOne({ shopId }).populate("bankName");
    if (!bankDetails) {
      return res.status(404).json({
        success: false,
        message: "Bank details not found.",
      });
    }
 
    return res.status(200).json({
      success: true,
      message: "Bank Details Fetched Successfully.",
      bankDetails: {
        _id: bankDetails._id,
        shopId: bankDetails.shopId,
        bankName: bankDetails.bankName.bankName,
        accountType: bankDetails.accountType,
        accountNumber: bankDetails.accountNumber,
        IFSCCode: bankDetails.IFSCCode,
        accountHolderName: bankDetails.accountHolderName,
        bankPassbookImage: bankDetails.bankPassbookImage,
      },
    });
  } catch (error) {
    console.error("Get Bank Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch bank details.",
    });
  }
};
 
 // ✅ Update Bank Details 
const updateBankDetails = async (req, res) => {
  try {
    const shopId = req.shop._id; // from token
    const { bankName, accountType, accountNumber, IFSCCode, accountHolderName } = req.body;
    const bankPassbookImage = req.file?.path;
 
    const bankDetails = await BankDetails.findOne({ shopId });
    if (!bankDetails) {
      return res.status(404).json({
        success: false,
        message: "Bank details not found. Please upload first.",
      });
    }
 
    if (bankName) {
      const bank = await Bank.findOne({ bankName });
      if (!bank) {
        return res.status(400).json({
          success: false,
          message: `Bank '${bankName}' not found.`,
        });
      }
      bankDetails.bankName = bank._id;
    }
 
    if (accountType) bankDetails.accountType = accountType;
    if (accountNumber) bankDetails.accountNumber = accountNumber;
    if (IFSCCode) bankDetails.IFSCCode = IFSCCode;
    if (accountHolderName) bankDetails.accountHolderName = accountHolderName;
    if (bankPassbookImage){
      bankDetails.bankPassbookImage = bankPassbookImage;
    }
 
    await bankDetails.save();
 
    const updatedBankDetails = await BankDetails.findById(bankDetails._id).populate("bankName");
 
    return res.status(200).json({
      success: true,
      message: "Bank Details Updated Successfully.",
      updatedBankDetails: {
        _id: updatedBankDetails._id,
        shopId: updatedBankDetails.shopId,
        bankName: updatedBankDetails.bankName.bankName,
        accountType: updatedBankDetails.accountType,
        accountNumber: updatedBankDetails.accountNumber,
        IFSCCode: updatedBankDetails.IFSCCode,
        accountHolderName: updatedBankDetails.accountHolderName,
        bankPassbookImage: updatedBankDetails.bankPassbookImage,
      },
    });
  } catch (error) {
    console.error("Update Bank Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Update failed. Please try again.",
    });
  }
};

// DropDown Api's For accountType
const getAccountType = async (req, res) => {
  try {
    const accountType = await BankDetails.schema.path("accountType").enumValues;
    return res.status(200).json({
      success: true,
      message: "Account Type Fetched Successfully.",
      accountType,
    });
  } catch (error) {
    console.error("Get Account Type Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch account type.",
    });
  }
};
 
module.exports = {
  uploadBankDetails,
  updateBankDetails,
  getBankDetails,
  getAccountType
};
 
 
 