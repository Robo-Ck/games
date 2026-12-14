const http = require('http');
const fs = require('fs');
const path = require('path');
const db = require('./db');

const PORT = 3000;

const types = {
    '.html': 'text/html; charset=UTF-8',
    '.css': 'text/css; charset=UTF-8',
    '.js': 'text/javascript; charset=UTF-8'
};

function sendJSON(res, data, status = 200) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=UTF-8' });
    res.end(JSON.stringify(data));
}

function readBody(req){
    return new Promise((resolve, reject) => {
        let text = '';
        req.on('data', chunk => {
            text += chunk;
        });
        req.on('end', () => {
           try {
               resolve(JSON.parse(text || '{}'));
           } catch (err) {
               reject(err);
           }
        });
    });
}

const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost:' + PORT);
    console.log(req.method, url.pathname);

  // try/catch: якщо будь-що всередині зламається (база недоступна,
  // поганий JSON), ми не «покладемо» весь сервер, а відповімо помилкою.
  try {
    // ---------- ІГРИ: один маршрут, чотири дії залежно від методу ----------
    if (url.pathname === '/api/games') {
      // GET: прочитати список (SQL: SELECT)
      if (req.method === 'GET') {
        const search = url.searchParams.get('search') || '';
        return sendJson(res, await db.getGames(search));
      }

      // POST: додати нову гру (SQL: INSERT)
      if (req.method === 'POST') {
        const game = await readBody(req);

        // ПЕРЕВІРКА даних. Ніколи не довіряйте тому, що прислав браузер.
        const rating = Number(game.rating);
        const hours = Number(game.hours);
        if (!game.title || !game.title.trim()) {
          return sendJson(res, { error: 'Вкажіть назву гри' }, 400);
        }
        if (!(rating >= 0 && rating <= 10)) {
          return sendJson(res, { error: 'Оцінка має бути від 0 до 10' }, 400);
        }
        if (!(hours >= 0)) {
          return sendJson(res, { error: 'Години не можуть бути від\'ємними' }, 400);
        }

        await db.addGame({
          title: game.title.trim(),
          genre: game.genre,
          platform: game.platform,
          hours,
          rating,
        });
        return sendJson(res, { ok: true });
      }

      // PATCH: змінити частину запису (SQL: UPDATE)
      if (req.method === 'PATCH') {
        await db.toggleFinished(Number(url.searchParams.get('id')));
        return sendJson(res, { ok: true });
      }

      // DELETE: видалити (SQL: DELETE)
      if (req.method === 'DELETE') {
        await db.deleteGame(Number(url.searchParams.get('id')));
        return sendJson(res, { ok: true });
      }
    }

    // ---------- СТАТИСТИКА ----------
    if (url.pathname === '/api/stats') {
      return sendJson(res, await db.getStats());
    }

    // ---------- ФАЙЛИ САЙТУ з папки public ----------
    // path.basename залишає лише ім'я файлу, тож адреса на кшталт
    // /../app.js не дозволить дістатись до коду сервера.
    const name = url.pathname === '/' ? 'index.html' : path.basename(url.pathname);
    fs.readFile(path.join(__dirname, 'public', name), (err, data) => {
      if (err) {
        res.writeHead(404);
        return res.end('Файл не знайдено');
      }
      res.writeHead(200, { 'Content-Type': types[path.extname(name)] || 'text/plain' });
      res.end(data);
    });
  } catch (err) {
    console.error('Помилка:', err.message);
    sendJson(res, { error: 'Помилка сервера' }, 500);
  }
});

server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});