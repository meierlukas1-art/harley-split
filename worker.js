// Password gate for the Harley split page (Lukas: /, Freunde: /casper/, /valentin/).
// Only one-way hashes are stored here; the password itself is not in this repo.
const COOKIE = "hs";
const SALT = "922b6bb110d5d8222cb645324e72522e";
const PW_HASH = "dde03fc2a9ade8b777894ceab26b9a9e2724554835ca9fb0502386477f36a395";
const TOKEN_HASH = "df9b1d24a8ec6990735a7b3b890bac34ff07242d555ae5dc76d1dc4fb0b23707";
import * as CASPER_IMG from "./casper-bg.js";
import * as CASPER_PLAN_IMG from "./casper-plan-bg.js";
import * as VALENTIN_IMG from "./valentin-bg.js";
// Seiten fuer Freunde: eigenes Passwort, eigener Cookie, verschluesseltes Hintergrundfoto.
const FRIENDS = {
  casper: { name: "Casper", cookie: "hk", salt: "11b1641f779131e82e1714520e732071", pw: "0235ceabc93a4b7bbac53bf67f1bfbe47aeb5e05f639c43f7aea1dd2f4ee9920", token: "8c530909e90cd8131b8bb860c5a16d558d61e7117655ec14888765f7312c68fb", label: "harley-split-kaspar-login-v1", imgs: { "bg.jpg": CASPER_IMG, "plan.jpg": CASPER_PLAN_IMG } },
  valentin: { name: "Valentin", cookie: "hv", salt: "d6bccd2e2e5ee7aa1da2c55f94d5ef03", pw: "f66d0ab7d071db25f6d988cb75fad005e6af8d1ff2904f4c0727c3cf3c51ffbf", token: "461260ebfe1ac608c1eeca5d51721de5db7ae6a83cf3b07371491e140f36024e", label: "harley-split-valentin-login-v1", imgs: { "bg.jpg": VALENTIN_IMG } },
};
const enc = s => new TextEncoder().encode(s);
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
const unhex = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));

async function pwHash(pw, salt = SALT) {
  const key = await crypto.subtle.importKey("raw", enc(pw), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", salt: unhex(salt), iterations: 100000, hash: "SHA-256" }, key, 256));
}
async function loginToken(pw, label = "harley-split-login-v1") {
  const key = await crypto.subtle.importKey("raw", enc(pw), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, enc(label)));
}
async function sha(s) { return hex(await crypto.subtle.digest("SHA-256", enc(s))); }

function page(msg, status, who = "Lukas", action = "/login") {
  const html = `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><meta name="theme-color" content="#141414"><title>Harley 6-Tage-Split</title>
<link href="https://fonts.googleapis.com/css2?family=Quicksand:wght@500;700&display=swap" rel="stylesheet">
<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#141414;color:#f4f4f4;font:500 16px/1.5 Quicksand,system-ui,sans-serif;padding:24px}
form{width:min(360px,100%);background:#232323;border-radius:20px;padding:28px 24px}
.av{width:52px;height:52px;border-radius:50%;background:#b3120f;display:grid;place-items:center;font-weight:700;font-size:22px;margin-bottom:14px}
h1{font-size:26px;margin:0 0 4px}p{margin:0 0 18px;color:#a3a3a3;font-size:15px}
input{width:100%;font:inherit;font-size:16px;padding:12px 14px;border-radius:12px;border:1px solid #3a3a3a;background:#141414;color:#f4f4f4;margin-bottom:14px}
button{width:100%;font:inherit;font-weight:700;font-size:17px;min-height:48px;border:0;border-radius:999px;background:#b3120f;color:#fff;cursor:pointer}
input:focus-visible,button:focus-visible{outline:3px solid #fff;outline-offset:2px}.err{color:#ff8a80}</style></head>
<body><form method="post" action="${action}"><div class="av">${who[0]}</div><h1>Hallo ${who}!</h1><p class="${msg ? "err" : ""}">${msg || "Gib dein Passwort ein, um deinen Trainingsplan zu öffnen."}</p>
<label for="pw" style="position:absolute;left:-9999px">Passwort</label><input id="pw" name="pw" type="password" autocomplete="current-password" autofocus required>
<button type="submit">Öffnen</button></form></body></html>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}

const cookie = (req, name) => { const c = (req.headers.get("Cookie") || "").split(/;\s*/).find(x => x.startsWith(name + "=")); return c ? c.slice(name.length + 1) : ""; };
const okCookie = async (req, name, hash) => { const t = cookie(req, name); return !!t && (await sha(t)) === hash; };
const priv = res => { const out = new Response(res.body, res); out.headers.set("Cache-Control", "no-store"); out.headers.set("X-Robots-Tag", "noindex"); return out; };

async function friend(req, env, url, slug) {
  const F = FRIENDS[slug], base = "/" + slug + "/";
  if (url.pathname === "/" + slug) return Response.redirect(url.origin + base, 301);
  if (url.pathname === base + "login" && req.method === "POST") {
    const pw = String((await req.formData()).get("pw") || "");
    if (pw && (await pwHash(pw, F.salt)) === F.pw) {
      const t = await loginToken(pw, F.label);
      const nx = url.searchParams.get("next") || "";
      const ok = nx.startsWith(base) && /^[\w\/-]*$/.test(nx);
      return new Response(null, { status: 303, headers: { Location: ok ? nx : base, "Set-Cookie": `${F.cookie}=${t}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax` } });
    }
    return page("Falsches Passwort, versuch es nochmal.", 401, F.name, base + "login" + url.search);
  }
  if (url.pathname === base + "logout") return new Response(null, { status: 303, headers: { Location: base, "Set-Cookie": `${F.cookie}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` } });
  if (!(await okCookie(req, F.cookie, F.token))) return page("", 401, F.name, base + "login?next=" + encodeURIComponent(url.pathname));
  const imgName = url.pathname.slice(base.length);
  if (Object.hasOwn(F.imgs, imgName)) {
    const I = F.imgs[imgName];
    const key = await crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", enc("img:" + cookie(req, F.cookie))), "AES-GCM", false, ["decrypt"]);
    const img = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unhex(I.IV) }, key, Uint8Array.from(atob(I.DATA), c => c.charCodeAt(0)));
    return new Response(img, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=86400", "X-Robots-Tag": "noindex" } });
  }
  return priv(await env.ASSETS.fetch(req));
}


// Essen-Foto -> geschätzte Kalorien/Eiweiß (Workers AI, Gratis-Kontingent 10.000 Neurons/Tag)
const FOOD_PROMPT = `Du bist Ernährungsberater. Schätze für das Essen auf dem Foto jede erkennbare Speise mit realistischer Portionsgröße.
Antworte NUR mit JSON in genau diesem Format, ohne weiteren Text:
{"items":[{"name":"kurzer deutscher Name mit Menge, z. B. 'Nudeln mit Tomatensoße, ca. 350 g'","kcal":0,"protein":0}],"hinweis":"ein kurzer Satz, falls etwas unsicher ist"}
kcal und protein (Gramm) als ganze Zahlen. Wenn kein Essen zu sehen ist: {"items":[],"hinweis":"Kein Essen erkannt."}`;
async function foodPhoto(req, env) {
  if (!env.AI) return Response.json({ error: "KI ist nicht eingerichtet." }, { status: 500 });
  let body; try { body = await req.json(); } catch { return Response.json({ error: "Ungültige Anfrage." }, { status: 400 }); }
  const img = String(body.image || "");
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(img) || img.length > 1_500_000) return Response.json({ error: "Bild fehlt oder ist zu groß." }, { status: 400 });
  const messages = [{ role: "user", content: [{ type: "text", text: FOOD_PROMPT }, { type: "image_url", image_url: { url: img } }] }];
  let lastErr = "";
  for (const model of ["@cf/meta/llama-4-scout-17b-16e-instruct", "@cf/google/gemma-3-12b-it"]) {
    try {
      const r = await env.AI.run(model, { messages, max_tokens: 600, temperature: 0.2 });
      const txt = typeof r.response === "string" ? r.response : JSON.stringify(r.response || r);
      const m = txt.match(/\{[\s\S]*\}/);
      if (!m) { lastErr = "Keine Antwort erkannt."; continue; }
      const j = JSON.parse(m[0]);
      const items = (Array.isArray(j.items) ? j.items : []).slice(0, 12).map(x => ({ name: String(x.name || "Essen").slice(0, 80), kcal: Math.max(0, Math.round(+x.kcal || 0)), protein: Math.max(0, Math.round(+x.protein || 0)) }));
      return Response.json({ items, hinweis: String(j.hinweis || "").slice(0, 200) }, { headers: { "Cache-Control": "no-store" } });
    } catch (e) { lastErr = String(e && e.message || e).slice(0, 200); }
  }
  const limit = /neuron|limit|quota|429|capacity/i.test(lastErr);
  return Response.json({ error: limit ? "Tageslimit für die Foto-Erkennung erreicht. Morgen geht's wieder." : "Erkennung hat nicht geklappt: " + lastErr }, { status: 502 });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/kaspar" || url.pathname.startsWith("/kaspar/")) return Response.redirect(url.origin + "/casper/", 301);
    // Liegestuetz-Zeit: oeffentlich, ohne Passwort (enthaelt keine privaten Daten)
    if (url.pathname === "/liegestuetze") return Response.redirect(url.origin + "/liegestuetze/", 301);
    if (url.pathname.startsWith("/liegestuetze/")) return env.ASSETS.fetch(req);
    if (url.pathname === "/api/food-photo" && req.method === "POST") {
      let ok = await okCookie(req, COOKIE, TOKEN_HASH);
      if (!ok) for (const F of Object.values(FRIENDS)) if (await okCookie(req, F.cookie, F.token)) { ok = true; break; }
      return ok ? foodPhoto(req, env) : Response.json({ error: "Nicht eingeloggt." }, { status: 401 });
    }
    const slug = url.pathname.split("/")[1];
    if (Object.hasOwn(FRIENDS, slug)) return friend(req, env, url, slug);
    if (url.pathname.startsWith("/technik/")) for (const F of Object.values(FRIENDS)) if (await okCookie(req, F.cookie, F.token)) return priv(await env.ASSETS.fetch(req));
    if (url.pathname.startsWith("/anim/")) for (const F of Object.values(FRIENDS)) if (await okCookie(req, F.cookie, F.token)) return priv(await env.ASSETS.fetch(req));
    if (url.pathname === "/login" && req.method === "POST") {
      const form = await req.formData();
      const pw = String(form.get("pw") || "");
      if (pw && (await pwHash(pw)) === PW_HASH) {
        const t = await loginToken(pw);
        return new Response(null, { status: 303, headers: { Location: "/", "Set-Cookie": `${COOKIE}=${t}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax` } });
      }
      return page("Falsches Passwort, versuch es nochmal.", 401);
    }
    if (url.pathname === "/logout") {
      return new Response(null, { status: 303, headers: { Location: "/", "Set-Cookie": `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` } });
    }
    if (!(await okCookie(req, COOKIE, TOKEN_HASH))) return page("", 401);
    return priv(await env.ASSETS.fetch(req));
  }
};
