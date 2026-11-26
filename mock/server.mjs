// Mock local de l'API publique, pour tester le site sans données publiées :
//   npm run mock          # sert http://localhost:3999
//   NEXT_PUBLIC_API_URL=http://localhost:3999 npm run dev
// Sert mock/fixture.json (clé = chemin API), 404 {"error":"Non publié."} sinon.
import http from 'node:http';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const fixture = JSON.parse(
  fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixture.json'), 'utf8'),
);

const port = Number(process.env.MOCK_PORT ?? 3999);
http
  .createServer((req, res) => {
    const p = req.url.split('?')[0];
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (Object.hasOwn(fixture, p)) {
      res.end(JSON.stringify(fixture[p]));
      return;
    }
    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'Non publié.' }));
  })
  .listen(port, () => console.log(`mock API on http://localhost:${port}`));
