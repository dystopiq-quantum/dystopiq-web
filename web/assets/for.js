/* Dystopiq solution pages: one page per audience, rendered into #v-for */
(function () {
  const P = [
    {
      id: 'holders', who: 'For holders', tool: 'Dystopiq Vault', short: 'Holders',
      h: 'Keep your address. <em>Change the lock.</em>',
      lead: 'Your HYPE and positions stay where they are. The Vault adds a lattice key next to your old one, so a quantum computer that breaks ECDSA still cannot move your funds.',
      problem: ['Your public key is already out there', 'Every account that has sent a transaction has its public key on-chain. A large enough quantum computer turns that key back into your private key. There is no warning and no undo, and it works on old transactions as well as new ones.'],
      stats: [['1,312 B', 'ML-DSA-44 public key'], ['2', 'signatures on high-value moves'], ['1 tx', 'to rotate, same address']],
      steps: [['Create', 'Two key pairs are made on your device: the ECDSA key you know and an ML-DSA-44 key. The secret parts never leave it.'], ['Move in', 'One transfer from your current wallet into the Vault. From then on the address stays the same, whatever the keys do.'], ['Stay safe', 'Anything above your limit needs both signatures. If one scheme ever falls, the other still holds the door.']],
      feats: [['Hybrid signatures', 'ECDSA and ML-DSA must both verify for transfers above your limit.'], ['Daily limit', 'Small everyday moves stay cheap. Large ones ask for the post-quantum key.'], ['Rotation', 'Swap to a fresh post-quantum key in one transaction, no new address.'], ['Recovery', 'Add a guardian with its own post-quantum key, so a lost device is not a lost vault.']],
      cta: [['Enter as holder', '#app-as-holder'], ['Read the threat model', '#docs-threat']]
    },
    {
      id: 'everyone', who: 'For everyone', tool: 'Exposure Scanner', short: 'Everyone',
      h: 'Find out <em>before</em> it matters.',
      lead: 'Paste any address. The scanner tells you whether its public key is already on-chain, what that key guards, and what to do about it. No wallet connection, no sign-in.',
      problem: ['Most people do not know their key is public', 'If you have ever sent anything from an address, its public key is recorded forever. Receiving alone does not reveal it. That one detail decides whether an account is exposed today.'],
      stats: [['0', 'wallet connections needed'], ['3', 'inputs: address, key or signature'], ['< 1 s', 'to a plain answer']],
      steps: [['Paste', 'An address, a raw public key, or a 65-byte signature. Anything that can reveal a key works.'], ['Read', 'A plain verdict: exposed or not yet exposed, with the reason in one line.'], ['Act', 'Move funds into a Vault, or keep a fresh address receive-only until you do.']],
      feats: [['Address check', 'Detects keys revealed by past transactions and signatures.'], ['App readiness', 'Scores Elysium apps on admin keys, upgrade paths and multisig setup.'], ['Plain language', 'No jargon in the verdict. The details are one click away.'], ['Private by design', 'Checks run in your browser. Nothing you paste is stored.']],
      cta: [['Enter as explorer', '#app-as-explorer'], ['Why keys get exposed', '#docs-threat']]
    },
    {
      id: 'traders', who: 'For traders', tool: 'Session keys', short: 'Traders',
      h: 'Quantum-safe. <em>Still 100 ms.</em>',
      lead: 'Post-quantum signatures are large and costly to verify on-chain. Session keys keep trading fast: your Vault signs one permit with ML-DSA, then a short-lived key signs orders at normal speed.',
      problem: ['Security nobody switches off', 'A 2.4 KB signature on every order would cost too much gas and add latency, so traders would turn it off. Protection that slows you down does not get used.'],
      stats: [['1', 'post-quantum permit per session'], ['100 ms', 'order speed, unchanged'], ['5 min – 24 h', 'session length you choose']],
      steps: [['Authorise', 'Pick the market, the maximum size and how long the session lasts. Your Vault signs that permit once.'], ['Trade', 'A short-lived key signs your orders on HyperCore through Elysium, at the speed you are used to.'], ['Expire', 'The key dies on time. Revoke it earlier with one click if anything feels off.']],
      feats: [['Market scope', 'A session for HYPE-PERP cannot touch anything else.'], ['Size caps', 'Set a ceiling per order and per session.'], ['Time limits', 'From five minutes to a full day, never open-ended.'], ['Instant revoke', 'Kill a session from any device that holds your Vault key.']],
      cta: [['Enter as trader', '#app-as-trader'], ['How sessions work', '#docs-sessions']]
    },
    {
      id: 'builders', who: 'For builders', tool: 'Developer SDK', short: 'Builders',
      h: 'Post-quantum auth in <em>a few lines.</em>',
      lead: 'TypeScript and Solidity modules that add ML-DSA verification and hybrid signing to any Elysium app. Your users keep their wallets; you add a second lock.',
      problem: ['Nobody wants to hand-roll lattice crypto', 'Getting ML-DSA right means exact encodings, constant-time code, test vectors and a verifier that fits the gas budget. That is months of work before your first feature.'],
      stats: [['44 tests', 'real ML-DSA signatures, all passing'], ['TS + Solidity', 'SDK on viem, OpenZeppelin 5.1'], ['4.78M', 'gas per on-chain ML-DSA verify, measured']],
      steps: [['Install', 'Add the client package and the verifier contracts to your project.'], ['Verify', 'Call the registry verifier from your contract, or sign hybrid payloads from the client.'], ['Ship', 'Run the bundled test vectors and gas report before you deploy.']],
      code: "import { Dystopiq, generateHybridKeys } from '@dystopiq/sdk'\n\nconst keys = generateHybridKeys()                 // ECDSA + ML-DSA-44\nconst dq = new Dystopiq({ publicClient, walletClient, addresses })\nconst account = await dq.createAccount({ owner: keys.owner, pqPublicKey: keys.pq.publicKey })\nawait account.sendHybrid(keys, { target: to, value, data: '0x' })  // both signatures",
      feats: [['TypeScript client', 'Key generation, hybrid signing and session permits.'], ['Solidity verifiers', 'Drop-in contracts that read the scheme registry.'], ['Test vectors', 'NIST vectors and fuzzing wired into the templates.'], ['Gas reports', 'Know the cost of every verify before you deploy.']],
      note: 'Contracts, SDK and tests are on GitHub (github.com/dystopiq-quantum). npm release coming soon.',
      cta: [['Enter as builder', '#app-as-builder'], ['Contract interfaces', '#docs-contracts']]
    },
    {
      id: 'ecosystem', who: 'For the ecosystem', tool: 'Scheme Registry', short: 'Ecosystem',
      h: 'One list. <em>Every app agrees.</em>',
      lead: 'An on-chain registry of approved signature schemes and their verifiers. Apps read it instead of hard-coding cryptography, so when the standard changes, nobody has to redeploy.',
      problem: ['Fragmentation is the quiet risk', 'If every app picks its own post-quantum scheme, users juggle keys and liquidity splits. When Hyperliquid names its standard, each app would need its own migration.'],
      stats: [['0x0001', 'ECDSA secp256k1'], ['0x0101', 'ML-DSA-44'], ['0 redeploys', 'when a scheme is added']],
      steps: [['Register', 'A scheme gets an id, a verifier address and its parameters.'], ['Review', 'Changes sit behind a public timelock, so anyone can check them first.'], ['Adopt', 'Accounts and apps that read the registry pick up the change automatically.']],
      feats: [['Crypto agility', 'Swap or add schemes without touching user accounts.'], ['Stable ids', 'Short algorithm ids that apps and wallets can rely on.'], ['Deprecation path', 'Retire a weak scheme on a schedule, not in a panic.'], ['Hyperliquid alignment', 'The L1 standard plugs in the day it lands.']],
      cta: [['Open the registry', '#app-registry'], ['Crypto agility', '#docs-agility']]
    },
    {
      id: 'teams', who: 'For teams and treasuries', tool: 'Governance Vault', short: 'Teams',
      h: 'Treasuries that <em>outlast Q-Day.</em>',
      lead: 'Multisig for protocol teams and DAOs, with ML-DSA and SLH-DSA signers, timelocks and upgrade guards. Admin keys are the first thing an attacker goes after.',
      problem: ['One exposed signer is enough', 'Upgrade keys and treasury signers are public, high value and rarely rotated. Break one, and a protocol can be drained or rewritten in a single transaction.'],
      stats: [['M-of-N', 'mixed classical and post-quantum signers'], ['SLH-DSA', 'hash-based backup signer'], ['48 h', 'default upgrade timelock']],
      steps: [['Set signers', 'Mix hybrid and hash-based signers in any M-of-N setup.'], ['Guard upgrades', 'Proxy upgrades and treasury moves wait behind a timelock everyone can see.'], ['Rotate', 'Replace any signer without moving funds or changing the address.']],
      feats: [['Post-quantum multisig', 'Every signer can carry an ML-DSA key.'], ['Two families', 'SLH-DSA rests on hashes only, so one broken assumption cannot take everything.'], ['Timelocks', 'Time to react before any upgrade or large transfer lands.'], ['Audit trail', 'Every proposal, signature and execution stays on-chain.']],
      cta: [['Enter as team', '#app-as-team'], ['Security status', '#docs-security']]
    }
  ];
  const byId = Object.fromEntries(P.map(p => [p.id, p]));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const arr = '<svg class="arr" aria-hidden="true"><use href="#i-arr"/></svg>';

  function index() {
    return `<section class="band fp-top"><div class="wrap">
      <p class="kick fp-in">Solutions</p>
      <h1 class="fp-h serif fp-in">Built for <em>everyone</em> on Elysium</h1>
      <p class="lead fp-in">Six tools, one idea: keep what you have, add a lock a quantum computer cannot pick. Pick the page that sounds like you.</p>
      <div class="fp-grid">${P.map((p, i) => `<a class="card fp-card fp-in" style="--d:${i * 60}ms" href="#for-${p.id}">
        <span class="fp-who">${esc(p.who)}</span><b class="serif">${esc(p.tool)}</b><span class="fp-l">${p.h.replace(/<[^>]+>/g, '')}</span><span class="fp-go">Open ${arr}</span></a>`).join('')}</div>
    </div></section>`;
  }

  function page(p) {
    const others = P.filter(o => o !== p);
    return `<section class="band fp-top"><div class="wrap">
      <nav class="fp-crumb fp-in" aria-label="Breadcrumb"><a href="#for">Solutions</a><span>/</span><span>${esc(p.who)}</span></nav>
      <p class="kick fp-in">${esc(p.tool)}</p>
      <h1 class="fp-h serif fp-in">${p.h}</h1>
      <p class="lead fp-in">${esc(p.lead)}</p>
      <div class="fp-cta fp-in"><a class="btn solid" href="${p.cta[0][1]}">${esc(p.cta[0][0])} ${arr}</a><a class="btn" href="${p.cta[1][1]}">${esc(p.cta[1][0])}</a></div>
      <div class="fp-stats fp-in">${p.stats.map(s => `<div><b class="serif">${esc(s[0])}</b><span>${esc(s[1])}</span></div>`).join('')}</div>
    </div></section>
    <section class="band fp-sec"><div class="wrap fp-prob">
      <p class="kick">The problem</p>
      <div><h2 class="h3 serif">${esc(p.problem[0])}</h2><p>${esc(p.problem[1])}</p></div>
    </div></section>
    <section class="band fp-sec"><div class="wrap">
      <p class="kick">How it works</p>
      <ol class="fp-steps">${p.steps.map((s, i) => `<li class="card"><span class="fp-n serif">${i + 1}</span><h3 class="serif">${esc(s[0])}</h3><p>${esc(s[1])}</p></li>`).join('')}</ol>
      ${p.code ? `<div class="code fp-code"><div class="code-h"><span>quickstart.ts</span><button class="copy" type="button" data-copycode>Copy</button></div><pre>${esc(p.code)}</pre></div>` : ''}
      ${p.note ? `<p class="fp-note">${esc(p.note)}</p>` : ''}
    </div></section>
    <section class="band fp-sec"><div class="wrap">
      <p class="kick">What you get</p>
      <div class="fp-feats">${p.feats.map(f => `<div class="card"><h3 class="serif">${esc(f[0])}</h3><p>${esc(f[1])}</p></div>`).join('')}</div>
    </div></section>
    <section class="band fp-sec fp-next"><div class="wrap">
      <p class="kick">Also built for</p>
      <div class="fp-others">${others.map(o => `<a href="#for-${o.id}"><span>${esc(o.who)}</span><b class="serif">${esc(o.tool)}</b>${arr}</a>`).join('')}</div>
    </div></section>`;
  }

  window.DQF = {
    pages: P,
    title: sub => sub && byId[sub] ? `${byId[sub].tool} ${byId[sub].who.toLowerCase()} | Dystopiq` : 'Solutions | Dystopiq',
    render(sub) {
      const el = document.getElementById('forbody'); if (!el) return;
      el.innerHTML = sub && byId[sub] ? page(byId[sub]) : index();
    }
  };
})();
