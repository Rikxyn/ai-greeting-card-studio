export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/generate" && request.method === "POST") {
      try {
        const body = await request.json();
        const prompt = String(body.prompt || "").trim();
        if (!prompt) return Response.json({ error: "Prompt tidak boleh kosong." }, { status: 400 });
        if (prompt.length > 1200) return Response.json({ error: "Prompt terlalu panjang (maksimal 1200 karakter)." }, { status: 400 });
        const format = ["portrait", "square", "landscape"].includes(body.format) ? body.format : "portrait";
        const dimensions = format === "square" ? { width: 1024, height: 1024 } : format === "landscape" ? { width: 1440, height: 1024 } : { width: 1024, height: 1440 };
        const result = await env.AI.run("@cf/black-forest-labs/flux-1-schnell", {
          prompt: `${prompt}. Aspect ratio ${format}.`,
          ...dimensions,
          steps: 4
        });
        let image;
        if (result?.image) image = `data:image/png;base64,${result.image}`;
        else if (typeof result === "string") image = result.startsWith("data:") ? result : `data:image/png;base64,${result}`;
        else throw new Error("AI tidak mengembalikan gambar.");
        return Response.json({ image });
      } catch (error) {
        return Response.json({ error: error?.message || "Terjadi kesalahan saat membuat gambar." }, { status: 500 });
      }
    }
    return env.ASSETS.fetch(request);
  }
};