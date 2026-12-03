// A batch contains one booking so retrying it never replays other bookings.
exports.handler = async function (event) {
  const [record] = event.messages;
  if (event.messages.length !== 1 || !record.details.message.body) {
    throw new Error('Expected one booking from Message Queue');
  }
  const message = record.details.message;
  const response = await fetch(process.env.NOTIFICATION_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: message.body,
    signal: AbortSignal.timeout(12000),
    redirect: 'error',
  });
  if (!response.ok || (await response.json()).ok !== true) {
    throw new Error('Telegram delivery unconfirmed for queue message ' + message.message_id);
  }
  console.log('Processed queue message ' + message.message_id);
};
