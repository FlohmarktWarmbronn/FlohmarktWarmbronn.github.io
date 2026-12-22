// Links aus den Mails der Flohmarkt-Zentrale: Zusage bestätigen, Tisch absagen, freien Tisch nehmen, von der Warteliste streichen.
// Es passiert erst etwas beim Klick auf den Knopf, weil manche Mailprogramme Links von selbst aufrufen.
// Ohne Anmeldedaten (credentials: 'omit'), sonst scheitert Google bei Leuten mit mehreren Google-Konten.
const SEITEN = {
  kommen: { titel: 'Zusage bestätigen', text: 'Schön, dass du dabei sein möchtest! Bitte bestätige kurz, dass du zum Flohmarkt kommst.', knopf: 'Ja, ich komme' },
  absagen: { titel: 'Tisch absagen', text: 'Schade, dass du nicht kommen kannst! Nach deiner Absage bekommt jemand von der Warteliste den Tisch.', knopf: 'Verbindlich absagen' },
  nehmen: { titel: 'Freier Tisch', text: 'Möchtest du den freien Tisch? Wer zuerst zusagt, bekommt ihn.', knopf: 'Ja, ich nehme den Tisch' },
  streichen: { titel: 'Warteliste', text: 'Möchtest du keinen Tisch mehr und von der Warteliste gestrichen werden?', knopf: 'Ja, streichen' }
};
const HILFE = 'Schreib uns einfach an info@warmbronner-flohmarkt.de, dann kümmern wir uns darum.';
const suche = (name) => document.querySelector(`[data-${name}]`);
const text = suche('text');
const formular = suche('formular');
const auswahl = suche('auswahl');
const emailFeld = suche('email');
const knopf = formular.querySelector('button');
const parameter = new URLSearchParams(window.location.search);
const aktion = Object.keys(SEITEN).find((name) => parameter.has(name));
const kennung = parameter.get(aktion) || '';

// art: '' = normaler Text, sonst farbiger Kasten: laeuft, fertig oder problem
const melden = (inhalt, art = '') => {
  text.textContent = inhalt;
  text.className = art && `meldung meldung-${art}`;
  if (art) text.scrollIntoView({ block: 'center' });
};

const anfragen = async (inhalt) => {
  const config = await (await fetch('./config.json', { cache: 'no-store' })).json();
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(config.zentraleUrl)) throw new Error('Adresse fehlt');
  const antwort = await fetch(config.zentraleUrl, {
    method: 'POST',
    credentials: 'omit',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify({ kennung, ...inhalt })
  });
  const daten = await antwort.json();
  if (daten.fehler || !(daten.text || daten.tische)) throw new Error('Keine Antwort');
  return daten;
};

const zeigen = async () => {
  if (!aktion || !/^[\da-f-]{36}$/.test(kennung)) {
    text.textContent = `Dieser Link ist nicht vollständig. ${HILFE}`;
    return;
  }
  const seite = SEITEN[aktion];
  suche('titel').textContent = seite.titel;
  document.title = `${seite.titel} | Warmbronner Flohmarkt`;
  knopf.textContent = seite.knopf;
  if (aktion === 'absagen') {
    const platz = await anfragen({ aktion: 'platz' });
    if (!platz.tische) {
      text.textContent = platz.text;
      return;
    }
    if (platz.tische === 2) {
      auswahl.hidden = false;
      formular.elements.tische.forEach((feld) => { feld.required = true; });
    }
    emailFeld.hidden = false;
    formular.elements.email.required = true;
  }
  text.textContent = seite.text;
  formular.hidden = false;
};

formular.addEventListener('submit', async (ereignis) => {
  ereignis.preventDefault();
  if (knopf.disabled) return;
  knopf.disabled = true;
  knopf.textContent = 'Wird gesendet …';
  melden('Wird gesendet, bitte einen Moment warten …', 'laeuft');
  try {
    const inhalt = { aktion };
    if (aktion === 'absagen') {
      inhalt.email = formular.elements.email.value;
      inhalt.tische = auswahl.hidden ? 0 : Number(formular.elements.tische.value);
    }
    const daten = await anfragen(inhalt);
    melden(daten.text, daten.nochmal ? 'problem' : 'fertig');
    formular.hidden = !daten.nochmal;
  } catch (error) {
    // Die Aktion kann trotzdem angekommen sein. Nochmal drücken schadet nicht, dann kommt der aktuelle Stand.
    melden(`Das hat leider nicht geklappt. Bitte versuch es nochmal. ${HILFE}`, 'problem');
  }
  knopf.textContent = SEITEN[aktion].knopf;
  knopf.disabled = false;
});

zeigen().catch(() => { text.textContent = `Das hat leider nicht geklappt. Bitte lade die Seite neu. ${HILFE}`; });
