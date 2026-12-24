/* A read-only view of existing on-device check-ins. No network or new storage. */
(function () {
  'use strict';

  const labels = ['Very sad', 'Sad', 'Okay', 'Happy', 'Very happy'];
  const dayKey = date => [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');

  function summarizeWeek(history, now = new Date()) {
    const days = Array.from({length: 7}, (_, index) => {
      const date = new Date(now);
      date.setHours(12, 0, 0, 0);
      date.setDate(date.getDate() - (6 - index));
      return {date, key: dayKey(date), entry: null};
    });
    const byDay = new Map(days.map(day => [day.key, day]));
    if (Array.isArray(history)) {
      for (const item of history) {
        if (!item || typeof item.ts !== 'string' || item.ts.length > 64 ||
          !Number.isInteger(item.mood_value) || item.mood_value < 0 || item.mood_value > 4) continue;
        const date = new Date(item.ts);
        if (!Number.isFinite(date.getTime()) || date > now) continue;
        const day = byDay.get(dayKey(date));
        if (day && (!day.entry || date.getTime() >= day.entry.timestamp)) {
          day.entry = {timestamp: date.getTime(), label: labels[item.mood_value]};
        }
      }
    }
    return days.map(({date, entry}) => ({date, label: entry?.label ?? null}));
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {summarizeWeek};
    return;
  }

  function mount() {
    const panel = document.getElementById('buddy-week');
    if (!panel) return;
    const list = document.getElementById('buddy-week-list');
    const status = document.getElementById('buddy-week-status');

    function refresh() {
      list.replaceChildren();
      if (!panel.open) {
        status.textContent = '';
        return;
      }
      let history;
      try {
        history = JSON.parse(localStorage.getItem('mc_mood_history') || '[]');
        if (!Array.isArray(history)) throw new Error('Invalid history');
      } catch (_) {
        status.textContent = 'Your saved check-ins are unavailable on this browser.';
        return;
      }
      const days = summarizeWeek(history);
      const count = days.filter(day => day.label !== null).length;
      status.textContent = count === 0
        ? 'No saved check-ins this week. Check in whenever you feel ready.'
        : 'Check-ins saved on ' + count + ' of the last 7 days. There is no target to meet.';
      const format = new Intl.DateTimeFormat('en', {weekday: 'short', month: 'short', day: 'numeric'});
      for (const day of days) {
        const row = document.createElement('li');
        const date = document.createElement('span');
        const label = document.createElement('span');
        date.textContent = format.format(day.date);
        label.textContent = day.label ?? 'No check-in';
        row.append(date, label);
        list.appendChild(row);
      }
    }
    panel.addEventListener('toggle', refresh);
    document.querySelectorAll('.buddy-mood').forEach(button => button.addEventListener('click', refresh));
    window.addEventListener('storage', event => {
      if (event.key === 'mc_mood_history' || event.key === null) refresh();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        panel.open = false;
        list.replaceChildren();
        status.textContent = '';
      } else {
        refresh();
      }
    });
    window.addEventListener('pageshow', refresh);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
