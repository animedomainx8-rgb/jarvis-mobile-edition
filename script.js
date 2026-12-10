// ===== A-TO-Z TOOLS (TIME, TIMER, APPS, SCROLL) =====
async function handleTools(text) {
  const raw = (text || '').trim();
  const t = raw.toLowerCase();

  // 1. క్లియర్ గా టైమ్ చెప్పడం (Time)
  if (
    /\btime\b/.test(t) ||
    t.includes('టైమ్') ||
    t.includes('సమయం') ||
    t.includes('ఎంత అయింది') ||
    t.includes('ఎంతైంది')
  ) {
    const now = new Date();
    const formatted = now.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
    return `ఇప్పుడు సమయం ${formatted}, బాస్. The time is ${formatted}.`;
  }

  // 2. టైమ్ / టైమర్ పెట్టడం (Timer / Set Time)
  const timerMatch = t.match(
    /(\d+)\s*(seconds?|secs?|sec|minutes?|mins?|min|hours?|hrs?|hr|సెకన్లు|సెకండ్లు|నిమిషాలు|నిమిషం|గంటలు|గంట)/i
  );
  if (
    timerMatch &&
    (t.includes('timer') ||
      t.includes('టైమర్') ||
      t.includes('టైమ్ పెట్టు') ||
      t.includes('సమయం పెట్టు') ||
      t.includes('set time') ||
      t.includes('alarm') ||
      t.includes('అలారం'))
  ) {
    const amount = parseInt(timerMatch[1], 10);
    const unit = timerMatch[2].toLowerCase();
    let multiplier = 1000;
    let unitLabel = 'సెకన్లు';

    if (/^(hours?|hrs?|hr|గంటలు|గంట)/.test(unit)) {
      multiplier = 3600000;
      unitLabel = 'గంటలు';
    } else if (/^(minutes?|mins?|min|నిమిషాలు|నిమిషం)/.test(unit)) {
      multiplier = 60000;
      unitLabel = 'నిమిషాలు';
    }

    const durationMs = amount * multiplier;
    setTimeout(() => {
      const doneMsg = `టైమ్ పూర్తయింది బాస్! ${amount} ${unitLabel} అయ్యాయి.`;
      add('J.A.R.V.I.S: ' + doneMsg, 'ai');
      speak(doneMsg);
    }, durationMs);

    return `${amount} ${unitLabel} కి టైమర్ పెట్టాను, బాస్. Timer set for ${amount} ${amount === 1 ? 'unit' : 'units'}.`;
  }

  // 3. Reels Scroll కమాండ్
  if (t.includes('reels scroll') || t.includes('scroll reels') || t.includes('రీల్స్ స్క్రోల్')) {
    if (chat) chat.scrollBy({ top: 320, behavior: 'smooth' });
    window.scrollBy({ top: 320, behavior: 'smooth' });
    return 'పేజీని కిందకి స్క్రోల్ చేశాను, బాస్. (గమనిక: బయట ఓపెన్ అయిన YouTube/Instagram యాప్‌ను వెబ్ బ్రౌజర్ నుండి నేరుగా స్వైప్ చేయలేదు.)';
  }

  // 4. YouTube & Instagram & ఇతర యాప్‌లు ఓపెన్ చేయడం
  const appMap = {
    youtube: 'https://www.youtube.com/',
    యూట్యూబ్: 'https://www.youtube.com/',
    instagram: 'https://www.instagram.com/',
    ఇన్‌స్టాగ్రామ్: 'https://www.instagram.com/',
    ఇన్స్టాగ్రామ్: 'https://www.instagram.com/',
    whatsapp: 'https://web.whatsapp.com/',
    వాట్సాప్: 'https://web.whatsapp.com/',
    google: 'https://www.google.com/',
    గూగుల్: 'https://www.google.com/',
    chrome: 'https://www.google.com/',
    maps: 'https://www.google.com/maps',
    మ్యాప్స్: 'https://www.google.com/maps',
    spotify: 'https://open.spotify.com/',
    netflix: 'https://www.netflix.com/',
    x: 'https://x.com/',
    twitter: 'https://x.com/'
  };

  const wantsOpen =
    t.includes('open') ||
    t.includes('ఓపెన్') ||
    t.includes('తెరువు') ||
    t.includes('launch') ||
    t.includes('play') ||
    t.includes('ప్లే');

  for (const [key, url] of Object.entries(appMap)) {
    if (t.includes(key) && (wantsOpen || t === key)) {
      if (key === 'youtube' || key === 'యూట్యూబ్') {
        const queryPart = raw
          .replace(/(open|ఓపెన్|తెరువు|launch|play|ప్లే|youtube|యూట్యూబ్|చేయ్|చేయి)/gi, '')
          .trim();
        if (queryPart) {
          window.open(
            'https://www.youtube.com/results?search_query=' + encodeURIComponent(queryPart),
            '_blank',
            'noopener'
          );
          return `YouTube లో "${queryPart}" సెర్చ్ ఓపెన్ చేశాను, బాస్.`;
        }
      }
      window.open(url, '_blank', 'noopener');
      return `${key.toUpperCase()} ఓపెన్ చేశాను, బాస్.`;
    }
  }

  if (wantsOpen) {
    const appName = raw
      .replace(/(open|ఓపెన్|తెరువు|launch|app|యాప్|చేయ్|చేయి|ప్లీజ్)/gi, '')
      .trim();
    if (appName) {
      window.open('https://www.google.com/search?q=' + encodeURIComponent(appName), '_blank', 'noopener');
      return `"${appName}" కోసం వెబ్/యాప్ లింక్ ఓపెన్ చేశాను, బాస్.`;
    }
  }

  // 5. Scroll Up / Down
  if (t.includes('scroll down') || t.includes('కిందకి వెళ్ళు') || t.includes('కిందకి స్క్రోల్')) {
    if (chat) chat.scrollTop = chat.scrollHeight;
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    return 'కిందకి స్క్రోల్ చేశాను, బాస్.';
  }

  if (t.includes('scroll up') || t.includes('పైకి వెళ్ళు') || t.includes('పైకి స్క్రోల్')) {
    if (chat) chat.scrollTop = 0;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return 'పైకి స్క్రోల్ చేశాను, బాస్.';
  }

  return null;
}
