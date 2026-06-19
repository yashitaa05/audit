function clampScore(score) {
  return Math.max(0, Math.min(100, Math.round(score)));
}

function getStatus(score) {
  if (score >= 85) return 'Excellent';
  if (score >= 70) return 'Good';
  if (score >= 50) return 'Needs Improvement';
  return 'Poor';
}

function getRiskLevel(score) {
  if (score >= 80) return 'Low';
  if (score >= 50) return 'Medium';
  return 'High';
}

module.exports = {
  clampScore,
  getRiskLevel,
  getStatus,
};
