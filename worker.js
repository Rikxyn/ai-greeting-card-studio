export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/generate" && request.method === "POST") {
      try {
        const contentType = request.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) {
          return Response.json({ error: "Request harus berupa JSON." }, { status: 415 });
        }

        const body = await request.json();
        const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
        const format = ["portrait", "square", "landscape"].includes(body.format)
          ? body.format : "portrait";

        if (!prompt) return Response.json({ error: "Prompt tidak boleh kosong." }, { status: 400 });
        if (prompt.length > 1400) return Response.json({ error: "Prompt maksimal 1400 karakter." }, { status: 400 });

        const shape = format === "landscape"
          ? "wide horizontal composition"
          : format === "square"
            ? "square composition"
            : "vertical portrait composition";

        const finalPrompt = `${prompt}. ${shape}. Create a polished high-quality greeting card artwork. Do not include any readable text, letters, numbers, logos, or watermark.`;

        const result = await env.AI.run("@cf/black-forest-labs/flux-1-schnell", {
          prompt: finalPrompt,
          steps: 4
        });

        if (!result || !result.image) {
          return Response.json({ error: "Model AI tidak mengembalikan gambar." }, { status: 502 });
        }

        return Response.json({
          dataUri: `data:image/jpeg;base64,${result.image}`
        }, {
          headers: { "Cache-Control": "no-store" }
        });
      } catch (error) {
        const message = String(error?.message || error);
        const quota = /quota|limit|neurons|billing|capacity/i.test(message);
        return Response.json({
          error: quota
            ? "Kuota AI gratis sedang habis atau model sedang penuh. Coba lagi nanti."
            : "Generate gagal: " + message.slice(0, 220)
        }, { status: 500 });
      }
    }

    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response("AI Greeting Card Studio is running.", { status: 200 });
  }
};