// Catch Team API — ResLife Guest Experience Hub
// Bindings: DB (D1). Vars/secrets: TEAM_CODE, VAPID_PUBLIC, VAPID_PRIVATE_JWK (JSON), VAPID_SUBJECT, ALLOWED_ORIGIN

const json = (data, status = 200, cors = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...cors } });

const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64uStr = s => b64u(new TextEncoder().encode(s));
const newToken = () => b64u(crypto.getRandomValues(new Uint8Array(24)));

const normName = n => String(n || '').toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();

function fmtDate(d) {
  const [y, m, day] = d.date.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, day));
  const s = dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
  return `${s}, ${d.times}`;
}

/* ---------- Web Push (payload-less; the service worker fetches /inbox) ---------- */
let _vapidKey;
async function vapidKey(env) {
  if (!_vapidKey) {
    const jwk = JSON.parse(env.VAPID_PRIVATE_JWK);
    _vapidKey = await crypto.subtle.importKey('jwk', { ...jwk, ext: true }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  }
  return _vapidKey;
}
async function vapidAuth(env, endpoint) {
  const aud = new URL(endpoint).origin;
  const header = b64uStr(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const claims = b64uStr(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: env.VAPID_SUBJECT || 'mailto:admin@reslife.org' }));
  const unsigned = `${header}.${claims}`;
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, await vapidKey(env), new TextEncoder().encode(unsigned));
  return `vapid t=${unsigned}.${b64u(sig)}, k=${env.VAPID_PUBLIC}`;
}
async function pushTo(env, memberIds, title, body) {
  if (!memberIds.length) return 0;
  const stmts = memberIds.map(id => env.DB.prepare('INSERT INTO inbox (member_id, title, body) VALUES (?, ?, ?)').bind(id, title, body));
  await env.DB.batch(stmts);
  const ph = memberIds.map(() => '?').join(',');
  const { results: subs } = await env.DB.prepare(`SELECT id, endpoint FROM subs WHERE member_id IN (${ph})`).bind(...memberIds).all();
  let sent = 0;
  await Promise.all(subs.map(async s => {
    try {
      const r = await fetch(s.endpoint, {
        method: 'POST',
        headers: { Authorization: await vapidAuth(env, s.endpoint), TTL: '86400', Urgency: 'high', 'Content-Length': '0' },
      });
      if (r.status === 404 || r.status === 410) await env.DB.prepare('DELETE FROM subs WHERE id = ?').bind(s.id).run();
      else if (r.ok) sent++;
    } catch (e) { /* ignore one bad endpoint */ }
  }));
  return sent;
}
const activeIds = async (env, role) => {
  // 'captain' covers admins too (same access, not on the serving roster)
  const q = role ? `SELECT id FROM members WHERE status = 'active' AND role IN ('captain','admin')` : `SELECT id FROM members WHERE status = 'active' AND role = 'member'`;
  const st = env.DB.prepare(q);
  return (await st.all()).results.map(r => r.id);
};

/* ---------- Router ---------- */
export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGIN || 'https://rlfi.github.io').split(',');
    const cors = {
      'Access-Control-Allow-Origin': allowed.includes(origin) ? origin : allowed[0],
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Vary': 'Origin',
    };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    const ok = (d, s) => json(d, s, cors);
    const err = (m, s = 400) => json({ error: m }, s, cors);

    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '');
    const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};

    try {
      /* ----- public ----- */
      if (path === '/config') return ok({ vapidPublic: env.VAPID_PUBLIC });

      if (path === '/join' && req.method === 'POST') {
        const name = String(body.name || '').trim().slice(0, 60);
        if (!name) return err('Enter your name.');
        if (String(body.code || '').trim().toUpperCase() !== String(env.TEAM_CODE).toUpperCase()) return err('That team code is not right.', 403);
        const token = newToken();
        // On the team roster? Then they're already approved.
        const key = normName(name);
        const { results: open } = await env.DB.prepare('SELECT id, name FROM roster WHERE member_id IS NULL').all();
        const hit = open.find(r => normName(r.name) === key);
        if (hit) {
          const r = await env.DB.prepare(`INSERT INTO members (name, token, status) VALUES (?, ?, 'active')`).bind(hit.name, token).run();
          await env.DB.prepare('UPDATE roster SET member_id = ? WHERE id = ?').bind(r.meta.last_row_id, hit.id).run();
          return ok({ token, approved: true });
        }
        await env.DB.prepare('INSERT INTO members (name, token) VALUES (?, ?)').bind(name, token).run();
        await pushTo(env, await activeIds(env, 'captain'), 'Catch Team: join request', `${name} asked to join. Open Catch Team to approve.`);
        return ok({ token });
      }

      if (path === '/captain-login' && req.method === 'POST') {
        const code = String(body.code || '').trim();
        const cap = await env.DB.prepare(`SELECT id, token FROM members WHERE role IN ('captain','admin') AND status = 'active' AND login_code = ?`).bind(code).first();
        if (!code || !cap) return err('That captain code is not right.', 403);
        let token = cap.token;
        if (!token) { token = newToken(); await env.DB.prepare('UPDATE members SET token = ? WHERE id = ?').bind(token, cap.id).run(); }
        return ok({ token });
      }

      // Service worker: fetch the messages behind a push for this subscription
      if (path === '/inbox' && req.method === 'POST') {
        const sub = await env.DB.prepare('SELECT id, member_id, last_inbox_id FROM subs WHERE endpoint = ?').bind(String(body.endpoint || '')).first();
        if (!sub) return ok({ items: [] });
        const { results } = await env.DB.prepare('SELECT id, title, body FROM inbox WHERE member_id = ? AND id > ? ORDER BY id LIMIT 5').bind(sub.member_id, sub.last_inbox_id).all();
        if (results.length) await env.DB.prepare('UPDATE subs SET last_inbox_id = ? WHERE id = ?').bind(results[results.length - 1].id, sub.id).run();
        return ok({ items: results });
      }

      /* ----- signed in ----- */
      const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/, '');
      const me = token ? await env.DB.prepare('SELECT id, name, role, status FROM members WHERE token = ?').bind(token).first() : null;
      if (!me || me.status === 'removed') return err('signed-out', 401);

      if (path === '/me') return ok({ me });

      if (path === '/subscribe' && req.method === 'POST') {
        const ep = String(body.endpoint || '');
        if (!ep.startsWith('https://')) return err('Bad subscription.');
        const maxId = (await env.DB.prepare('SELECT COALESCE(MAX(id),0) m FROM inbox WHERE member_id = ?').bind(me.id).first()).m;
        await env.DB.prepare('INSERT INTO subs (member_id, endpoint, last_inbox_id) VALUES (?, ?, ?) ON CONFLICT(endpoint) DO UPDATE SET member_id = excluded.member_id, last_inbox_id = excluded.last_inbox_id').bind(me.id, ep, maxId).run();
        return ok({ ok: true });
      }

      if (me.status !== 'active') return ok({ me, pending: true });

      if (path === '/my' ) {
        const { results } = await env.DB.prepare(`
          SELECT d.id, d.date, d.times, d.label, r.answer,
                 CASE WHEN a.sent_at IS NOT NULL THEN p.name END AS position
          FROM dates d
          LEFT JOIN rsvps r ON r.date_id = d.id AND r.member_id = ?
          LEFT JOIN assignments a ON a.date_id = d.id AND a.member_id = ?
          LEFT JOIN positions p ON p.id = a.position_id
          WHERE d.date >= date('now', '-1 day') AND d.announced_at IS NOT NULL
          ORDER BY d.date`).bind(me.id, me.id).all();
        return ok({ me, dates: results });
      }

      if (path === '/rsvp' && req.method === 'POST') {
        const answer = body.answer === 'yes' ? 'yes' : body.answer === 'no' ? 'no' : null;
        if (!answer) return err('Answer yes or no.');
        await env.DB.prepare(`INSERT INTO rsvps (date_id, member_id, answer) VALUES (?, ?, ?) ON CONFLICT(date_id, member_id) DO UPDATE SET answer = excluded.answer, updated_at = datetime('now')`).bind(body.date_id, me.id, answer).run();
        if (answer === 'no') await env.DB.prepare('DELETE FROM assignments WHERE date_id = ? AND member_id = ?').bind(body.date_id, me.id).run();
        return ok({ ok: true });
      }

      /* ----- captains only ----- */
      if (me.role !== 'captain' && me.role !== 'admin') return err('Captains only.', 403);

      if (path === '/admin') {
        const [members, dates, rsvps, positions, assignments, roster] = await Promise.all([
          env.DB.prepare(`SELECT m.id, m.name, m.role, m.status, (SELECT COUNT(*) FROM subs s WHERE s.member_id = m.id) AS devices FROM members m WHERE m.status != 'removed' ORDER BY m.role DESC, m.name`).all(),
          env.DB.prepare(`SELECT * FROM dates WHERE date >= date('now', '-1 day') ORDER BY date`).all(),
          env.DB.prepare('SELECT date_id, member_id, answer FROM rsvps').all(),
          env.DB.prepare('SELECT id, name FROM positions WHERE active = 1 ORDER BY sort, id').all(),
          env.DB.prepare('SELECT date_id, member_id, position_id, sent_at FROM assignments').all(),
          env.DB.prepare('SELECT id, name, phone, member_id FROM roster ORDER BY name').all(),
        ]);
        return ok({ me, members: members.results, dates: dates.results, rsvps: rsvps.results, positions: positions.results, assignments: assignments.results, roster: roster.results });
      }

      let m;
      if ((m = path.match(/^\/members\/(\d+)\/(approve|remove)$/)) && req.method === 'POST') {
        const id = Number(m[1]);
        if (m[2] === 'approve') {
          await env.DB.prepare(`UPDATE members SET status = 'active' WHERE id = ? AND role = 'member'`).bind(id).run();
          await pushTo(env, [id], 'Catch Team', "You're in. You'll get serve dates here.");
        } else {
          await env.DB.prepare(`UPDATE members SET status = 'removed', token = NULL WHERE id = ? AND role = 'member'`).bind(id).run();
          await env.DB.batch([
            env.DB.prepare('UPDATE roster SET member_id = NULL WHERE member_id = ?').bind(id),
            env.DB.prepare('DELETE FROM subs WHERE member_id = ?').bind(id),
            env.DB.prepare('DELETE FROM assignments WHERE member_id = ?').bind(id),
          ]);
        }
        return ok({ ok: true });
      }

      if (path === '/dates' && req.method === 'POST') {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date || '')) return err('Pick a date.');
        const r = await env.DB.prepare('INSERT INTO dates (date, times, label) VALUES (?, ?, ?)').bind(body.date, String(body.times || '9 & 11 AM').slice(0, 40), String(body.label || '').slice(0, 60)).run();
        return ok({ id: r.meta.last_row_id });
      }
      if ((m = path.match(/^\/dates\/(\d+)$/)) && req.method === 'DELETE') {
        const id = Number(m[1]);
        await env.DB.batch([
          env.DB.prepare('DELETE FROM dates WHERE id = ?').bind(id),
          env.DB.prepare('DELETE FROM rsvps WHERE date_id = ?').bind(id),
          env.DB.prepare('DELETE FROM assignments WHERE date_id = ?').bind(id),
        ]);
        return ok({ ok: true });
      }
      if ((m = path.match(/^\/dates\/(\d+)\/(announce|remind|send-assignments)$/)) && req.method === 'POST') {
        const d = await env.DB.prepare('SELECT * FROM dates WHERE id = ?').bind(Number(m[1])).first();
        if (!d) return err('Date not found.', 404);
        const when = fmtDate(d) + (d.label ? ` (${d.label})` : '');
        if (m[2] === 'announce') {
          await env.DB.prepare(`UPDATE dates SET announced_at = datetime('now') WHERE id = ?`).bind(d.id).run();
          const ids = await activeIds(env);
          return ok({ notified: ids.length, devices: await pushTo(env, ids, 'Catch Team: can you serve?', `${when}. Tap to answer yes or no.`) });
        }
        if (m[2] === 'remind') {
          const { results } = await env.DB.prepare(`SELECT id FROM members WHERE status = 'active' AND role = 'member' AND id NOT IN (SELECT member_id FROM rsvps WHERE date_id = ?)`).bind(d.id).all();
          const ids = results.map(r => r.id);
          return ok({ notified: ids.length, devices: await pushTo(env, ids, 'Catch Team: reminder', `Can you serve ${when}? Tap to answer.`) });
        }
        // send-assignments: only new or changed ones
        const { results } = await env.DB.prepare('SELECT a.member_id, p.name FROM assignments a JOIN positions p ON p.id = a.position_id WHERE a.date_id = ? AND a.sent_at IS NULL').bind(d.id).all();
        for (const a of results) await pushTo(env, [a.member_id], "Catch Team: you're assigned", `${when}: ${a.name}`);
        await env.DB.prepare(`UPDATE assignments SET sent_at = datetime('now') WHERE date_id = ? AND sent_at IS NULL`).bind(d.id).run();
        return ok({ notified: results.length });
      }

      if (path === '/assign' && req.method === 'POST') {
        const { date_id, member_id, position_id } = body;
        if (!position_id) await env.DB.prepare('DELETE FROM assignments WHERE date_id = ? AND member_id = ?').bind(date_id, member_id).run();
        else await env.DB.prepare('INSERT INTO assignments (date_id, member_id, position_id) VALUES (?, ?, ?) ON CONFLICT(date_id, member_id) DO UPDATE SET position_id = excluded.position_id, sent_at = NULL').bind(date_id, member_id, position_id).run();
        return ok({ ok: true });
      }

      if (path === '/positions' && req.method === 'POST') {
        const name = String(body.name || '').trim().slice(0, 60);
        if (!name) return err('Enter a position name.');
        if (body.id) await env.DB.prepare('UPDATE positions SET name = ? WHERE id = ?').bind(name, body.id).run();
        else await env.DB.prepare('INSERT INTO positions (name, sort) VALUES (?, (SELECT COALESCE(MAX(sort),0)+1 FROM positions))').bind(name).run();
        return ok({ ok: true });
      }
      if ((m = path.match(/^\/positions\/(\d+)$/)) && req.method === 'DELETE') {
        await env.DB.prepare('UPDATE positions SET active = 0 WHERE id = ?').bind(Number(m[1])).run();
        return ok({ ok: true });
      }

      if (path === '/chat' && req.method === 'GET') {
        const after = Number(url.searchParams.get('after') || 0);
        const { results } = await env.DB.prepare('SELECT c.id, c.body, c.created_at, c.member_id, m.name FROM messages c JOIN members m ON m.id = c.member_id WHERE c.id > ? ORDER BY c.id DESC LIMIT 100').bind(after).all();
        return ok({ messages: results.reverse() });
      }
      if (path === '/chat' && req.method === 'POST') {
        const text = String(body.body || '').trim().slice(0, 1000);
        if (!text) return err('Empty message.');
        await env.DB.prepare('INSERT INTO messages (member_id, body) VALUES (?, ?)').bind(me.id, text).run();
        const others = (await activeIds(env, 'captain')).filter(id => id !== me.id);
        await pushTo(env, others, `Captains: ${me.name}`, text.slice(0, 140));
        return ok({ ok: true });
      }

      return err('Not found', 404);
    } catch (e) {
      return err('Server error: ' + e.message, 500);
    }
  },
};
