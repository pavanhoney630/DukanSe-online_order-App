const vision = require('@google-cloud/vision');
const fs = require('fs');
const axios = require('axios');
 
const client = new vision.ImageAnnotatorClient({
  credentials: {
    client_email: process.env.GOOGLE_CLIENT_EMAIL,
    private_key: process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n'), // ✅ Don't forget this
  }
});
   
 
 
const extractTextFromImage = async (inputPath) => {
  try {
    if (!inputPath) {
      throw new Error("No image path provided");
    }
 
    let imageBuffer;
 
    if (inputPath.startsWith("http")) {
      // ✅ Remote URL (e.g. Cloudinary)
      const { data } = await axios.get(inputPath, { responseType: "arraybuffer" });
      imageBuffer = data;
    } else {
      // ✅ Local path
      imageBuffer = fs.readFileSync(inputPath);
    }
 
    const [result] = await client.textDetection({
      image: { content: imageBuffer },
    });
 
    const detections = result.textAnnotations;
 
    if (!detections || detections.length === 0) {
      throw new Error("No text found in image");
    }
 
    const rawText = detections[0].description.trim();
    
    return rawText;
  } catch (error) {
    console.error("Vision API Error:", error.message);
    throw new Error("Text extraction failed");
  }
};
 
 
  // Regex extractors
  const extractPanNumber = (text) => {
    const match = text.match(/[A-Z]{5}[0-9]{4}[A-Z]/);
    return match ? match[0] : "";
  };
   
  const extractGstNumber = (text) => {
    const match = text.match(/\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}Z[A-Z\d]{1}/);
    return match ? match[0] : "";
  };
   
  const extractAadharNumber = (text) => {
    const match = text.match(/\d{4}\s?\d{4}\s?\d{4}/);
    return match ? match[0].replace(/\s+/g, '') : "";
  };
 
module.exports = {
    extractTextFromImage,
    extractPanNumber,
    extractGstNumber,
    extractAadharNumber,
};