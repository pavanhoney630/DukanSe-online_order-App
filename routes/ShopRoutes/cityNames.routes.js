const express = require("express");
const router = express.Router();

const { addCity, getAllCities } = require("../../controllers/ShopControllers/cityNames.controller");

router.post("/addCity", addCity);
router.get("/getAllCities", getAllCities);

module.exports = router;