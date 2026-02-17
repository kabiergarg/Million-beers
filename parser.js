/**
 * Parse exported WhatsApp chat .txt files.
 * Supports common formats: DD/MM/YYYY, HH:MM - Name: msg and [DD/MM/YYYY, HH:MM:SS] Name: msg
 */

const MEDIA_MARKERS = [
  /image omitted/i,
  /video omitted/i,
  /audio omitted/i,
  /document omitted/i,
  /<attached:/i,
  /\[image\]/i,
  /\[video\]/i,
  /sticker omitted/i,
  /GIF omitted/i,
  /\u200e.*omitted/i, // RTL marker + omitted
];

// Match start of a new message: date at start of line (with or without brackets)
const MESSAGE_START = /^(\d{1,2}[\/\.\-]\d{1,2}[\/\.\-]\d{2,4})[, ]+(\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM)?)\s*[\]\-]\s*([^:]+):\s*(.*)/im;

function isMediaMessage(text) {
  if (!text || typeof text !== 'string') return false;
  const t = text.trim();
  return MEDIA_MARKERS.some((re) => re.test(t));
}

/**
 * Extract beer number from message. Returns number or null.
 * Matches: "47", "Beer 47", "#47", "47.", "47!", "beer #47", "No. 47", "Nr 47"
 */
function extractBeerNumber(text) {
  if (!text || typeof text !== 'string') return null;
  const t = text.trim();
  // Standalone number or with common prefixes/suffixes
  const match = t.match(/^(?:beer\s*#?|#|no\.?|nr\.?|number\s*)?\s*(\d+)\s*[\.\!]?$/i) || t.match(/^(\d+)\s*[\.\!]?$/);
  return match ? parseInt(match[1], 10) : null;
}

/**
 * Decide if this message counts as a "beer" post:
 * - Message is or contains a clear beer number (e.g. "47", "Beer #47")
 * - Or it's an image/media (we assume beer pics)
 */
function isBeerMessage(msg) {
  const num = extractBeerNumber(msg.message);
  if (num !== null && num > 0 && num < 1000000) return { beerNumber: num };
  if (isMediaMessage(msg.message)) return { beerNumber: null, isMedia: true };
  return null;
}

/**
 * Parse raw chat text into array of { date, time, sender, message }.
 * Handles multiline messages by grouping lines until next timestamp.
 */
function parseWhatsAppChat(text) {
  const lines = text.split(/\r?\n/);
  const messages = [];
  let current = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Format without brackets: "31/12/24, 23:59 - Name: msg" or "31/12/24, 11:59 PM - Name: msg"
    const matchNoBracket = line.match(/^(\d{1,2}[\/\.\-]\d{1,2}[\/\.\-]\d{2,4})[, ]+(\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM)?)\s*-\s*([^:]+):\s*(.*)/);
    // Format with brackets: "[31/12/24, 23:59:00] Name: msg"
    const matchBracket = line.match(/^\[(\d{1,2}[\/\.\-]\d{1,2}[\/\.\-]\d{2,4}),\s*(\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM)?)\]\s*([^:]+):\s*(.*)/);

    const match = matchNoBracket || matchBracket;
    if (match) {
      if (current) messages.push(current);
      const [, dateStr, timeStr, sender, messagePart] = match;
      current = {
        dateStr: dateStr.trim(),
        timeStr: timeStr.trim(),
        sender: sender.trim(),
        message: messagePart || '',
      };
    } else if (current) {
      // Continuation of previous message (multiline)
      current.message += (current.message ? '\n' : '') + line;
    }
  }
  if (current) messages.push(current);

  return messages;
}

/**
 * Parse date/time strings from WhatsApp (DD/MM/YYYY or MM/DD/YYYY and time).
 * We try DD/MM first (common in EU/UK exports).
 */
function parseDate(dateStr, timeStr) {
  const d = dateStr.replace(/\./g, '/').split(/[\-\/]/);
  let day = parseInt(d[0], 10);
  let month = parseInt(d[1], 10) - 1;
  const year = parseInt(d[2], 10) < 100 ? 2000 + parseInt(d[2], 10) : parseInt(d[2], 10);
  // If first part > 12, it's day
  if (d[0] > 12) {
    day = parseInt(d[0], 10);
    month = parseInt(d[1], 10) - 1;
  } else if (d[1] > 12) {
    month = parseInt(d[0], 10) - 1;
    day = parseInt(d[1], 10);
  }
  let hours = 0, minutes = 0, seconds = 0;
  const t = timeStr.trim();
  const timeMatch = t.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?/i);
  if (timeMatch) {
    hours = parseInt(timeMatch[1], 10);
    minutes = parseInt(timeMatch[2], 10);
    seconds = timeMatch[3] ? parseInt(timeMatch[3], 10) : 0;
    if (timeMatch[4]) {
      const pm = timeMatch[4].toUpperCase() === 'PM';
      if (pm && hours < 12) hours += 12;
      if (!pm && hours === 12) hours = 0;
    }
  }
  const date = new Date(year, month, day, hours, minutes, seconds);
  return isNaN(date.getTime()) ? null : date;
}

/**
 * Full parse: raw text -> messages with Date objects and beer detection.
 */
function parseChatExport(text) {
  const raw = parseWhatsAppChat(text);
  const messages = [];
  for (const m of raw) {
    const date = parseDate(m.dateStr, m.timeStr);
    messages.push({
      date,
      sender: m.sender,
      message: m.message,
      isMedia: isMediaMessage(m.message),
      beer: isBeerMessage({ message: m.message, date, sender: m.sender }),
    });
  }
  return messages;
}

// Export for use in app
window.WhatsAppParser = {
  parseChatExport,
  parseWhatsAppChat,
  isMediaMessage,
  extractBeerNumber,
  isBeerMessage,
  parseDate,
};
