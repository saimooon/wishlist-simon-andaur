// API de la Wishlist 2026 (Cloudflare Pages Functions)
// Rutas:
//   GET  /api/items        → datos de la lista (KV, o seed.json si aún no hay nada guardado)
//   GET  /api/me           → { admin: true|false }
//   POST /api/login        → { email, password } → cookie de sesión
//   POST /api/logout
//   PUT  /api/items        → guarda la lista completa (requiere sesión)
//   POST /api/upload       → sube una imagen (requiere sesión) → { url }
//   GET  /api/img/:id      → sirve una imagen subida
//
// Configuración en Cloudflare:
//   - Binding KV llamado WL (definido en wrangler.toml)
//   - Contraseña: se guarda como hash PBKDF2 en KV ("auth"). Mientras no exista, se usa una
//     contraseña temporal (BOOT) que obliga a cambiarla en el primer ingreso.
//   - Opcional: secreto ADMIN_PASSWORD (si existe, reemplaza todo lo anterior) y ADMIN_EMAIL.

const DEFAULT_EMAIL = "simon.andaurt@gmail.com";
const SESSION_DAYS = 7;
const MAX_IMG = 4 * 1024 * 1024;
const MAX_DATA = 1024 * 1024;
const ITER = 100000;
// Contraseña temporal (solo su hash). Se debe cambiar al primer ingreso.
// Para restablecer el acceso: cambiar la contraseña temporal y subir "version". Ignora la contraseña guardada anterior.
const BOOT = { salt: "/yKLCzWFlApQd3eCbB+dpw==", hash: "fxwmV6Cdug/ABH6Uf4jo0EXENuB/6X+BiS9X1Zj0Dtw=", mustChange: true, version: 2 };

const json = (obj, status = 200, extra = {}) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra },
  });

const enc = new TextEncoder();
async function hmac(keyStr, msg) {
  const key = await crypto.subtle.importKey("raw", enc.encode(keyStr), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function safeEqual(a, b) {
  // Comparación en tiempo constante usando HMAC de ambos valores
  const k = "wl-compare";
  const [x, y] = await Promise.all([hmac(k, String(a)), hmac(k, String(b))]);
  let r = 0;
  for (let i = 0; i < x.length; i++) r |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return r === 0 && x.length === y.length;
}
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function pbkdf2(pw, saltB64) {
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: unb64(saltB64), iterations: ITER }, key, 256);
  return b64(bits);
}
async function getAuth(env) {
  if (env.ADMIN_PASSWORD) return { env: true, mustChange: false };
  const a = env.WL && (await env.WL.get("auth", "json"));
  return a && (a.version || 1) >= BOOT.version ? a : BOOT;
}
async function checkPassword(env, pw) {
  const a = await getAuth(env);
  if (a.env) return safeEqual(pw, env.ADMIN_PASSWORD);
  return safeEqual(await pbkdf2(pw, a.salt), a.hash);
}
async function sessionKey(env) {
  if (env.ADMIN_PASSWORD) return env.ADMIN_PASSWORD + ":wl-session";
  let k = await env.WL.get("skey");
  if (!k) { k = b64(crypto.getRandomValues(new Uint8Array(32))); await env.WL.put("skey", k); }
  return k + ":v" + BOOT.version;
}
async function makeCookie(env) {
  const exp = String(Date.now() + SESSION_DAYS * 864e5);
  const tok = exp + "." + (await hmac(await sessionKey(env), exp));
  return `wl_s=${tok}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}`;
}

function getCookie(req, name) {
  const c = req.headers.get("cookie") || "";
  const m = c.match(new RegExp("(?:^|;\\s*)" + name + "=([^;]+)"));
  return m ? m[1] : null;
}
async function isAdmin(req, env) {
  if (!env.WL && !env.ADMIN_PASSWORD) return false;
  const tok = getCookie(req, "wl_s");
  if (!tok) return false;
  const [exp, sig] = tok.split(".");
  if (!exp || !sig || Date.now() > Number(exp)) return false;
  return safeEqual(sig, await hmac(await sessionKey(env), exp));
}
function sameOriginWrite(req) {
  // Protección CSRF: exige un header propio en peticiones que modifican datos
  return req.headers.get("x-wl") === "1";
}

async function loadSeed(req, env) {
  const r = await env.ASSETS.fetch(new URL("/seed.json", req.url));
  return r.json();
}

// Devuelve los datos guardados, sumando los ítems nuevos de seed.json que aún no se han aplicado
async function loadData(req, env) {
  const seed = await loadSeed(req, env);
  if (!env.WL) return seed;
  const data = await env.WL.get("data", "json");
  if (!data) return seed;
  const applied = (await env.WL.get("applied", "json")) || [];
  const have = new Set(data.items.map((i) => i.id));
  const add = seed.items.filter((i) => !applied.includes(i.id) && !have.has(i.id));
  // Ítems corregidos desde seed.json (campo rev): reemplazan una sola vez la versión guardada
  const fixes = seed.items.filter((i) => i.rev && have.has(i.id) && !applied.includes("fix:" + i.id + ":" + i.rev));
  if (fixes.length) {
    for (const f of fixes) { const k = data.items.findIndex((i) => i.id === f.id); if (k >= 0) data.items[k] = f; }
    applied.push(...fixes.map((f) => "fix:" + f.id + ":" + f.rev));
    data.updated = new Date().toISOString();
    if (!add.length) { await env.WL.put("data", JSON.stringify(data)); await env.WL.put("applied", JSON.stringify(applied)); }
  }
  if (add.length) {
    data.items = data.items.concat(add);
    for (const it of add) if (!data.groups.includes(it.cat)) data.groups.push(it.cat);
    data.updated = new Date().toISOString();
    await env.WL.put("data", JSON.stringify(data));
    await env.WL.put("applied", JSON.stringify(applied.concat(add.map((i) => i.id))));
  }
  return data;
}

const str = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");
function cleanData(body) {
  if (!body || !Array.isArray(body.items)) throw new Error("Formato inválido");
  const items = body.items.slice(0, 500).map((it, n) => {
    const id = str(it.id, 60).toLowerCase().replace(/[^a-z0-9_-]/g, "") || "item" + n;
    const links = (Array.isArray(it.links) ? it.links : [])
      .slice(0, 3)
      .map((l) => [str(l && l[0], 40), str(l && l[1], 500)])
      .filter((l) => l[0] && /^https?:\/\//i.test(l[1]));
    return {
      id,
      cat: str(it.cat, 60) || "Otros",
      ic: str(it.ic, 16),
      img: str(it.img, 300),
      t: str(it.t, 140) || "Sin nombre",
      d: str(it.d, 600),
      note: str(it.note, 300),
      tag: str(it.tag, 40),
      dream: !!it.dream,
      art: !!it.art,
      links,
      need: Math.min(5, Math.max(1, Number(it.need) || 3)),
      price: Math.max(0, Number(it.price) || 0),
      added: Number(it.added) || 0,
    };
  });
  const groups = (Array.isArray(body.groups) ? body.groups : []).map((g) => str(g, 60)).filter(Boolean).slice(0, 50);
  for (const it of items) if (!groups.includes(it.cat)) groups.push(it.cat);
  return { groups, items, photo: str(body.photo, 300) };
}


// ---------- "Lo voy a regalar" ----------
// Se guarda solo un hash del token anónimo del navegador; nadie ve quién lo marcó.
const CLAIM_DAYS = 21, CLAIM_MAX_PER_TOKEN = 4, RL_PER_HOUR = 12;
async function sha(s) { return b64(await crypto.subtle.digest("SHA-256", enc.encode(s))); }
async function getClaims(env) {
  const c = (env.WL && (await env.WL.get("claims", "json"))) || {};
  const now = Date.now(); let changed = false;
  for (const k of Object.keys(c)) if (c[k].exp < now) { delete c[k]; changed = true; }
  return { c, changed };
}
async function rateLimited(req, env, kind, max) {
  const ip = req.headers.get("cf-connecting-ip") || "x";
  const key = "rl:" + kind + ":" + (await sha(ip + ":" + new Date().toISOString().slice(0, 13))).slice(0, 16);
  const n = Number((await env.WL.get(key)) || 0);
  if (n >= max) return true;
  await env.WL.put(key, String(n + 1), { expirationTtl: 3700 });
  return false;
}

// ---------- Estadísticas simples (sin cookies) ----------
const today = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10); // hora de Chile aprox.
async function bump(env, fn) {
  const k = "stats:" + today();
  const st = (await env.WL.get(k, "json")) || { v: 0, u: 0, link: {}, pick: {}, wheel: {}, sel: {}, claim: 0 };
  fn(st);
  await env.WL.put(k, JSON.stringify(st), { expirationTtl: 400 * 86400 });
}
const okId = (id) => typeof id === "string" && /^[a-z0-9_-]{1,60}$/.test(id);

export async function onRequest({ request: req, env, params, waitUntil }) {
  const path = (params.path || []).join("/");
  const m = req.method;

  try {
    if (path === "items" && m === "GET") {
      const data = await loadData(req, env);
      if (env.WL) { const { c } = await getClaims(env); data.claimed = Object.keys(c); }
      return json(data);
    }

    if ((path === "claim" || path === "unclaim") && m === "POST") {
      if (!env.WL) return json({ error: "No disponible." }, 503);
      if (!sameOriginWrite(req)) return json({ error: "Petición no permitida." }, 403);
      const { id, token } = await req.json().catch(() => ({}));
      if (!okId(id) || typeof token !== "string" || !/^[a-f0-9]{32}$/.test(token)) return json({ error: "Datos inválidos." }, 400);
      if (await rateLimited(req, env, "claim", RL_PER_HOUR)) return json({ error: "Demasiados intentos. Prueba más tarde." }, 429);
      const data = await loadData(req, env);
      if (!data.items.some((i) => i.id === id)) return json({ error: "Esa idea no existe." }, 404);
      const th = await sha(token);
      const { c } = await getClaims(env);
      if (path === "claim") {
        if (c[id] && c[id].h !== th) return json({ error: "Alguien ya lo tiene cubierto 🎁" }, 409);
        const mine = Object.values(c).filter((x) => x.h === th).length;
        if (!c[id] && mine >= CLAIM_MAX_PER_TOKEN) return json({ error: "Puedes marcar hasta " + CLAIM_MAX_PER_TOKEN + " regalos a la vez." }, 429);
        const isNew = !c[id];
        c[id] = { h: th, ts: Date.now(), exp: Date.now() + CLAIM_DAYS * 864e5 };
        if (isNew) waitUntil(bump(env, (st) => { st.claim = (st.claim || 0) + 1; }));
      } else {
        if (!c[id]) return json({ ok: true, claimed: Object.keys(c) });
        if (c[id].h !== th) return json({ error: "Solo quien lo marcó puede quitarlo." }, 403);
        delete c[id];
      }
      await env.WL.put("claims", JSON.stringify(c));
      return json({ ok: true, claimed: Object.keys(c) });
    }

    if (path === "hit" && m === "POST") {
      if (env.WL) {
        const b = await req.json().catch(() => ({}));
        waitUntil(bump(env, (st) => { st.v++; if (b.u) st.u++; }));
      }
      return json({ ok: true });
    }

    if (path === "ev" && m === "POST") {
      if (env.WL) {
        const { id, k } = await req.json().catch(() => ({}));
        if (okId(id) && ["link", "pick", "wheel", "sel"].includes(k))
          waitUntil(bump(env, (st) => { st[k] = st[k] || {}; st[k][id] = (st[k][id] || 0) + 1; }));
      }
      return json({ ok: true });
    }

    if (path === "me" && m === "GET") {
      const admin = await isAdmin(req, env);
      return json({ admin, configured: !!env.WL, mustChange: admin ? !!(await getAuth(env)).mustChange : undefined });
    }

    if (path === "login" && m === "POST") {
      if (!env.WL && !env.ADMIN_PASSWORD) return json({ error: "Falta el almacenamiento KV (binding WL)." }, 503);
      const { email, password } = await req.json().catch(() => ({}));
      const okEmail = String(email || "").trim().toLowerCase() === (env.ADMIN_EMAIL || DEFAULT_EMAIL).toLowerCase();
      const okPass = await checkPassword(env, String(password || ""));
      if (!okEmail || !okPass) {
        await new Promise((r) => setTimeout(r, 800));
        return json({ error: "Correo o contraseña incorrectos." }, 401);
      }
      return json({ ok: true, mustChange: !!(await getAuth(env)).mustChange }, 200, { "set-cookie": await makeCookie(env) });
    }

    if (path === "password" && m === "POST") {
      if (!env.WL) return json({ error: "Falta el almacenamiento KV (binding WL)." }, 503);
      if (env.ADMIN_PASSWORD) return json({ error: "La contraseña está definida como secreto en Cloudflare; cámbiala allá." }, 409);
      if (!sameOriginWrite(req)) return json({ error: "Petición no permitida." }, 403);
      if (!(await isAdmin(req, env))) return json({ error: "Sesión no válida. Vuelve a iniciar sesión." }, 401);
      const { current, next } = await req.json().catch(() => ({}));
      if (!(await checkPassword(env, String(current || "")))) {
        await new Promise((r) => setTimeout(r, 800));
        return json({ error: "La contraseña actual no es correcta." }, 401);
      }
      const nx = String(next || "");
      if (nx.length < 10) return json({ error: "La nueva contraseña debe tener al menos 10 caracteres." }, 400);
      const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
      await env.WL.put("auth", JSON.stringify({ salt, hash: await pbkdf2(nx, salt), mustChange: false, version: BOOT.version, changed: new Date().toISOString() }));
      await env.WL.delete("skey"); // cierra otras sesiones
      return json({ ok: true }, 200, { "set-cookie": await makeCookie(env) });
    }

    if (path === "logout" && m === "POST")
      return json({ ok: true }, 200, { "set-cookie": "wl_s=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0" });

    if (path.startsWith("img/") && m === "GET") {
      if (!env.WL) return new Response("No encontrado", { status: 404 });
      const id = path.slice(4).replace(/[^a-z0-9]/gi, "");
      const r = await env.WL.getWithMetadata("img:" + id, "arrayBuffer");
      if (!r.value) return new Response("No encontrado", { status: 404 });
      return new Response(r.value, {
        headers: { "content-type": (r.metadata && r.metadata.ct) || "image/jpeg", "cache-control": "public, max-age=31536000, immutable" },
      });
    }

    // ---- Admin: estadísticas y regalos cubiertos ----
    if ((path === "stats" && m === "GET") || (path === "release" && m === "POST")) {
      if (!env.WL) return json({ error: "Falta el almacenamiento KV (binding WL)." }, 503);
      if (!(await isAdmin(req, env))) return json({ error: "Sesión no válida. Vuelve a iniciar sesión." }, 401);
      if (path === "stats") {
        const days = [];
        for (let i = 29; i >= 0; i--) {
          const d = new Date(Date.now() - 3 * 3600e3 - i * 864e5).toISOString().slice(0, 10);
          days.push({ d, ...((await env.WL.get("stats:" + d, "json")) || { v: 0, u: 0 }) });
        }
        const { c } = await getClaims(env);
        return json({ days, claimed: Object.entries(c).map(([id, x]) => ({ id, ts: x.ts, exp: x.exp })) });
      }
      if (!sameOriginWrite(req)) return json({ error: "Petición no permitida." }, 403);
      const { id } = await req.json().catch(() => ({}));
      const { c } = await getClaims(env);
      if (id === "*") for (const k of Object.keys(c)) delete c[k]; else delete c[id];
      await env.WL.put("claims", JSON.stringify(c));
      return json({ ok: true });
    }

    // ---- Rutas que requieren sesión ----
    if ((path === "items" && m === "PUT") || (path === "upload" && m === "POST")) {
      if (!env.WL) return json({ error: "Falta el almacenamiento KV (binding WL)." }, 503);
      if (!sameOriginWrite(req)) return json({ error: "Petición no permitida." }, 403);
      if (!(await isAdmin(req, env))) return json({ error: "Sesión no válida. Vuelve a iniciar sesión." }, 401);
      if ((await getAuth(env)).mustChange) return json({ error: "Primero cambia la contraseña temporal." }, 403);

      if (path === "items") {
        const raw = await req.text();
        if (raw.length > MAX_DATA) return json({ error: "Los datos son demasiado grandes." }, 413);
        const data = cleanData(JSON.parse(raw));
        data.updated = new Date().toISOString();
        const seed = await loadSeed(req, env);
        const applied = new Set([...((await env.WL.get("applied", "json")) || []), ...seed.items.map((i) => i.id)]);
        await env.WL.put("data", JSON.stringify(data));
        await env.WL.put("applied", JSON.stringify([...applied]));
        return json({ ok: true, updated: data.updated, count: data.items.length });
      }

      // upload
      const ct = (req.headers.get("content-type") || "").split(";")[0];
      if (!/^image\/(jpeg|png|webp)$/.test(ct)) return json({ error: "Formato de imagen no permitido." }, 415);
      const buf = await req.arrayBuffer();
      if (buf.byteLength > MAX_IMG) return json({ error: "La imagen es demasiado grande (máx. 4 MB)." }, 413);
      const id = [...crypto.getRandomValues(new Uint8Array(9))].map((b) => b.toString(16).padStart(2, "0")).join("");
      await env.WL.put("img:" + id, buf, { metadata: { ct } });
      return json({ ok: true, url: "/api/img/" + id });
    }

    return json({ error: "No encontrado" }, 404);
  } catch (e) {
    return json({ error: "Error: " + (e && e.message ? e.message : "desconocido") }, 500);
  }
}
