const crypto = require('crypto');

const sessions = new Map();

function createSession(url) {
  const id = crypto.randomUUID();
  const session = {
    id,
    url,
    status: 'queued',
    events: [],
    clients: new Set(),
    result: null,
    error: null,
    createdAt: new Date().toISOString(),
  };
  sessions.set(id, session);
  return session;
}

function getSession(id) {
  return sessions.get(id);
}

function writeEvent(res, event, payload) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
}

function publish(id, event, payload) {
  const session = sessions.get(id);
  if (!session) return;

  const entry = { event, payload, at: new Date().toISOString() };
  session.events.push(entry);
  session.events = session.events.slice(-50);

  for (const client of session.clients) {
    writeEvent(client, event, payload);
  }
}

function addClient(id, res) {
  const session = sessions.get(id);
  if (!session) return false;

  session.clients.add(res);
  writeEvent(res, 'connected', { auditId: id, status: session.status });

  for (const entry of session.events) {
    writeEvent(res, entry.event, entry.payload);
  }

  if (session.result) {
    writeEvent(res, 'audit:complete', session.result);
  }

  if (session.error) {
    writeEvent(res, 'audit:error', { message: session.error });
  }

  res.on('close', () => {
    session.clients.delete(res);
  });

  return true;
}

module.exports = {
  addClient,
  createSession,
  getSession,
  publish,
};
