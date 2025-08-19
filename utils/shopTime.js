const moment = require("moment");
const isShopOpen = (openingTime, closingTime) => {
    if (!openingTime || !closingTime) return false;
   
    const format = "hh:mm A";
    const now = moment();
   
    const open = moment(openingTime, format);
    const close = moment(closingTime, format);
   
    // Handle overnight shops
    if (close.isBefore(open)) {
      return now.isAfter(open) || now.isBefore(close);
    } else {
      return now.isBetween(open, close);
    }
  };

  module.exports = {
    isShopOpen,
  };