// ─────────────────────────────────────────────────────────────────────────────
// Espace PUBLIC du site clinique (SaaS intégré, plus de vitrine séparée) :
//   • Accueil / « à propos » — ce qu'est Dental Assist
//   • Créer un compte / se connecter (compte abonné)
//   • Choisir un plan, payer (MonCash / virement), créer le super-admin
// Appelle le cerveau SaaS sous /saas/api/* (jetons Bearer, indépendants du login clinique).
// ─────────────────────────────────────────────────────────────────────────────
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const money = (n, c = 'HTG') => new Intl.NumberFormat('fr-FR').format(Number(n || 0)) + ' ' + c
const fdate = s => { try { return new Date(s).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) } catch { return s } }
const TK = 'dl_saas_token', TKT = 'dl_saas_token_at', TK_TTL = 8 * 3600 * 1000   // 8 h d'inactivité → reconnexion
const token = () => { try { const t = localStorage.getItem(TK) || ''; if (!t) return ''; const at = +(localStorage.getItem(TKT) || 0); if (at && Date.now() - at > TK_TTL) { clearToken(); return '' } return t } catch { return '' } }
const setToken = t => { try { localStorage.setItem(TK, t); localStorage.setItem(TKT, String(Date.now())) } catch {} }   // l'horodatage est rafraîchi à chaque réponse glissante
const clearToken = () => { try { localStorage.removeItem(TK); localStorage.removeItem(TKT) } catch {} }
const APP_URL = location.origin   // le logiciel est servi à la même origine
const infoIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0a564c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="7.3" r=".7" fill="#0a564c" stroke="none"/></svg>'
const stepSep = '<i class="sep"><svg width="8" height="12" viewBox="0 0 8 12" fill="none" stroke="#b8c6dd" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 1.5 6 6l-4.5 4.5"/></svg></i>'
const sv = p => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`
const benefitIcons = {
  shield: sv('<path d="M12 3l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3Z"/><path d="M9 12l2 2 4-4"/>'),
  bolt: sv('<path d="M13 2L4 14h6l-1 8 9-12h-6l1-8Z"/>'),
  users: sv('<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3 3-5 6-5s6 2 6 5"/><path d="M17 7a3 3 0 010 6"/><path d="M21 20c0-2-1.2-3.6-3-4.4"/>'),
  card: sv('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18"/><path d="M7 15h4"/>')
}
const lockIcon = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>'
const copyIc = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>'
const checkIc = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>'
const bankBigIc = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10l9-5 9 5"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8"/><path d="M3 20h18"/></svg>'
const cardChipIc = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M2.5 10h19M6 15h4"/></svg>'
const cloudChipIc = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><path d="M7 18a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 9.5a3.5 3.5 0 0 1 .5 6.98"/><path d="M12 13v6m0 0-2.5-2.5M12 19l2.5-2.5"/></svg>'

async function sapi(path, { body, auth, method } = {}) {
  const h = { 'Content-Type': 'application/json' }
  if (auth) { const t = token(); if (t) h.Authorization = 'Bearer ' + t }
  const r = await fetch('/saas' + path, { method: method || (body ? 'POST' : 'GET'), headers: h, body: body ? JSON.stringify(body) : undefined })
  const nt = r.headers.get('X-DL-Token'); if (nt) setToken(nt)              // session glissante
  const j = await r.json().catch(() => ({}))
  if (!r.ok) {
    if (r.status === 401 && auth) { clearToken(); if (j.code === 'AUTH') { location.hash = '#abonnement'; mountPublic('portal') } }
    throw Object.assign(new Error(j.error || 'Erreur'), { status: r.status, code: j.code })
  }
  return j
}
const planLabel = p => ({ trial: 'Essai gratuit 15 jours', free: 'Plan gratuit', '1m': 'Abonnement 1 mois', '1y': 'Abonnement 1 an' }[p] || p)
// Mode « embarqué » : l'espace abonnement peut s'afficher À L'INTÉRIEUR du logiciel
// (dans la zone principale #view, avec la barre latérale), au lieu du plein écran.
let MOUNT_ID = 'app', EMBED = false
let NP_INFO = null   // option paiement crypto (NOWPayments), renseignée depuis /api/account/me

// Libellés méthode/statut des transactions d'abonnement (identiques côté clinique et console).
const PAY_METHOD = { moncash: 'MonCash', nowpayments: 'Crypto', virement: 'Virement', free: 'Offert', trial: 'Essai' }
const payMethod = m => PAY_METHOD[m] || (m || '—')
const PAY_STATUS = { confirmed: ['Réussi', 'ok'], pending: ['En attente', 'wait'], failed: ['Échoué', 'bad'], rejected: ['Rejeté', 'bad'], expired: ['Expiré', 'muted'] }
const payStatus = s => PAY_STATUS[s] || [s || '—', 'muted']
const fdatetime = d => { try { return new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) } catch { return '' } }

// ── Retour visuel instantané : spinner dans un bouton + réactivation au retour ──
// Donne immédiatement l'impression que « ça marche » (masque la latence MonCash) et
// corrige le bouton figé/pâle après un retour arrière depuis la passerelle MonCash.
function spin(btn, txt) {
  if (!btn || btn.dataset.loading) return
  btn.dataset.loading = '1'; btn.dataset.orig = btn.innerHTML
  btn.classList.add('is-loading'); btn.setAttribute('aria-busy', 'true'); btn.disabled = true
  const label = txt == null ? ((btn.querySelector('b') || btn).textContent || '').trim() : txt
  btn.innerHTML = `<span class="spin" aria-hidden="true"></span><span class="spin-tx">${esc(label)}</span>`
  // Filet de sécurité : si aucune redirection n'a lieu (réseau lent, erreur avalée), on réactive.
  btn._spinTimer = setTimeout(() => unspin(btn), 20000)
}
function unspin(btn) {
  if (!btn || !btn.dataset.loading) return
  clearTimeout(btn._spinTimer)
  btn.innerHTML = btn.dataset.orig; delete btn.dataset.loading; delete btn.dataset.orig
  btn.classList.remove('is-loading'); btn.removeAttribute('aria-busy'); btn.disabled = false
}
const unspinAll = () => document.querySelectorAll('.is-loading').forEach(unspin)
// bfcache (retour depuis MonCash) : la page est restaurée telle quelle → on réactive les boutons.
window.addEventListener('pageshow', e => { if (e.persisted) unspinAll() })
window.addEventListener('focus', unspinAll)
const app = () => document.getElementById(EMBED ? MOUNT_ID : 'app') || document.getElementById('app')
const showErr = (id, m) => { const e = document.getElementById(id); if (e) { e.textContent = m; e.style.display = 'block' } }

const APP_YEAR = new Date().getFullYear()
const TOOTHW = '<svg viewBox="0 0 24 24" width="30" height="30" fill="#fff"><path d="M12 2.5c-1.6 0-2.6.6-4 .6-2.2 0-4 1.8-4 4.6 0 2.2.8 3.6 1.4 5.6.6 2 .7 4.6 1.6 6.4.5 1 1.5 1.3 2.2.3.7-1 .8-3.3 1.4-4.4.3-.6.9-.9 1.4-.9s1.1.3 1.4.9c.6 1.1.7 3.4 1.4 4.4.7 1 1.7.7 2.2-.3.9-1.8 1-4.4 1.6-6.4.6-2 1.4-3.4 1.4-5.6 0-2.8-1.8-4.6-4-4.6-1.4 0-2.4-.6-4-.6z"/></svg>'
const LGFEAT = [
  ['shield', 'Patients & dossiers', 'Fiches médicales, schéma dentaire et documents centralisés.'],
  ['bolt', 'Rendez-vous & caisse', 'Agenda, file d’attente, facturation et encaissements.'],
  ['users', 'Équipe & commissions', 'Personnel, salaires et commissions par praticien.'],
  ['card', 'Abonnement intégré', 'Licence, paiement MonCash ou virement — tout au même endroit.']
]
// Même habillage que le logiciel (authShell) : plus de shell « vitrine » séparé.
// `wide` élargit la carte pour l'espace abonnement (licences, étapes, paiement).
const shell = (inner, wide = false) => {
  if (EMBED) return `<div class="subembed${wide ? ' wide' : ''}">${inner}</div>`   // dans le logiciel : pas de shell plein écran
  const lg = !!token()
  return `<div class="auth lg${wide ? ' wide' : ''}">
    <aside class="lgb"><div class="lgglow"></div>
      <div class="lgtop"><span class="lglogo">${TOOTHW}</span><div><b>Dental Assist</b><small>Logiciel de gestion de cabinet dentaire</small></div></div>
      <div class="lgmid"><span class="lgkick"><i></i> Tout-en-un pour votre cabinet dentaire</span><h1>Toute votre clinique,<br><em>dans un seul logiciel</em></h1><p>Créez votre compte, activez votre licence et ouvrez le logiciel — abonnement et paiement inclus.</p>
        <div class="lgfeat">${LGFEAT.map(([i, t, d]) => `<div><span>${benefitIcons[i]}</span><div><b>${t}</b><small>${d}</small></div></div>`).join('')}</div></div>
      <div class="lgfoot"><span>${lockIcon} Données isolées par cabinet</span><span>${cardChipIc} MonCash · Virement · Crypto</span><span>${cloudChipIc} Sauvegardes automatiques</span></div>
    </aside>
    <main class="lgp"><div class="lgbar"><span class="lgclock">Espace abonnement</span>
      <div class="pub-actions">${lg
        ? `<button class="pub-link" data-pub="portal">Mon abonnement</button><button class="pub-cta" data-pub="signin">Accéder à ma clinique</button>`
        : `<button class="pub-cta" data-pub="signin">Se connecter</button>`}</div></div>
      <div class="lgc${wide ? ' wide' : ''}"><div class="lgmob"><span class="lglogo sm">${TOOTHW}</span><b>Dental Assist</b></div>${inner}</div>
      <p class="lgcopy">© ${APP_YEAR} Dental Assist · Port-au-Prince, Haïti · +509 34 54 68 96</p></main></div>`
}
// Petite transition de marque avant d'afficher le portail (donne un retour « ça avance »).
const transition = msg => new Promise(res => { app().innerHTML = shell(`<section class="pub-card"><div class="pub-loading"><span class="pub-spin"></span><p>${esc(msg)}</p></div></section>`); setTimeout(res, 850) })

function auth(view = 'register') {
  if (view === 'forgot') return forgotView()
  const reg = view === 'register'
  app().innerHTML = shell(`<section class="pub-card"><div class="pub-tabs">
      <button class="${reg ? 'on' : ''}" data-pub="t-register">Créer un compte</button>
      <button class="${view === 'login' ? 'on' : ''}" data-pub="t-login">J'ai déjà un compte</button></div>
    <div class="pub-note"><span class="ic">${infoIcon}</span><div>Ce compte gère votre <b>abonnement</b> (formules, paiements, licence). L'accès au logiciel de la clinique vient ensuite, avec votre clé de licence.</div></div>
    <div class="err" id="a-err" style="display:none"></div>
    ${reg ? `
      <div class="pub-sec-t"><span class="n">1</span> Votre cabinet</div>
      <div class="fld"><label>Nom du cabinet</label><input id="a-name" placeholder="Cabinet Dentaire Soleil"></div>
      <div class="fld2"><div class="fld"><label>Ville</label><input id="a-city" placeholder="Port-au-Prince"></div><div class="fld"><label>Téléphone</label><input id="a-phone" placeholder="+509 0000 0000"></div></div>
      <div class="fld"><label>Adresse <span class="opt">(optionnel)</span></label><input id="a-address" placeholder="Rue, quartier"></div>
      <div class="pub-sec-t"><span class="n">2</span> Votre compte</div>
      <div class="fld"><label>E-mail</label><input id="a-email" type="email" placeholder="vous@cabinet.com"><small class="fh">Vous y recevrez vos codes, factures et votre clé de licence.</small></div>
      <div class="fld2"><div class="fld"><label>Mot de passe</label><input id="a-pass" type="password" placeholder="8 caractères min."></div><div class="fld"><label>Confirmer</label><input id="a-pass2" type="password" placeholder="Retapez"></div></div>
      <div class="pub-steps-mini"><span><b>1</b> Activer une licence</span>${stepSep}<span><b>2</b> Créer le super-admin</span>${stepSep}<span><b>3</b> Accéder au logiciel</span></div>
    ` : `
      <div class="fld"><label>E-mail</label><input id="a-email" type="email" placeholder="vous@cabinet.com"></div>
      <div class="fld"><label>Mot de passe</label><input id="a-pass" type="password" placeholder="Votre mot de passe"></div>
      <div class="pub-right"><button class="pub-link sm" data-pub="t-forgot">Mot de passe oublié ?</button></div>`}
    <button class="pub-cta wfull lg" id="a-go">${reg ? 'Créer mon compte' : 'Se connecter'}</button>
    </section>`)
  document.getElementById('a-go').onclick = async e => {
    const er = document.getElementById('a-err'); if (er) er.style.display = 'none'
    if (reg) {
      if (!val('a-name')) return showErr('a-err', 'Indiquez le nom de votre cabinet.')
      if (!val('a-email')) return showErr('a-err', 'Indiquez votre e-mail.')
      if (pass('a-pass').length < 8) return showErr('a-err', 'Mot de passe : 8 caractères minimum.')
      if (pass('a-pass') !== pass('a-pass2')) return showErr('a-err', 'Les mots de passe ne correspondent pas.')
    }
    const btn = e.currentTarget   // capturer AVANT le await : e.currentTarget devient null après
    spin(btn, reg ? 'Création…' : 'Connexion…')
    try {
      if (reg) { const r = await sapi('/api/account/register', { body: { name: val('a-name'), email: val('a-email'), password: pass('a-pass'), phone: val('a-phone'), city: val('a-city'), address: val('a-address') } }); setToken(r.token) }
      else { const r = await sapi('/api/account/login', { body: { email: val('a-email'), password: pass('a-pass') } }); setToken(r.token) }
      await transition(reg ? 'Création de votre espace…' : 'Connexion à votre espace…')
      portal()
    } catch (ex) { unspin(btn); showErr('a-err', ex.message) }
  }
}

// Mot de passe oublié (libre-service) : e-mail → code → nouveau mot de passe.
function forgotView(step = 1, email = '') {
  const back = `<button class="pub-link sm" data-pub="t-login">← Retour à la connexion</button>`
  if (step === 1) {
    app().innerHTML = shell(`<section class="pub-card"><h2 class="pub-h">Mot de passe oublié</h2>
      <p class="muted">Entrez l'e-mail de votre compte. Nous vous enverrons un code pour en choisir un nouveau.</p>
      <div class="err" id="a-err" style="display:none"></div>
      <div class="fld"><label>E-mail</label><input id="f-email" type="email" placeholder="vous@cabinet.com" value="${esc(email)}"></div>
      <button class="pub-cta wfull lg" id="f-send">Envoyer le code</button>
      <p class="muted center mt">${back}</p></section>`)
    document.getElementById('f-send').onclick = async e => {
      const em = val('f-email'); if (!em) return showErr('a-err', 'Entrez votre e-mail.')
      const btn = e.currentTarget
      spin(btn, 'Envoi…')
      try { const r = await sapi('/api/account/forgot', { body: { email: em } }); toast('Si un compte existe, un code a été envoyé' + (r && r.email ? ' à ' + r.email : '')); forgotView(2, em) }
      catch (ex) { unspin(btn); showErr('a-err', ex.message) }
    }
  } else {
    app().innerHTML = shell(`<section class="pub-card"><h2 class="pub-h">Nouveau mot de passe</h2>
      <p class="muted">Saisissez le code reçu par e-mail à <b>${esc(email)}</b> et votre nouveau mot de passe.</p>
      <div class="err" id="a-err" style="display:none"></div>
      <div class="fld"><label>Code reçu par e-mail</label><input id="r-code" inputmode="numeric" autocomplete="one-time-code" placeholder="6 chiffres"></div>
      <div class="fld2"><div class="fld"><label>Nouveau mot de passe</label><input id="r-pass" type="password" placeholder="8 caractères min."></div><div class="fld"><label>Confirmer</label><input id="r-pass2" type="password" placeholder="Retapez"></div></div>
      <button class="pub-cta wfull lg" id="r-go">Réinitialiser</button>
      <p class="muted center mt"><button class="pub-link sm" data-pub="t-forgot">Renvoyer un code</button> · ${back}</p></section>`)
    document.getElementById('r-go').onclick = async e => {
      if (pass('r-pass').length < 8) return showErr('a-err', 'Mot de passe : 8 caractères minimum.')
      if (pass('r-pass') !== pass('r-pass2')) return showErr('a-err', 'Les mots de passe ne correspondent pas.')
      const btn = e.currentTarget
      spin(btn, 'Réinitialisation…')
      try { const r = await sapi('/api/account/reset', { body: { email, code: val('r-code'), password: pass('r-pass') } }); setToken(r.token); await transition('Connexion à votre espace…'); portal() }
      catch (ex) { unspin(btn); showErr('a-err', ex.message) }
    }
  }
}
const val = id => (document.getElementById(id)?.value || '').trim()
const pass = id => document.getElementById(id)?.value || ''

// ── Espace abonné : abonnement, plans, paiements, super-admin ──
async function portal(preselect) {
  if (!token()) return auth('login')
  app().innerHTML = shell(`<section class="pub-card"><p class="muted">Chargement de votre espace…</p></section>`, true)
  let me
  try { me = await sapi('/api/account/me', { auth: true }) } catch (e) { if (e.status === 401) { clearToken(); return auth('login') } return app().innerHTML = shell(`<section class="pub-card"><div class="err" style="display:block">${esc(e.message)}</div></section>`, true) }
  NP_INFO = me.nowpayments || null
  const prices = await sapi('/api/prices').catch(() => ({}))
  const lic = (me.licenses || []).find(l => l.status === 'active')
  const licHtml = (me.licenses || []).length ? (me.licenses || []).map(l => `<div class="pp-lic">
      <div class="pp-lic-head"><span class="badge ${l.status === 'active' ? 'ok' : 'bad'}">${l.status === 'active' ? 'Active' : 'Expirée'}</span><b>${planLabel(l.plan)}</b><small>échéance ${fdate(l.ends_at)}</small></div>
      <div class="pp-lic-key"><code>${esc(l.key)}</code><button class="pp-copy" data-copy="${esc(l.key)}">Copier</button><button class="pp-copy alt" data-dl="${esc(l.key)}">Télécharger</button></div>
      <p class="pp-secret">${lockIcon} <b>Gardez cette clé secrète</b> — elle donne accès à votre clinique. Ne la partagez pas.</p></div>`).join('') : ''
  // Tarifs commerciaux (toujours fournis par le serveur ; défauts officiels en secours).
  const PM = Number(prices.PRICE_1M) || 20000, PY = Number(prices.PRICE_1Y) || 200000, CUR = prices.currency || 'HTG'
  const saveY = 12 * PM - PY   // économie annuelle vs 12 paiements mensuels
  const planCards = `<div class="pub-plans">
      <button class="pub-plan" data-plan="1m"><strong>Mensuel</strong><span class="pp-price">${money(PM, CUR)}</span><small>par mois · licence émise au paiement</small></button>
      <button class="pub-plan best" data-plan="1y"><span class="pp-badge">Meilleure valeur</span><strong>Annuel</strong><span class="pp-price">${money(PY, CUR)}</span><small>par an${saveY > 0 ? ` · <b>économisez ${money(saveY, CUR)}</b>` : ''}</small></button>
    </div>`
  const trialBanner = (!lic && !me.trial_used) ? `<div class="pub-trial">
      <span class="tg">Recommandé pour commencer</span>
      <h4>Essai gratuit — 15 jours</h4>
      <p>Toutes les fonctionnalités, sans carte bancaire. Votre licence est émise immédiatement.</p>
      <button class="pub-cta" data-plan="trial">Démarrer l'essai gratuit</button></div>` : ''
  const step = (n, label, sub, state) => `<li class="pp-step ${state}"><span class="pp-num">${state === 'done' ? '✓' : n}</span><div><b>${label}</b><small>${sub}</small></div></li>`
  const prov = !!me.admin_provisioned   // super-admin déjà créé : on ne redemande plus de le créer
  const clinicInitial = esc((me.clinic?.name || 'C').trim()[0] || 'C').toUpperCase()
  const daysLeft = lic ? Math.max(0, Math.ceil((new Date(lic.ends_at) - Date.now()) / 86400000)) : 0
  const statusTag = !lic ? 'Aucune licence active' : lic.plan === 'trial' ? 'Essai en cours' : lic.plan === 'free' ? 'Accès gratuit' : 'Abonnement actif'
  // En-tête « héro » de l'espace abonnement embarqué : identité clinique + statut en un coup d'œil.
  const embedHero = `<div class="pp-hero${lic ? '' : ' off'}">
      <div class="pp-hero-id"><div class="pp-avatar lg">${clinicInitial}</div>
        <div><h2>${esc(me.clinic?.name || 'Mon cabinet')}</h2><p>${esc(me.clinic?.email || '')}</p></div></div>
      <div class="pp-hero-status">
        <span class="pp-hero-tag${lic ? '' : ' warn'}">${statusTag}</span>
        ${lic ? `<div class="pp-hero-days"><b>${daysLeft}</b> jour${daysLeft > 1 ? 's' : ''} restant${daysLeft > 1 ? 's' : ''}</div>
          <small>jusqu'au ${fdate(lic.ends_at)}</small>` : `<small>Activez une formule pour utiliser le logiciel.</small>`}
      </div></div>`
  app().innerHTML = shell(`<section class="pub-portal">
    ${EMBED ? embedHero : `<div class="pp-head">
      <div class="pp-id"><div class="pp-avatar">${clinicInitial}</div><div><h2>${esc(me.clinic?.name || 'Mon cabinet')}</h2><p class="muted">${esc(me.clinic?.email || '')}</p></div></div>
    </div>
    <ol class="pp-steps">
      ${step(1, 'Activer une licence', 'Essai ou abonnement', lic ? 'done' : 'on')}
      ${step(2, 'Créer le super-admin', 'Compte propriétaire', prov ? 'done' : (lic ? 'on' : ''))}
      ${step(3, 'Accéder à ma clinique', 'Connexion au logiciel', prov ? 'on' : '')}
    </ol>`}
    <div class="err" id="p-err" style="display:none"></div>
    <div class="pub-card pp-sec">
      <h3 class="pub-ttl" style="margin-top:0">Mes licences</h3>
      ${licHtml || '<p class="muted">Aucune licence active. Démarrez votre essai ou choisissez une formule ci-dessous.</p>'}
      ${trialBanner}
      ${!lic ? `<h3 class="pub-ttl">${me.trial_used ? 'Choisir une formule' : 'Ou passez directement à un abonnement'}</h3>
        ${planCards}` : ''}
    </div>
    ${(me.payments || []).length ? `<div class="pub-card pp-sec"><h3 class="pub-ttl" style="margin-top:0">Historique des transactions</h3>
      <div class="tx-wrap"><table class="tx-tbl"><thead><tr><th>Date</th><th>Formule</th><th>Montant</th><th>Moyen</th><th>Statut</th><th>Référence</th></tr></thead><tbody>
      ${(me.payments || []).map(p => { const [sl, sc] = payStatus(p.status); return `<tr><td>${esc(fdatetime(p.paid_at || p.created_at))}</td><td>${esc(planLabel(p.plan))}</td><td>${money(p.amount, p.currency)}</td><td>${esc(payMethod(p.method))}</td><td><span class="tx-badge ${sc}">${esc(sl)}</span></td><td class="tx-ref">${esc(p.ref || ('#' + p.id))}</td></tr>` }).join('')}
      </tbody></table></div>
      <p class="muted" style="font-size:12px;margin:10px 0 0">Vérifié côté serveur. Chaque transaction correspond exactement à l'enregistrement en base.</p></div>` : ''}
    ${(lic && EMBED) ? `<div class="pub-card pp-sec"><h3 class="pub-ttl" style="margin-top:0">Renouveler ou changer de formule</h3>
      <p class="muted" style="margin:0 0 12px">Payez par MonCash ou virement. La nouvelle licence prend effet dès le paiement confirmé.</p>
      ${planCards}</div>` : ''}
    ${(lic && !EMBED && !prov) ? `<div class="pub-card pp-sec">${superAdminCard(me)}</div>` : ''}
    ${(lic && !EMBED && prov) ? `<div class="pub-card pp-sec"><div class="pub-ok"><div class="mark">✓</div><h2>Tout est prêt</h2></div>
      <p class="muted center">Votre super-admin est créé. Ouvrez le logiciel et connectez-vous.</p>
      <button class="pub-cta wfull lg" data-pub="signin">Accéder à ma clinique</button>
      ${connectHelp(false)}</div>` : ''}
    </section>`, true)
  document.querySelectorAll('[data-plan]').forEach(b => b.onclick = () => { spin(b, 'Préparation…'); choosePlan(b.dataset.plan) })
  document.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => { navigator.clipboard?.writeText(b.dataset.copy).then(() => { b.textContent = 'Copié ✓'; setTimeout(() => b.textContent = 'Copier', 1500) }).catch(() => {}) })
  document.querySelectorAll('[data-dl]').forEach(b => b.onclick = () => {
    const content = `DENTAL ASSIST — Clé de licence\r\n\r\nClinique : ${me.clinic?.name || ''}\r\nClé de licence : ${b.dataset.dl}\r\n\r\n⚠ GARDEZ CETTE CLÉ SECRÈTE — elle donne accès à votre clinique.\r\n\r\nPour ouvrir le logiciel :\r\n 1. Créez votre super-admin depuis « Mon abonnement ».\r\n 2. Connectez-vous à l'onglet « Propriétaire » avec cette clé (code par e-mail),\r\n    ou à l'onglet « Personnel » avec l'e-mail + mot de passe du super-admin.`
    const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }))
    const a = document.createElement('a'); a.href = url; a.download = `licence-dental-assist.txt`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url)
  })
  wireSuperAdmin(me)
  if (preselect) choosePlan(preselect)
}

function superAdminCard(me) {
  return `<h3 class="pub-ttl" style="margin-top:0">Créez votre compte propriétaire</h3>
    <p class="muted" style="margin:0 0 16px">C'est le compte qui ouvre et gère votre clinique.</p>
    <div class="pub-sa">
      <div class="err" id="sa-err" style="display:none"></div>
      <div class="fld"><label>E-mail</label><input id="sa-email" type="email" value="${esc(me.clinic?.email || '')}" autocomplete="email"></div>
      <div class="fld2"><div class="fld"><label>Mot de passe</label><input id="sa-pw" type="password" placeholder="12 caractères min." autocomplete="new-password"></div><div class="fld"><label>Confirmer</label><input id="sa-pw2" type="password" autocomplete="new-password"></div></div>
      <button class="pub-cta wfull" id="sa-go">Créer mon compte propriétaire</button>
      ${connectHelp(true)}
    </div>`
}
// Guide pas-à-pas « comment me connecter ensuite » (interactif, repliable).
function connectHelp(open) {
  return `<details class="pub-help"${open ? ' open' : ''}><summary>Comment me connecter ensuite ?</summary>
    <ol class="pub-guide">
      <li><b>Ouvrez le logiciel</b> de la clinique — bouton <b>« Accéder à ma clinique »</b>.</li>
      <li><b>Deux façons d'entrer :</b>
        <ul><li><b>Onglet Personnel</b> — votre e-mail + le mot de passe choisi ici <span class="tagrec">recommandé</span></li>
        <li><b>Onglet Propriétaire</b> — votre clé de licence ; un code de confirmation est envoyé par e-mail</li></ul></li>
      <li><b>Première connexion</b> — confirmez votre e-mail avec le code reçu, puis activez la double authentification si elle est demandée.</li>
      <li><b>Mot de passe oublié ?</b> — sur l'écran de connexion, le lien <b>« Mot de passe oublié ? »</b> vous envoie un code par e-mail.</li>
    </ol></details>`
}
function wireSuperAdmin(me) {
  const g = document.getElementById('sa-go'); if (!g) return
  g.onclick = async () => {
    const email = val('sa-email'), pw = pass('sa-pw'), pw2 = pass('sa-pw2')
    const er = document.getElementById('sa-err'); if (er) er.style.display = 'none'
    if (pw.length < 12) return showErr('sa-err', 'Mot de passe : 12 caractères minimum.')
    if (pw !== pw2) return showErr('sa-err', 'Les mots de passe ne correspondent pas.')
    g.disabled = true
    try {
      const r = await sapi('/api/account/provision-admin', { auth: true, body: { email, password: pw } })
      app().innerHTML = shell(`<section class="pub-card">
        <div class="pub-ok"><div class="mark">✓</div><h2>Super-admin ${r.created ? 'créé' : 'déjà actif'}</h2></div>
        <p class="muted center">Dernière étape pour entrer dans le logiciel.</p>
        <div class="pub-note"><span class="ic">${infoIcon}</span><div>Cliquez sur <b>Accéder à ma clinique</b>, onglet <b>Personnel</b>, puis connectez-vous avec :<br><b>${esc(email)}</b> + le mot de passe que vous venez de choisir.<br><span class="muted">(Autre possibilité : onglet Propriétaire avec la clé ci-dessous + un code e-mail.)</span></div></div>
        <div class="fld"><label>Votre clé de licence (à garder secrète)</label><code class="pub-key">${esc(r.license_key)}</code></div>
        <button class="pub-cta wfull lg" data-pub="signin">Accéder à ma clinique</button></section>`, true)
    } catch (e) { g.disabled = false; showErr('sa-err', e.message) }
  }
}

async function choosePlan(plan) {
  try {
    const r = await sapi('/api/account/plan', { auth: true, body: { plan } })
    if (r.license_key) return portal()
    if (r.needs_payment) return pay(plan, r.amount, r.currency)
    portal()
  } catch (e) { unspinAll(); if (e.status === 401) { clearToken(); auth('login') } else showErr('p-err', e.message) }
}

function pay(plan, amount, currency) {
  const mcIcon = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="rgba(255,255,255,.2)"/><path d="M9.5 7.5l6 4.5-6 4.5z" fill="#fff"/></svg>`
  const bankIcon = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10l9-5 9 5"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8"/><path d="M3 20h18"/></svg>`
  const cryptoIcon = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 8h4a2 2 0 0 1 0 4h-4m0 0h4.3a2 2 0 0 1 0 4H9.5m0-8V6.5m0 11V16m2-9.5V6m0 12v-.5"/></svg>`
  const arr = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>`
  const cryptoOn = !!(NP_INFO && NP_INFO.enabled)
  const cryptoBtn = cryptoOn ? `<button class="pay-method crypto" id="pay-np"><span class="pm-ic">${cryptoIcon}</span><span class="pm-tx"><b>Payer en crypto</b><small>Bitcoin, USDT et autres — via NOWPayments</small></span><span class="pm-arr">${arr}</span></button>` : ''
  app().innerHTML = shell(`<section class="pub-card pay-card">
    <div class="pay-head"><span class="pay-tag">Abonnement</span><h2>${esc(planLabel(plan))}</h2>
      <div class="pay-amount">${money(amount, currency)}</div>
      <p class="muted">Votre clé de licence est générée <b>dès le paiement confirmé</b>, jamais avant.</p></div>
    <div class="err" id="pay-err" style="display:none"></div>
    <button class="pay-method moncash" id="pay-mc"><span class="pm-ic">${mcIcon}</span><span class="pm-tx"><b>Payer avec MonCash</b><small>Paiement mobile instantané</small></span><span class="pm-arr">${arr}</span></button>
    <button class="pay-method vir" id="pay-vir"><span class="pm-ic">${bankIcon}</span><span class="pm-tx"><b>Virement bancaire</b><small>Payer par virement, avec preuve à joindre</small></span><span class="pm-arr">${arr}</span></button>
    ${cryptoBtn}
    <p class="muted center mt"><button class="pub-link" data-pub="portal">← Retour à mon espace</button></p></section>`)
  const mc = document.getElementById('pay-mc'), vir = document.getElementById('pay-vir')
  mc.onclick = async () => { spin(mc, 'Connexion à MonCash…')
    try { const p = await sapi('/api/account/pay/moncash', { auth: true, body: { plan } }); location.href = p.redirectUrl }
    catch (ex) { unspin(mc); showErr('pay-err', ex.message) } }
  vir.onclick = async () => { spin(vir, 'Ouverture…')
    try { const v = await sapi('/api/account/pay/virement', { auth: true, body: { plan } }); bank(v, plan) } catch (ex) { unspin(vir); showErr('pay-err', ex.message) } }
  const np = document.getElementById('pay-np')
  if (np) np.onclick = async () => { spin(np, 'Préparation du paiement crypto…')
    try { const p = await sapi('/api/account/pay/nowpayments', { auth: true, body: { plan } }); location.href = p.invoice_url }
    catch (ex) { unspin(np); showErr('pay-err', ex.message) } }
}

async function bank(v, plan) {
  let accounts = []; try { accounts = await sapi('/api/bank-accounts') } catch {}
  const ref = v.reference || v.ref || ''
  const copyBtn = (val, lbl) => `<button class="vir-copy" data-vcopy="${esc(val)}" title="Copier ${esc(lbl)}">${copyIc}</button>`
  const acctCard = b => {
    const rows = [
      ['Banque', b.bank_name, false],
      ['Type de compte', b.account_type || '—', false],
      ['N° de compte', b.number, true],
      ['Titulaire', b.holder, false],
      ['Devise', b.currency || 'HTG', false]
    ].filter(r => r[1] && r[1] !== '—' || r[0] === 'Type de compte')
    return `<div class="vir-acct">
      <div class="vir-acct-top"><span class="vir-bankname">${esc(b.bank_name)}</span>${b.account_type ? `<span class="vir-chip">${esc(b.account_type)}</span>` : ''}</div>
      <dl class="vir-rows">${rows.map(([k, val, cp]) => `<div class="vir-row"><dt>${esc(k)}</dt><dd>${cp ? `<span class="vir-num">${esc(val)}</span>${copyBtn(val, k)}` : esc(val)}</dd></div>`).join('')}</dl>
    </div>`
  }
  app().innerHTML = shell(`<section class="pub-card vir-card">
    <div class="vir-head">
      <span class="vir-ic">${bankBigIc}</span>
      <h2>Virement bancaire</h2>
      <p class="muted">Effectuez le virement du montant exact, puis téléversez la preuve. Votre licence s'active dès la vérification par le support.</p>
    </div>
    <div class="vir-summary">
      <div class="vir-sum-item"><span>Formule</span><b>${esc(planLabel(plan))}</b></div>
      <div class="vir-sum-item big"><span>Montant à virer</span><b>${money(v.amount, v.currency)}</b></div>
      <div class="vir-sum-item"><span>Référence à indiquer</span><b class="vir-refline">${esc(ref)} ${ref ? copyBtn(ref, 'la référence') : ''}</b></div>
    </div>
    <div class="vir-note">${infoIcon}<span>Indiquez impérativement la référence <b>${esc(ref)}</b> dans le motif du virement : elle permet d'associer votre paiement à votre compte.</span></div>
    <h3 class="vir-ttl">Compte${accounts.length > 1 ? 's' : ''} où effectuer le virement</h3>
    ${accounts.length ? accounts.map(acctCard).join('') : '<p class="muted">Les coordonnées bancaires vous seront communiquées par le support.</p>'}
    <div class="err" id="pay-err" style="display:none"></div>
    <div class="vir-upload">
      <label class="vir-ttl2">Preuve de virement <small>(photo, capture ou PDF)</small></label>
      <input id="vir-file" type="file" accept="image/*,application/pdf" class="vir-file">
    </div>
    <button class="pub-cta wfull lg" id="vir-send">Envoyer la preuve</button>
    <p class="muted center mt"><button class="pub-link" data-pub="portal">← Retour à mon espace</button></p></section>`)
  document.querySelectorAll('[data-vcopy]').forEach(b => b.onclick = () => {
    navigator.clipboard?.writeText(b.dataset.vcopy).then(() => { b.classList.add('ok'); const o = b.innerHTML; b.innerHTML = checkIc; setTimeout(() => { b.innerHTML = o; b.classList.remove('ok') }, 1400) }).catch(() => {})
  })
  document.getElementById('vir-send').onclick = async e => {
    const f = document.getElementById('vir-file').files[0]
    if (!f) return showErr('pay-err', 'Choisissez le fichier de preuve.')
    const btn = e.currentTarget
    spin(btn, 'Envoi…')
    try {
      const b64 = await new Promise((res, rej) => { const rd = new FileReader(); rd.onload = () => res(rd.result); rd.onerror = rej; rd.readAsDataURL(f) })
      await sapi('/api/account/pay/proof', { auth: true, body: { payment_id: v.payment_id, filename: f.name, contentType: f.type, dataBase64: b64 } })
      app().innerHTML = shell(`<section class="pub-card"><div class="pub-ok"><div class="mark">✓</div><h2>Preuve envoyée</h2></div><p class="muted center">Merci. Votre paiement sera vérifié par le support ; votre licence s'activera après confirmation.</p><button class="pub-cta wfull" data-pub="portal">Retour à mon espace</button></section>`)
    } catch (ex) { unspin(btn); showErr('pay-err', ex.message) }
  }
}

// Navigation déléguée (data-pub) — plus aucune page marketing, tout vit dans le logiciel.
const toClinicLogin = () => { location.hash = '#connexion'; if (window.DL_showClinicLogin) window.DL_showClinicLogin() }
function onClick(e) {
  const el = e.target.closest && e.target.closest('[data-pub]'); if (!el) return
  const a = el.getAttribute('data-pub'); e.preventDefault()
  if (a === 'create' || a === 't-register') return auth('register')
  if (a === 'login' || a === 'portal') return portal()
  if (a === 't-login') return auth('login')
  if (a === 't-forgot') return auth('forgot')
  if (a === 'logout') { clearToken(); return toClinicLogin() }
  if (a === 'signin') return toClinicLogin()
}

export function mountPublic(view = 'account') {
  EMBED = false; MOUNT_ID = 'app'
  document.removeEventListener('click', onClick); document.addEventListener('click', onClick)
  if (view === 'portal') return token() ? portal() : auth('login')
  return token() ? portal() : auth('register')
}

// Monte l'espace abonnement À L'INTÉRIEUR du logiciel (zone #view), avec la barre latérale.
export function mountInApp(elId = 'view') {
  EMBED = true; MOUNT_ID = elId
  document.removeEventListener('click', onClick); document.addEventListener('click', onClick)
  return token() ? portal() : auth('login')
}
