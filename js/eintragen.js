// Eintragen für Info-Mails: Formular auf der Startseite und Bestätigung auf eintragen.html (Link aus der Mail).
// Der Klick auf den Link allein trägt niemanden ein, weil manche Mailprogramme Links von selbst aufrufen.
// Ohne Anmeldedaten (credentials: 'omit'), sonst scheitert Google bei Leuten mit mehreren Google-Konten.
(() => {
  const meldung = document.querySelector('[data-meldung]');
  const eintragen = document.querySelector('[data-eintragen]');
  const bestaetigen = document.querySelector('[data-bestaetigen]');
  const HILFE = 'Schreib uns einfach an info@warmbronner-flohmarkt.de.';

  const melden = (inhalt, art) => {
    meldung.textContent = inhalt;
    meldung.className = `meldung meldung-${art}`;
  };

  const fragen = async (daten) => {
    const config = await (await fetch('./config.json', { cache: 'no-store' })).json();
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(config.zentraleUrl)) throw new Error('Adresse fehlt');
    const antwort = await (await fetch(config.zentraleUrl, {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify(daten)
    })).json();
    if (!antwort.text) throw new Error('Keine Antwort');
    return antwort;
  };

  const verbinden = (formular, datenHolen) => {
    const knopf = formular.querySelector('button');
    const beschriftung = knopf.textContent;
    formular.addEventListener('submit', async (ereignis) => {
      ereignis.preventDefault();
      knopf.disabled = true;
      knopf.textContent = 'Wird gesendet …';
      melden('Wird gesendet, bitte einen Moment warten …', 'laeuft');
      try {
        const { text, art } = await fragen(datenHolen());
        melden(text, art === 'fertig' ? 'fertig' : 'problem');
        formular.hidden = art === 'fertig';
      } catch (error) {
        melden(`Das hat leider nicht geklappt. Bitte versuch es nochmal. ${HILFE}`, 'problem');
      }
      knopf.textContent = beschriftung;
      knopf.disabled = false;
    });
  };

  if (eintragen) {
    verbinden(eintragen, () => ({ aktion: 'eintragen', email: eintragen.elements.email.value, webseite: eintragen.elements.webseite.value }));
  }
  if (bestaetigen) {
    const kennung = new URLSearchParams(window.location.search).get('k') || '';
    if (/^[\da-f-]{36}$/.test(kennung)) {
      verbinden(bestaetigen, () => ({ aktion: 'bestaetigen', kennung }));
    } else {
      bestaetigen.hidden = true;
      melden(`Dieser Link ist nicht vollständig. ${HILFE}`, 'problem');
    }
  }
})();
