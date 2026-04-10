const sqlInjectionPatterns = [
  /(?:\b(?:union|select|insert|update|delete|drop|alter|create|modify|rename|truncate|replace)\b)|\b(?:or|and)\b\s+.*?=/i,
  /--\s*$/i,
  /;\s*$/i,
  /'\s*OR\s*'1'\s*=\s*'1'/i,
  /"\s*OR\s*"1"\s*=\s*"1"/i,
  /1\s*=\s*1/i,
  /@@version/i,
  /xp_cmdshell/i,
  /exec\s*\(/i,
  /benchmark\s*\(/i
];

const xssPatterns = [
  /<script\b[^>]*>[\s\S]*?<\/script>/i,
  /javascript:/i,
  /on\w+\s*=/i,
  /<img\s+[^>]*src\s*=\s*['"]?[^'"]*['"]?\s+onerror\s*=/i,
  /<svg\b[^>]*>[\s\S]*?<\/svg>/i,
  /<iframe\b[^>]*>[\s\S]*?<\/iframe>/i,
  /document\.cookie/i,
  /alert\s*\(/i,
  /prompt\s*\(/i,
  /confirm\s*\(/i
];

const pathTraversalPatterns = [
  /\.\.\//,
  /\.\.\\/,
  /\/etc\/passwd/i,
  /\/bin\/sh/i,
  /\/cmd\.exe/i,
  /%2e%2e%2f/i,
  /%2e%2e\//i,
  /\.\.%2f/i
];

// Note: Rate limiting is usually handled elsewhere (e.g. express-rate-limit), 
// but we include a basic mock detection format for the WAF here.

/**
 * Scan a single string against patterns
 */
const scanString = (str) => {
  if (typeof str !== 'string') return { isMalicious: false, type: 'none' };
  
  for (let pattern of sqlInjectionPatterns) {
    if (pattern.test(str)) {
      return { isMalicious: true, type: 'SQL_INJECTION', confidence: 0.9 };
    }
  }
  
  for (let pattern of xssPatterns) {
    if (pattern.test(str)) {
      return { isMalicious: true, type: 'XSS', confidence: 0.9 };
    }
  }

  for (let pattern of pathTraversalPatterns) {
    if (pattern.test(str)) {
      return { isMalicious: true, type: 'PATH_TRAVERSAL', confidence: 0.95 };
    }
  }

  return { isMalicious: false, type: 'none' };
};

/**
 * Main Rule Based Detector
 * Returns: { isMalicious, attackType, confidence, details }
 */
const detectRules = (req) => {
  let isMalicious = false;
  let attackType = 'none';
  let confidence = 0;
  let details = '';

  const targets = [
    { source: 'url', data: req.originalUrl },
    { source: 'query', data: JSON.stringify(req.query || {}) },
    { source: 'body', data: JSON.stringify(req.body || {}) }
  ];

  for (let target of targets) {
    const result = scanString(target.data);
    if (result.isMalicious) {
      isMalicious = true;
      attackType = result.type;
      confidence = result.confidence;
      details = `Found ${result.type} pattern in ${target.source}`;
      break;
    }
  }

  return { isMalicious, attackType, confidence, details };
};

module.exports = { detectRules };
