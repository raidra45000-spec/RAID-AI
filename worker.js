export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json; charset=utf-8"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }

    if (request.method === "GET") {
      return new Response(
        JSON.stringify({ status: "ok", service: "RAID AI API" }),
        { headers: cors }
      );
    }

    if (request.method !== "POST") {
      return new Response(
        JSON.stringify({ error: "Method not allowed" }),
        { status: 405, headers: cors }
      );
    }

    if (!env.GEMINI_API_KEY) {
      return new Response(
        JSON.stringify({ error: "Server API key is not configured" }),
        { status: 500, headers: cors }
      );
    }

    try {
      const body = await request.json();
      const message = body?.message;

      if (typeof message !== "string" || !message.trim()) {
        return new Response(
          JSON.stringify({ error: "A non-empty message is required" }),
          { status: 400, headers: cors }
        );
      }

      if (message.length > 12000) {
        return new Response(
          JSON.stringify({ error: "Message is too long" }),
          { status: 413, headers: cors }
        );
      }

      const geminiResponse = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": env.GEMINI_API_KEY
          },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: message }] }]
          })
        }
      );

      const data = await geminiResponse.json();

      if (!geminiResponse.ok) {
        return new Response(
          JSON.stringify({ error: "Gemini request failed", details: data?.error?.message || "Unknown error" }),
          { status: 502, headers: cors }
        );
      }

      const reply = (data.candidates?.[0]?.content?.parts || [])
        .map(part => part.text || "")
        .join("");

      return new Response(
        JSON.stringify({ reply }),
        { status: 200, headers: cors }
      );
    } catch (error) {
      return new Response(
        JSON.stringify({ error: "Invalid request or server error" }),
        { status: 400, headers: cors }
      );
    }
  }
};
