/**
 * Calculates risk score based on BOTH rule and ML systems.
 * Rule-based: max 60 points (takes priority — deterministic)
 * ML-based: max 40 points (probabilistic)
 * Maximum score: 100
 */
const calculateRiskScore = (ruleResult, mlResult) => {
  let score = 0;

  // Rules contribute max 60 points (bumped from 50 for sufficient blocking threshold)
  if (ruleResult.isMalicious) {
    score += Math.round(ruleResult.confidence * 60);
  }

  // ML contributes max 40 points
  if (mlResult.isMalicious) {
    score += Math.round(mlResult.confidence * 40);
  }

  return Math.min(score, 100);
};

/**
 * Returns string severity based on risk score (0-100)
 */
const getSeverity = (riskScore) => {
  if (riskScore >= 80) return 'critical';
  if (riskScore >= 55) return 'high';
  if (riskScore >= 30) return 'medium';
  return 'low';
};

module.exports = { calculateRiskScore, getSeverity };
