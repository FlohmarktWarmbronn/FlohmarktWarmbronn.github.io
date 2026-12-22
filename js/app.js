const currency = new Intl.NumberFormat('de-DE', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0
});

const germanDate = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'long',
  year: 'numeric'
});

const registrationDate = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Berlin'
});

const setText = (key, value) => {
  document.querySelectorAll(`[data-config="${key}"]`).forEach((element) => {
    element.textContent = value;
  });
};

const setLink = (key, value) => {
  document.querySelectorAll(`[data-config-href="${key}"]`).forEach((element) => {
    element.href = value;
  });
};

const formatTime = (time) => `${time} Uhr`;

// Bei jedem Aufruf neu, damit nichts im Browser gespeichert wird (sonst wäre eine Einwilligung nötig, § 25 TDDDG).
const getLuckyNumberSeed = () => window.crypto.getRandomValues(new Uint32Array(1))[0];

const setLuckyNumbers = () => {
  let state = getLuckyNumberSeed() || 0x6d2b79f5;
  const numbers = new Set();

  while (numbers.size < 3) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    numbers.add((state >>> 0) % 70 + 1);
  }

  document.querySelectorAll('[data-lucky-number]').forEach((element, index) => {
    element.textContent = String([...numbers][index]).padStart(2, '0');
  });
};

setLuckyNumbers();

const setSeason = (eventDate) => {
  const month = eventDate.getMonth() + 1;
  const seasonOverride = new URLSearchParams(window.location.search).get('season');
  const season = seasonOverride === 'spring' || seasonOverride === 'autumn'
    ? seasonOverride
    : month >= 2 && month <= 6 ? 'spring' : 'autumn';

  document.body.dataset.season = season;
  document.querySelector('meta[name="theme-color"]').content = season === 'spring' ? '#1f5f42' : '#3f4833';
};

fetch('./config.json', { cache: 'no-store' })
  .then((response) => {
    if (!response.ok) throw new Error('Konfiguration nicht verfügbar');
    return response.json();
  })
  .then((config) => {
    const eventDate = new Date(`${config.eventDate}T12:00:00`);
    const dateText = germanDate.format(eventDate);
    const eventTime = `${config.eventTimeStart}–${config.eventTimeEnd} Uhr`;
    const registrationStart = new Date(config.registrationStart);
    const signupText = registrationDate.format(registrationStart);
    const email = config.contactEmail;

    setSeason(eventDate);
    document.querySelector('[data-registration-opening-note]').hidden = Date.now() >= registrationStart.getTime();
    setText('event.day', String(eventDate.getDate()).padStart(2, '0'));
    setText('event.date', dateText);
    setText('event.time', eventTime);
    setText('event.entryTime', formatTime(config.eventTimeStart));
    setText('event.earlyEntryTime', formatTime(config.earlyEntryTime));
    setText('event.cakeTime', formatTime(config.cakeSaleTime));
    setText('registration.date', signupText);
    setText('fees.table', currency.format(config.tableFee));
    setText('fees.deposit', currency.format(config.depositFee));
    setText('fees.cake', currency.format(config.cakeFee));
    setText('contactEmail', email);
    setText('venue.name', config.venue);
    setText('venue.street', config.street);
    setText('venue.city', config.city);
    setLink('registrationUrl', config.registrationUrl);
    setLink('contactEmailHref', `mailto:${email}`);
  })
  .catch(() => {
    document.querySelector('[data-config-error]').hidden = false;
  });