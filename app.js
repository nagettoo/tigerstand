const icons = {
  ticket: '<path d="M4 6h16v3a3 3 0 0 0 0 6v3H4v-3a3 3 0 0 0 0-6zM14 6v2m0 3v2m0 3v2"/>',
  chart: '<path d="M4 4v16h16M7 15l4-5 4 2 5-6m-4 0h4v4"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>'
};
document.querySelectorAll('[data-icon]').forEach(node => {
  node.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[node.dataset.icon] + '</svg>';
});

const key = 'tigerstand-demo-v1';
let saved;
try { saved = JSON.parse(localStorage.getItem(key)); } catch { saved = null; }
const state = saved ?? {};
const ticketEvents = [
  {id:'w-final1', title:'UST vs. NU', sport:'Women’s basketball · Finals Game 1', date:'Dec 13'},
  {id:'w-final2', title:'UST vs. NU', sport:'Women’s basketball · Finals Game 2', date:'Dec 16'},
  {id:'cheerdance', title:'Cheerdance Competition', sport:'UAAP Cheerdance', date:'Sample release'}
];
state.tickets ??= {};
if (state.ticket) {
  state.tickets.cheerdance ??= state.ticket;
  delete state.ticket;
}
const seatSections = ['Patron', 'Lower Box', 'Upper Box', 'Gen Ad'];
state.accounts ??= {};
const ustEmail = /^[^@\s]+@ust\.edu\.ph$/i;
let student = sessionStorage.getItem('tigerstand-student');
if (!student || !Object.hasOwn(state.accounts, student)) student = null;
let authReturn = null;
const ticketStore = () => student ? state.accounts[student].tickets : {};

let currentEvent = ticketEvents[0];
function save() {
  try { localStorage.setItem(key, JSON.stringify(state)); } catch { /* Keep the current session usable. */ }
  renderTicketDesk();
  document.querySelector('#account-label').textContent = student ? 'Account' : 'Log in';
}
function renderTicketDesk() {
  const labels = {wait:'Waitlisted',offer:'Offer available',ready:'Ready for pickup',claimed:'Redeemed',expired:'Offer expired'};
  document.querySelector('#ticket-events').innerHTML = ticketEvents.map(event => {
    const status = ticketStore()[event.id]?.status;
    const [sport, stage] = event.sport.split(' · ');
    return '<article class="event-ticket"><div class="board-label"><span class="event-date">' + event.date + '</span><span>' + (labels[status] ?? 'Queue open') + '</span></div><h3>' + event.title + '</h3><p class="event-sport"><strong>' + sport + '</strong>' + (stage ? '<span>' + stage + '</span>' : '') + '</p><button class="button primary" data-open="ticket" data-event="' + event.id + '">' + (status ? 'View pass' : 'Join queue') + ' →</button></article>';
  }).join('');
}
save();

const panel = document.querySelector('#panel');
const content = document.querySelector('#panel-content');
const title = document.querySelector('#panel-title');
let view;
let opener;
const slots = ['10:00–10:20 AM', '12:00–12:20 PM', '3:00–3:20 PM'];
const resultURL = new URL(location.href);
const wins = ['g1', 'g2'].map((key, index) => {
  const value = resultURL.searchParams.get(key);
  return value === 'W' ? true : value === 'L' ? false : state.scenario?.[index] ?? true;
});

function renderTicket() {
  title.textContent = 'Ticket queue';
  const ticket = ticketStore()[currentEvent.id];
  const staff = '<footer class="queue-footer"><span>Simulated ticket release</span><button class="text-button" data-action="staff-view">Open IPEA staff demo →</button></footer>';
  const offerExpired = ticket?.status === 'offer' && Date.now() >= ticket.deadline;
  if (offerExpired) { ticket.status = 'expired'; save(); }
  const [sport,stage] = currentEvent.sport.split(' · ');
  const [month,day] = currentEvent.id === 'cheerdance' ? ['Demo', ''] : currentEvent.date.split(' ');
  const section = seatSections.find(name => name === ticket?.section);
  const sectionLabel = section ? '<div class="queue-section"><span>Seat section</span><strong>' + section + '</strong></div>' : '';
  const eventPass = `<div class="queue-event">
    <div class="queue-event-info">
      <img src="assets/ust.svg" alt="" width="38" height="38">
      <h3>${currentEvent.title}</h3>
      <p class="queue-event-sport"><strong>${sport}</strong>${stage ? '<span>' + stage + '</span>' : ''}</p>
    </div>
    <div class="queue-stub">
      <span class="queue-month">${month}</span>
      ${day ? '<strong class="queue-day">' + day + '</strong>' : ''}
      <span class="queue-stub-label">${day ? 'Game day' : 'Release'}</span>
    </div>
  </div>`;
  const activeStep = {offer:1,ready:2,claimed:3}[ticket?.status] ?? 0;
  const steps = ['Queue', 'Offer', 'Pickup'];
  const progress = '<ol class="queue-steps" aria-label="Ticket progress">' + steps.map((step, index) => {
    const reached = index < activeStep;
    return '<li class="' + (reached ? 'complete' : index === activeStep ? 'current' : '') + '"' +
      (index === activeStep ? ' aria-current="step"' : '') + '><span aria-hidden="true">' +
      (reached ? '✓' : '0' + (index + 1)) + '</span>' + step + '</li>';
  }).join('') + '</ol>';
  const stages = {
    wait: '<div class="summary"><strong>Waitlisted · #2</strong><br>Your place is saved on this device.</div><div class="panel-bottom"><button class="button primary" data-action="advance">Simulate ticket becoming available</button><button class="button secondary" data-action="release">Leave queue</button></div>',
    offer: '<div class="summary"><strong>Offer available</strong><br>Accept by <b class="offer-deadline">' + new Date(ticket?.deadline ?? 0).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}) + '</b> (device time). Choose an IPEA pickup window.</div><label class="form-label">Pickup window<select id="pickup">' + slots.map((slot, i) => '<option value="' + i + '">' + slot + '</option>').join('') + '</select></label><div class="panel-bottom"><button class="button primary" data-action="accept">Accept offer</button><button class="button secondary" data-action="release">Decline</button></div>',
    ready: '<div class="summary"><strong>Ready for pickup</strong><div class="pickup-details"><span>IPEA counter</span><b>' + slots[ticket?.slot] + '</b></div><span class="code">' + (ticket?.code ?? '') + '</span><br><span class="fine">Show this demo code to staff at pickup.</span></div><button class="button secondary" data-action="release">Release reservation</button>',
    claimed: '<div class="summary"><strong>Claim redeemed</strong><br>IPEA staff marked the demo ticket as picked up.</div><button class="button secondary" data-action="release">Reset ticket demo</button>',
    expired: '<div class="summary"><strong>Offer expired</strong><br>The sample ticket was released to the next student.</div>'
  };
  const seatPicker = `<form id="queue-join-form" class="queue-join">
    <fieldset><legend>Select your seat section</legend><div class="seat-options">
      ${seatSections.map(name => '<label><input type="radio" name="section" required value="' + name + '"' + (name === section ? ' checked' : '') + '><span>' + name + '</span></label>').join('')}
    </div></fieldset>
    <button class="button primary" type="submit">${ticket?.status === 'expired' ? 'Rejoin demo queue' : 'Join demo queue'} <span aria-hidden="true">→</span></button>
  </form>`;
  const canJoin = !ticket || ticket.status === 'expired';
  const status = stages[ticket?.status] ?? '<div class="summary"><strong>Queue open</strong><p>One ticket per student. Choose a section to join its demo waitlist.</p></div>';
  content.innerHTML = '<div class="queue-dialog">' + eventPass + progress + (canJoin ? '' : sectionLabel) +
    '<div class="queue-state">' + status + (canJoin ? seatPicker : '') + '</div>' + staff + '</div>';
}
function renderStaff() {
  title.textContent = 'IPEA staff demo';
  const ticket = ticketStore()[currentEvent.id];
  const section = seatSections.find(name => name === ticket?.section);
  content.innerHTML = '<p>' + currentEvent.title + ' · ' + (section ?? 'One sample ticket') + '</p><div class="summary"><strong>' +
    ({ready:'1 reserved', offer:'1 offer pending', claimed:'1 redeemed'}[ticket?.status] ?? '0 reserved or redeemed') +
    '</strong><br>Redeem the reservation using the code from My Pass.</div>' +
    '<form id="redeem-form" class="stack"><label class="form-label">Claim code<input id="claim-code" required maxlength="10" autocomplete="off" placeholder="e.g. TS-1234"></label><div><button class="button primary" ' + (ticket?.status === 'ready' ? '' : 'disabled') + '>Redeem claim</button></div><div class="feedback" role="status"></div></form><button class="text-button" data-action="ticket-view">← Back to My Pass</button>';
}
function renderScenario(message = '') {
  title.textContent = 'Scenario board';
  const ustWins = 6 + wins.filter(Boolean).length;
  const teams = [
    {team:'UP', wins:10}, {team:'DLSU', wins:9 - Number(wins[0])},
    {team:'NU', wins:9}, {team:'FEU', wins:7 - Number(wins[1])}, {team:'UST', wins:ustWins}
  ].sort((a,b) => b.wins - a.wins);
  const ahead = teams.filter(team => team.wins > ustWins).length;
  const tied = teams.filter(team => team.wins === ustWins).length > 1;
  const outcome = ahead >= 4 ? 'UST misses the Final Four' : ahead === 3 && tied ? 'UST ties for fourth' : 'UST reaches the Final Four';
  content.innerHTML = '<p class="scenario-context">Men’s basketball</p><div class="projection summary" aria-live="polite"><div><span>Projected finish</span><strong>' + outcome + '</strong><small>' +
    (ahead === 3 && tied ? 'A fourth-place tie goes to the competition’s tiebreak rules.' : 'Based on the two results below.') +
    '</small></div><b aria-label="Projected record">' + ustWins + '–' + (14 - ustWins) + '</b></div>' +
    '<div class="scenario-fixtures">' +
    ['DLSU', 'FEU'].map((team,i) => '<div class="choice-row"><strong>UST vs. ' + team + '</strong>' +
    [true,false].map(won => '<button class="choice" data-action="scenario-pick" data-game="' + i + '" data-value="' + won + '" aria-pressed="' + (won === wins[i]) + '" aria-label="UST ' + (won ? 'win' : 'loss') + ' against ' + team + '">' + (won ? 'Win' : 'Loss') + '</button>').join('') + '</div>').join('') + '</div>' +
    '<table class="projection-table"><caption>Projected standings</caption><thead><tr><th>Rank</th><th>Team</th><th>Wins</th></tr></thead><tbody>' + teams.map(team => '<tr class="' + (team.team === 'UST' ? 'highlight' : '') + '"><td>' + (teams.findIndex(other => other.wins === team.wins) + 1) + '</td><td>' + team.team + '</td><td>' + team.wins + '</td></tr>').join('') +
    '</tbody></table><div class="panel-bottom"><button class="button primary" data-action="share">Copy scenario link</button></div><p class="feedback" role="status">' + message + '</p>';
}

function renderPasses() {
  title.textContent = 'My passes';
  const entries = ticketEvents.filter(event => ticketStore()[event.id]);
  content.innerHTML = entries.length ? '<div class="stack">' + entries.map(event => '<button class="button secondary" data-open="ticket" data-event="' + event.id + '">' + event.title + ' · ' + event.date + (seatSections.includes(ticketStore()[event.id].section) ? ' · ' + ticketStore()[event.id].section : '') + ' →</button>').join('') + '</div>' : '<p>You have no demo passes yet.</p><a class="button primary" href="#tickets" data-action="browse-tickets">Browse ticket releases</a>';
}
function renderAuth(signup = false) {
  title.textContent = signup ? 'Create your account' : 'Log in';
  content.innerHTML = `<div class="auth-intro"><img src="assets/ust.svg" alt="" width="45" height="45"><p>Use your UST email to access the ticket queue and your passes.</p></div>
    <div class="auth-tabs" aria-label="Account action">
      <button class="choice" data-action="auth-login" aria-pressed="${!signup}">Log in</button>
      <button class="choice" data-action="auth-signup" aria-pressed="${signup}">Sign up</button>
    </div>
    <form id="account-form" class="stack" data-mode="${signup ? 'signup' : 'login'}">
      <label class="form-label">UST email<input type="email" name="email" placeholder="you@ust.edu.ph" autocomplete="email" required maxlength="254" aria-describedby="account-note account-feedback"></label>
      <button type="submit" class="button primary">${signup ? 'Create demo account' : 'Log in to demo'}</button>
      <div id="account-feedback" class="feedback" role="status"></div>
      <p id="account-note" class="fine">This demo checks the email domain. Accounts and passes are stored in this browser. Email ownership is unverified.</p>
    </form>`;
}
function renderAccount() {
  if (!student) { renderAuth(); return; }
  title.textContent = 'Your account';
  content.innerHTML = '<div class="summary"><strong>UST email</strong><p class="account-email"></p></div><div class="panel-bottom"><button class="button primary" data-open="passes">My passes</button><button class="button secondary" data-action="logout">Log out</button></div>';
  content.querySelector('.account-email').textContent = student;
}
function open(name) {
  if (!student && ['ticket', 'staff', 'passes'].includes(name)) {
    authReturn = name;
    name = 'account';
  }
  view = name;
  ({ticket:renderTicket, staff:renderStaff, passes:renderPasses, scenario:renderScenario, account:renderAccount})[name]();
  if (!panel.open) panel.showModal();
}
document.addEventListener('click', event => {
  const button = event.target.closest('[data-open]');
  if (!button) return;
  if (!panel.open) { opener = button; authReturn = null; }
  if (button.dataset.event) currentEvent = ticketEvents.find(item => item.id === button.dataset.event);
  if (button.hasAttribute('data-scenario-game')) {
    wins[Number(button.dataset.scenarioGame)] = button.dataset.scenarioResult === 'true';
    state.scenario = [...wins];
    save();
  }
  open(button.dataset.open);
});
document.querySelector('#close-panel').addEventListener('click', () => panel.close());
panel.addEventListener('close', () => { if (opener?.isConnected) opener.focus(); else document.querySelector('.pass').focus({preventScroll:true}); });
panel.addEventListener('submit', event => {
  if (event.target.id === 'account-form') {
    event.preventDefault();
    const form = event.target;
    const email = new FormData(form).get('email').trim().toLowerCase();
    const signup = form.dataset.mode === 'signup';
    const feedback = form.querySelector('.feedback');
    if (!ustEmail.test(email)) { feedback.textContent = 'Use an email ending in @ust.edu.ph.'; return; }
    const exists = Object.hasOwn(state.accounts, email);
    if (signup && exists) { feedback.textContent = 'This demo account already exists. Choose Log in.'; return; }
    if (!signup && !exists) { feedback.textContent = 'No demo account for this email. Choose Sign up.'; return; }
    if (signup) {
      state.accounts[email] = {tickets: Object.keys(state.accounts).length ? {} : state.tickets};
      state.tickets = {};
    }
    student = email;
    sessionStorage.setItem('tigerstand-student', email);
    const nextView = authReturn ?? 'account';
    authReturn = null;
    save();
    open(nextView);
    content.querySelector('input, button, a')?.focus();
    return;
  }
  if (event.target.id === 'queue-join-form') {
    event.preventDefault();
    const section = new FormData(event.target).get('section');
    if (!seatSections.includes(section)) return;
    ticketStore()[currentEvent.id] = {status:'wait', section};
    save();
    renderTicket();
    content.querySelector('[data-action="advance"]').focus();
    return;
  }
  if (event.target.id !== 'redeem-form') return;
  event.preventDefault();
  if (ticketStore()[currentEvent.id]?.status !== 'ready' || document.querySelector('#claim-code').value.trim().toUpperCase() !== ticketStore()[currentEvent.id].code) {
    content.querySelector('.feedback').textContent = 'That code does not match an active reservation.';
    return;
  }
  ticketStore()[currentEvent.id].status = 'claimed';
  save();
  open('ticket');
});

const actions = {
  'auth-login': () => { renderAuth(); content.querySelector('input').focus(); },
  'auth-signup': () => { renderAuth(true); content.querySelector('input').focus(); },
  logout: () => {
    student = null;
    authReturn = null;
    sessionStorage.removeItem('tigerstand-student');
    save();
    renderAuth();
    content.querySelector('input').focus();
  },
  'browse-tickets': () => panel.close(),
  'staff-view': () => open('staff'),
  'ticket-view': () => open('ticket'),
  release: () => { delete ticketStore()[currentEvent.id]; save(); renderTicket(); },
  advance: () => {
    ticketStore()[currentEvent.id] = {...ticketStore()[currentEvent.id], status:'offer', deadline:Date.now() + 15 * 60 * 1000};
    save();
    renderTicket();
  },
  accept: () => {
    if (ticketStore()[currentEvent.id].deadline > Date.now()) {
      ticketStore()[currentEvent.id] = {...ticketStore()[currentEvent.id], status:'ready', slot:Number(document.querySelector('#pickup').value), code:'TS-' + Math.floor(1000 + Math.random() * 9000)};
      save();
    }
    renderTicket();
  },
  'scenario-pick': button => {
    wins[Number(button.dataset.game)] = button.dataset.value === 'true';
    state.scenario = [...wins];
    save();
    renderScenario();
    content.querySelector('[data-game="' + button.dataset.game + '"][data-value="' + button.dataset.value + '"]').focus();
  },
  share: async () => {
    const url = new URL(location.href);
    wins.forEach((won, i) => url.searchParams.set('g' + (i + 1), won ? 'W' : 'L'));
    url.hash = 'scenarios';
    try {
      await navigator.clipboard.writeText(url.href);
      if (panel.open && view === 'scenario') content.querySelector('.feedback').textContent = 'Scenario link copied.';
    } catch {
      if (panel.open && view === 'scenario') {
        const input = document.createElement('input');
        input.readOnly = true;
        input.value = url.href;
        input.setAttribute('aria-label', 'Scenario link');
        content.querySelector('.feedback').replaceChildren(input);
        input.select();
      }
    }
  }
};
content.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (button) actions[button.dataset.action](button);
});

function activeNav() {
  const currentSection = location.hash || '#home';
  const hash = ['#tickets', '#schedule'].includes(currentSection) ? '#tickets-and-schedule' : currentSection;
  document.querySelectorAll('nav a').forEach(link => {
    const active = link.hash === hash;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('hashchange', activeNav);
activeNav();
if (resultURL.searchParams.has('g1') || resultURL.searchParams.has('g2')) open('scenario');
