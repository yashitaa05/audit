const clients = new Map();

function addClient(userId, res) {
  const key = userId.toString();
  if (!clients.has(key)) {
    clients.set(key, new Set());
  }

  clients.get(key).add(res);

  res.on('close', () => {
    clients.get(key)?.delete(res);
    if (clients.get(key)?.size === 0) {
      clients.delete(key);
    }
  });
}

function publish(userId, event, payload) {
  const key = userId.toString();
  const message = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;

  for (const client of clients.get(key) || []) {
    client.write(message);
  }
}

module.exports = {
  addClient,
  publish,
};
