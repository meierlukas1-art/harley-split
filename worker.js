// Password gate for the Harley split page (Lukas: /, Casper: /casper/).
// Only one-way hashes are stored here; the password itself is not in this repo.
const COOKIE = "hs";
const SALT = "922b6bb110d5d8222cb645324e72522e";
const PW_HASH = "dde03fc2a9ade8b777894ceab26b9a9e2724554835ca9fb0502386477f36a395";
const TOKEN_HASH = "df9b1d24a8ec6990735a7b3b890bac34ff07242d555ae5dc76d1dc4fb0b23707";
const K_COOKIE = "hk";
const K_SALT = "11b1641f779131e82e1714520e732071";
const K_PW_HASH = "0235ceabc93a4b7bbac53bf67f1bfbe47aeb5e05f639c43f7aea1dd2f4ee9920";
const K_TOKEN_HASH = "8c530909e90cd8131b8bb860c5a16d558d61e7117655ec14888765f7312c68fb";
import { IV as K_IV, DATA as K_DATA } from "./casper-bg.js";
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

async function casper(req, env, url) {
  if (url.pathname === "/casper") return Response.redirect(url.origin + "/casper/", 301);
  if (url.pathname === "/casper/login" && req.method === "POST") {
    const pw = String((await req.formData()).get("pw") || "");
    if (pw && (await pwHash(pw, K_SALT)) === K_PW_HASH) {
      const t = await loginToken(pw, "harley-split-kaspar-login-v1");
      const nx = url.searchParams.get("next") || "";
      return new Response(null, { status: 303, headers: { Location: /^\/casper\/[\w\/-]*$/.test(nx) ? nx : "/casper/", "Set-Cookie": `${K_COOKIE}=${t}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax` } });
    }
    return page("Falsches Passwort, versuch es nochmal.", 401, "Casper", "/casper/login" + url.search);
  }
  if (url.pathname === "/casper/logout") return new Response(null, { status: 303, headers: { Location: "/casper/", "Set-Cookie": `${K_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` } });
  if (!(await okCookie(req, K_COOKIE, K_TOKEN_HASH))) return page("", 401, "Casper", "/casper/login?next=" + encodeURIComponent(url.pathname));
  if (url.pathname === "/casper/bg.jpg") {
    const key = await crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", enc("img:" + cookie(req, K_COOKIE))), "AES-GCM", false, ["decrypt"]);
    const img = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unhex(K_IV) }, key, Uint8Array.from(atob(K_DATA), c => c.charCodeAt(0)));
    return new Response(img, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=86400", "X-Robots-Tag": "noindex" } });
  }
  return priv(await env.ASSETS.fetch(req));
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/kaspar" || url.pathname.startsWith("/kaspar/")) return Response.redirect(url.origin + "/casper/", 301);
    if (url.pathname === "/casper" || url.pathname.startsWith("/casper/")) return casper(req, env, url);
    if (url.pathname.startsWith("/anim/") && (await okCookie(req, K_COOKIE, K_TOKEN_HASH))) return priv(await env.ASSETS.fetch(req));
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
