const axios = require("axios");
const dotenv = require("dotenv");
dotenv.config();

//✅ Get Address Coordinate
const getAddressCoordinate = async (address) => {
    try {
        const apiKey = process.env.GOOGLE_MAPS_API_KEY;
        const response = await axios.get(
            "https://maps.gomaps.pro/maps/api/geocode/json",
            {
                params: {
                    address: address,
                    key: apiKey,
                },
            }
        );

        if (response.data.results && response.data.results.length > 0) {
            const location = response.data.results[0].geometry.location;
            return {
                lat: location.lat,
                lng: location.lng,
            };
        } else {
            throw new Error("No coordinates found for the given address");
        }
    } catch (error) {
        throw error;
    }
};

//✅ Get Address From LatLng
const getAddressFromLatLng = async (lat, lng) => {
    try {
      const apiKey = process.env.GOOGLE_MAPS_API_KEY;
      const response = await axios.get(
        `https://maps.gomaps.pro/maps/api/geocode/json`,
        {
          params: {
            latlng: `${lat},${lng}`,
            key: apiKey
          }
        }
      );
   
      if (response.data.results && response.data.results.length > 0) {
        return response.data.results[0].formatted_address;
      } else {
        throw new Error("No address found for the given coordinates");
      }
    } catch (error) {
      throw error;
    }
  };

//✅ Get Distance In KM
const  getDistanceInKm = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Radius of Earth in KM
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) *
      Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }
   
module.exports = {
    getAddressCoordinate,
    getAddressFromLatLng,
    getDistanceInKm
}