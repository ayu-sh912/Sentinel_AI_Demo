const axios = require('axios');

/**
 * Extracts raw statistical features from the HTTP request compatible with the ML Model
 */
const extractFeatures = (req) => {
  const urlParams = new URLSearchParams(req.query).toString();
  const bodyString = typeof req.body === 'object' ? JSON.stringify(req.body) : String(req.body || '');
  
  const payloadStr = req.originalUrl + urlParams + bodyString;

  const url_length = req.originalUrl.length;
  const num_params = Object.keys(req.query || {}).length + Object.keys(req.body || {}).length;
  
  // Count special chars often used in attacks (, ', ", <, >, ;, /, \)
  const specialCharsMatch = payloadStr.match(/['"<>\\/;=]/g);
  const num_special_chars = specialCharsMatch ? specialCharsMatch.length : 0;

  const has_sql_keywords = /(union|select|insert|update|delete|drop|--)/i.test(payloadStr) ? 1 : 0;
  const has_xss_patterns = /(<script|javascript:|onerror=)/i.test(payloadStr) ? 1 : 0;
  
  return {
    url_length,
    num_params,
    num_special_chars,
    has_sql_keywords,
    has_xss_patterns,
    param_count: num_params // duplicate feature to match typical sklearn input counts as requested
  };
};

/**
 * Calls the local Python ML service
 */
const detectML = async (req) => {
  const defaultResult = { isMalicious: false, attackType: 'none', confidence: 0 };
  
  if (!process.env.ML_SERVICE_URL) {
    return defaultResult;
  }

  const features = extractFeatures(req);

  try {
    const response = await axios.post(process.env.ML_SERVICE_URL, { features }, { timeout: 3000 });
    
    if (response.data) {
      const data = response.data;
      return {
        isMalicious: data.is_malicious,
        attackType: data.attack_type,
        confidence: data.confidence,
        probabilities: data.probabilities
      };
    }
    
    return defaultResult;
  } catch (error) {
    console.error('ML Service Error [Fallback to Rules]:', error.message);
    // Graceful fallback
    return defaultResult;
  }
};

module.exports = { detectML, extractFeatures };
