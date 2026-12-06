// Password gate for the Harley split page.
// Set the password in Cloudflare: Settings > Variables and Secrets > Add > Secret, name PASSWORD.
const COOKIE = "hs";

async function token(pw) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode("harley-split-login-v1"));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, "0")).join("");
}

function page(msg, status) {
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><meta name="theme-color" content="#141414"><title>Harley 6-Day Split</title>
<link href="https://fonts.googleapis.com/css2?family=Quicksand:wght@500;700&display=swap" rel="stylesheet">
<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#141414;color:#f4f4f4;font:500 16px/1.5 Quicksand,system-ui,sans-serif;padding:24px}
form{width:min(360px,100%);background:#232323;border-radius:20px;padding:28px 24px}
.av{width:52px;height:52px;border-radius:50%;background:#b3120f;display:grid;place-items:center;font-weight:700;font-size:22px;margin-bottom:14px}
h1{font-size:26px;margin:0 0 4px}p{margin:0 0 18px;color:#a3a3a3;font-size:15px}
input{width:100%;font:inherit;font-size:16px;padding:12px 14px;border-radius:12px;border:1px solid #3a3a3a;background:#141414;color:#f4f4f4;margin-bottom:14px}
button{width:100%;font:inherit;font-weight:700;font-size:17px;min-height:48px;border:0;border-radius:999px;background:#b3120f;color:#fff;cursor:pointer}
input:focus-visible,button:focus-visible{outline:3px solid #fff;outline-offset:2px}.err{color:#ff8a80}</style></head>
<body><form method="post" action="/login"><div class="av">L</div><h1>Hello Lukas!</h1><p class="${msg ? "err" : ""}">${msg || "Enter your password to open your training plan."}</p>
<label for="pw" style="position:absolute;left:-9999px">Password</label><input id="pw" name="pw" type="password" autocomplete="current-password" autofocus required>
<button type="submit">Open</button></form></body></html>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}

export default {
  async fetch(req, env) {
    const pw = env.PASSWORD;
    if (!pw) return page("No password set yet. Add the secret PASSWORD in Cloudflare.", 503);
    const url = new URL(req.url);
    const good = await token(pw);
    if (url.pathname === "/login" && req.method === "POST") {
      const form = await req.formData();
      if (form.get("pw") === pw) {
        return new Response(null, { status: 303, headers: { Location: "/", "Set-Cookie": `${COOKIE}=${good}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax` } });
      }
      return page("Wrong password, try again.", 401);
    }
    if (url.pathname === "/logout") {
      return new Response(null, { status: 303, headers: { Location: "/", "Set-Cookie": `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` } });
    }
    const cookies = (req.headers.get("Cookie") || "").split(/;\s*/);
    if (!cookies.includes(`${COOKIE}=${good}`)) return page("", 401);
    const res = await env.ASSETS.fetch(req);
    const out = new Response(res.body, res);
    out.headers.set("Cache-Control", "no-store");
    out.headers.set("X-Robots-Tag", "noindex");
    return out;
  }
};
