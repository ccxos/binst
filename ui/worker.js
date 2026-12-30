// Guestbook backend: stores notes in D1 and sends them to your Telegram.
const json = (body, status = 200) => Response.json(body, { status });

// Escape HTML, and break "---" so visitors can't fake an owner reply.
const clean = (text) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/---/g, "—")
    .replace(/\r?\n/g, "<br>");

async function addNote(request, env, ctx) {
  const origin = request.headers.get("Origin");
  if (origin && origin !== new URL(request.url).origin) {
    return json({ success: false, message: "Not allowed." }, 403);
  }

  const form = await request.formData();
  const name = String(form.get("name") || "").trim().slice(0, 32) || "Anon";
  const message = String(form.get("message") || "").trim();
  if (!message || message.length > 1000) {
    return json({ success: false, message: "Message must be 1-1000 characters." }, 400);
  }

  const { meta } = await env.DB.prepare("INSERT INTO notes (name, message) VALUES (?, ?)")
    .bind(name, clean(message))
    .run();

  ctx.waitUntil(
    fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: env.CHAT_ID,
        text: `📩 رسالة جديدة #${meta.last_row_id}\nمن: ${name}\n\n${message}`,
      }),
    }).then((res) => {
      if (!res.ok) console.error("Telegram error", res.status);
    }),
  );

  return json({ success: true, message: "Sent! It will appear after approval." });
}

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);

    if (pathname === "/api/guestbook") {
      if (request.method === "POST") return addNote(request, env, ctx);
      if (request.method === "GET") {
        const { results } = await env.DB.prepare(
          "SELECT id, name, message, created_at FROM notes WHERE approved = 1 ORDER BY id DESC LIMIT 50",
        ).all();
        return json({ success: true, data: results });
      }
    }

    if (pathname.startsWith("/api/")) return json({ success: false, message: "Not found." }, 404);
    return env.ASSETS.fetch(request);
  },
};
