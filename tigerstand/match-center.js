const tournamentSource = (sport, season) => 'https://en.wikipedia.org/wiki/UAAP_Season_' + season + '_' + sport + '_tournaments';
const dateLabel = iso => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', {month:'short', day:'numeric', timeZone:'UTC'});
const sportLabel = (sport, division) => division + (division.endsWith('s') ? '’ ' : '’s ') + sport;
const scoresFor = (periods, sport) => [0,1].map(side => periods.reduce((sum, pair) =>
  sum + (sport === 'volleyball' ? Number(pair[side] > pair[1-side]) : pair[side]), 0));
const sportFilter = document.querySelector('#game-sport');
const games = document.querySelector('#games');
let gameStatus = 'all';

function renderGames() {
  const filtered = gameData.filter(game => (sportFilter.value === 'all' || game[3] === sportFilter.value) &&
    (gameStatus === 'all' || Boolean(game[9]) === (gameStatus === 'final')));
  games.innerHTML = filtered.length ? filtered.map(([id,date,time,sport,division,season,opponent,venue,stage,periods]) => {
    const score = periods && scoresFor(periods,sport);
    const description = periods ? (score[0] > score[1] ? 'UST win' : 'UST loss') : venue;
    return `<article class="game-row" data-sport="${sport}">
      <header class="game-category">
        <strong class="game-sport">${sportLabel(sport,division)}</strong>
        <span class="game-season">Season <b>${season}</b></span>
      </header>
      <div class="game-day"><time datetime="${date}">${dateLabel(date)}</time><span>${periods ? 'Final' : time}</span></div>
      <div class="game-info"><strong>UST vs. ${opponent}</strong><div class="game-detail"><span>${stage}</span><strong>${description}</strong></div></div>
      <div class="game-action">
        ${score ? '<strong>' + score.join('–') + '</strong>' : ''}
        <button class="game-link" data-match="${id}">${periods ? 'Box score' : 'Details'}</button>
      </div>
    </article>`;
  }).join('') : '<p class="empty">No matches in this snapshot for those filters. <a href="https://uaap.org/schedule">Check the UAAP calendar ↗</a></p>';
}
document.querySelector('#game-tabs').addEventListener('click', event => {
  const tab = event.target.closest('[data-status]');
  if (!tab) return;
  gameStatus = tab.dataset.status;
  document.querySelectorAll('[data-status]').forEach(button => button.setAttribute('aria-pressed',String(button === tab)));
  renderGames();
});
sportFilter.addEventListener('change',renderGames);
renderGames();

document.querySelector('#schedule').addEventListener('click', event => {
  const button = event.target.closest('[data-match]');
  if (!button) return;
  const [id,date,time,sport,division,season,opponent,venue,stage,periods,leaders] = gameData.find(game => game[0] === button.dataset.match);
  opener = button;
  view = 'match';
  title.textContent = periods ? 'Box score' : 'UST vs. ' + opponent;
  const matchHeader = `<div class="scoreboard-meta">
    <div class="match-competition"><strong>${sportLabel(sport,division)}</strong><span class="game-season">Season <b>${season}</b></span></div>
    <span class="match-stage">${stage}</span>
  </div>`;
  const matchLocation = `<div class="scoreboard-venue">
    <div><span>Game day</span><time datetime="${date}">${dateLabel(date)}, ${date.slice(0,4)}</time><strong>${time}</strong></div>
    <div><span>Venue</span><strong>${venue}</strong></div>
  </div>`;
  content.innerHTML = `<section class="box-scoreboard" aria-label="Match details">${matchHeader}${matchLocation}</section>`;
  if (periods) {
    const score = scoresFor(periods,sport);
    const label = sport === 'volleyball' ? 'Set' : 'Quarter';
    const statLink = volleyballReports[id];
    const teams = ['UST', opponent];
    const outcome = score[0] > score[1] ? 'UST wins' : score[0] < score[1] ? opponent + ' wins' : 'Draw';
    const scoreCards = teams.map((team, side) => `<div class="scoreboard-team${score[side] > score[1-side] ? ' winner' : ''}">
      <span>${team}</span><strong>${score[side]}</strong>
    </div>`);
    content.innerHTML = `<section class="box-scoreboard" aria-label="${teams.join(' versus ')} final score">
      ${matchHeader}
      <div class="scoreboard-result">${scoreCards[0]}<div class="scoreboard-status"><strong>Final</strong><span>${outcome}</span></div>${scoreCards[1]}</div>
      ${matchLocation}
    </section>`;
    content.insertAdjacentHTML('beforeend','<table class="box-table"><caption>' + label + ' scoring · Final</caption><thead><tr><th scope="col">Team</th>' + periods.map((_,i) => '<th scope="col" aria-label="' + label + ' ' + (i+1) + '">' + (sport === 'volleyball' ? 'S' : 'Q') + (i+1) + '</th>').join('') + '<th scope="col">Total</th></tr></thead><tbody>' + ['UST',opponent].map((team,side) => '<tr><th scope="row">' + team + '</th>' + periods.map(pair => '<td>' + pair[side] + '</td>').join('') + '<td><strong>' + score[side] + '</strong></td></tr>').join('') + '</tbody></table>');
    if (leaders) content.insertAdjacentHTML('beforeend','<table class="box-leaders"><caption>Selected player leaders</caption><tbody>' + leaders.map(([name,stat]) => '<tr><th scope="row">' + name + '</th><td>' + stat + '</td></tr>').join('') + '</tbody></table>');
    if (statLink) content.insertAdjacentHTML('beforeend','<div class="panel-bottom"><a class="button primary" href="https://uaapvolleyball.livestats.ph/tournaments/uaap-volleyball-season-88-' + statLink[1] + '-s?game_id=' + statLink[0] + '" target="_blank" rel="noopener">Full match stats ↗</a><a class="button secondary" href="https://pbs.twimg.com/media/' + statLink[2] + '?format=jpg&amp;name=large" target="_blank" rel="noopener">Player stat sheet ↗</a></div>');
  } else {
    content.insertAdjacentHTML('beforeend','<p>Scheduled fixture. Check the latest league announcements before traveling.</p><button class="button primary" data-open="ticket" data-event="' + id + '">Open demo ticket queue</button>');
  }
  content.insertAdjacentHTML('beforeend','<p class="fine"><a class="text-button" href="' + tournamentSource(sport,season) + '" target="_blank" rel="noopener">Tournament source ↗</a></p>');
  panel.showModal();
});

const rankingSeason = document.querySelector('#ranking-season');
const rankingSport = document.querySelector('#ranking-sport');
const rankings = document.querySelector('#rankings');
function renderRankings() {
  const [sport,division] = rankingSport.value.split('|');
  const season = rankingSeason.value === 'latest' ? [89,88,87].find(number => standingsData[number + '|' + rankingSport.value]) : rankingSeason.value;
  const rows = standingsData[season + '|' + rankingSport.value];
  if (!rows) {
    rankings.innerHTML = '<p class="empty">No ' + sportLabel(sport,division) + ' standings in this season’s snapshot.</p>';
    return;
  }
  rankings.innerHTML = '<div class="ranking-meta"><strong class="ranking-sport">' + sportLabel(sport,division) + '</strong><span class="game-season">Season <b>' + season + '</b></span></div><table class="standings-table"><thead><tr><th scope="col">Pos</th><th scope="col">Team</th><th scope="col">W</th><th scope="col">L</th></tr></thead><tbody>' + rows.map(({rank,team,w,l}) => '<tr' + (team.startsWith('UST') ? ' class="ust-row"' : '') + '><td>' + rank + '</td><th scope="row">' + team + '</th><td>' + w + '</td><td>' + l + '</td></tr>').join('') + '</tbody></table><a class="source-link" href="' + tournamentSource(sport,season) + '">Standings source ↗</a>';
}
rankingSeason.addEventListener('change',renderRankings);
rankingSport.addEventListener('change',renderRankings);
renderRankings();
