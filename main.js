// Panoptai — landing page
(function () {
  'use strict';

  // Sign-ups are emailed by the contact API (ProjectPromps/contact-api, Netlify → Resend).
  // If this URL changes, update connect-src in the CSP <meta> in index.html too.
  var ENDPOINT = 'https://panoptai-contact.netlify.app/api/contact';

  var q = function (s, root) { return (root || document).querySelector(s); };
  var all = function (s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); };

  // ---- Mobile menu -----------------------------------------------------------
  var menu = q('.menu');
  var nav = q('#nav');
  var MENU_ICON = menu.innerHTML;
  var CLOSE_ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg>';
  function setMenu(open) {
    nav.classList.toggle('show', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    menu.innerHTML = open ? CLOSE_ICON : MENU_ICON;
  }
  menu.addEventListener('click', function () { setMenu(!nav.classList.contains('show')); });
  all('header a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('show')) { setMenu(false); menu.focus(); }
  });

  // ---- Privacy dialog --------------------------------------------------------
  var dialog = q('dialog');
  q('footer button').addEventListener('click', function () { dialog.showModal(); });
  q('button', dialog).addEventListener('click', function () { dialog.close(); });
  dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });

  // ---- Threat scenarios ------------------------------------------------------
  var examples = [{"title":"Checkout skimming","path":"checkout","heading":"Payment details","text":"Orders still go through. A hidden script could also send a copy of the card details to someone else.","alert":"New script on checkout","detail":"A payment page loaded unfamiliar code and contacted a new domain. Review the script before taking more payments.","rows":["Card number","••••   ••••   ••••   6412","Pay €78.00"]},{"title":"Form hijacking","path":"contact","heading":"Request a quote","text":"A customer sees your usual contact form. Their name, phone number and project details could go straight to a stranger.","alert":"Form destination changed","detail":"The enquiry form now submits to an unapproved address. Check the change and restore the verified destination.","rows":["Your name","Alex Murphy","Send enquiry"]},{"title":"Hidden redirects","path":"account","heading":"Your account","text":"Your homepage looks fine on a laptop. On a phone, the sign-in button could take customers to a convincing copy of your website.","alert":"Unexpected mobile redirect","detail":"A mobile check reached an unfamiliar sign-in domain. Review the redirect and disable it if unauthorised.","rows":["Email address","alex@example.com","Sign in"]}];
  var buttons = all('.choices button');
  var setText = function (sel, value) { q(sel).textContent = value; };
  var setLabel = function (sel, value) {
    var el = q(sel);
    el.replaceChildren(q('svg', el), document.createTextNode(value));
  };
  buttons.forEach(function (button, index) {
    button.addEventListener('click', function () {
      var ex = examples[index];
      buttons.forEach(function (el, i) { el.setAttribute('aria-pressed', String(i === index)); });
      setLabel('.address span', 'shop.example/' + ex.path);
      setText('.screen b', ex.heading);
      ['small', 'div', 'strong'].forEach(function (tag, i) { setText('.screen ' + tag, ex.rows[i]); });
      setLabel('.warning div', ex.alert);
      setText('.warning p', ex.detail);
      setText('.caption', ex.text);
      // Replay the alert's entrance animation.
      var warning = q('.warning');
      warning.style.animation = 'none';
      void warning.offsetWidth;
      warning.style.animation = '';
    });
  });

  // ---- Early access sign-up --------------------------------------------------
  var CHECK_ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg>';
  var ERROR_TEXT = 'We couldn’t save your email. Check the address and try again.';

  all('.signup').forEach(function (box) {
    var form = q('form', box);
    var button = q('button[type="submit"]', form);
    var label = button.textContent.trim();
    var alertEl = null;

    function showError() {
      if (!alertEl) {
        alertEl = document.createElement('p');
        alertEl.setAttribute('role', 'alert');
        form.insertAdjacentElement('afterend', alertEl);
      }
      alertEl.textContent = ERROR_TEXT;
    }

    function showSuccess() {
      var done = document.createElement('div');
      done.className = 'success';
      done.setAttribute('role', 'status');
      done.innerHTML = CHECK_ICON + '<span><b>You’re on the list.</b> We’ll email you when early access opens.</span>';
      box.replaceChildren(done);
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (button.disabled) return;
      var data = new FormData(form);
      var options = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: String(data.get('email') || '').trim(),
          extra: String(data.get('extra') || ''),
          placement: box.dataset.placement,
        }),
      };
      if (window.AbortSignal && AbortSignal.timeout) options.signal = AbortSignal.timeout(15000);

      if (alertEl) alertEl.textContent = '';
      button.disabled = true;
      button.textContent = 'Joining…';

      fetch(ENDPOINT, options)
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (reply) {
            if (!res.ok || reply.ok !== true) throw new Error('rejected');
          });
        })
        .then(showSuccess)
        .catch(function () {
          button.disabled = false;
          button.textContent = label;
          showError();
        });
    });
  });

  // ---- Sentinel eye ----------------------------------------------------------
  // Drawn once at high resolution. The orbit is animated separately in CSS.
  function paint(c) {
    const g = c.getContext('2d');
    c.width = 1800;
    c.height = 1520;
    g.setTransform(2, 0, 0, 2, 900, 760);
    let seed = 1805;
    const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
    const tau = Math.PI * 2;
    const dot = (x, y, d, a, hot = 0) => {
      if (a < .018)
        return;
      g.fillStyle = hot ? '#ff8b48' : '#ff3510';
      g.globalAlpha = Math.min(1, a);
      g.fillRect(x - d / 2, y - d / 2, d, d);
    };
    const arc = (r, a, b, w, alpha, col = '#ff4423') => {
      g.lineWidth = w;
      g.strokeStyle = col;
      g.globalAlpha = alpha;
      g.beginPath();
      g.arc(0, 0, r, a, b);
      g.stroke();
    };
    const halo = (r, stops) => {
      const grad = g.createRadialGradient(0, 0, 0, 0, 0, r);
      for (const [d, color] of stops)
        grad.addColorStop(d, color);
      g.globalAlpha = 1;
      g.fillStyle = grad;
      g.fillRect(-r, -r, r * 2, r * 2);
    };
    halo(375, [[0, '#ff220034'], [.47, '#fe2a001d'], [1, '#ff220000']]);
    g.globalCompositeOperation = 'lighter';
    // A field of glowing points follows the curvature of both lids.
    for (let i = 0; i < 35000; i++) {
      const x = (rand() - .5) * 885, y = (rand() - .5) * 762;
      const fall = Math.max(0, 1 - Math.hypot(x * .84, y) / 400);
      dot(x, y, .4 + rand() ** 3 * 1.6, fall * rand() ** 2 * .78);
    }
    for (const s of [-1, 1]) {
      for (let j = 0; j < 135; j++) {
        const t = j / 134;
        const intensity = (.28 + rand() * .72) * (.32 + .68 * (.5 + .5 * Math.cos(t * 28)) ** 2);
        const step = 2.1 + 3.1 * t;
        for (let x = -450 + rand() * 2; x < 450; x += step) {
          const f = x / 297;
          const shape = 152 * Math.cos(f * 1.465);
          const bend = shape + (1 - Math.cos(f * 1.57)) * 12;
          const y = s * (bend + Math.pow(t, 1.35) * (195 + 74 * Math.sin(f * 3 + t * 4 + s) + 56 * Math.sin(f * 5 - s + t * 3)) + 24 * Math.sin(t * 7 + f * 3) * t);
          const edge = Math.min(1, (450 - Math.abs(x)) / 148);
          const d = (.5 + rand() * .83) * (1 + Math.pow(rand(), 8));
          const alpha = intensity * edge * (1 - t ** .7) * (.36 + .85 * rand());
          dot(x + (rand() - .5) * t * 5, y + (rand() - .5) * t * 6, d, alpha);
        }
      }
      for (let i = 0; i < 28000; i++) {
        const x = (rand() - .5) * 876, f = x / 297;
        const line = 152 * Math.cos(f * 1.465) + (1 - Math.cos(f * 1.57)) * 12;
        const spread = rand() ** 3;
        const y = s * (line + (rand() - .45) * spread * (70 + Math.abs(x) * .28));
        const a = rand() ** 2 * Math.min(1, (440 - Math.abs(x)) / 150) * (1 - spread * .76);
        dot(x, y, .4 + rand() ** 3 * 1.45, a, rand() > .88 ? 1 : 0);
      }
      for (let j = 0; j < 21; j++) {
        g.beginPath();
        for (let x = -440; x < 440; x += 2) {
          const f = x / 297;
          const y = s * (152 * Math.cos(f * 1.465) + (1 - Math.cos(f * 1.57)) * 12 + j * (2.6 + Math.sin(f * 4 + j * .27 + s) * 2.1));
          g.lineTo(x, y);
        }
        g.strokeStyle = '#ff3e10';
        g.lineWidth = .65;
        g.globalAlpha = .27 * (1 - j / 21);
        g.stroke();
      }
    }
    // Fine filaments at the outer edges of the iris.
    for (let k = 0; k < 7300; k++) {
      const a = rand() * tau, r = 137 + rand() ** 2 * 120;
      const x = r * Math.cos(a), y = r * Math.sin(a);
      dot(x, y, .4 + rand() ** 3 * 1.65, rand() * (1 - (r - 137) / 120) ** 2 * .67);
    }
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.fillStyle = '#0a0606';
    g.beginPath();
    g.arc(0, 0, 141, 0, tau);
    g.fill();
    g.globalCompositeOperation = 'lighter';
    halo(180, [[0, '#0000'], [.285, '#26000022'], [.327, '#ff4500c0'], [.45, '#ff200034'], [.7, '#ff21001a'], [.777, '#ff24004d'], [1, '#ff240000']]);
    for (let i = 0; i < 2900; i++) {
      const a = rand() * tau;
      const bright = .4 + .2 * Math.sin(a * 18) + .15 * Math.sin(a * 103) + .25 * Math.sin(a * 45);
      const from = 54 + rand() ** 2 * 68, to = Math.min(143, from + rand() * (103 + bright * 30));
      const b = rand() ** 2 * (.35 + bright * .68);
      g.beginPath();
      for (let r = from; r < to; r += 2) {
        const n = a + .014 * Math.sin(a * 18 + r / 23) + .005 * Math.sin(a * 37 + r / 5) + .004 * rand();
        const x = r * Math.cos(n), y = r * Math.sin(n);
        g.lineTo(x, y);
        if (rand() > .72)
          dot(x, y, .35 + rand() ** 3 * 1.4, b * rand() * 1.7, rand() > .83 ? 1 : 0);
      }
      g.lineWidth = .22 + rand() * .52;
      g.globalAlpha = Math.min(.68, b * .66);
      g.strokeStyle = i % 8 ? '#ff3817' : '#ffa456';
      g.stroke();
    }
    for (let i = 0; i < 2400; i++) {
      const a = rand() * tau, r = 55 + rand() ** 2 * 27;
      dot(r * Math.cos(a), r * Math.sin(a), .6 + rand() * 1.55, rand() ** 2 * .85, 1);
    }
    for (let i = 0; i < 180; i++) {
      const a = rand() * tau;
      arc(57 + rand() * 88, a, a + rand() * .7, .3 + rand() * .64, rand() ** 2 * .48);
    }
    for (const r of [55, 57, 61, 72, 109, 128, 136, 140, 143, 153, 167, 196, 245, 307]) {
      arc(r, 0, tau, r === 140 ? 1.4 : .65, r < 150 ? .63 : .22);
    }
    for (let i = 0; i < 420; i++) {
      const a = i / 420 * tau;
      arc(149, a, a + .0026, i % 5 ? 3 : 8, i % 5 ? .44 : .97);
      arc(196, a, a + .002, i % 10 ? 1.5 : 7, i % 10 ? .3 : .65);
    }
    for (let i = 0; i < 40; i++) {
      const a = rand() * tau;
      arc(144 + Math.floor(rand() * 5) * 5, a, a + rand() * .44, rand() * 1.8, .66);
    }
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.fillStyle = '#070606';
    g.beginPath();
    g.arc(0, 0, 54, 0, tau);
    g.fill();
    halo(55, [[0, '#0000'], [.65, '#0000'], [1, '#ff390027']]);
    arc(54, 0, tau, 1.35, .96, '#ff6c30');
  }

  // Let the text paint first; the eye takes a moment to draw.
  var canvas = q('.visual canvas');
  if (canvas && canvas.getContext) requestAnimationFrame(function () { setTimeout(function () { paint(canvas); }, 0); });
})();
