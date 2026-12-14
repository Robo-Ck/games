
async function loadStats() {
  const res = await fetch('/api/stats');
  const s = await res.json();


  const stats = document.getElementById('stats');
  stats.innerHTML = '';
  const items = [
    ['Ігор', s.games_count],
    ['Годин', s.total_hours],
    ['Сер. оцінка', s.avg_rating],
  ];
  items.forEach(([label, value]) => {
    const card = document.createElement('div');
    card.className = 'card';
    const num = document.createElement('b');
    num.textContent = value;
    card.append(num, label);
    stats.appendChild(card);
  });

  const genres = document.getElementById('genres');
  genres.innerHTML = '';
  const max = s.genres.length ? s.genres[0].total_hours : 1; // перший = найбільший
  s.genres.forEach(g => {
    const bar = document.createElement('div');
    bar.className = 'bar';
    bar.style.width = Math.max(15, (g.total_hours / max) * 100) + '%';
    bar.textContent = g.genre + ': ' + g.total_hours + ' год';
    genres.appendChild(bar);
  });
}

async function loadGames() {
  const search = document.getElementById('search').value;
  // encodeURIComponent робить текст безпечним для адреси (пробіли, кирилиця)
  const res = await fetch('/api/games?search=' + encodeURIComponent(search));
  const games = await res.json();

  const ul = document.getElementById('list');
  ul.innerHTML = '';

  games.forEach(g => {
    const li = document.createElement('li');
    if (g.finished) li.className = 'done';

    // Для тексту використовуємо textContent, а не innerHTML:
    // так користувач не зможе вставити на сторінку свій код через назву гри.
    const info = document.createElement('span');
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = g.title;
    const details = document.createElement('small');
    details.textContent = ` ${g.genre}, ${g.platform}, ${g.hours} год, ★${g.rating}`;
    info.append(name, details);

    const buttons = document.createElement('span');

    const done = document.createElement('button');
    done.textContent = g.finished ? 'Ok' : 'Not ok';
    done.title = 'Пройдена / не пройдена';
    done.addEventListener('click', async () => {
      await fetch('/api/games?id=' + g.id, { method: 'PATCH' });
      refresh();
    });

    const del = document.createElement('button');
    del.textContent = 'DELETE';
    del.addEventListener('click', async () => {
      await fetch('/api/games?id=' + g.id, { method: 'DELETE' });
      refresh();
    });

    buttons.append(done, del);
    li.append(info, buttons);
    ul.appendChild(li);
  });
}


async function addGame() {
  const message = document.getElementById('message');
  message.textContent = '';


  const game = {
    title: document.getElementById('title').value,
    genre: document.getElementById('genre').value,
    platform: document.getElementById('platform').value,
    hours: document.getElementById('hours').value,
    rating: document.getElementById('rating').value,
  };


  const res = await fetch('/api/games', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(game),
  });


  if (!res.ok) {
    const data = await res.json();
    message.textContent = data.error; // показуємо помилку від сервера
    return;
  }

  document.getElementById('title').value = '';
  document.getElementById('hours').value = '';
  document.getElementById('rating').value = '';
  refresh();
}

function refresh() {
  loadStats();
  loadGames();
}

document.getElementById('add').addEventListener('click', addGame);
document.getElementById('search').addEventListener('input', loadGames);

refresh();