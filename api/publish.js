
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método no permitido" });
  }

  try {
    const { slug, html, key } = req.body || {};

    if (key !== process.env.PUBLISH_KEY) {
      return res.status(401).json({ error: "Clave incorrecta" });
    }

    if (
      !slug ||
      !/^[a-z0-9-]+$/.test(slug) ||
      typeof html !== "string" ||
      html.length > 5000000 ||
      !html.includes("<html")
    ) {
      return res.status(400).json({ error: "Datos inválidos" });
    }

    const token = process.env.GITHUB_TOKEN;
    if (!token) {
      return res.status(500).json({ error: "Falta GITHUB_TOKEN" });
    }

    const path = `${slug}/index.html`;
    const api = `https://api.github.com/repos/skyda799/out-now-lanzamientos/contents/${path}`;

    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28"
    };

    let sha;

    const existing = await fetch(api, { headers });
    if (existing.ok) {
      const file = await existing.json();
      sha = file.sha;
    } else if (existing.status !== 404) {
      throw new Error("No se pudo consultar GitHub");
    }

    const payload = {
      message: `Publicar lanzamiento: ${slug}`,
      content: Buffer.from(html, "utf8").toString("base64")
    };

    if (sha) payload.sha = sha;

    const response = await fetch(api, {
      method: "PUT",
      headers: {
        ...headers,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Error publicando");
    }

    return res.status(200).json({
      success: true,
      url: `https://skyda799.github.io/out-now-lanzamientos/${slug}/`
    });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
