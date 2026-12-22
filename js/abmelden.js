// Meldet eine Adresse von den Info-Mails ab. Der Link dazu steht in jeder Info-Mail der Flohmarkt-Zentrale.
// Ohne Anmeldedaten (credentials: 'omit'), sonst scheitert Google bei Leuten mit mehreren Google-Konten.
const text = document.querySelector('[data-abmelden-text]');
const knopf = document.querySelector('[data-abmelden-knopf]');
const kennung = new URLSearchParams(window.location.search).get('k') || '';
const HILFE = 'Schreib uns einfach an info@warmbronner-flohmarkt.de, dann melden wir dich ab.';

const abmelden = async () => {
  const config = await (await fetch('./config.json', { cache: 'no-store' })).json();
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(config.zentraleUrl)) throw new Error('Adresse fehlt');
  const antwort = await fetch(config.zentraleUrl, {
    method: 'POST',
    credentials: 'omit',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify({ aktion: 'abmelden', kennung })
  });
  const daten = await antwort.json();
  if (!daten.text) throw new Error('Keine Antwort');
  return daten.text;
};

if (!/^[\da-f-]{36}$/.test(kennung)) {
  text.textContent = `Dieser Link ist nicht vollständig. ${HILFE}`;
  knopf.hidden = true;
  knopf.style.display = 'none';
}

knopf.addEventListener('click', async () => {
  knopf.disabled = true;
  text.textContent = 'Einen Moment bitte …';
  try {
    text.textContent = await abmelden();
    knopf.style.display = 'none';
  } catch (error) {
    text.textContent = `Das hat leider nicht geklappt. Bitte versuch es nochmal. ${HILFE}`;
    knopf.disabled = false;
  }
});
