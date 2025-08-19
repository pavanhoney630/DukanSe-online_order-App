const mongoose = require("mongoose");
const Product = require("../../models/AdminModels/product.model");
const ShopAuth = require("../../models/ShopModels/shop.model");
const { isShopOpen } = require("../../utils/shopTime");
const CustomerAuth = require("../../models/CustomerModels/customer.model");
const { getDistanceInKm } = require("../../services/map.services");
const ShopProductStatus = require("../../models/ShopModels/shopProductStatus.model");

//✅ Get Shops List

// const getShopsList = async (req, res) => {
//   try {
//     const {
//       mode, search, sort,
//       lat, lng,
//       useCurrentLocation,
//       verifiedOnly
//     } = req.query;

//     const customerId = req.customer._id;
//     const customer = await CustomerAuth.findById(customerId);

//     if (!customer) {
//       return res.status(404).json({ success: false, message: "Customer not found" });
//     }

//     let customerCoordinates = null;
//     let showAll = false;

//     if (useCurrentLocation === "true" && lat && lng) {
//       customerCoordinates = {
//         lat: parseFloat(lat),
//         lng: parseFloat(lng)
//       };
//     } else {
//       const selectedAddress = customer.addresses?.[customer.selectedAddressIndex];
//       console.log("selectedAdress",selectedAddress)
//       if (selectedAddress?.coordinates?.lat && selectedAddress?.coordinates?.lng) {
//         customerCoordinates = {
//           lat: selectedAddress.coordinates.lat,
//           lng: selectedAddress.coordinates.lng
//         };
//       } else {
       
//         showAll = true;
//       }
//     }

//     // 🔁 Prepare filter
//     let filter = { shopStatus: "active" };

//     if (search) {
//       filter.shopName = { $regex: search, $options: "i" };
//     }

//     if (mode === "pickup") {
//       filter.optionsAvailable = { $in: ["Pickup"], $nin: ["Delivery"] };
//     } else if (mode === "pickup_delivery") {
//       filter.optionsAvailable = { $all: ["Pickup", "Delivery"] };
//     }

//     if (verifiedOnly === "true") {
//       filter.isVerified = true;
//     }

//     const shopsRaw = await ShopAuth.find(filter)
//       .select("shopName image averageRating shopTime optionsAvailable address selectedAddressIndex isVerified")
//       .sort(sort === "rating_desc" ? { averageRating: -1 } : sort === "rating_asc" ? { averageRating: 1 } : {});

//     const nearbyShops = [];

//     for (const shop of shopsRaw) {
//       if (showAll) {
//         // 🔁 Skip distance filtering and just push shops
//         nearbyShops.push({
//           _id: shop._id,
//           shopName: shop.shopName,
//           image: shop.image,
//           averageRating: shop.averageRating || 0,
//           isVerified: shop.isVerified || false,
//           pickupAvailable: shop.optionsAvailable?.includes("Pickup") || false,
//           deliveryAvailable: shop.optionsAvailable?.includes("Delivery") || false,
//           isOpen: isShopOpen(shop.shopTime?.openingTime, shop.shopTime?.closingTime),
//           distanceInKm: null,
//           modeText: shop.optionsAvailable?.includes("Pickup") && shop.optionsAvailable?.includes("Delivery")
//             ? "Pick up & delivery both available"
//             : shop.optionsAvailable?.includes("Pickup")
//               ? "Pick up available"
//               : shop.optionsAvailable?.includes("Delivery")
//                 ? "Delivery available"
//                 : "No service available"
//         });
//         continue;
//       }

//       // Otherwise do distance-based filtering
//       if (shop.selectedAddressIndex === undefined || shop.selectedAddressIndex === null) continue;
//       const selectedShopAddress = shop.address?.[shop.selectedAddressIndex];
//       const shopCoordinates = selectedShopAddress?.coordinates;
//       if (!shopCoordinates?.lat || !shopCoordinates?.lng) continue;

//       const distance = getDistanceInKm(
//         customerCoordinates.lat,
//         customerCoordinates.lng,
//         shopCoordinates.lat,
//         shopCoordinates.lng
//       );

//       if (distance <= 5) {
//         nearbyShops.push({
//           _id: shop._id,
//           shopName: shop.shopName,
//           image: shop.image,
//           averageRating: shop.averageRating || 0,
//           isVerified: shop.isVerified || false,
//           pickupAvailable: shop.optionsAvailable?.includes("Pickup") || false,
//           deliveryAvailable: shop.optionsAvailable?.includes("Delivery") || false,
//           isOpen: isShopOpen(shop.shopTime?.openingTime, shop.shopTime?.closingTime),
//           distanceInKm: Number(distance.toFixed(2)),
//           modeText: shop.optionsAvailable?.includes("Pickup") && shop.optionsAvailable?.includes("Delivery")
//             ? "Pick up & delivery both available"
//             : shop.optionsAvailable?.includes("Pickup")
//               ? "Pick up available"
//               : shop.optionsAvailable?.includes("Delivery")
//                 ? "Delivery available"
//                 : "No service available"
//         });
//       }
//     }

//     if (sort === "distance" && !showAll) {
//       nearbyShops.sort((a, b) => a.distanceInKm - b.distanceInKm);
//     }

//     return res.status(200).json({
//       success: true,
//       message: "Shops fetched successfully",
//       count: nearbyShops.length,
//       shops: nearbyShops
//     });

//   } catch (error) {
//     console.error("Error fetching shops list:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Failed to fetch shops list"
//     });
//   }
// };

const getShopsList = async (req, res) => {
  try {
    const {
      mode,
      search,
      sort,
      lat,
      lng,
      useCurrentLocation,
      verifiedOnly
    } = req.query;
 
    let customerCoordinates = null;
    let showAll = false;
 
    // ✅ Case 1: Current location provided
    if (useCurrentLocation === "true" && lat && lng) {
      customerCoordinates = {
        lat: parseFloat(lat),
        lng: parseFloat(lng)
      };
    }
 
    // ✅ Case 2: Token available and address present
    if (!customerCoordinates && req.customer?._id) {
      const customer = await CustomerAuth.findById(req.customer._id);
      if (!customer) {
        return res.status(404).json({ success: false, message: "Customer not found" });
      }
 
      const selectedAddress = customer.addresses?.[customer.selectedAddressIndex];
      if (selectedAddress?.coordinates?.lat && selectedAddress?.coordinates?.lng) {
        customerCoordinates = {
          lat: selectedAddress.coordinates.lat,
          lng: selectedAddress.coordinates.lng
        };
      } else {
        // ✅ Case 3: Token exists but no location
        showAll = true;
      }
    }
 
    // ✅ Case 4: No token at all
    if (!customerCoordinates && !req.customer?._id) {
      showAll = true;
    }
 
    // 🔍 Prepare shop filter
    let filter = { shopStatus: "active" };
 
    if (search) {
      filter.shopName = { $regex: search, $options: "i" };
    }
 
    if (mode === "pickup") {
      filter.optionsAvailable = { $in: ["Pickup"], $nin: ["Delivery"] };
    } else if (mode === "pickup_delivery") {
      filter.optionsAvailable = { $all: ["Pickup", "Delivery"] };
    }
 
    if (verifiedOnly === "true") {
      filter.isVerified = true;
    }
 
    const shopsRaw = await ShopAuth.find(filter)
      .select("shopName image averageRating shopTime optionsAvailable address selectedAddressIndex isVerified")
      .sort(sort === "rating_desc"
        ? { averageRating: -1 }
        : sort === "rating_asc"
          ? { averageRating: 1 }
          : {}
      );
 
    const nearbyShops = [];
 
    for (const shop of shopsRaw) {
      if (showAll) {
        // 🟡 No location filtering
        nearbyShops.push({
          _id: shop._id,
          shopName: shop.shopName,
          image: shop.image,
          averageRating: shop.averageRating || 0,
          isVerified: shop.isVerified || false,
          pickupAvailable: shop.optionsAvailable?.includes("Pickup") || false,
          deliveryAvailable: shop.optionsAvailable?.includes("Delivery") || false,
          isOpen: isShopOpen(shop.shopTime?.openingTime, shop.shopTime?.closingTime),
          distanceInKm: "",
          modeText: shop.optionsAvailable?.includes("Pickup") && shop.optionsAvailable?.includes("Delivery")
            ? "Pick up & delivery both available"
            : shop.optionsAvailable?.includes("Pickup")
              ? "Pick up available"
              : shop.optionsAvailable?.includes("Delivery")
                ? "Delivery available"
                : "No service available"
        });
        continue;
      }
 
      // 📍 Distance filtering
      if (shop.selectedAddressIndex === undefined || shop.selectedAddressIndex === null) continue;
      const selectedShopAddress = shop.address?.[shop.selectedAddressIndex];
      const shopCoordinates = selectedShopAddress?.coordinates;
      if (!shopCoordinates?.lat || !shopCoordinates?.lng) continue;
 
      const distance = getDistanceInKm(
        customerCoordinates.lat,
        customerCoordinates.lng,
        shopCoordinates.lat,
        shopCoordinates.lng
      );
 
      if (distance <= 15) {
        nearbyShops.push({
          _id: shop._id,
          shopName: shop.shopName,
          image: shop.image,
          averageRating: shop.averageRating || 0,
          isVerified: shop.isVerified || false,
          pickupAvailable: shop.optionsAvailable?.includes("Pickup") || false,
          deliveryAvailable: shop.optionsAvailable?.includes("Delivery") || false,
          isOpen: isShopOpen(shop.shopTime?.openingTime, shop.shopTime?.closingTime),
          distanceInKm: Number(distance.toFixed(2)),
          modeText: shop.optionsAvailable?.includes("Pickup") && shop.optionsAvailable?.includes("Delivery")
            ? "Pick up & delivery both available"
            : shop.optionsAvailable?.includes("Pickup")
              ? "Pick up available"
              : shop.optionsAvailable?.includes("Delivery")
                ? "Delivery available"
                : "No service available"
        });
      }
    }
 
    // Sort by distance if requested and distance is available
    if (sort === "distance" && !showAll) {
      nearbyShops.sort((a, b) => a.distanceInKm - b.distanceInKm);
    }
 
    return res.status(200).json({
      success: true,
      message: "Shops fetched successfully",
      count: nearbyShops.length,
      shops: nearbyShops
    });
 
  } catch (error) {
    console.error("Error fetching shops list:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch shops list"
    });
  }
};
 

//✅ Get Shop Info
const getShopInfo = async (req, res) => {
  try {
    const { shopId } = req.params;

    const shop = await ShopAuth.findById(shopId).lean();
    if (!shop) {
      return res.status(404).json({ success: false, message: "Shop not found" });
    }

    const selectedAddress = shop.address?.[shop.selectedAddressIndex];

    // Get customer location from DB
    let distanceInKm = 0;
    const customer = await CustomerAuth.findById(req.customer._id);
    const addr = customer?.addresses?.[customer?.selectedAddressIndex];

    if (
      addr?.coordinates?.lat &&
      addr?.coordinates?.lng &&
      selectedAddress?.coordinates?.lat &&
      selectedAddress?.coordinates?.lng
    ) {
      distanceInKm = getDistanceInKm(
        addr.coordinates.lat,
        addr.coordinates.lng,
        selectedAddress.coordinates.lat,
        selectedAddress.coordinates.lng
      );
    }

    return res.status(200).json({
      success: true,
      message: "Shop Info Fetched successfully",
      shop: {
        _id: shop._id,
        shopName: shop.shopName || "Unnamed Shop",
        shopImage: shop.image,
        address: selectedAddress?.formattedAddress || "Address not available",
        distanceInKm: Number(distanceInKm.toFixed(2)),
        rating: shop.averageRating || 0,
        modeText:
          shop.optionsAvailable?.includes("Pickup") &&
          shop.optionsAvailable?.includes("Delivery")
            ? "Pick up & delivery both available"
            : shop.optionsAvailable?.includes("Pickup")
            ? "Pick up available"
            : shop.optionsAvailable?.includes("Delivery")
            ? "Delivery available"
            : "No service available"
      }
    });

  } catch (error) {
    console.error("getShopInfo error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch shop info" });
  }
};


//✅ Get Shop Products
const getShopProducts = async (req, res) => {
  try {
    const { shopId } = req.params;
    const { search } = req.query;
 
    // Search filter if query param is passed
    const nameFilter = search
      ? { productName: { $regex: search, $options: "i" } }
      : {};
 
    // 1. Fetch seller-added products
    const sellerProducts = await Product.find({
      shopId,
      isDeleted: false,
      "addedByUser.userType": "shopAdded", // corrected value
      ...nameFilter,
    })
      .select("productName netWeight price productPhotoFront")
      .lean();
 
   const adminProducts = await Product.aggregate([
      {
        $match: {
          isDeleted: false,
          "addedByUser.userType": "AdminAdded",
          ...nameFilter,
        },
      },
      {
        $lookup: {
          from: "shopproductstatuses",
          let: { productId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$productId", "$$productId"] },
                    { $eq: ["$shopId", new mongoose.Types.ObjectId(shopId)] },
                    { $eq: ["$isActiveForShop", true] }
                  ]
                }
              }
            },
            { $limit: 1 }
          ],
          as: "shopStatus"
        },
      },
      {
        $unwind: "$shopStatus"
      },
      {
        $project: {
          productName: 1,
          netWeight: 1,
          productPhotoFront: 1,
          price: {
            $ifNull: ["$shopStatus.customPrice", "$price"]
          },
          
          unitsAvailable: {
            $ifNull: ["$shopStatus.customUnitsAvailable", "$unitsAvailable"]
          }
        }
      }
    ]);
    // Combine results
    const allProducts = [...sellerProducts, ...adminProducts];
 
    return res.status(200).json({
      success: true,
      message: "Shop products fetched successfully",
      count: allProducts.length,
      products: allProducts.map((prod) => ({
        _id: prod._id,
        productName: prod.productName,
        netWeight: prod.netWeight || "",
        price: prod.price,
        productImage: prod.productPhotoFront || "",
      })),
    });
  } catch (error) {
    console.error("getShopProducts error:", error);
    res.status(500).json({
      success: false,
      message: "Failed To fetch Shop Products",
    });
  }
};   
 
 

const getCustomerAddressDropdown = async (req, res) => {
  try {
    const customerId = req.customer._id;
 
    const customer = await CustomerAuth.findById(customerId).select("addresses selectedAddressIndex");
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
      addresses: dropdownOptions
    });
 
  } catch (error) {
    console.error("Get Customer Address Dropdown Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

module.exports = {
  getShopsList,
  getShopInfo,
  getShopProducts,
  getCustomerAddressDropdown
};