'use strict';

// Serialises one event in the text/event-stream format.
function formatEvent({ id, event, data }) {
  return `id: ${id ?? ''}\nevent: ${event}\ndata: ${data}\n\n`;
}

module.exports = { formatEvent };
