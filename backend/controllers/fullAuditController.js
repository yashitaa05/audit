const { normalizeUrl } = require('../services/auditUtils');
const { runFullAudit, STEPS } = require('../services/fullAuditService');
const { addClient, createSession, getSession, publish } = require('../services/auditSessionService');

function handleAuditError(res, error) {
  const message = error.message || 'Audit failed';
  const status = /valid|required|allowed|private|internal|localhost|resolved|protocol/i.test(message) ? 400 : /reachable|timed out|empty|blocked|redirect|non-html/i.test(message) ? 422 : 500;
  res.status(status).json({ message });
}

const runFullAuditController = async (req, res) => {
  try {
    const url = normalizeUrl(req.body?.url);
    const result = await runFullAudit(url);
    res.json(result);
  } catch (error) {
    handleAuditError(res, error);
  }
};

const startAuditController = async (req, res) => {
  let session;

  try {
    const url = normalizeUrl(req.body?.url);
    session = createSession(url);
    res.status(202).json({ auditId: session.id, url, steps: STEPS });

    setImmediate(async () => {
      try {
        session.status = 'running';
        publish(session.id, 'audit:started', { auditId: session.id, url, steps: STEPS });
        const result = await runFullAudit(url, (event) => publish(session.id, 'audit:progress', event));
        session.status = 'completed';
        session.result = result;
        publish(session.id, 'audit:complete', result);
      } catch (error) {
        session.status = 'failed';
        session.error = error.message || 'Audit failed';
        publish(session.id, 'audit:error', { message: session.error });
      }
    });
  } catch (error) {
    handleAuditError(res, error);
  }
};

const streamAuditEventsController = (req, res) => {
  const session = getSession(req.params.auditId);
  if (!session) {
    return res.status(404).json({ message: 'Audit session not found' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  addClient(req.params.auditId, res);
};

module.exports = {
  runFullAuditController,
  startAuditController,
  streamAuditEventsController,
};
