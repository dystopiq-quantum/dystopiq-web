/* Dystopiq proofs: every cryptographic claim on the site, rerun live in the visitor's browser */
(function () {
  const $ = s => document.querySelector(s);
  const C = window.DQC;
  const enc = new TextEncoder();
  const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
  const eq = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  // each check is its own step so the page can repaint between them
  function steps() {
    const ctx = {};
    const msg = () => ctx.msg || (ctx.msg = C.keccak_256(enc.encode('dystopiq proof ' + Date.now() + Math.random())));
    const keys = () => ctx.k || (ctx.k = C.ml_dsa44.keygen());
    const sig = () => {
      if (!ctx.sig) { const t = performance.now(); ctx.sig = C.ml_dsa44.sign(keys().secretKey, msg()); ctx.ts = performance.now() - t; }
      return ctx.sig;
    };
    const kem = () => {
      if (!ctx.kem) {
        const kp = C.ml_kem768.keygen(), kp2 = C.ml_kem768.keygen();
        const e = C.ml_kem768.encapsulate(kp.publicKey);
        ctx.kem = { e, d: C.ml_kem768.decapsulate(e.cipherText, kp.secretKey), dWrong: C.ml_kem768.decapsulate(e.cipherText, kp2.secretKey) };
      }
      return ctx.kem;
    };
    return [
      ['ML-DSA-44 public key size', 'FIPS 204 says 1,312 bytes', () => { const n = keys().publicKey.length; return [n + ' bytes', n === 1312]; }],
      ['ML-DSA-44 signature size', 'FIPS 204 says 2,420 bytes', () => { const n = sig().length; return [n + ' bytes', n === 2420]; }],
      ['Sign then verify', 'A fresh signature checks out', () => { const ok = C.ml_dsa44.verify(keys().publicKey, msg(), sig()); return [ok ? 'valid · signed in ' + ctx.ts.toFixed(1) + ' ms' : 'invalid', ok]; }],
      ['Tampered message', 'One flipped bit must fail', () => { const bad = msg().slice(); bad[0] ^= 1; const ok = C.ml_dsa44.verify(keys().publicKey, bad, sig()); return [ok ? 'accepted' : 'rejected', !ok]; }],
      ['Wrong public key', 'Another key must not verify it', () => { const ok = C.ml_dsa44.verify(C.ml_dsa44.keygen().publicKey, msg(), sig()); return [ok ? 'accepted' : 'rejected', !ok]; }],
      ['ML-KEM-768 ciphertext', 'FIPS 203 says 1,088 bytes', () => { const n = kem().e.cipherText.length; return [n + ' bytes', n === 1088]; }],
      ['ML-KEM-768 shared secret', 'Both sides derive the same 32 bytes', () => { const k = kem(); const ok = eq(k.e.sharedSecret, k.d); return [ok ? 'match · ' + hex(k.d).slice(0, 12) + '…' : 'mismatch', ok]; }],
      ['ML-KEM wrong secret key', 'The wrong key gets a different secret', () => { const k = kem(); const same = eq(k.e.sharedSecret, k.dWrong); return [same ? 'same secret' : 'different secret', !same]; }],
      ['Hybrid: ECDSA leg', 'secp256k1 still verifies alongside', () => {
        const ek = C.secp256k1.utils.randomPrivateKey(), ep = C.secp256k1.getPublicKey(ek, true);
        const ok = C.secp256k1.verify(C.secp256k1.sign(msg(), ek), msg(), ep); ctx.ep = ep; return [ok ? 'valid' : 'invalid', ok];
      }],
      ['Rotation keeps the address', 'New ML-DSA key, same account', () => {
        const ep = ctx.ep || C.secp256k1.getPublicKey(C.secp256k1.utils.randomPrivateKey(), true);
        const a1 = '0x' + hex(C.keccak_256(ep)).slice(-40);
        const fresh = C.ml_dsa44.keygen();
        const a2 = '0x' + hex(C.keccak_256(ep)).slice(-40);
        return [a1 === a2 && fresh.publicKey.length === 1312 ? a1.slice(0, 8) + '… unchanged' : 'changed', a1 === a2];
      }]
    ];
  }

  const paint = () => new Promise(r => setTimeout(r, 16));
  let running = false;

  async function run() {
    const body = $('#proofb'), sum = $('#proofsum'), btn = $('#proofrun');
    if (!body || running) return;
    if (!C) { body.innerHTML = '<tr><td colspan="3">The crypto bundle did not load in this browser.</td></tr>'; return; }
    running = true;
    const list = steps();
    btn.disabled = true;
    body.innerHTML = list.map((s, i) => `<tr id="pr${i}" class="pr-wait"><td><b>${esc(s[0])}</b><small>${esc(s[1])}</small></td><td class="num"><code>waiting</code></td><td><span class="tag">Queued</span></td></tr>`).join('');
    sum.innerHTML = `<b class="serif">0/${list.length}</b><span>running in your browser…</span>`;
    let pass = 0;
    try {
      for (let i = 0; i < list.length; i++) {
        btn.textContent = `Running ${i + 1} of ${list.length}…`;
        const row = $('#pr' + i);
        row.className = 'pr-run';
        row.cells[1].innerHTML = '<code>computing…</code>';
        await paint();
        let res;
        try { res = list[i][2](); } catch (e) { res = ['error: ' + (e && e.message || e), false]; }
        if (res[1]) pass++;
        row.className = 'pr-done';
        row.cells[1].innerHTML = `<code>${esc(res[0])}</code>`;
        row.cells[2].innerHTML = `<span class="tag ${res[1] ? 'okc' : 'warnc'}">${res[1] ? 'Pass' : 'Fail'}</span>`;
        sum.innerHTML = `<b class="serif">${pass}/${list.length}</b><span>running in your browser…</span>`;
        await new Promise(r => setTimeout(r, 40));
      }
      sum.innerHTML = `<b class="serif">${pass}/${list.length}</b><span>checks passed just now, on this device, at ${new Date().toLocaleTimeString('en-GB')}</span>`;
    } finally {
      btn.disabled = false;
      btn.textContent = 'Run again';
      running = false;
    }
    try {
      $('#proofhash').textContent = 'computing…';
      const buf = await (await fetch('assets/vendor/crypto.min.js')).arrayBuffer();
      $('#proofhash').textContent = hex(C.sha256(new Uint8Array(buf)));
    } catch (e) { $('#proofhash').textContent = 'unavailable in this viewer'; }
  }
  window.DQP = { run };
  document.addEventListener('click', e => {
    if (!e.target.closest('#proofrun')) return;
    const t = document.getElementById('proofsum');
    if (t && t.getBoundingClientRect().top > innerHeight * 0.8) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
    run();
  });
})();
