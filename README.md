# Wishlist 2026 de Simón Andaur 🎄

Sitio: https://wishlist-simon-andaur.pages.dev

Página estática (HTML + fotos). Cada push a `main` se publica automáticamente en Cloudflare Pages.

## Panel de administrador

- Página: `/admin.html` (correo `simon.andaurt@gmail.com`).
- La contraseña es el secreto `ADMIN_PASSWORD` del proyecto en Cloudflare Pages (Settings → Variables and Secrets).
- Los datos se guardan en Workers KV (binding `WL`). `seed.json` es la lista inicial; los ítems nuevos que se agreguen a `seed.json` se suman automáticamente a la lista guardada.
