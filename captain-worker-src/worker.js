/**
 * ResLife Guest Experience — Captain Alerts Worker  (reslife-captain-list)
 *
 * Flow (matches the approved A2P campaign):
 *  1. A volunteer fills in the short form in the Hub  -> POST /report
 *  2. Worker texts the chosen captain from the Twilio number, ONLY if that
 *     captain is in OPTED_IN. The text includes the volunteer's number so the
 *     captain follows up from their own phone.
 *  2b. ADMINS (Pastor Ricky, Lisa) who have opted in get a copy of EVERY report,
 *     for every team — including reports where the captain isn't signed up for
 *     texts (the Hub then has the volunteer text the captain directly).
 *     Admin copies need no reply; admins are never part of escalation.
 *  3. Captain replies anything (e.g. "OK") to the Twilio number -> /sms-incoming
 *     marks the report handled.
 *  0. Captains and admins opt in on sms-signup.html -> POST /signup. Opt-ins are
 *     stored in KV as optin:+1XXXXXXXXXX with a timestamp and the exact consent
 *     text (the compliance record). A confirmation text is sent on opt-in.
 *     STOP replies mark the opt-in revoked; START/UNSTOP restores it.
 *  4. Cron (every 5 min): if a report is still unhandled after 60 minutes, the
 *     other opted-in captains ON THE SAME TEAM are texted once.
 *
 * This Worker NEVER sends a text to a volunteer. There is no code path for it.
 *
 * Bindings:  KV namespace bound as REPORTS
 * Variables: TWILIO_ACCOUNT_SID, TWILIO_FROM_NUMBER
 * Secret:    TWILIO_AUTH_TOKEN
 */

// ---------- ROSTER (must match the Hub's Contact Your Captain list) ----------
const TEAMS = {
  ushers: { label: "Ushers", captains: [
    { name: "Kyle Mol",        phone: "+16164469838" },
    { name: "Paul Farmwald",   phone: "+16163186150" },
    { name: "Mike Robinson",   phone: "+13122412455" },
    { name: "Dave Vanderveen", phone: "+16169163003" }
  ]},
  greeters: { label: "Greeters", captains: [
    { name: "Sandy Gonzalez",  phone: "+12317402380" },
    { name: "Janine Dodds",    phone: "+16163280742" },
    { name: "Edward Bates",    phone: "+16169708788" },
    { name: "Alicia Bates",    phone: "+16163372005" },
    { name: "Monica Gonzalez", phone: "+12317205238" },
    { name: "Jenny Graham",    phone: "+16164773561" },
    { name: "Esther Arizola",  phone: "+16164037935" },
    { name: "Mike King",       phone: "+16169146420" },
    { name: "Teresa Sovine",   phone: "+16168286449" },
    { name: "Eric Sovine",     phone: "+16164454950" }
  ]},
  shuttle: { label: "Shuttle Drivers", captains: [
    { name: "Doug Popma",      phone: "+16162916366" },
    { name: "Jamil Colon",     phone: "+16167067792" },
    { name: "Gregg Velthuis",  phone: "+16164051724" }
  ]}
};

// ---------- ADMINS (copied on every report, all teams; only once opted in) ----------
const ADMINS = [
  { name: "Pastor Ricky Luong", phone: "+16163345596" },
  { name: "Lisa Feigel",        phone: "+16165167145" }
];

// ---------- OPT-INS ----------
// Opt-ins now come from the sign-up form and are stored in KV (optin:+1...).
// This list is only for anyone who opted in by the old email method.
const OPTED_IN = [
];
const CONSENT_TEXT = "Yes, send me text messages from ResLife Guest Experience when a volunteer on my team reports they can't serve. Message frequency varies. Msg & data rates may apply. Reply STOP to opt out, HELP for help.";

const ESCALATE_AFTER_MS = 60 * 60 * 1000;      // 60 minutes
const REPORT_TTL_SEC   = 30 * 24 * 60 * 60;    // reports auto-delete after 30 days
const RATE_LIMIT_PER_HOUR = 3;                 // per volunteer phone
const ALLOWED_ORIGINS = ["https://rlfi.github.io"];
const STOP_WORDS = new Set(["STOP","STOPALL","UNSUBSCRIBE","CANCEL","END","QUIT","OPTOUT","REVOKE"]);
const START_WORDS = new Set(["START","UNSTOP","YES","OPTIN"]);
const OPT_KEYWORDS = new Set(["STOP","STOPALL","UNSUBSCRIBE","CANCEL","END","QUIT",
  "START","UNSTOP","YES","HELP","INFO","OPTOUT","OPTIN","REVOKE"]);

// ---------- helpers ----------
async function isOptedIn(env, phone) {
  if (OPTED_IN.includes(phone)) return true;
  const v = await env.REPORTS.get(`optin:${phone}`);
  if (!v) return false;
  try { return JSON.parse(v).status === "active"; } catch { return false; }
}

function findCaptain(teamKey, phone) {
  const team = TEAMS[teamKey];
  if (!team) return null;
  return team.captains.find(c => c.phone === phone) || null;
}

function toE164(raw) {
  const d = String(raw || "").replace(/\D/g, "");
  if (d.length === 10) return "+1" + d;
  if (d.length === 11 && d.startsWith("1")) return "+" + d;
  return null;
}

function pretty(e164) {
  const d = e164.slice(-10);
  return `(${d.slice(0,3)}) ${d.slice(3,6)}-${d.slice(6)}`;
}

function clean(s, max) {
  return String(s || "").replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function cors(request) {
  const origin = request.headers.get("Origin") || "";
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

function json(request, obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status, headers: { "Content-Type": "application/json", ...cors(request) }
  });
}

function twiml(msg) {
  const body = msg
    ? `<Response><Message>${msg.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}</Message></Response>`
    : `<Response></Response>`;
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>${body}`,
    { headers: { "Content-Type": "text/xml" } });
}

// Hard guard: only opted-in captains/admins can ever be sent to.
async function sendSms(env, to, body) {
  if (!(await isOptedIn(env, to))) throw new Error("Refused: recipient is not opted in");
  const url = `https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: "Basic " + btoa(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`),
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: new URLSearchParams({ To: to, From: env.TWILIO_FROM_NUMBER, Body: body })
  });
  if (!res.ok) throw new Error(`Twilio ${res.status}: ${await res.text()}`);
  return res.json();
}

// Copy a report to every opted-in admin. Never throws; failures are skipped.
async function copyAdmins(env, { teamLabel, captainName, captainTexted, volunteerName, volunteerPhone, date, reason }) {
  const text = `ResLife Guest Experience (admin copy): ${volunteerName} – ${teamLabel} – can't serve ${date}` +
    (reason ? ` (${reason})` : "") +
    `. Captain ${captainName.split(" ")[0]} ${captainTexted ? "has been texted" : "is being texted by the volunteer directly"}.` +
    ` Volunteer: ${pretty(volunteerPhone)}. No reply needed. Reply STOP to opt out.`;
  const sentTo = [];
  for (const a of ADMINS) {
    try { await sendSms(env, a.phone, text); sentTo.push(a.phone); } catch (e) { /* not opted in, or Twilio error */ }
  }
  return sentTo;
}

// Verify the request really came from Twilio (X-Twilio-Signature).
async function validTwilioSignature(request, env, params) {
  const sig = request.headers.get("X-Twilio-Signature");
  if (!sig || !env.TWILIO_AUTH_TOKEN) return false;
  let data = request.url;
  for (const k of [...params.keys()].sort()) data += k + params.get(k);
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.TWILIO_AUTH_TOKEN),
    { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  const expected = btoa(String.fromCharCode(...new Uint8Array(mac)));
  return expected === sig;
}

async function allReports(env) {
  const out = [];
  let cursor;
  do {
    const page = await env.REPORTS.list({ prefix: "report:", cursor });
    for (const k of page.keys) {
      const v = await env.REPORTS.get(k.name);
      if (v) out.push({ key: k.name, r: JSON.parse(v) });
    }
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  return out;
}

// ---------- POST /report (from the Hub) ----------
async function handleReport(request, env) {
  let data;
  try { data = await request.json(); } catch { return json(request, { ok:false, error:"Bad request" }, 400); }

  const teamKey = clean(data.team, 20);
  const captainPhone = toE164(data.captainPhone);
  const volunteerName = clean(data.volunteerName, 60);
  const volunteerPhone = toE164(data.volunteerPhone);
  const date = clean(data.date, 30);
  const reason = clean(data.reason, 120);

  if (!volunteerName || !volunteerPhone || !date || !captainPhone)
    return json(request, { ok:false, error:"Please fill in your name, mobile number and date." }, 400);

  const captain = findCaptain(teamKey, captainPhone);
  if (!captain) return json(request, { ok:false, error:"Unknown captain" }, 400);
  const teamLabel = TEAMS[teamKey].label;

  // Simple abuse guard (applies to every report, so admin copies can't be spammed)
  const rlKey = `rl:${volunteerPhone}`;
  const count = parseInt(await env.REPORTS.get(rlKey) || "0", 10);
  if (count >= RATE_LIMIT_PER_HOUR)
    return json(request, { ok:false, error:"Too many reports in the last hour. Please text your captain directly." }, 429);
  await env.REPORTS.put(rlKey, String(count + 1), { expirationTtl: 3600 });

  // Captain hasn't opted in: admins still get a copy, and the Hub falls back to a normal text.
  if (!(await isOptedIn(env, captain.phone))) {
    await copyAdmins(env, { teamLabel, captainName: captain.name, captainTexted: false, volunteerName, volunteerPhone, date, reason });
    return json(request, { ok:true, sent:false, fallback:"sms" });
  }

  const id = genId();
  const record = {
    id, team: teamKey, volunteerName, volunteerPhone, date, reason,
    captainName: captain.name, captainPhone: captain.phone,
    createdAt: Date.now(), status: "pending", escalatedTo: []
  };

  const text = `ResLife Guest Experience: ${volunteerName} can't serve ${date}` +
    (reason ? ` (${reason})` : "") +
    `. Reach them at ${pretty(volunteerPhone)}. Reply OK once you've got it, or your team's other captains will be alerted in 1 hr. Reply STOP to opt out.`;

  try {
    await sendSms(env, captain.phone, text);
  } catch (e) {
    await copyAdmins(env, { teamLabel, captainName: captain.name, captainTexted: false, volunteerName, volunteerPhone, date, reason });
    return json(request, { ok:true, sent:false, fallback:"sms" });
  }
  record.adminCopies = await copyAdmins(env, { teamLabel, captainName: captain.name, captainTexted: true, volunteerName, volunteerPhone, date, reason });
  await env.REPORTS.put(`report:${id}`, JSON.stringify(record), { expirationTtl: REPORT_TTL_SEC });
  return json(request, { ok:true, sent:true, captain: captain.name.split(" ")[0] });
}

// ---------- POST /signup (captain / admin sign-up form) ----------
async function handleSignup(request, env) {
  let data;
  try { data = await request.json(); } catch { return json(request, { ok:false, error:"Bad request" }, 400); }
  const name = clean(data.name, 60);
  const team = clean(data.team, 30);
  const phone = toE164(data.phone);
  const sms = data.sms === true;
  if (!name || !team || !phone)
    return json(request, { ok:false, error:"Please fill in your name, team and a 10-digit mobile number." }, 400);
  const isAdmin = /admin/i.test(team);

  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const rlKey = `rls:${ip}`;
  const count = parseInt(await env.REPORTS.get(rlKey) || "0", 10);
  if (count >= 10) return json(request, { ok:false, error:"Too many sign-ups from this device. Please try again later." }, 429);
  await env.REPORTS.put(rlKey, String(count + 1), { expirationTtl: 3600 });

  const now = new Date().toISOString();
  // Sign-up record (kept whether or not they opted in to texts)
  await env.REPORTS.put(`signup:${phone}`, JSON.stringify({ name, team, phone, sms, at: now }));

  const prevRaw = await env.REPORTS.get(`optin:${phone}`);
  const prev = prevRaw ? JSON.parse(prevRaw) : null;

  if (!sms) {
    if (prev && prev.status === "active") {
      prev.status = "revoked"; prev.revokedAt = now; prev.revokedVia = "form";
      await env.REPORTS.put(`optin:${phone}`, JSON.stringify(prev));
    }
    return json(request, { ok:true, sms:false });
  }

  const rec = {
    name, team, phone, status: "active", optedInAt: now, via: "web form",
    page: "https://rlfi.github.io/first_impressions/sms-signup.html",
    consentText: CONSENT_TEXT, ip, userAgent: clean(request.headers.get("User-Agent"), 200),
    history: prev ? [...(prev.history || []), { status: prev.status, at: prev.optedInAt }] : []
  };
  await env.REPORTS.put(`optin:${phone}`, JSON.stringify(rec));

  let confirmed = true;
  try {
    await sendSms(env, phone, isAdmin
      ? "ResLife Guest Experience: You're signed up for admin text alerts when a volunteer on any team can't serve. Msg frequency varies. Msg & data rates may apply. Reply HELP for help, STOP to opt out."
      : "ResLife Guest Experience: You're signed up for captain text alerts when a volunteer on your team can't serve. Msg frequency varies. Msg & data rates may apply. Reply HELP for help, STOP to opt out.");
  } catch (e) { confirmed = false; }
  return json(request, { ok:true, sms:true, confirmed });
}

// ---------- POST /sms-incoming (Twilio webhook: a captain replied) ----------
async function handleIncoming(request, env) {
  const form = await request.formData();
  const params = new URLSearchParams();
  for (const [k, v] of form.entries()) params.append(k, v);
  if (!(await validTwilioSignature(request, env, params))) return new Response("Forbidden", { status: 403 });

  const from = params.get("From") || "";
  const body = (params.get("Body") || "").trim();
  const word = body.toUpperCase();
  if (STOP_WORDS.has(word) || START_WORDS.has(word)) {
    const v = await env.REPORTS.get(`optin:${from}`);
    if (v) {
      const rec = JSON.parse(v);
      rec.status = STOP_WORDS.has(word) ? "revoked" : "active";
      rec[STOP_WORDS.has(word) ? "revokedAt" : "restoredAt"] = new Date().toISOString();
      await env.REPORTS.put(`optin:${from}`, JSON.stringify(rec));
    }
    return twiml(null); // Twilio sends its own STOP/START confirmation
  }
  if (OPT_KEYWORDS.has(word)) return twiml(null); // HELP etc. handled by Twilio

  const open = (await allReports(env)).filter(({ r }) =>
    r.status !== "handled" && (r.captainPhone === from || (r.escalatedTo || []).includes(from)));

  if (open.length === 0) return twiml(null);

  const who = [...Object.values(TEAMS)].flatMap(t => t.captains).find(c => c.phone === from);
  for (const { key, r } of open) {
    r.status = "handled";
    r.handledBy = who ? who.name : from;
    r.handledAt = Date.now();
    await env.REPORTS.put(key, JSON.stringify(r), { expirationTtl: REPORT_TTL_SEC });
  }
  const names = open.map(o => o.r.volunteerName.split(" ")[0]).join(", ");
  return twiml(`Thanks. Marked handled: ${names}.`);
}

// ---------- Cron: same-team escalation ----------
async function escalate(env) {
  const now = Date.now();
  for (const { key, r } of await allReports(env)) {
    if (r.status !== "pending" || now - r.createdAt < ESCALATE_AFTER_MS) continue;
    const team = TEAMS[r.team];
    const others = [];
    for (const c of (team ? team.captains : [])) {
      if (c.phone !== r.captainPhone && await isOptedIn(env, c.phone)) others.push(c);
    }
    const text = `ResLife Guest Experience: No reply from ${r.captainName.split(" ")[0]} in 1 hr. ` +
      `${r.volunteerName} can't serve ${r.date}` + (r.reason ? ` (${r.reason})` : "") +
      `. Reach them at ${pretty(r.volunteerPhone)}. Reply OK if you've got it. Reply STOP to opt out.`;
    const sentTo = [];
    for (const c of others) {
      try { await sendSms(env, c.phone, text); sentTo.push(c.phone); } catch (e) { /* skip this captain */ }
    }
    r.status = "escalated";
    r.escalatedTo = sentTo;
    r.escalatedAt = now;
    await env.REPORTS.put(key, JSON.stringify(r), { expirationTtl: REPORT_TTL_SEC });
  }
}

// ---------- Router ----------
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(request) });
    if (request.method === "POST" && url.pathname === "/report") {
      try { return await handleReport(request, env); }
      catch (e) { return json(request, { ok:true, sent:false, fallback:"sms" }); }
    }
    if (request.method === "POST" && url.pathname === "/signup") {
      try { return await handleSignup(request, env); }
      catch (e) { return json(request, { ok:false, error:"Something went wrong. Please try again." }, 500); }
    }
    if (request.method === "POST" && url.pathname === "/sms-incoming") {
      try { return await handleIncoming(request, env); }
      catch (e) { return twiml(null); }
    }
    return new Response("Not found", { status: 404 });
  },
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(escalate(env));
  }
};
