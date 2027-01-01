const api = globalThis.browser || globalThis.chrome;
const DEFAULT_VOLUME = 100;

document.addEventListener('DOMContentLoaded', async () => {
  const slider = document.getElementById('volume-slider');
  const display = document.getElementById('vol-display');
  const siteUrl = document.getElementById('site-url');
  const title = document.getElementById('title-brand');

  title.textContent = `VOLUME BOOSTER v${api.runtime.getManifest().version}`;

  slider.max = '1000';
  const [tab] = await api.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) {
    siteUrl.textContent = "Can't Work on this URL";
    slider.disabled = true;
    return;
  }

  siteUrl.textContent = tab.url || 'URL Unavailable';
  siteUrl.title = tab.url || '';
  const key = `tabVolume:${tab.id}`;
  const stored = await api.storage.session.get(key);
  updateUI(stored[key] ?? DEFAULT_VOLUME);
  slider.focus();

  slider.addEventListener('input', () => setVolume(slider.value));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowUp' || event.key === 'ArrowRight') {
      event.preventDefault();
      setVolume(Math.min(1000, Number(slider.value) + Number(slider.step || 50)));
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowLeft') {
      event.preventDefault();
      setVolume(Math.max(DEFAULT_VOLUME, Number(slider.value) - Number(slider.step || 50)));
    }
  });

  async function setVolume(value) {
    const volume = Math.max(DEFAULT_VOLUME, Math.min(1000, Number.parseInt(value, 10) || DEFAULT_VOLUME));
    updateUI(volume);
    await api.storage.session.set({ [key]: volume });
    try {
      await api.tabs.sendMessage(tab.id, { type: 'SET_GAIN', gain: volume / 100 });
    } catch {
      try {
        await api.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
        await api.tabs.sendMessage(tab.id, { type: 'SET_GAIN', gain: volume / 100 });
      } catch (error) {
        console.warn('FOSS Volume Booster could not access this tab.', error);
      }
    }
  }

  function updateUI(value) {
    slider.value = value;
    display.textContent = `${value}%`;
  }
});
