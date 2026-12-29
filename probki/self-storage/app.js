(function () {
  const H = window.Hala, $ = (q, r = document) => r.querySelector(q), KEY = 'rygiel-v2';
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const now = () => Date.now();

  /* ---------- teksty: [polski, niemiecki] ---------- */
  const T = {
    pf: ['projekt przykładowy, sprzęt symulowany', 'Beispielprojekt, Hardware simuliert'],
    foot: ['Projekt przykładowy. Marka, najemcy i kwoty są wymyślone, a sterownik, rolety, brama, czujniki i płatność są symulowane w przeglądarce. Rolety poruszają się tu szybciej niż w rzeczywistości.',
      'Beispielprojekt. Marke, Mieter und Beträge sind erfunden. Steuerung, Rolltore, Hallentor, Sensoren und Zahlung werden im Browser simuliert. Die Rolltore laufen hier schneller als in Wirklichkeit.'],
    all_p: ['wszystkie projekty', 'alle Projekte'], title: ['Rygiel, magazyn samoobsługowy | projekt przykładowy', 'Rygiel, Self-Storage | Beispielprojekt'],
    reset: ['Zacznij demo od nowa', 'Demo neu starten'],
    t_map: ['Wynajem', 'Mieten'], t_access: ['Mój boks', 'Meine Box'], t_admin: ['Panel obsługi', 'Verwaltung'],
    net_on: ['Internet działa', 'Internet an'], net_off: ['Brak internetu', 'Internet aus'],
    off_h: ['Hala działa bez internetu.', 'Die Halle läuft ohne Internet weiter.'],
    off_p: ['Sterownik wpuszcza według własnej kopii uprawnień. Nowy najem poczeka na połączenie.', 'Die Steuerung prüft den Zutritt anhand ihrer lokalen Kopie der Berechtigungen. Neue Mietverträge warten auf die Verbindung.'],
    off_n: ['Zdarzenia do wysłania: ', 'Noch nicht gesendete Ereignisse: '],
    all: ['Wszystkie', 'Alle'], free: ['wolny', 'frei'], taken: ['zajęty', 'belegt'], yours: ['Twój', 'Ihre Box'],
    gate: ['Brama', 'Hallentor'], ctrl_room: ['Sterownik', 'Steuerung'],
    pick_h: ['Wybierz biały boks na planie', 'Wählen Sie eine weiße Box im Plan'], pick_p: ['Żółta linia pokaże drogę od bramy. Umowę i płatność załatwisz na telefonie, a dostęp dostaniesz od razu.', 'Die gelbe Linie zeigt den Weg vom Hallentor. Vertrag und Zahlung erledigen Sie am Handy, der Zutritt wird sofort freigeschaltet.'],
    full_h: ['Wszystkie boksy są zajęte', 'Alle Boxen sind belegt'], full_p: ['Swoje boksy otworzysz w zakładce „Mój boks”. Demo zaczniesz od nowa na dole strony.', 'Ihre Boxen öffnen Sie unter „Meine Box“. Ganz unten können Sie die Demo neu starten.'], unsel: ['Zamknij wybór boksu', 'Auswahl schließen'],
    box: ['Boks', 'Box'], month: ['miesięcznie', 'pro Monat'], area: ['Powierzchnia', 'Fläche'], way: ['Droga od bramy', 'Weg vom Hallentor'], notice: ['Wypowiedzenie', 'Kündigung'], notice_v: ['z końcem miesiąca', 'zum Monatsende'],
    rent: ['Wynajmij ten boks', 'Diese Box mieten'], back: ['Wróć do planu', 'Zurück zum Plan'],
    rent_h: ['Wynajem boksu', 'Mietvertrag für Box'], s1: ['Dane najemcy', 'Mieterdaten'], s2: ['Umowa', 'Vertrag'], s3: ['Płatność co miesiąc', 'Monatliche Zahlung'],
    name: ['Imię i nazwisko lub firma', 'Name oder Firma'], mail: ['E-mail', 'E-Mail'], fill: ['Wstaw dane testowe', 'Testdaten einsetzen'], fill_p: ['To demo, nie podawaj prawdziwych danych.', 'Dies ist eine Demo. Bitte keine echten Daten eingeben.'],
    e_name: ['Wpisz imię i nazwisko albo nazwę firmy.', 'Bitte Name oder Firma eingeben.'], e_mail: ['Wpisz adres e-mail, np. test@example.com.', 'Bitte eine E-Mail-Adresse eingeben, z. B. test@example.com.'], e_ok: ['Zaznacz zgodę na umowę, żeby przejść dalej.', 'Bitte stimmen Sie dem Vertrag zu.'],
    agree: ['Akceptuję umowę najmu', 'Ich stimme dem Mietvertrag zu'], card: ['Karta', 'Karte'], sepa: ['Polecenie zapłaty SEPA', 'SEPA-Lastschrift'], pay_p: ['Płatność jest symulowana, nie podajesz numeru karty ani konta.', 'Die Zahlung wird simuliert. Sie geben keine Karten- oder Kontodaten ein.'],
    go: ['Podpisz i zapłać', 'Unterschreiben und zahlen'], b1: ['Potwierdzam płatność…', 'Zahlung wird bestätigt …'], b2: ['Zapisuję dostęp w sterowniku…', 'Zutritt wird in der Steuerung gespeichert …'],
    no_rent: ['Bez internetu nie da się zapłacić. Włącz internet u góry i dokończ najem.', 'Ohne Internet ist keine Zahlung möglich. Schalten Sie oben das Internet ein und schließen Sie die Miete ab.'],
    done_h: ['Boks {n} wynajęty', 'Box {n} ist gemietet'], done_p: ['Płatność przyjęta, dostęp działa. Otwórz bramę, a potem boks.', 'Zahlung eingegangen, Zutritt aktiv. Öffnen Sie erst das Hallentor, dann die Box.'],
    none_h: ['Nie masz jeszcze boksu', 'Sie haben noch keine Box'], none_p: ['Wynajmij dowolny wolny boks. To symulacja, więc zajmie minutę i nic nie kosztuje.', 'Mieten Sie eine freie Box. Das ist eine Simulation: Sie dauert eine Minute und kostet nichts.'], none_b: ['Pokaż wolne boksy', 'Freie Boxen zeigen'],
    via_net: ['Telefon łączy się przez internet', 'Handy verbunden über das Internet'], via_lan: ['Telefon łączy się przez Wi-Fi w hali, bez internetu', 'Handy verbunden über das Hallen-WLAN, ohne Internet'],
    pos: ['Podniesienie rolety', 'Öffnung des Rolltors'], p_closed: ['Zamknięta, potwierdza czujnik', 'Geschlossen, vom Sensor bestätigt'], p_open: ['Otwarta', 'Offen'], p_up: ['Jedzie w górę', 'Fährt hoch'], p_down: ['Jedzie w dół', 'Fährt herunter'], p_part: ['Zatrzymana', 'Angehalten'], p_unknown: ['Czujnik nie potwierdza zamknięcia', 'Sensor bestätigt das Schließen nicht'],
    o_gate: ['Otwórz bramę', 'Hallentor öffnen'], gate_is: ['Brama jest otwarta', 'Hallentor ist offen'], o_box: ['Otwórz boks', 'Box öffnen'], stop: ['Zatrzymaj', 'Anhalten'],
    wall: ['Przycisk na ścianie przy boksie', 'Taster an der Wand neben der Box'], wall_p: ['Zamyka tylko osoba, która stoi przy rolecie i ją widzi. Puszczenie przycisku od razu zatrzymuje roletę.', 'Schließen kann nur, wer am Rolltor steht und es sieht. Beim Loslassen hält das Rolltor sofort an.'], hold: ['Przytrzymaj, aby zamknąć', 'Zum Schließen gedrückt halten'],
    pin: ['Kod do terminala przy bramie', 'Code für das Terminal am Hallentor'],
    no_power: ['Nie ma prądu, rolety stoją. Sterownik na zasilaniu awaryjnym pamięta uprawnienia.', 'Stromausfall, die Rolltore stehen. Die Steuerung läuft über die USV und behält alle Berechtigungen.'], offline: ['Zdalne otwarcie wymaga internetu.', 'Die Fernöffnung braucht Internet.'],
    deny_none: ['Sterownik nie zna tego najmu.', 'Die Steuerung kennt diesen Mietvertrag nicht.'], deny_blocked: ['Obsługa zablokowała dostęp do tego boksu.', 'Der Zutritt zu dieser Box wurde gesperrt.'], deny_expired: ['Najem jest nieopłacony, dostęp wygasł.', 'Die Miete ist nicht bezahlt, der Zutritt ist abgelaufen.'],
    a_h: ['Hala teraz', 'Halle jetzt'], k_taken: ['zajęte boksy', 'belegte Boxen'], k_eur: ['czynsz za miesiąc', 'Miete pro Monat'], k_late: ['po terminie', 'überfällig'], k_open: ['otwarte teraz', 'jetzt offen'],
    al_h: ['Alarmy', 'Alarme'], al_0: ['Brak alarmów. Wywołaj awarię w symulatorze.', 'Keine Alarme. Lösen Sie im Simulator eine Störung aus.'], ack: ['Potwierdź', 'Quittieren'], acked: ['potwierdzony', 'quittiert'],
    al_obstacle: ['Przeszkoda pod roletą, roleta cofnięta', 'Hindernis unter dem Rolltor, Rolltor zurückgefahren'], al_stuck: ['Roleta nie rusza mimo polecenia', 'Rolltor bewegt sich trotz Befehl nicht'], al_sensor: ['Czujnik nie potwierdza zamknięcia', 'Sensor bestätigt das Schließen nicht'], al_left_open: ['Boks pozostawiony otwarty', 'Box wurde offen gelassen'],
    tenant: ['Najemca', 'Mieter'], until: ['Opłacone do', 'Bezahlt bis'], state: ['Dostęp', 'Zutritt'], ok: ['aktywny', 'aktiv'], overdue: ['wygasł', 'abgelaufen'], blocked: ['zablokowany', 'gesperrt'],
    block: ['Zablokuj', 'Sperren'], unblock: ['Odblokuj', 'Entsperren'], remote: ['Otwórz zdalnie', 'Aus der Ferne öffnen'], nobody: ['Boks jest wolny.', 'Diese Box ist frei.'],
    sim_h: ['Symulator awarii', 'Störungen simulieren'], sim_p: ['Awaria dotyczy boksu {n}. Potem otwórz lub zamknij go w karcie boksu.', 'Die Störung betrifft Box {n}. Danach die Box in ihrer Karte öffnen oder schließen.'], f_obstacle: ['Przeszkoda pod roletą', 'Hindernis unter dem Rolltor'], f_stuck: ['Napęd nie rusza', 'Antrieb bewegt sich nicht'], f_sensor: ['Czujnik uszkodzony', 'Sensor defekt'], f_power: ['Brak prądu w hali', 'Stromausfall in der Halle'],
    c_h: ['Sterownik w hali', 'Steuerung in der Halle'], c_rev: ['Wersja uprawnień', 'Stand der Berechtigungen'], c_at: ['Ostatnia synchronizacja', 'Letzte Synchronisierung'], c_pend: ['Zmiana czeka na połączenie, sterownik jeszcze jej nie zna.', 'Die Änderung wartet auf die Verbindung. Die Steuerung kennt sie noch nicht.'], c_ok: ['Zgodny z serwerem', 'Stimmt mit dem Server überein'],
    l_h: ['Najmy', 'Mietverträge'], e_h: ['Historia zdarzeń', 'Ereignisprotokoll'], wait: ['w pamięci sterownika', 'in der Steuerung gespeichert'], admin: ['Obsługa', 'Verwaltung'],
    ev_open: ['{w} otwiera boks {n}', '{w} öffnet Box {n}'], ev_closed: ['Boks {n} zamknięty', 'Box {n} geschlossen'], ev_gate_open: ['{w} otwiera bramę', '{w} öffnet das Hallentor'], ev_gate_closed: ['Brama zamknięta', 'Hallentor geschlossen'], ev_paid: ['{w}: czynsz za boks {n} opłacony', '{w}: Miete für Box {n} bezahlt'], ev_reminder: ['{w}: przypomnienie o płatności za boks {n}', '{w}: Zahlungserinnerung für Box {n}'],
    ev_rented: ['{w} wynajmuje boks {n}', '{w} mietet Box {n}'], ev_blocked: ['Dostęp do boksu {n} zablokowany', 'Zutritt zu Box {n} gesperrt'], ev_unblocked: ['Dostęp do boksu {n} przywrócony', 'Zutritt zu Box {n} wieder freigegeben'], ev_net_off: ['Hala straciła internet', 'Internetverbindung der Halle unterbrochen'], ev_net_on: ['Internet wrócił, dane wysłane', 'Internet wieder da, Daten gesendet'], ev_power_off: ['Brak prądu, sterownik na UPS', 'Stromausfall, Steuerung läuft über USV'], ev_power_on: ['Prąd wrócił', 'Strom wieder da'],
    ev_deny_none: ['Odmowa dostępu: boks {n}, brak najmu', 'Zutritt verweigert: Box {n}, kein Mietvertrag'], ev_deny_blocked: ['Odmowa dostępu: boks {n}, blokada', 'Zutritt verweigert: Box {n}, gesperrt'], ev_deny_expired: ['Odmowa dostępu: boks {n}, najem nieopłacony', 'Zutritt verweigert: Box {n}, Miete nicht bezahlt'],
    ev_al_obstacle: ['Alarm, boks {n}: przeszkoda', 'Alarm, Box {n}: Hindernis'], ev_al_stuck: ['Alarm, boks {n}: napęd nie rusza', 'Alarm, Box {n}: Antrieb bewegt sich nicht'], ev_al_sensor: ['Alarm, boks {n}: czujnik', 'Alarm, Box {n}: Sensor'], ev_al_left_open: ['Alarm, boks {n}: pozostawiony otwarty', 'Alarm, Box {n}: offen gelassen'],
  };
  const DOC = [
    ['Wynajmujący oddaje najemcy boks {n} o powierzchni {m} m² na czas nieokreślony.', 'Czynsz {e} € jest pobierany co miesiąc z góry. Brak wpłaty zawiesza dostęp po terminie.', 'Dostęp do hali i boksu działa całą dobę, każde otwarcie jest zapisywane.', 'Najem można wypowiedzieć z końcem miesiąca.', 'To tekst przykładowy. Prawdziwą umowę przygotowuje prawnik.'],
    ['Der Vermieter überlässt dem Mieter Box {n} mit {m} m² auf unbestimmte Zeit.', 'Die Miete von {e} € wird monatlich im Voraus eingezogen. Bei Zahlungsausfall ruht der Zutritt nach Fristablauf.', 'Halle und Box sind rund um die Uhr zugänglich, jede Öffnung wird protokolliert.', 'Die Miete ist zum Monatsende kündbar.', 'Dies ist ein Beispieltext. Den echten Vertrag erstellt ein Rechtsanwalt.'],
  ];

  /* ---------- stan ---------- */
  let S, ui = { lang: 0, view: 'map', sel: 0, size: '', box: 0, msg: '', done: 0, det: 0, f: {}, err: {}, pay: 'card', busy: 0, first: true }, holding = 0, jobs = [], openCnt = 0, started = 0, picked = 0, keyHeld = false;
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (d && d.S.v === 2 && now() - d.at < 864e5) {
        S = d.S; ui.lang = d.lang; ui.box = d.box;
        Object.values(S.doors).forEach(x => { x.dir = 0; x.jam = false; });
        return;
      }
      if (d) ui.lang = d.lang;
    } catch (e) { /* brak zapisu: zaczynamy od nowa */ }
    S = H.seed(now());
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ S, lang: ui.lang, box: ui.box, at: now() })); } catch (e) { /* tryb prywatny */ } };

  const fill = (str, p) => str.replace(/\{(\w+)\}/g, (_, k) => esc(p[k]));
  const t = (k, p) => { const v = T[k][ui.lang]; return p ? fill(v, p) : v; };
  const loc = () => (ui.lang ? 'de-DE' : 'pl-PL');
  const num = v => v.toLocaleString(loc());
  const day = ms => new Date(ms).toLocaleDateString(loc(), { day: 'numeric', month: 'short' });
  const hm = ms => new Date(ms).toLocaleTimeString(loc(), { hour: '2-digit', minute: '2-digit' });
  const mine = () => Object.keys(S.leases).filter(n => S.leases[n].mine).map(Number);
  function freeH(n) {
    if (ui.lang) return n === 1 ? '1 freie Box in der Halle' : n + ' freie Boxen in der Halle';
    const few = n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14);
    return n === 1 ? '1 wolny boks w hali' : n + (few ? ' wolne boksy w hali' : ' wolnych boksów w hali');
  }
  const wayM = n => Math.round(H.route(n).reduce((a, p, i, r) => (i ? a + Math.hypot(p[0] - r[i - 1][0], p[1] - r[i - 1][1]) : 0), 0));

  /* ---------- klocki ---------- */
  function facade(n, ar) {
    const b = H.box(n), d = S.doors[n] || { pos: 0 }, obs = S.fault[n] === 'obstacle';
    return `<figure class="fac" data-fac="${n}" style="--pos:${d.pos};${ar ? '--ar:' + ar : ''}" aria-hidden="true">
      <svg class="room" viewBox="0 0 100 80" preserveAspectRatio="xMidYMax slice"><path fill="#9FAAA5" d="M-30-20h160v130H-30z"/><path fill="#EEF2F0" d="M22 8h56v50H22z"/><path fill="#CBD4D0" d="M22 8v50L-6 86V-8z"/><path fill="#B7C2BD" d="M78 8v50l28 28V-8z"/><path fill="#8B9792" d="M22 58h56l28 28H-6z"/><path fill="#fff" d="M38 9.5h24v1.6H38z"/>
      <text x="50" y="42" text-anchor="middle" font-family="Big Shoulders" font-weight="800" font-size="15" fill="#15211F">${num(b.m)} m²</text>
      ${obs ? '<path fill="#B98A55" d="M38 58h20v20H38z"/><path fill="#8F6739" d="M46 58h4v20h-4z"/>' : ''}</svg>
      <div class="cur"><b>${n}</b></div><div class="box"></div><div class="rl l"></div><div class="rl r"></div></figure>`;
  }
  function plan(admin) {
    const ts = now(), sel = admin ? ui.det : ui.sel;
    const items = H.BOXES.map((b, i) => {
      const st = H.status(S, b.n, ts), d = S.doors[b.n], l = S.leases[b.n];
      const al = admin && S.alarms.some(a => !a.ack && a.box === b.n);
      const cls = ['bx', b.side, st === 'free' ? 'free' : 'taken', l && l.mine && !al && 'mine', b.n === sel && !al && 'sel', al && 'alarm', admin && (st === 'overdue' || st === 'blocked') && b.n !== sel && 'late',
        !admin && ui.size && (ui.size !== b.type || st !== 'free') && 'dim'].filter(Boolean).join(' ');
      const css = `--x:${b.x};--y:${b.y};--w:${b.w};--h:${b.h};--o:${d ? d.pos / 100 : 0};--i:${i}`;
      const lab = `${t('box')} ${b.n}, ${num(b.m)} m², ${l && l.mine ? t('yours') : st === 'free' ? b.eur + ' € ' + t('month') + ', ' + t('free') : t('taken')}`;
      return admin || st === 'free' || l.mine
        ? `<button class="${cls}" style="${css}" data-n="${b.n}" data-k="b${b.n}" data-a="${admin ? 'det' : l && l.mine ? 'mybox' : 'sel'}" aria-label="${lab}" ${b.n === sel ? 'aria-pressed="true"' : ''}>${b.n}</button>`
        : `<span class="${cls}" style="${css}" data-n="${b.n}" aria-hidden="true">${b.n}</span>`;
    }).join('');
    const out = `<div class="plan ${admin ? 'admin' : ''} ${ui.first ? 'in' : ''}"><svg class="way" aria-hidden="true"></svg>${items}
      <div class="gate ${S.gate ? 'open' : ''}"></div><span class="lbl g">${t('gate')}</span><span class="lbl r">${t('ctrl_room')}</span></div>`;
    ui.first = false;
    return out;
  }
  function drawWay(anim) {
    const p = $('.plan:not(.admin)'), n = ui.sel;
    if (!p) return;
    const svg = $('.way', p);
    if (!n) { svg.innerHTML = ''; return; }
    const W = p.clientWidth, Hh = p.clientHeight, turn = Hh > W;
    svg.setAttribute('viewBox', `0 0 ${W} ${Hh}`);
    const pts = H.route(n).map(([x, y]) => (turn ? [y / 25 * W, x / 40 * Hh] : [x / 40 * W, y / 25 * Hh]).map(v => v.toFixed(1)).join(' '));
    svg.innerHTML = `<path d="M${pts.join('L')}"/>`;
    const path = svg.firstChild;
    path.style.setProperty('--len', path.getTotalLength());
    if (!anim) path.style.animation = 'none';
  }
  const posText = n => {
    const d = S.doors[n] || { pos: 0, dir: 0 };
    if (d.dir) return t(d.dir > 0 ? 'p_up' : 'p_down');
    if (d.pos <= 0) return t(S.fault[n] === 'sensor' ? 'p_unknown' : 'p_closed');
    return t(d.pos >= 100 ? 'p_open' : 'p_part');
  };
  const holdBtn = n => { const d = S.doors[n]; return `<button class="hold ${holding === n ? 'dn' : ''}" data-hold="${n}" data-k="hold" ${d && d.pos > 0 && S.power ? '' : 'disabled'}>${t('hold')}</button>`; };

  /* ---------- widoki ---------- */
  const V = {
    map() {
      const free = H.BOXES.length - Object.keys(S.leases).length, n = ui.sel, b = n && H.box(n);
      const f = [['', t('all')], ...Object.entries(H.TYPES).map(([k, v]) => [k, `<span>${num(v.m)}\u00a0m²<i>,</i></span> ${v.eur}\u00a0€`])];
      const pick = !n ? `<aside class="pick none"><h2>${t(free ? 'pick_h' : 'full_h')}</h2><p class="mut" style="margin-top:10px">${t(free ? 'pick_p' : 'full_p')}</p></aside>`
        : `<aside class="pick">${facade(n, b.type === 'L' ? 1.25 : 1)}<div class="ttl"><h2>${t('box')} ${n}</h2><span class="mut">${num(b.m)} m²</span><button class="x" data-a="unsel" data-k="unsel" aria-label="${t('unsel')}">×</button></div>
          <p class="price"><span class="big">${b.eur} €</span><span class="mut">${t('month')}</span></p>
          <dl class="facts"><div><dt>${t('way')}</dt><dd>${wayM(n)} m</dd></div><div><dt>${t('notice')}</dt><dd>${t('notice_v')}</dd></div></dl>
          <button class="btn" data-a="rent" data-k="rent">${t('rent')}</button></aside>`;
      return `<div class="rentgrid"><div><div class="maphead"><h1>${freeH(free)}</h1><p class="hint mut">${t(free ? 'pick_h' : 'full_h')}</p><div class="filters" role="group">${f.map(([k, v]) => `<button data-a="size" data-v="${k}" data-k="f${k}" aria-pressed="${ui.size === k}">${v}</button>`).join('')}</div></div>
        ${plan()}<p class="legend"><span><i></i>${t('free')}</span><span><i style="background:var(--taken)"></i>${t('taken')}</span>${mine().length ? `<span><i style="background:var(--yel)"></i>${t('yours')}</span>` : ''}</p></div>${pick}</div>`;
    },
    rent() {
      const n = ui.sel, b = H.box(n), f = ui.f, e = ui.err, p = { n, m: num(b.m), e: b.eur };
      const inp = (k, type, ac) => `<label class="f">${t(k)}<input id="i-${k}" data-k="i-${k}" inputmode="${k === 'mail' ? 'email' : 'text'}" data-f="${k}" type="${type}" autocomplete="${ac}" maxlength="80" value="${esc(f[k] || '')}" ${e[k] ? `aria-invalid="true" aria-describedby="e-${k}"` : ''}>${e[k] ? `<span class="err" id="e-${k}">${t('e_' + k)}</span>` : ''}</label>`;
      return `<div class="rent"><form id="form" novalidate><button type="button" class="link" data-a="back" data-k="back">${t('back')}</button><h1 style="margin:4px 0 22px">${t('rent_h')} ${n}</h1>
        <section><h2>${t('s1')}</h2><div class="f2">${inp('name', 'text', 'off')}${inp('mail', 'text', 'off')}</div><p class="sm mut" style="margin-top:10px">${t('fill_p')} <button type="button" class="link" data-a="fill" data-k="fill">${t('fill')}</button></p></section>
        <section><h2>${t('s2')}</h2><ol class="doc" style="margin:0;padding-left:36px">${DOC[ui.lang].map(x => `<li>${fill(x, p)}</li>`).join('')}</ol>
          <label class="chk"><input type="checkbox" id="i-ok" data-k="i-ok" data-f="ok" ${f.ok ? 'checked' : ''} ${e.ok ? 'aria-invalid="true" aria-describedby="e-ok"' : ''}>${t('agree')}</label>${e.ok ? `<p class="err" id="e-ok">${t('e_ok')}</p>` : ''}</section>
        <section><h2>${t('s3')}</h2><div class="pay" role="radiogroup" aria-label="${t('s3')}">${['card', 'sepa'].map(k => `<label><input type="radio" name="pay" value="${k}" data-f="pay" data-k="p-${k}" ${ui.pay === k ? 'checked' : ''}>${t(k)}</label>`).join('')}</div><p class="sm mut" style="margin-top:10px">${t('pay_p')}</p>
          ${S.net ? '' : `<p class="msg" style="margin:14px 0 0">${t('no_rent')}</p>`}
          <button class="btn go ${ui.busy ? 'busy' : ''}" data-k="go" ${S.net ? '' : 'disabled'} ${ui.busy ? 'aria-busy="true"' : ''}>${ui.busy ? t('b' + ui.busy) : `${t('go')} ${b.eur} €`}</button></section></form>
        <aside>${facade(n, .95)}<dl class="facts" style="margin-top:18px"><div><dt>${t('box')}</dt><dd>${n}</dd></div><div><dt>${t('area')}</dt><dd>${num(b.m)} m²</dd></div><div><dt>${t('s3')}</dt><dd>${b.eur} €</dd></div></dl></aside></div>`;
    },
    access() {
      const my = mine();
      if (!my.length) return `<div class="empty"><h1>${t('none_h')}</h1><p>${t('none_p')}</p><button class="btn" data-a="go" data-v="map" data-k="none">${t('none_b')}</button></div>`;
      if (!my.includes(ui.box)) ui.box = my[my.length - 1];
      const n = ui.box, d = S.doors[n] || { pos: 0, dir: 0 };
      return `<div class="acc"><div>${facade(n)}</div><div>
        ${ui.done === n ? `<div class="done"><p class="big">${t('done_h', { n })}</p><p>${t('done_p')}</p></div>` : `<h1 style="margin-bottom:10px">${t('box')} ${n}</h1>`}
        ${my.length > 1 ? `<div class="filters" style="margin-bottom:12px">${my.map(x => `<button data-a="mybox" data-n="${x}" data-k="m${x}" aria-pressed="${x === n}">${t('box')} ${x}</button>`).join('')}</div>` : ''}
        <p class="via">${t(S.net ? 'via_net' : 'via_lan')}</p>${ui.msg ? `<p class="msg" role="alert">${t(ui.msg)}</p>` : ''}
        <div class="stack"><button class="btn ${S.gate ? 'line' : 'dark'}" data-a="gate" data-k="gate" ${S.gate ? 'disabled' : ''}>${t(S.gate ? 'gate_is' : 'o_gate')}</button>
        ${d.dir > 0 ? `<button class="btn line" data-a="stop" data-n="${n}" data-k="open">${t('stop')}</button>` : `<button class="btn" data-a="open" data-n="${n}" data-k="open" ${d.pos >= 100 ? 'disabled' : ''}>${t(d.pos >= 100 ? 'p_open' : 'o_box')}</button>`}</div>
        <div class="pos"><div><span class="sm mut">${t('pos')}</span><p id="ptxt" style="font-weight:600">${posText(n)}</p></div><span class="big"><span id="pnum">${Math.round(d.pos)}</span>%</span></div>
        <div class="wall"><h3>${t('wall')}</h3><p>${t('wall_p')}</p>${holdBtn(n)}</div>
        <div class="pin"><span>${t('pin')}</span><span class="big">${S.leases[n].pin}</span></div></div></div>`;
    },
    admin() {
      const ts = now(), k = H.stats(S, ts), n = ui.det || (ui.det = mine()[0] || 20), l = S.leases[n], d = S.doors[n] || { pos: 0, dir: 0 }, st = H.status(S, n, ts), wait = l && (S.ctrl.rights[n] || {}).blocked !== l.blocked;
      const al = S.alarms.filter(a => !a.ack), old = S.alarms.filter(a => a.ack).slice(0, 2);
      return `<div class="ahead"><h1>${t('a_h')}</h1><div class="kpi"><div><b>${k.taken}/${H.BOXES.length}</b>${t('k_taken')}</div><div><b>${num(k.eur)} €</b>${t('k_eur')}</div><div class="${k.overdue ? 'bad' : ''}"><b>${k.overdue}</b>${t('k_late')}</div><div><b>${k.open}</b>${t('k_open')}</div></div></div>
      <div class="agrid"><div>${plan(true)}<div class="two">
        <section><h2>${t('sim_h')}</h2><p class="sm mut" style="margin-bottom:10px">${t('sim_p', { n })}</p><div class="simb">${['obstacle', 'stuck', 'sensor'].map(f => `<button data-a="fault" data-v="${f}" data-k="x${f}" aria-pressed="${S.fault[n] === f}">${t('f_' + f)}</button>`).join('')}<button data-a="power" data-k="xp" aria-pressed="${!S.power}">${t('f_power')}</button></div></section>
        <section><h2>${t('c_h')}</h2><dl class="facts" style="margin:0"><div><dt>${t('c_rev')}</dt><dd>${S.ctrl.rev}</dd></div><div><dt>${t('c_at')}</dt><dd>${hm(S.ctrl.at)}</dd></div></dl><p class="sm" style="margin-top:8px">${H.pending(S) ? `<span class="wait">${t('c_pend')}</span>` : t(S.net ? 'c_ok' : 'off_h')}</p></section>
        </div></div><div class="side">
        <section><h2>${t('al_h')}</h2><ul class="al">${al.map(a => `<li><span><b>${t('box')} ${a.box}, ${hm(a.t)}</b><br>${t('al_' + a.k)}</span><button class="btn line s" data-a="ack" data-v="${a.id}" data-k="ack${a.id}">${t('ack')}</button></li>`).join('') || `<li class="ok">${t('al_0')}</li>`}${old.map(a => `<li class="ok">${hm(a.t)} ${t('box')} ${a.box}: ${t('al_' + a.k)}, ${t('acked')}</li>`).join('')}</ul></section>
        <section class="det"><h2>${t('box')} ${n}</h2>${ui.msg ? `<p class="msg" role="alert">${t(ui.msg)}</p>` : ''}
          <dl class="facts">${l ? `<div><dt>${t('tenant')}</dt><dd>${esc(l.who)}</dd></div><div><dt>${t('until')}</dt><dd>${day(l.until)}</dd></div><div><dt>${t('state')}</dt><dd class="${st === 'ok' ? '' : 'st-late'}">${t(st)}</dd></div>${wait ? `<p class="wait">${t('c_pend')}</p>` : ''}` : `<div><dt>${t('nobody')}</dt></div>`}<div><dt>${t('pos')}</dt><dd><span id="pnum">${Math.round(d.pos)}</span>%, <span id="ptxt">${posText(n)}</span></dd></div></dl>
          <div class="row">${d.dir > 0 ? `<button class="btn line s" data-a="stop" data-n="${n}" data-k="open">${t('stop')}</button>` : `<button class="btn dark s" data-a="aopen" data-n="${n}" data-k="open" ${d.pos >= 100 ? 'disabled' : ''}>${t('remote')}</button>`}${l ? `<button class="btn line s" data-a="block" data-n="${n}" data-k="block">${t(l.blocked ? 'unblock' : 'block')}</button>` : ''}</div>
          ${d.pos > 0 ? `<div style="margin-top:14px"><p class="sm mut" style="margin-bottom:6px">${t('wall')}</p>${holdBtn(n)}</div>` : ''}</section>
      </div></div>
      <div class="low"><section><h2>${t('l_h')}</h2><div class="scroll" tabindex="0" data-k="sc1"><table><thead><tr><th>${t('box')}</th><th>${t('tenant')}</th><th>${t('until')}</th><th>${t('state')}</th></tr></thead><tbody>${Object.entries(S.leases).sort((a, b) => a[1].until - b[1].until).map(([m, x]) => { const q = H.status(S, m, ts); return `<tr><td><button class="link" data-a="det" data-n="${m}" data-k="r${m}">${m}</button></td><td class="who">${esc(x.who)}</td><td>${day(x.until)}</td><td class="${q === 'ok' ? '' : 'st-late'}">${t(q)}</td></tr>`; }).join('')}</tbody></table></div></section>
        <section><h2>${t('e_h')}</h2><ul class="ev scroll" tabindex="0" data-k="sc2">${S.log.slice(0, 60).map(e => `<li><time>${hm(e.t)}</time><span>${t('ev_' + e.k, { n: e.box, w: e.who === H.STAFF ? t('admin') : e.who || '' })}</span>${e.sent ? '' : `<span class="wait">${t('wait')}</span>`}</li>`).join('')}</ul></section></div>`;
    },
  };

  function render(way) {
    const act = document.activeElement, k = act && act.dataset ? act.dataset.k : '', sc = [...document.querySelectorAll('.scroll')].map(x => x.scrollTop), caret = act && act.type === 'text' ? act.selectionStart : null;
    document.documentElement.lang = ui.lang ? 'de' : 'pl';
    document.querySelectorAll('[data-t]').forEach(x => { x.textContent = t(x.dataset.t); });
    document.title = t('title');
    const fresh = S.alarms.filter(a => !a.ack).length;
    $('#tabs').innerHTML = ['map', 'access', 'admin'].map(v => `<button data-a="go" data-v="${v}" data-k="t-${v}" ${(ui.view === 'rent' ? 'map' : ui.view) === v ? 'aria-current="page"' : ''}>${t('t_' + v)}${v === 'admin' && fresh ? ` (${fresh})` : ''}</button>`).join('');
    document.querySelectorAll('[data-lang]').forEach(x => x.setAttribute('aria-pressed', String((x.dataset.lang === 'de') === !!ui.lang)));
    const net = $('#net'); net.setAttribute('aria-checked', S.net); $('span', net).textContent = t(S.net ? 'net_on' : 'net_off');
    const off = $('#offline'), cnt = H.unsent(S);
    if (S.net) off.innerHTML = '';
    else if (!off.firstChild || off.dataset.l !== String(ui.lang)) off.innerHTML = `<div class="off"><b>${t('off_h')}</b><span>${t('off_p')}</span><span>${t('off_n')}<b id="cnt">${cnt}</b></span></div>`;
    else $('#cnt').textContent = cnt;
    off.dataset.l = ui.lang;
    $('#main').innerHTML = V[ui.view]();
    drawWay(way);
    document.querySelectorAll('.scroll').forEach((x, i) => { x.scrollTop = sc[i] || 0; });
    if (k) { const el = $(`[data-k="${k}"]`); if (el && !el.disabled) { if (el !== document.activeElement) { el.focus({ preventScroll: true }); if (caret !== null) el.setSelectionRange(caret, caret); } } else $('#main').focus({ preventScroll: true }); }
    save();
  }
  function patch() {
    const n = ui.view === 'admin' ? ui.det : ui.box;
    for (const [m, d] of Object.entries(S.doors)) {
      const f = $(`[data-fac="${m}"]`), b = $(`.bx[data-n="${m}"]`);
      if (f) f.style.setProperty('--pos', d.pos);
      if (b) b.style.setProperty('--o', d.pos / 100);
      if (+m === n && $('#pnum')) { $('#pnum').textContent = Math.round(d.pos); const x = posText(n); if ($('#ptxt').textContent !== x) $('#ptxt').textContent = x; }
    }
  }
  function go(view, set, hist) {
    if (hist !== 'pop' && view !== ui.view) history[hist === 'swap' ? 'replaceState' : 'pushState'](view, '');
    const run = () => { Object.assign(ui, { view, msg: '' }, set); if (view !== 'access') ui.done = 0; render(true); window.scrollTo(0, 0); };
    if (document.startViewTransition && !document.hidden) document.startViewTransition(run).ready.catch(() => {}); else run();
  }
  const say = x => { $('#live').textContent = x; };
  const result = r => { ui.msg = r === 'ok' ? '' : r; render(); };

  /* ---------- akcje ---------- */
  const A = {
    go: el => go(el.dataset.v),
    size: el => { ui.size = ui.size === el.dataset.v ? '' : el.dataset.v; if (ui.sel && ui.size && H.box(ui.sel).type !== ui.size) ui.sel = 0; render(); },
    unsel: () => { ui.sel = 0; render(); },
    sel: el => { if (ui.sel === +el.dataset.n) { if (now() - picked > 600) A.unsel(); return; } picked = now(); ui.sel = +el.dataset.n; render(true); $('.bx.sel').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); say(el.getAttribute('aria-label')); },
    mybox: el => go('access', { box: +el.dataset.n }),
    rent: () => go('rent', { err: {} }),
    back: () => go('map'),
    fill: () => { ui.f = { ...ui.f, name: ui.lang ? 'Test Mieter' : 'Najemca Testowy', mail: 'test@example.com' }; delete ui.err.name; delete ui.err.mail; render(); },
    gate: () => result(H.openGate(S, ui.box, now())),
    open: el => { started = now(); result(H.open(S, +el.dataset.n, now())); },
    aopen: el => { started = now(); result(H.open(S, +el.dataset.n, now(), true)); },
    // „Zatrzymaj” wchodzi w miejsce „Otwórz”, więc drugie kliknięcie z dwukliku nie może zatrzymać rolety
    stop: el => { if (now() - started < 600) return; H.stop(S, +el.dataset.n); render(); },
    det: el => { ui.det = +el.dataset.n; ui.msg = ''; render(); $('.det').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); },
    ack: el => { S.alarms.find(a => a.id === +el.dataset.v).ack = true; render(); },
    block: el => { const n = +el.dataset.n; H.block(S, n, !S.leases[n].blocked, now()); render(); },
    fault: el => { const n = ui.det; if (S.fault[n] === el.dataset.v) delete S.fault[n]; else S.fault[n] = el.dataset.v; render(); },
    power: () => { H.setPower(S, !S.power, now()); ui.msg = ''; render(); },
  };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-a]');
    if (el && !el.disabled && !ui.busy) A[el.dataset.a](el);
    const lg = e.target.closest('[data-lang]');
    if (lg) { ui.lang = lg.dataset.lang === 'de' ? 1 : 0; render(); }
  });
  // sam link #main wywołałby popstate i przerzucił na plan
  $('.skip').onclick = e => { e.preventDefault(); $('#main').focus(); };
  $('#net').onclick = () => { H.setNet(S, !S.net, now()); ui.msg = ''; render(); };
  $('#reset').onclick = () => { jobs.forEach(clearTimeout); S = H.seed(now()); Object.assign(ui, { view: 'map', sel: 0, size: '', box: 0, det: 0, f: {}, err: {}, busy: 0, first: true }); go('map'); };
  document.addEventListener('input', e => {
    const k = e.target.dataset.f;
    if (!k) return;
    if (k === 'pay') ui.pay = e.target.value; else ui.f[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    if (ui.err[k]) { delete ui.err[k]; $('#e-' + k).remove(); e.target.removeAttribute('aria-invalid'); e.target.removeAttribute('aria-describedby'); }
  });
  document.addEventListener('submit', e => {
    e.preventDefault();
    if (ui.busy) return;
    const f = ui.f, err = {};
    if (!(f.name || '').trim()) err.name = 1;
    if (!/^\S+@\S+\.\S+$/.test((f.mail || '').trim())) err.mail = 1;
    if (!f.ok) err.ok = 1;
    ui.err = err;
    const bad = Object.keys(err)[0];
    if (bad) { render(); $('#i-' + bad).focus(); return; }
    const n = ui.sel;
    ui.busy = 1; render();
    jobs = [setTimeout(() => { ui.busy = 2; const g = $('.go'); if (g) g.textContent = t('b2'); }, 950), setTimeout(() => {
      ui.busy = 0;
      if (H.rent(S, n, f.name.trim(), now()) !== 'ok') { render(); return; }
      ui.f = {}; go('access', { box: n, sel: 0, done: n, det: n }, 'swap'); say(t('done_h', { n }));
    }, 1900)];
  });

  window.addEventListener('popstate', e => {
    release(); jobs.forEach(clearTimeout); ui.busy = 0;
    const v = V[e.state] ? e.state : 'map';
    go(v === 'rent' && (!ui.sel || S.leases[ui.sel]) ? 'map' : v, {}, 'pop');
  });

  /* przytrzymanie: puszczenie, utrata okna albo przerwany dotyk zatrzymują roletę */
  const release = () => { if (!holding) return; const n = holding; holding = 0; const d = H.door(S, n); if (d.dir < 0) H.stop(S, n); render(); };
  const press = el => { holding = +el.dataset.hold; el.classList.add('dn'); };
  document.addEventListener('pointerdown', e => { const el = e.target.closest('[data-hold]'); if (el && !el.disabled && e.button === 0) press(el); });
  ['pointerup', 'pointercancel'].forEach(x => document.addEventListener(x, release));
  document.addEventListener('keydown', e => { if (keyHeld && e.key === ' ' || e.repeat && e.key === 'Enter' && e.target.closest('[data-a]')) e.preventDefault(); const el = e.target.closest && e.target.closest('[data-hold]'); if (el && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (!holding && !e.repeat && !el.disabled) { keyHeld = true; press(el); } } });
  document.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') { keyHeld = false; release(); } });
  document.addEventListener('contextmenu', e => { if (e.target.closest('[data-hold]')) e.preventDefault(); });
  window.addEventListener('blur', release);
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
  window.addEventListener('resize', () => drawWay());

  let last = now();
  setInterval(() => {
    const ts = now(), dt = Math.min(ts - last, 200); last = ts;
    const alarms = S.alarms.length;
    if (holding && H.hold(S, holding, ts) !== 'ok') holding = 0;
    let changed = H.tick(S, dt, ts);
    const cnt = H.stats(S, ts).open; if (cnt !== openCnt) { openCnt = cnt; changed = true; }
    patch();
    if (changed) { render(); if (S.alarms.length > alarms) say(`${t('box')} ${S.alarms[0].box}: ${t('al_' + S.alarms[0].k)}`); }
  }, 33);

  load();
  history.replaceState('map', '');
  history.scrollRestoration = 'manual';
  render();
  document.fonts.ready.then(() => drawWay());
})();
