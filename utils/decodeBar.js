const vision = require('@google-cloud/vision');
const axios = require('axios');
 
const client = new vision.ImageAnnotatorClient({
  credentials: {
    
    private_key: process.env.GOOGLE_PRIVATE_KEY,
    client_email: process.env.GOOGLE_CLIENT_EMAIL,
    
  },
});
 
const decodeBarcodeFromURL = async (imageUrl) => {
  try {
    const { data } = await axios.get(imageUrl, { responseType: 'arraybuffer' });
 
    const [result] = await client.textDetection({ image: { content: data } });
 
    const detections = result.textAnnotations;
    if (!detections || detections.length === 0) {
      throw new Error('No barcode or text detected');
    }
 
    const rawText = detections[0].description.trim();
    console.log('🔍 Vision raw text:', rawText);
 
    const onlyDigits = rawText.replace(/\D/g, '');
 
    if (!onlyDigits || onlyDigits.length < 8) {
      throw new Error('No valid barcode found');
    }
 
    console.log('✅ Extracted Barcode:', onlyDigits);
    return onlyDigits;
  } catch (err) {
    throw new Error('Failed to decode barcode: ' + err.message);
  }
};
 
module.exports = decodeBarcodeFromURL;