const CityName = require("../../models/ShopModels/cityNames.model");
 
//✅ Add new city
const addCity = async (req, res) => {
  try {
    const { cityNames } = req.body;
 
    if (!cityNames) {
      return res.status(400).json({
        success: false,
        message: "City name is required",
      });
    }
 
    // Normalize input: trim and lowercase for checking duplicates
    const normalizedCity = cityNames.trim().toLowerCase();
 
    // Check for duplicates in a case-insensitive way
    const existing = await CityName.findOne({
      cityNames: { $regex: new RegExp(`^${normalizedCity}$`, "i") },
    });
 
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "City already exists",
      });
    }
 
    // Optional: format how it should be saved (e.g., Capitalize first letters)
    const formattedCityName = cityNames
      .trim()
      .toLowerCase()
      .replace(/\b\w/g, (char) => char.toUpperCase());
 
    const city = new CityName({ cityNames: formattedCityName });
    await city.save();
 
    return res.status(201).json({
      success: true,
      message: "City added successfully",
      city,
    });
  } catch (error) {
    console.error("Add City Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to add city",
    });
  }
};
 
//✅ Get all cities (for dropdown)
const getAllCities = async (req, res) => {
  try {
    const cities = await CityName.find({cityNames: {$ne: null}}).select("_id cityNames").sort({ cityNames: 1 }); // alphabetical
    return res.status(200).json({
      success: true,
      message: "All CityNames fetched successfully",
      getAllCities: cities,
      
    });
  } catch (error) {
    console.error("Get Cities Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch cities",
    });
  }
};
 
module.exports = {
  addCity,
  getAllCities,
};