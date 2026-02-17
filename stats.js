/**
 * Compute fun statistics from parsed WhatsApp beer chat.
 */

function getBeerEntries(messages) {
  const entries = [];
  let assignedNumber = 0;
  const withNumber = [];
  const mediaOnly = [];

  for (const m of messages) {
    if (!m.beer) continue;
    const date = m.date && !isNaN(m.date.getTime()) ? m.date : null;
    if (!date) continue;

    if (m.beer.beerNumber != null) {
      withNumber.push({ ...m, beerNumber: m.beer.beerNumber, date, sender: m.sender });
    } else if (m.beer.isMedia) {
      mediaOnly.push({ ...m, date, sender: m.sender });
    }
  }

  // Sort by date
  withNumber.sort((a, b) => a.date - b.date);
  mediaOnly.sort((a, b) => a.date - b.date);

  // Merge: use explicit numbers when we have them, assign sequential for media-only
  const numberSet = new Set(withNumber.map((e) => e.beerNumber));
  let nextAssigned = 1;
  function getNextFree() {
    while (numberSet.has(nextAssigned)) nextAssigned++;
    return nextAssigned++;
  }

  const byDate = [...withNumber, ...mediaOnly].sort((a, b) => a.date - b.date);
  for (const e of byDate) {
    const num = e.beerNumber != null ? e.beerNumber : getNextFree();
    entries.push({
      beerNumber: num,
      date: e.date,
      sender: e.sender,
      isMediaOnly: e.beerNumber == null && e.beer?.isMedia,
    });
  }

  return entries.sort((a, b) => a.date - b.date);
}

function computeStats(messages) {
  const entries = getBeerEntries(messages);
  const total = entries.length;

  const byPerson = {};
  for (const e of entries) {
    byPerson[e.sender] = (byPerson[e.sender] || 0) + 1;
  }

  const byDate = {};
  const byMonth = {};
  const byHour = {};
  for (const e of entries) {
    const d = e.date;
    const dayKey = d.toISOString().slice(0, 10);
    const monthKey = d.toISOString().slice(0, 7);
    byDate[dayKey] = (byDate[dayKey] || 0) + 1;
    byMonth[monthKey] = (byMonth[monthKey] || 0) + 1;
    byHour[d.getHours()] = (byHour[d.getHours()] || 0) + 1;
  }

  const firstBeer = entries[0] || null;
  const lastBeer = entries[entries.length - 1] || null;

  const milestoneNumbers = [1, 2, 3, 5, 10, 25, 50, 75, 100, 250, 500, 750, 1000, 2500, 5000, 10000];
  const milestones = milestoneNumbers
    .filter((n) => n <= total)
    .map((n) => {
      const e = entries[n - 1];
      return e ? { number: n, sender: e.sender, date: e.date } : null;
    })
    .filter(Boolean);

  // Random facts
  const facts = [];
  if (firstBeer) {
    facts.push(`Beer #1 was posted by <strong>${escapeHtml(firstBeer.sender)}</strong> on ${formatDate(firstBeer.date)}. Legend.`);
  }
  if (lastBeer && total > 1) {
    facts.push(`The most recent beer (#${lastBeer.beerNumber}) was by <strong>${escapeHtml(lastBeer.sender)}</strong> on ${formatDate(lastBeer.date)}.`);
  }
  const sortedPersons = Object.entries(byPerson).sort((a, b) => b[1] - a[1]);
  if (sortedPersons.length > 0) {
    const [topName, topCount] = sortedPersons[0];
    const pct = total ? Math.round((topCount / total) * 100) : 0;
    facts.push(`<strong>${escapeHtml(topName)}</strong> has posted ${topCount} of the beers (${pct}%). Crown them.`);
  }
  const dayKeys = Object.keys(byDate);
  if (dayKeys.length > 0) {
    const maxDay = dayKeys.reduce((a, b) => (byDate[a] >= byDate[b] ? a : b));
    const maxCount = byDate[maxDay];
    if (maxCount > 1) {
      facts.push(`Peak day: <strong>${maxCount} beers</strong> on ${formatDate(new Date(maxDay))}. Respect.`);
    }
  }
  const hours = Object.entries(byHour).sort((a, b) => b[1] - a[1]);
  if (hours.length > 0) {
    const [peakHour] = hours[0];
    const hourNum = parseInt(peakHour, 10);
    const label = hourNum === 0 ? 'midnight' : hourNum < 12 ? `${hourNum} AM` : hourNum === 12 ? 'noon' : `${hourNum - 12} PM`;
    facts.push(`Peak beer o'clock: <strong>${label}</strong>. You know when it's time.`);
  }
  if (total >= 100) {
    facts.push(`You've logged <strong>${total} beers</strong>. That's a lot of "research".`);
  }
  if (sortedPersons.length >= 2) {
    const second = sortedPersons[1];
    facts.push(`Second place: <strong>${escapeHtml(second[0])}</strong> with ${second[1]} beers. Still a hero.`);
  }
  const span = firstBeer && lastBeer ? (lastBeer.date - firstBeer.date) / (1000 * 60 * 60 * 24) : 0;
  if (span > 0) {
    const perDay = (total / span).toFixed(1);
    facts.push(`That's roughly <strong>${perDay} beers per day</strong> over the timeline. Pace yourself. (Or don't.)`);
  }

  return {
    total,
    uniqueContributors: Object.keys(byPerson).length,
    firstBeer,
    lastBeer,
    byPerson,
    byDate,
    byMonth,
    byHour,
    milestones,
    facts,
    entries,
  };
}

function formatDate(d) {
  if (!d || !(d instanceof Date) || isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { dateStyle: 'medium' });
}

function escapeHtml(s) {
  if (!s) return '';
  const div = document.createElement('div');
  div.textContent = s;
  return div.innerHTML;
}

window.BeerStats = {
  getBeerEntries,
  computeStats,
  formatDate,
};
