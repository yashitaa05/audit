const { clampScore, getRiskLevel, getStatus } = require('../utils/statusHelper');

function createAuditAccumulator() {
  return {
    score: 100,
    passed: [],
    failed: [],
    warnings: [],
    suggestions: [],
  };
}

function addCheck(result, passed, label, penalty, suggestion, warning = false) {
  if (passed) {
    result.passed.push(label);
    return;
  }

  result.score -= penalty;
  if (warning) {
    result.warnings.push(label);
  } else {
    result.failed.push(label);
  }
  if (suggestion) result.suggestions.push(suggestion);
}

function finalizeAudit(result) {
  const score = clampScore(result.score);
  return {
    score,
    status: getStatus(score),
    passed: result.passed,
    failed: result.failed,
    warnings: result.warnings,
    suggestions: [...new Set(result.suggestions)],
  };
}

function finalizeSecurityAudit(result) {
  const score = clampScore(result.score);
  return {
    score,
    status: getStatus(score),
    riskLevel: getRiskLevel(score),
    passed: result.passed,
    failed: result.failed,
    warnings: result.warnings,
    suggestions: [...new Set(result.suggestions)],
  };
}

module.exports = {
  addCheck,
  createAuditAccumulator,
  finalizeAudit,
  finalizeSecurityAudit,
};
