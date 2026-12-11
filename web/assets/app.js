/* Dystopiq Vault: real ML-DSA / ML-KEM / ECDSA in the browser + Elysium Mainnet (99901) */
(function () {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const DQ = window.DQ = window.DQ || {};
const C = window.DQC;
const enc = new TextEncoder();
const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
const short = (h, a = 6, b = 4) => h.length > a + b + 3 ? h.slice(0, a) + '…' + h.slice(-b) : h;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n, d = 2) => Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const now = () => performance.now();
const toast = m => DQ.toast && DQ.toast(m);
const blip = h => DQ.blip && DQ.blip(h);
const GAS = { base: 21000, ecdsa: 3000, mldsa: 4781594, byte: 16 };

const ELYSIUM = {
  chainId: 99901,
  chainIdHex: '0x1863d',
  name: 'Elysium Mainnet',
  rpc: 'https://rpc.elysium.kinetiq.xyz',
  explorer: 'https://elysium.kinetiq.xyz/explorer',
  contracts: [
    ['MLDSA44Verifier', '0x56816685faC5dDe60d9b9420b3D56431fF44A881'],
    ['SchemeRegistry', '0x39F567fe8ffF3296a568516404f01DF9bcb2A024'],
    ['DystopiqAccountFactory', '0x0F16F4E7e666eD27d8f13aD61568faa3F4f1Bc5b'],
    ['DystopiqAccount (impl)', '0xFFc6bAAc3b15086a8dBFF9BceF59ebeEd2F256e7'],
    ['DystopiqToken (DYSQ)', '0x6050DFE5ff5e10c9874c45FB7b1cce027104E1Bb'],
    ['TimelockController', '0xD7be7a2B2b8bB616bbbB6c8B254833Cd73c9599F'],
    ['DystopiqGovernor', '0x610D26333B91F59Df5cAbE8648F222A85ab80032']
  ]
};
let rpcSeq = 1;
async function elysiumRpc(method, params = []) {
  const res = await fetch(ELYSIUM.rpc, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: rpcSeq++, method, params })
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message || 'RPC error');
  return data.result;
}
function weiToHype(hexWei) {
  const w = BigInt(hexWei || '0x0');
  const whole = w / 1000000000000000000n;
  const frac = Number((w % 1000000000000000000n) / 100000000000000n) / 10000;
  return Number(whole) + frac;
}
let connectedWallet = null;
async function refreshChainStatus() {
  const meta = $('#liveMeta');
  if (!meta) return;
  try {
    const [blkHex, gpHex] = await Promise.all([elysiumRpc('eth_blockNumber'), elysiumRpc('eth_gasPrice')]);
    const blk = parseInt(blkHex, 16);
    const gwei = (parseInt(gpHex, 16) / 1e9).toFixed(2);
    meta.textContent = `Chain 99901 · block #${blk.toLocaleString()} · ${gwei} gwei`;
    if ($('#gp') && !$('#gp').dataset.touched) $('#gp').value = gwei;
  } catch (e) {
    meta.textContent = 'Chain 99901 · RPC unreachable';
  }
}
if ($('#gp')) $('#gp').addEventListener('input', () => { $('#gp').dataset.touched = '1'; });
if ($('#wconn')) {
  $('#wconn').addEventListener('click', async () => {
    const btn = $('#wconn');
    if (!window.ethereum) { toast('No browser wallet detected (install MetaMask or Rabby)'); return; }
    try {
      btn.disabled = true;
      btn.textContent = 'Connecting…';
      const accs = await window.ethereum.request({ method: 'eth_requestAccounts' });
      try {
        await window.ethereum.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: ELYSIUM.chainIdHex }] });
      } catch (swErr) {
        if (swErr && swErr.code === 4902) {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId: ELYSIUM.chainIdHex,
              chainName: ELYSIUM.name,
              nativeCurrency: { name: 'HYPE', symbol: 'HYPE', decimals: 18 },
              rpcUrls: [ELYSIUM.rpc],
              blockExplorerUrls: [ELYSIUM.explorer]
            }]
          });
        }
      }
      connectedWallet = accs[0];
      const balHex = await elysiumRpc('eth_getBalance', [connectedWallet, 'latest']);
      const hype = weiToHype(balHex);
      btn.textContent = `${short(connectedWallet)} · ${fmt(hype, 3)} HYPE`;
      toast(`Connected to Elysium Mainnet (${short(connectedWallet)})`);
      blip(1050);
    } catch (e) {
      btn.textContent = 'Connect wallet';
      toast(e && e.message ? e.message : 'Wallet connection cancelled');
    } finally {
      btn.disabled = false;
    }
  });
}
refreshChainStatus();
setInterval(refreshChainStatus, 15000);

/* panes */
const ROLES = {
  holder: { n: 'Holder', panes: ['vault', 'send', 'scan', 'kem'] },
  trader: { n: 'Trader', panes: ['sessions', 'vault', 'send', 'bench'] },
  builder: { n: 'Builder', panes: ['dev', 'registry', 'bench', 'kem'] },
  team: { n: 'Team', panes: ['gov', 'registry', 'vault'] },
  explorer: { n: 'Explorer', panes: ['scan', 'bench', 'vault'] }
};
let role = null;
try { role = localStorage.getItem('dq-role'); } catch (e) {}
if (!ROLES[role]) role = null;
function applyRole() {
  const on = role ? ROLES[role].panes : [];
  $$('.side button[data-pane]').forEach(b => { b.hidden = !on.includes(b.dataset.pane); });
  // keep the dock in the role's own order
  const sideEl = $('.side'), foot = sideEl.querySelector('.foot');
  on.forEach(p => { const b = sideEl.querySelector(`button[data-pane="${p}"]`); if (b) sideEl.insertBefore(b, foot); });
  $('#whoLb').textContent = role ? ROLES[role].n : 'Role';
  $('#gate').hidden = !!role; $('.app').hidden = !role;
}
function setRole(r) {
  role = ROLES[r] ? r : null;
  try { role ? localStorage.setItem('dq-role', role) : localStorage.removeItem('dq-role'); } catch (e) {}
  applyRole();
}
DQ.pane = name => {
  if (role && !ROLES[role].panes.includes(name)) name = ROLES[role].panes[0];
  if (!$('#p-' + name)) name = 'vault';
  $$('.pane').forEach(p => p.classList.toggle('on', p.id === 'p-' + name));
  $$('.side button[data-pane]').forEach(b => b.classList.toggle('on', b.dataset.pane === name));
  moveInd();
};
/* entering the app: #app shows the role gate, #app-as-builder enters as a role, #app-scan opens a pane */
DQ.appEnter = sub => {
  if (sub && sub.startsWith('as-')) { setRole(sub.slice(3)); if (role) { DQ.pane(ROLES[role].panes[0]); try { history.replaceState(null, '', '#app-' + ROLES[role].panes[0]); } catch (e) {} } return; }
  if (sub && $('#p-' + sub)) {
    if (!role || !ROLES[role].panes.includes(sub)) setRole(Object.keys(ROLES).find(k => ROLES[k].panes.includes(sub)));
    DQ.pane(sub); return;
  }
  applyRole(); if (role) DQ.pane(ROLES[role].panes[0]);
};
$('#gate').addEventListener('click', e => {
  const b = e.target.closest('.role'); if (!b) return;
  setRole(b.dataset.role); DQ.pane(ROLES[role].panes[0]); blip(700);
  try { history.pushState(null, '', '#app-' + ROLES[role].panes[0]); } catch (er) {}
  window.scrollTo(0, 0);
});
$('#whoBtn').addEventListener('click', () => { setRole(null); try { history.pushState(null, '', '#app'); } catch (e) {} window.scrollTo(0, 0); });
/* glide the glass pill to the active tab, iOS style */
const side = $('.side'), ind = side && side.querySelector('.ind');
function moveInd() {
  if (!ind) return;
  const b = side.querySelector('button.on:not([hidden])'); if (!b || !b.offsetWidth) return;
  ind.style.width = b.offsetWidth + 'px'; ind.style.height = b.offsetHeight + 'px';
  side.style.setProperty('--ix', b.offsetLeft + 'px'); side.style.setProperty('--iy', b.offsetTop + 'px');
  if (!side.classList.contains('ready')) requestAnimationFrame(() => side.classList.add('ready'));
}
if (side && window.ResizeObserver) { const sideRO = new ResizeObserver(() => { side.classList.remove('ready'); ind.style.transition = 'none'; moveInd(); void ind.offsetWidth; ind.style.transition = ''; }); sideRO.observe(side); }
$$('.side button[data-pane]').forEach(b => b.addEventListener('click', () => {
  DQ.pane(b.dataset.pane); blip(760);
  try { history.pushState(null, '', '#app-' + b.dataset.pane); } catch (e) {}
}));

if (!C) {
  $('#onb').innerHTML = '<div class="empty">The crypto library did not load, so the Vault cannot run in this browser.</div>';
  return;
}

/* state lives in memory only */
const st = { acct: null, ver: 1, bal: 0, log: [], sessions: [], ecdsaOnly: 0, nonce: 0 };

function keygen() {
  const ecSk = C.secp256k1.utils.randomPrivateKey();
  return { ecSk, ecPk: C.secp256k1.getPublicKey(ecSk, true), pq: C.ml_dsa44.keygen() };
}
function deriveAddr(ecPk) { return '0x' + hex(C.keccak_256(ecPk)).slice(-40); }
const fp = b => hex(C.sha256(b)).slice(0, 16).replace(/(.{4})/g, '$1 ').trim();

const ICON = {
  create: '<path d="M12 5v14M5 12h14"/>', send: '<path d="M4 12h15M13 6l6 6-6 6"/>', rotate: '<path d="M20 12a8 8 0 1 1-3-6.2M20 4v5h-5"/>',
  faucet: '<path d="M12 3c3 4 6 7 6 10a6 6 0 0 1-12 0c0-3 3-6 6-10z"/>', session: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>', revoke: '<path d="M6 6l12 12M18 6L6 18"/>', warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5"/>'
};
function addLog(type, title, sub) {
  st.log.unshift({ type, title, sub, at: new Date() });
  renderLog();
}
function renderLog() {
  const l = $('#log');
  if (!st.log.length) { l.innerHTML = '<div class="empty">No activity yet. Fund the account, then send or open a session.</div>'; return; }
  l.innerHTML = st.log.slice(0, 12).map(e => `<div class="log-r"><span class="ic"><svg viewBox="0 0 24 24">${ICON[e.type] || ICON.create}</svg></span><div>${esc(e.title)}<small>${esc(e.sub)}</small></div><span class="mute" style="font-size:12px;white-space:nowrap">${e.at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span></div>`).join('');
}
function score() {
  if (!st.acct) return 0;
  return Math.max(40, 85 + (st.ver > 1 ? 7 : 0) + (st.ecdsaOnly ? -15 * Math.min(st.ecdsaOnly, 3) : 8));
}
function renderVault() {
  if (!st.acct) return;
  $('#onb').hidden = true; $('#vault').hidden = false;
  $('#bal').textContent = fmt(st.bal);
  $('#addrtxt').textContent = st.acct.addr;
  $('#k1').textContent = `${st.acct.k.ecPk.length} B public key · ${fp(st.acct.k.ecPk)}`;
  $('#k2').textContent = `${st.acct.k.pq.publicKey.length.toLocaleString()} B public key · ${fp(st.acct.k.pq.publicKey)}`;
  $('#kver').textContent = st.ver;
  const s = score(); $('#score').textContent = s;
  $('#ringc').style.strokeDashoffset = String(264 - 264 * s / 100);
  $('#ringc').setAttribute('stroke', s >= 80 ? '#9fe2c4' : '#ff6a3d');
  $('#scoretxt').textContent = st.ecdsaOnly ? 'Weakened by ECDSA-only spends' : st.ver > 1 ? 'Hybrid, rotated, no exposed spends' : 'Hybrid, no exposed spends. Rotate for +7';
  $('#nsess').textContent = st.sessions.filter(x => !x.revoked && x.exp > Date.now()).length;
  $('#netpill').textContent = 'Elysium · ' + short(st.acct.addr);
}

$('#create').addEventListener('click', () => {
  const b = $('#create'); b.disabled = true; b.textContent = 'Generating keys…';
  setTimeout(() => {
    const t0 = now(); const k = keygen(); const ms = now() - t0;
    st.acct = { k, addr: deriveAddr(k.ecPk) };
    addLog('create', 'Account created', `ECDSA + ML-DSA-44 generated in ${ms.toFixed(0)} ms`);
    renderVault(); blip(1100); toast('Quantum-safe account created');
  }, 60);
});
$('#faucet').addEventListener('click', () => { st.bal += 100; addLog('faucet', 'Deposited 100 HYPE', 'Bridged from HyperCore · preview'); renderVault(); blip(880); });
document.addEventListener('click', e => { const c = e.target.closest('[data-copy="addr"]'); if (c && st.acct) DQ.copy(st.acct.addr, 'Address copied'); });
$('#rotate').addEventListener('click', () => {
  if (!st.acct) return;
  const old = st.acct.k.pq, nk = C.ml_dsa44.keygen();
  const msg = C.keccak_256(enc.encode(JSON.stringify({ op: 'rotate', account: st.acct.addr, algId: '0x0101', newKey: fp(nk.publicKey), v: st.ver + 1 })));
  const sig = C.ml_dsa44.sign(old.secretKey, msg), ok = C.ml_dsa44.verify(old.publicKey, msg, sig);
  if (!ok) { toast('Rotation signature failed'); return; }
  st.acct.k.pq = nk; st.ver++;
  addLog('rotate', `Rotated to ML-DSA key v${st.ver}`, `Authorised by v${st.ver - 1} · ${sig.length.toLocaleString()} B signature · same address`);
  renderVault(); blip(1320); toast('Post-quantum key rotated, address unchanged');
});

/* ---------- send ---------- */
$('#sendf').addEventListener('submit', e => {
  e.preventDefault();
  const m = $('#sendmsg');
  if (!st.acct) { m.textContent = 'Create an account in Vault first.'; return; }
  const to = $('#to').value.trim(), amt = parseFloat($('#amt').value), gp = parseFloat($('#gp').value) || 0;
  const mode = ($('input[name="mode"]:checked') || {}).value || 'hybrid';
  if (!/^0x[0-9a-fA-F]{40}$/.test(to)) { m.textContent = 'Enter a recipient as 0x followed by 40 hex characters.'; return; }
  if (!(amt > 0)) { m.textContent = 'Enter an amount above zero.'; return; }
  if (amt > st.bal) { m.textContent = `Not enough balance: ${fmt(st.bal)} HYPE available. Use Deposit in Vault.`; return; }
  m.textContent = '';
  const tx = { chainId: 'elysium', from: st.acct.addr, to, value: amt, nonce: st.nonce, algIds: mode === 'hybrid' ? ['0x0001', '0x0101'] : mode === 'pq' ? ['0x0101'] : ['0x0001'] };
  const digest = C.keccak_256(enc.encode(JSON.stringify(tx)));
  const r = { ecdsa: null, pq: null, tE: 0, tP: 0, vE: true, vP: true };
  if (mode !== 'pq') { const t = now(); r.ecdsa = C.secp256k1.sign(digest, st.acct.k.ecSk).toCompactRawBytes(); r.tE = now() - t; r.vE = C.secp256k1.verify(r.ecdsa, digest, st.acct.k.ecPk); }
  if (mode !== 'ecdsa') { const t = now(); r.pq = C.ml_dsa44.sign(st.acct.k.pq.secretKey, digest); r.tP = now() - t; r.vP = C.ml_dsa44.verify(st.acct.k.pq.publicKey, digest, r.pq); }
  const bytes = (r.ecdsa ? 65 : 0) + (r.pq ? r.pq.length : 0);
  const gas = GAS.base + (r.ecdsa ? GAS.ecdsa : 0) + (r.pq ? GAS.mldsa : 0) + bytes * GAS.byte;
  const fee = gas * gp * 1e-9;
  const ok = r.vE && r.vP;
  if (ok) { st.bal -= amt + fee; st.nonce++; if (mode === 'ecdsa') st.ecdsaOnly++; }
  const txh = '0x' + hex(C.keccak_256(new Uint8Array([...digest, ...(r.ecdsa || []), ...(r.pq || []).slice(0, 64)])));
  $('#rcpt').className = '';
  $('#rcpt').innerHTML = `<dl class="kv">
    <dt>Status</dt><dd class="${ok ? 'okc' : 'sig'}">${ok ? 'Verified · ready to broadcast' : 'Rejected'}</dd>
    <dt>Tx hash</dt><dd><code>${short(txh, 10, 8)}</code></dd>
    <dt>Amount</dt><dd>${fmt(amt)} HYPE → <code>${esc(short(to))}</code></dd>
    ${r.ecdsa ? `<dt>ECDSA signature</dt><dd>65 B · ${r.tE.toFixed(1)} ms · ${r.vE ? 'valid' : 'invalid'}</dd>` : ''}
    ${r.pq ? `<dt>ML-DSA-44 signature</dt><dd>${r.pq.length.toLocaleString()} B · ${r.tP.toFixed(1)} ms · ${r.vP ? 'valid' : 'invalid'}</dd>` : ''}
    <dt>Estimated gas</dt><dd>${gas.toLocaleString()}</dd>
    <dt>Estimated fee</dt><dd>${fee.toFixed(6)} HYPE at ${gp} gwei</dd>
    <dt>Quantum safety</dt><dd class="${mode === 'ecdsa' ? 'sig' : 'okc'}">${mode === 'ecdsa' ? 'Exposed: ECDSA only' : mode === 'pq' ? 'Safe: ML-DSA only' : 'Safe: hybrid'}</dd></dl>
    <p class="mute" style="font-size:13px;margin:12px 0 0">Gas uses the measured 4,781,594 for Dystopiq's ML-DSA-44 verifier (expanded key), 3,000 for ecrecover and 16 per calldata byte.</p>`;
  if (ok) addLog(mode === 'ecdsa' ? 'warn' : 'send', `Sent ${fmt(amt)} HYPE · ${mode === 'hybrid' ? 'hybrid' : mode === 'pq' ? 'ML-DSA' : 'ECDSA only'}`, `${short(txh, 10, 6)} · ${bytes.toLocaleString()} B of signatures`);
  renderVault(); blip(ok ? 1180 : 300); toast(ok ? 'Signed, verified and sent' : 'Verification failed');
});

/* ---------- sessions ---------- */
$('#sessf').addEventListener('submit', e => {
  e.preventDefault();
  const m = $('#sessmsg');
  if (!st.acct) { m.textContent = 'Create an account in Vault first.'; return; }
  const market = $('#mkt').value, cap = Math.max(1, parseFloat($('#cap').value) || 0), ttl = +(($('input[name="ttl"]:checked') || {}).value || 15);
  const sk = C.secp256k1.utils.randomPrivateKey(), pk = C.secp256k1.getPublicKey(sk, true);
  const exp = Date.now() + ttl * 60000;
  const auth = C.keccak_256(enc.encode(JSON.stringify({ op: 'authorizeSession', account: st.acct.addr, key: hex(pk), market, cap, exp })));
  const t = now(); const sig = C.ml_dsa44.sign(st.acct.k.pq.secretKey, auth); const ms = now() - t;
  if (!C.ml_dsa44.verify(st.acct.k.pq.publicKey, auth, sig)) { m.textContent = 'Authorisation failed.'; return; }
  st.sessions.unshift({ id: hex(pk).slice(2, 10), sk, pk, market, cap, exp, ttl, revoked: false, orders: 0 });
  m.textContent = `Authorised with a ${sig.length.toLocaleString()} B ML-DSA signature in ${ms.toFixed(1)} ms.`;
  addLog('session', `Session opened · ${market}`, `Max ${cap.toLocaleString()} USD · ${ttl} min · key ${hex(pk).slice(2, 10)}`);
  renderSessions(); renderVault(); blip(1040);
});
function renderSessions() {
  const l = $('#sesslist');
  if (!st.sessions.length) { l.innerHTML = '<div class="empty">No sessions yet.</div>'; return; }
  l.innerHTML = st.sessions.map((s, i) => {
    const left = Math.max(0, s.exp - Date.now()), live = left > 0 && !s.revoked;
    const mm = Math.floor(left / 60000), ss = Math.floor(left % 60000 / 1000);
    return `<div class="sc" data-i="${i}"><div class="t"><b>${esc(s.market)}</b><span class="pill ${live ? 'ok' : 'sig'}">${s.revoked ? 'Revoked' : live ? `${mm}:${String(ss).padStart(2, '0')} left` : 'Expired'}</span></div>
      <div class="bar"><i style="transform:scaleX(${live ? left / (s.ttl * 60000) : 0})"></i></div>
      <div class="mute" style="font-size:13px">Key ${s.id} · max ${s.cap.toLocaleString()} USD · ${s.orders} orders signed</div>
      <div class="row"><div><label class="sr" for="oa${i}">Order size USD</label><input id="oa${i}" type="number" min="1" value="${s.lastSize ?? Math.round(s.cap / 2)}" ${live ? '' : 'disabled'}></div>
      <div><label class="sr" for="om${i}">Order market</label><select id="om${i}" ${live ? '' : 'disabled'}>${['HYPE-PERP', 'BTC-PERP', 'ETH-PERP', 'kHYPE/HYPE'].map(x => `<option ${x === (s.lastMk || s.market) ? 'selected' : ''}>${x}</option>`).join('')}</select></div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm solid" type="button" data-act="order" ${live ? '' : 'disabled'}>Sign test order</button><button class="btn sm" type="button" data-act="revoke" ${live ? '' : 'disabled'}>Revoke</button></div>
      <div class="mute" style="font-size:13px" data-out role="status">${s.msg || ''}</div></div>`;
  }).join('');
}
$('#sesslist').addEventListener('click', e => {
  const b = e.target.closest('button[data-act]'); if (!b) return;
  const card = b.closest('.sc'), i = +card.dataset.i, s = st.sessions[i]; if (!s) return;
    if (b.dataset.act === 'revoke') {
    const msg = C.keccak_256(enc.encode('revoke:' + s.id)); const sig = C.ml_dsa44.sign(st.acct.k.pq.secretKey, msg);
    s.revoked = C.ml_dsa44.verify(st.acct.k.pq.publicKey, msg, sig);
    addLog('revoke', `Session revoked · ${s.market}`, `Key ${s.id} · ML-DSA ${sig.length.toLocaleString()} B`); renderSessions(); renderVault(); blip(420); return;
  }
  const size = parseFloat(card.querySelector('input').value) || 0, mk = card.querySelector('select').value;
  const order = C.keccak_256(enc.encode(JSON.stringify({ session: s.id, market: mk, size, ts: Date.now() })));
  const t = now(); const sig = C.secp256k1.sign(order, s.sk).toCompactRawBytes(); const ms = now() - t;
  const valid = C.secp256k1.verify(sig, order, s.pk);
  let reason = '';
  if (!valid) reason = 'invalid signature'; else if (s.revoked) reason = 'session revoked'; else if (Date.now() > s.exp) reason = 'session expired'; else if (mk !== s.market) reason = `key is scoped to ${s.market}`; else if (size > s.cap) reason = `over the ${s.cap.toLocaleString()} USD cap`;
  if (!reason) { s.orders++; s.msg = `<span class="okc">Accepted.</span> ${esc(mk)} order of ${size.toLocaleString()} USD signed with the session key in ${ms.toFixed(2)} ms, no ML-DSA needed.`; blip(1250); }
  else { s.msg = `<span class="sig">Rejected:</span> ${esc(reason)}.`; blip(260); }
  s.lastSize = size; s.lastMk = mk; renderSessions();
});
setInterval(() => { if ($('#p-sessions').classList.contains('on') && st.sessions.length && !document.activeElement.closest('#sesslist')) renderSessions(); if (st.acct) $('#nsess').textContent = st.sessions.filter(x => !x.revoked && x.exp > Date.now()).length; }, 1000);

/* ---------- scanner ---------- */
const sample = [
  ['Trader, active since 2025', 'exposed', 18420.5, 'Sent 1,284 transactions'],
  ['Fresh address, never sent', 'hidden', 950, 'Only received; key not yet revealed'],
  ['Treasury multisig owner', 'exposed', 1250000, 'Signed governance proposals'],
  ['Liquidity bot', 'exposed', 302114.2, 'Sends every block'],
  ['Cold wallet, received only', 'hidden', 46000, 'Key safe until the first spend']
].map((s, i) => ({ addr: '0x' + hex(C.keccak_256(enc.encode('dystopiq-sample-' + i))).slice(-40), label: s[0], st: s[1], val: s[2], note: s[3] }));
$('#chips').innerHTML = sample.map(s => `<button type="button" data-a="${s.addr}">${short(s.addr)}</button>`).join('') + '<button type="button" data-a="mine">My Vault</button>';
$('#chips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('#scanin').value = b.dataset.a === 'mine' ? (st.acct ? st.acct.addr : '') : b.dataset.a; scan(); });
$('#scanbtn').addEventListener('click', scan);
$('#scanin').addEventListener('keydown', e => { if (e.key === 'Enter') scan(); });
function verdict(good, title, body) { const v = $('#verdict'); v.className = 'verdict on ' + (good ? 'good' : 'bad'); v.innerHTML = `<h3>${title}</h3><p class="mute" style="margin:0">${body}</p>`; blip(good ? 1150 : 280); }
async function scan() {
  const v = $('#scanin').value.trim(), lc = v.toLowerCase();
  if (!v) { if (!st.acct && $('#scanin').value === '') verdict(false, 'Nothing to scan', 'Paste an address, or create a Vault account first to scan your own.'); return; }
  if (st.acct && lc === st.acct.addr) return verdict(true, 'Protected', `This is your Dystopiq account. Transfers need ML-DSA-44 (key v${st.ver}); its ECDSA key alone cannot move funds.`);
  if (/^0x0[23][0-9a-f]{64}$/.test(lc) || /^0x04[0-9a-f]{128}$/.test(lc)) return verdict(false, 'Exposed public key', 'This is an elliptic-curve public key. Anyone who sees it can, after Q-Day, derive the private key with Shor\'s algorithm.');
  if (/^0x[0-9a-f]{130}$/.test(lc)) return verdict(false, 'Signature reveals the key', 'A 65-byte ECDSA signature lets anyone recover the signer\'s public key with ecrecover. The signer\'s account is exposed.');
  const s = sample.find(x => x.addr === lc);
  if (s) return s.st === 'exposed' ? verdict(false, 'Exposed', `${esc(s.label)}. ${esc(s.note)}. ${fmt(s.val)} HYPE sits behind a public key already on-chain. Sample data.`) : verdict(true, 'Not yet exposed', `${esc(s.label)}. ${esc(s.note)}. Move it into a Dystopiq account before the first spend. Sample data.`);
  if (/^0x[0-9a-f]{40}$/.test(lc)) {
    verdict(true, 'Scanning Elysium Mainnet…', 'Querying Chain 99901 RPC for nonce, bytecode and balance.');
    try {
      const [nonceHex, balHex, code] = await Promise.all([
        elysiumRpc('eth_getTransactionCount', [lc, 'latest']),
        elysiumRpc('eth_getBalance', [lc, 'latest']),
        elysiumRpc('eth_getCode', [lc, 'latest'])
      ]);
      const txCount = parseInt(nonceHex, 16);
      const hype = weiToHype(balHex);
      const link = `<a href="${ELYSIUM.explorer}/address/${esc(lc)}" target="_blank" rel="noopener" style="color:var(--ok)">View on Explorer</a>`;
      if (code && code !== '0x') {
        return verdict(true, 'Smart contract on Elysium Mainnet', `Contract bytecode detected (${(code.length - 2) / 2} bytes) · ${fmt(hype, 4)} HYPE balance. Contract accounts do not have a secp256k1 EOA key. ${link}`);
      }
      if (txCount > 0) {
        return verdict(false, 'Exposed on Elysium Mainnet', `Sent ${txCount.toLocaleString()} outgoing transaction${txCount === 1 ? '' : 's'} · ${fmt(hype, 4)} HYPE balance. Its secp256k1 public key is already recorded on-chain. ${link}`);
      }
      return verdict(true, 'Not yet exposed on Elysium Mainnet', `0 outgoing transactions · ${fmt(hype, 4)} HYPE balance. Public key has not been revealed on-chain yet. ${link}`);
    } catch (e) {
      return verdict(false, 'RPC lookup failed', 'Could not reach Elysium Mainnet RPC right now. Try again in a moment.');
    }
  }
  verdict(false, 'Not recognised', 'Paste a 0x address (40 hex), a compressed or uncompressed public key, or a 65-byte signature.');
}

/* ---------- ML-KEM channel ---------- */
$('#kembtn').addEventListener('click', async () => {
  const msg = $('#kmsg').value || 'hello';
  const t0 = now(); const bob = C.ml_kem768.keygen(); const t1 = now();
  const { cipherText, sharedSecret } = C.ml_kem768.encapsulate(bob.publicKey); const t2 = now();
  const ss2 = C.ml_kem768.decapsulate(cipherText, bob.secretKey); const t3 = now();
  const same = hex(sharedSecret) === hex(ss2);
  let ct = 'WebCrypto is not available in this browser, so the AES step is skipped.';
  try {
    const key = await crypto.subtle.importKey('raw', sharedSecret, 'AES-GCM', false, ['encrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(msg)));
    ct = 'iv ' + hex(iv) + '\n' + hex(c);
  } catch (e) {}
  $('#kalice').innerHTML = `<dt>Receives</dt><dd>Bob's public key, ${bob.publicKey.length.toLocaleString()} B</dd><dt>Encapsulate</dt><dd>${(t2 - t1).toFixed(2)} ms</dd><dt>Sends</dt><dd>ciphertext, ${cipherText.length.toLocaleString()} B</dd><dt>Shared secret</dt><dd><code>${short(hex(sharedSecret), 12, 8)}</code></dd>`;
  $('#kbob').innerHTML = `<dt>Key pair</dt><dd>${(t1 - t0).toFixed(2)} ms</dd><dt>Decapsulate</dt><dd>${(t3 - t2).toFixed(2)} ms</dd><dt>Shared secret</dt><dd><code>${short(hex(ss2), 12, 8)}</code></dd><dt>Match</dt><dd class="${same ? 'okc' : 'sig'}">${same ? 'Identical' : 'Mismatch'}</dd>`;
  $('#kct').textContent = ct;
  $('#kemres').classList.add('on'); blip(same ? 1200 : 260);
});

/* ---------- benchmarks ---------- */
$('#benchbtn').addEventListener('click', async () => {
  const b = $('#benchbtn'); b.disabled = true;
  const msg = C.keccak_256(enc.encode('bench')), out = [];
  const ek = C.secp256k1.utils.randomPrivateKey(), ep = C.secp256k1.getPublicKey(ek, true), es = C.secp256k1.sign(msg, ek);
  const pk = C.ml_dsa44.keygen(), ps = C.ml_dsa44.sign(pk.secretKey, msg);
  const kk = C.ml_kem768.keygen(), ke = C.ml_kem768.encapsulate(kk.publicKey);
  const jobs = [
    ['ECDSA sign', 40, () => C.secp256k1.sign(msg, ek), '64 B'],
    ['ECDSA verify', 40, () => C.secp256k1.verify(es, msg, ep), ''],
    ['ML-DSA-44 key pair', 6, () => C.ml_dsa44.keygen(), '1,312 B pk'],
    ['ML-DSA-44 sign', 12, () => C.ml_dsa44.sign(pk.secretKey, msg), '2,420 B'],
    ['ML-DSA-44 verify', 24, () => C.ml_dsa44.verify(pk.publicKey, msg, ps), ''],
    ['ML-KEM-768 encapsulate', 24, () => C.ml_kem768.encapsulate(kk.publicKey), '1,088 B ct'],
    ['ML-KEM-768 decapsulate', 24, () => C.ml_kem768.decapsulate(ke.cipherText, kk.secretKey), '32 B secret']
  ];
  for (const [name, n, fn, o] of jobs) {
    b.textContent = 'Running ' + name + '…';
    await new Promise(r => setTimeout(r, 16));
    const t = now(); for (let i = 0; i < n; i++) fn(); out.push([name, (now() - t) / n, o]);
  }
  const max = Math.max(...out.map(x => x[1]));
  $('#benchb').innerHTML = out.map(r => `<tr><td>${r[0]}</td><td class="num">${r[1].toFixed(2)}</td><td><div class="bbar"><i style="width:${Math.max(2, r[1] / max * 100)}%"></i></div></td><td class="num">${r[2]}</td></tr>`).join('');
  b.disabled = false; b.textContent = 'Run again'; blip(1000);
});

/* ---------- builder console ---------- */
const dev = { k: null, msg: null, sig: null };
const kvh = rows => rows.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');
$('#devsign').addEventListener('click', () => {
  const t0 = now(); dev.k = C.ml_dsa44.keygen(); const tk = now() - t0;
  dev.msg = enc.encode($('#devmsg').value);
  const t1 = now(); dev.sig = C.ml_dsa44.sign(dev.k.secretKey, dev.msg); const ts = now() - t1;
  $('#devout').innerHTML = kvh([['Public key', fmt(dev.k.publicKey.length, 0) + ' B'], ['Signature', fmt(dev.sig.length, 0) + ' B'], ['Key pair', tk.toFixed(1) + ' ms'], ['Sign', ts.toFixed(1) + ' ms'], ['Key fingerprint', `<code>${fp(dev.k.publicKey)}</code>`], ['Signature head', `<code>${short(hex(dev.sig), 18, 8)}</code>`]]);
  $('#devver').disabled = $('#devtam').disabled = false; blip(900);
});
function devCheck(tamper) {
  if (!dev.sig) return;
  const m = tamper ? dev.msg.slice() : dev.msg; if (tamper) m[0] ^= 1;
  const t = now(), ok = C.ml_dsa44.verify(dev.k.publicKey, m, dev.sig), tv = now() - t;
  const rows = $('#devout').innerHTML.replace(/<dt>Verify.*$/s, '');
  $('#devout').innerHTML = rows + kvh([['Verify' + (tamper ? ' (1 byte flipped)' : ''), `<span class="${ok ? 'okc' : 'sig'}">${ok ? 'Valid' : 'Rejected'}</span> · ${tv.toFixed(1)} ms`]]);
  toast(tamper ? (ok ? 'Unexpected: tampered payload passed' : 'Tampered payload rejected') : (ok ? 'Signature valid' : 'Signature invalid'));
}
$('#devver').addEventListener('click', () => devCheck(false));
$('#devtam').addEventListener('click', () => devCheck(true));
function gasCalc() {
  const n = Math.max(0, Math.min(10, +$('#gpq').value || 0)), e = Math.max(0, Math.min(10, +$('#gec').value || 0)), x = Math.max(0, +$('#gby').value || 0);
  const bytes = n * (2420 + 1312) + e * 65 + x;
  const parts = [['Base transaction', GAS.base], ['ML-DSA verify × ' + n, n * GAS.mldsa], ['ecrecover × ' + e, e * GAS.ecdsa], [fmt(bytes, 0) + ' B calldata', bytes * GAS.byte]];
  $('#gtot').textContent = fmt(parts.reduce((s, p) => s + p[1], 0), 0);
  $('#gbrk').innerHTML = kvh(parts.map(p => [p[0], fmt(p[1], 0)]));
}
['#gpq', '#gec', '#gby'].forEach(s => $(s).addEventListener('input', gasCalc)); gasCalc();

/* ---------- scheme registry ---------- */
const REG = [
  ['0x0001', 'ECDSA secp256k1', 'Elliptic curve', '33 B', '65 B', 'Hybrid only', 'warnc'],
  ['0x0101', 'ML-DSA-44', 'Lattice · FIPS 204', '1,312 B', '2,420 B', 'Default', 'okc'],
  ['0x0102', 'ML-DSA-65', 'Lattice · FIPS 204', '1,952 B', '3,309 B', 'Optional', 'okc'],
  ['0x0201', 'FN-DSA-512 (Falcon)', 'Lattice · FIPS 206 draft', '897 B', '≈666 B', 'Waiting on FIPS 206', ''],
  ['0x0301', 'SLH-DSA-128s', 'Hash-based · FIPS 205', '32 B', '7,856 B', 'Governance keys', 'okc']
];
$('#regb').innerHTML = REG.map(r => `<tr><td><code>${r[0]}</code></td><td>${r[1]}</td><td class="mute">${r[2]}</td><td class="num">${r[3]}</td><td class="num">${r[4]}</td><td><span class="tag ${r[6]}">${r[5]}</span></td></tr>`).join('');
if ($('#depb')) {
  $('#depb').innerHTML = ELYSIUM.contracts.map(([name, addr]) => `<tr><td><b>${esc(name)}</b></td><td><a href="${ELYSIUM.explorer}/address/${addr}" target="_blank" rel="noopener" style="color:var(--ok);text-decoration:none"><code>${addr}</code></a></td></tr>`).join('');
}

/* ---------- governance multisig ---------- */
const gv = { signers: [], m: 3, prop: null, digest: null, ready: 0, done: false };
function govRender() {
  const got = gv.signers.filter(s => s.sig).length;
  $('#gsig').innerHTML = gv.signers.map((s, i) => `<div class="sg ${s.sig ? 'ok' : ''}"><div><b>Signer ${i + 1}</b><small><code>${fp(s.k.publicKey)}</code></small></div>${s.sig ? `<span class="okc">Signed · ${fmt(s.sig.length, 0)} B</span>` : `<button class="btn sm" type="button" data-s="${i}" ${gv.prop && !gv.done ? '' : 'disabled'}>Sign</button>`}</div>`).join('');
  $('#gbar').style.width = gv.signers.length ? Math.min(100, got / gv.m * 100) + '%' : '0';
  $('#gsub').textContent = gv.prop ? `${gv.prop} · ${got} of ${gv.m} signatures` : gv.signers.length ? `${gv.m}-of-${gv.signers.length} ready. Propose an action.` : 'Create a multisig to start.';
  $('#govpill').textContent = gv.signers.length ? `${gv.m}-of-${gv.signers.length} · ML-DSA-44` : 'No multisig yet';
  $('#gskip').disabled = !(gv.prop && got >= gv.m && !gv.ready && !gv.done);
  $('#gexec').disabled = !(gv.ready && !gv.done);
}
$('#gcreate').addEventListener('click', () => {
  const n = +$('#gn').value; gv.m = Math.min(n, +$('#gm').value);
  gv.signers = Array.from({ length: n }, () => ({ k: C.ml_dsa44.keygen(), sig: null }));
  gv.prop = null; gv.ready = 0; gv.done = false; $('#gmsg').textContent = '';
  $('#gact').disabled = $('#gprop').disabled = false; govRender(); toast(`${gv.m}-of-${n} multisig created`); blip(800);
});
$('#gprop').addEventListener('click', () => {
  gv.prop = $('#gact').value; gv.ready = 0; gv.done = false; gv.signers.forEach(s => s.sig = null);
  gv.digest = C.keccak_256(enc.encode(JSON.stringify({ chain: 'elysium', action: gv.prop, nonce: Date.now() })));
  $('#gmsg').textContent = 'Proposal digest ' + short(hex(gv.digest), 10, 6) + '. Each signer signs it with ML-DSA-44.'; govRender();
});
$('#gsig').addEventListener('click', e => {
  const b = e.target.closest('button[data-s]'); if (!b || !gv.prop) return;
  const s = gv.signers[+b.dataset.s]; s.sig = C.ml_dsa44.sign(s.k.secretKey, gv.digest);
  if (!C.ml_dsa44.verify(s.k.publicKey, gv.digest, s.sig)) { toast('Signature failed to verify'); s.sig = null; }
  const got = gv.signers.filter(x => x.sig).length;
  if (got >= gv.m) $('#gmsg').textContent = `Threshold met. Timelock: executable after ${new Date(Date.now() + 48 * 3600e3).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}.`;
  govRender(); blip(900);
});
$('#gskip').addEventListener('click', () => { gv.ready = 1; $('#gmsg').textContent = 'Timelock passed (simulated). Anyone can execute.'; govRender(); });
$('#gexec').addEventListener('click', () => {
  const ok = gv.signers.filter(s => s.sig && C.ml_dsa44.verify(s.k.publicKey, gv.digest, s.sig)).length >= gv.m;
  gv.done = ok; $('#gmsg').innerHTML = ok ? `<span class="okc">Executed:</span> ${esc(gv.prop)}. All ${gv.m} signatures re-verified on execution.` : 'Not enough valid signatures.';
  addLog('rotate', 'Multisig executed', gv.prop); govRender(); toast(ok ? 'Proposal executed' : 'Execution refused');
});
govRender();

/* first load straight into the app */
applyRole();
if (/^#app(-|$)/.test(location.hash)) DQ.appEnter(location.hash.slice(5) || null);

renderLog();
})();
