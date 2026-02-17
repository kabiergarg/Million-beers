(function () {
  const uploadSection = document.getElementById('uploadSection');
  const dashboard = document.getElementById('dashboard');
  const dropZone = document.getElementById('dropZone');
  const fileInput = document.getElementById('fileInput');
  const loadAnother = document.getElementById('loadAnother');

  let chartBeers = null;
  let chartHours = null;

  function showDashboard() {
    uploadSection.classList.add('hidden');
    dashboard.classList.remove('hidden');
  }

  function showUpload() {
    dashboard.classList.add('hidden');
    uploadSection.classList.remove('hidden');
    if (chartBeers) {
      chartBeers.destroy();
      chartBeers = null;
    }
    if (chartHours) {
      chartHours.destroy();
      chartHours = null;
    }
  }

  function setCaption(total) {
    const captions = [
      "That's a lot of data.",
      "The group doesn't mess around.",
      "Still a long way to a million.",
      "Every beer tells a story.",
      "Science.",
    ];
    const el = document.getElementById('totalBeersCaption');
    el.textContent = total > 0 ? captions[total % captions.length] : '';
  }

  function renderLeaderboard(byPerson, total) {
    const container = document.getElementById('leaderboard');
    const max = Math.max(...Object.values(byPerson), 1);
    const sorted = Object.entries(byPerson).sort((a, b) => b[1] - a[1]);
    container.innerHTML = sorted
      .map(([name, count], i) => {
        const rank = i + 1;
        const pct = total ? Math.round((count / total) * 100) : 0;
        const width = max ? (count / max) * 100 : 0;
        return `
          <div class="leaderboard-item">
            <span class="leaderboard-rank rank-${rank}">#${rank}</span>
            <span class="leaderboard-name">${escapeHtml(name)}</span>
            <span class="leaderboard-count">${count} beers (${pct}%)</span>
            <div class="leaderboard-bar-wrap"><div class="leaderboard-bar" style="width:${width}%"></div></div>
          </div>`;
      })
      .join('');
  }

  function renderMilestones(milestones) {
    const container = document.getElementById('milestones');
    container.innerHTML = milestones
      .map(
        (m) =>
          `<div class="milestone-card"><strong>Beer #${m.number}</strong> — ${escapeHtml(m.sender)} on ${BeerStats.formatDate(m.date)}</div>`
      )
      .join('');
  }

  function renderFacts(facts) {
    const container = document.getElementById('facts');
    container.innerHTML = facts.map((f) => `<li>${f}</li>`).join('');
  }

  function escapeHtml(s) {
    if (!s) return '';
    const div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  function drawCharts(stats) {
    const gridColor = 'rgba(255,255,255,0.06)';
    const accent = '#e8b923';

    // Beers over time (by month if many days, else by day)
    const ctx1 = document.getElementById('chartBeersOverTime');
    if (ctx1 && stats.byDate && Object.keys(stats.byDate).length > 0) {
      const dayKeys = Object.keys(stats.byDate).sort();
      const useMonth = dayKeys.length > 45;
      const labels = useMonth ? Object.keys(stats.byMonth || {}).sort() : dayKeys;
      const data = useMonth
        ? labels.map((m) => (stats.byMonth && stats.byMonth[m]) || 0)
        : labels.map((d) => stats.byDate[d] || 0);

      if (chartBeers) chartBeers.destroy();
      chartBeers = new Chart(ctx1, {
        type: 'bar',
        data: {
          labels,
          datasets: [{ label: 'Beers', data, backgroundColor: accent, borderColor: accent, borderWidth: 1 }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: true,
          plugins: { legend: { display: false } },
          scales: {
            x: { grid: { color: gridColor } },
            y: { beginAtZero: true, grid: { color: gridColor } },
          },
        },
      });
    }

    // By hour
    const ctx2 = document.getElementById('chartByHour');
    if (ctx2 && stats.byHour) {
      const hourLabel = (h) => (h === 0 ? '12 AM' : h < 12 ? `${h} AM` : h === 12 ? '12 PM' : `${h - 12} PM`);
      const labels = Array.from({ length: 24 }, (_, i) => hourLabel(i));
      const data = labels.map((_, i) => stats.byHour[i] || 0);
      if (chartHours) chartHours.destroy();
      chartHours = new Chart(ctx2, {
        type: 'bar',
        data: {
          labels,
          datasets: [{ label: 'Beers', data, backgroundColor: accent, borderColor: accent, borderWidth: 1 }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: true,
          plugins: { legend: { display: false } },
          scales: {
            x: { grid: { color: gridColor } },
            y: { beginAtZero: true, grid: { color: gridColor } },
          },
        },
      });
    }
  }

  function runAnalysis(text) {
    const messages = WhatsAppParser.parseChatExport(text);
    const stats = BeerStats.computeStats(messages);

    if (stats.total === 0) {
      alert(
        "No beers detected in this chat.\n\nMake sure you exported the right group. " +
        "The app looks for messages that are just a number (e.g. \"47\" or \"Beer #47\") or image/media messages."
      );
      return;
    }

    document.getElementById('totalBeers').textContent = stats.total.toLocaleString();
    setCaption(stats.total);
    document.getElementById('uniqueContributors').textContent = stats.uniqueContributors;
    document.getElementById('firstBeer').textContent = stats.firstBeer ? BeerStats.formatDate(stats.firstBeer.date) : '—';
    document.getElementById('lastBeer').textContent = stats.lastBeer ? BeerStats.formatDate(stats.lastBeer.date) : '—';

    renderLeaderboard(stats.byPerson, stats.total);
    renderMilestones(stats.milestones);
    renderFacts(stats.facts);
    drawCharts(stats);

    showDashboard();
  }

  function onFile(file) {
    if (!file || !file.name.toLowerCase().endsWith('.txt')) {
      alert('Please choose a .txt file (WhatsApp chat export).');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => runAnalysis(e.target.result);
    reader.readAsText(file, 'UTF-8');
  }

  dropZone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    const f = fileInput.files[0];
    if (f) onFile(f);
    fileInput.value = '';
  });

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
  });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    const f = e.dataTransfer.files[0];
    if (f) onFile(f);
  });

  loadAnother.addEventListener('click', showUpload);
})();
