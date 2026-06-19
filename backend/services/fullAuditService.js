const { fetchAuditContext, clamp } = require('./auditUtils');
const { runSeoAudit } = require('./seoAuditService');
const { runAeoAudit } = require('./aeoAuditService');
const { runGeoAudit } = require('./geoAuditService');
const { runLlmoAudit } = require('./llmoAuditService');
const { runSecurityAudit } = require('./securityAuditService');

const STEPS = [
  'Validating URL',
  'Fetching website HTML',
  'Extracting metadata',
  'Checking SEO',
  'Checking AEO',
  'Checking GEO',
  'Checking LLMO',
  'Checking Security',
  'Calculating overall score',
  'Generating final report',
];

function overallScore(result) {
  return clamp([
    result.seo?.score,
    result.aeo?.score,
    result.geo?.score,
    result.llmo?.score,
    result.security?.score,
  ].reduce((sum, score) => sum + (Number.isFinite(score) ? score : 0), 0) / 5);
}

async function runFullAudit(url, onProgress = () => {}) {
  const state = {};
  const emit = (stepIndex, payload = {}) => {
    onProgress({
      step: STEPS[stepIndex],
      stepIndex,
      totalSteps: STEPS.length,
      percent: Math.round(((stepIndex + 1) / STEPS.length) * 100),
      ...payload,
    });
  };

  emit(0, { status: 'running' });
  emit(0, { status: 'completed' });

  emit(1, { status: 'running' });
  const context = await fetchAuditContext(url);
  emit(1, { status: 'completed' });

  emit(2, { status: 'running' });
  state.url = context.inputUrl;
  state.finalUrl = context.finalUrl;
  state.auditSource = {
    statusCode: context.statusCode,
    contentType: context.contentType,
    extractedAt: context.extractedAt,
    wordCount: context.wordCount,
    title: context.title,
    metaDescription: context.metaDescription,
    headingCounts: {
      h1: context.headings.h1.length,
      h2: context.headings.h2.length,
      h3: context.headings.h3.length,
    },
    schemaTypes: context.schemaTypes,
      internalLinks: context.internalLinks.length,
      externalLinks: context.externalLinks.length,
      limitation: 'Results are based on fetched server HTML and response headers. JavaScript-rendered content that is not present in the HTML response cannot be verified.',
  };
  emit(2, { status: 'completed', partial: { url: context.inputUrl, finalUrl: context.finalUrl, auditSource: state.auditSource } });

  emit(3, { status: 'running' });
  state.seo = runSeoAudit(context);
  emit(3, { status: 'completed', partial: { seo: state.seo } });

  emit(4, { status: 'running' });
  state.aeo = runAeoAudit(context);
  emit(4, { status: 'completed', partial: { aeo: state.aeo } });

  emit(5, { status: 'running' });
  state.geo = runGeoAudit(context);
  emit(5, { status: 'completed', partial: { geo: state.geo } });

  emit(6, { status: 'running' });
  state.llmo = runLlmoAudit(context);
  emit(6, { status: 'completed', partial: { llmo: state.llmo } });

  emit(7, { status: 'running' });
  state.security = await runSecurityAudit(context);
  emit(7, { status: 'completed', partial: { security: state.security } });

  emit(8, { status: 'running' });
  state.overallScore = overallScore(state);
  emit(8, { status: 'completed', partial: { overallScore: state.overallScore } });

  emit(9, { status: 'running' });
  const result = {
    url: context.inputUrl,
    finalUrl: context.finalUrl,
    auditSource: state.auditSource,
    overallScore: state.overallScore,
    seo: state.seo,
    aeo: state.aeo,
    geo: state.geo,
    llmo: state.llmo,
    security: state.security,
    createdAt: new Date().toISOString(),
  };
  emit(9, { status: 'completed', result });

  return result;
}

module.exports = {
  STEPS,
  runFullAudit,
};
