const mongoose = require("mongoose");

const adminFa1Schema = new mongoose.Schema({
    question:{
        type:String,
        required:true
    },
    answer:{
        type:String,
        required:true
    }
})

module.exports = mongoose.model("AdminFaq", adminFa1Schema);