const Bank = require("../../models/ShopModels/bankNames.model");
 
//✅ Add new bank name
const addBank = async (req, res) => {
  try {
    const { name } = req.body;
 
    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Bank name is required.",
      });
    }
 
    // 🔍 Check for existing bank by bankName (not name)
    const existingBank = await Bank.findOne({ bankName: name });
    if (existingBank) {
      return res.status(409).json({
        success: false,
        message: "Bank already exists.",
      });
    }
 
    // ✅ Create new bank using correct field: bankName
    const newBank = await Bank.create({ bankName: name });
 
    return res.status(201).json({
      success: true,
      message: "Bank added successfully.",
      newBank,
    });
  } catch (error) {
    console.error("Error adding bank:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to add bank.",
      error: error.message, // 🔍 Helpful for debugging in Postman
    });
  }
};
 
// ✅ Get all banks (for dropdown)
const getAllBanks = async (req, res) => {
  try {
    const banks = await Bank.find().sort({ bankName: 1 }); // Sort by bankName field
 
    return res.status(200).json({
      success: true,
      message: "All Banks fetched successfully.",
      banks,
    });
  } catch (error) {
    console.error("Error fetching banks:", error);
    return res.status(500).json({
      success: false,
      message: "There was an error fetching banks.",
      error: error.message,
    });
  }
};
 
module.exports = {
  addBank,
  getAllBanks,
};