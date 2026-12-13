interface Env {
  R2_MEDIA: R2Bucket;
  CLOUDFLARE_R2_CUSTOM_DOMAIN?: string;
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;

  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Content-Type": "application/json",
  };

  try {
    const contentType = request.headers.get("content-type") || "application/octet-stream";
    const url = new URL(request.url);
    let fileName = url.searchParams.get("filename") || `file-${Date.now()}`;
    let fileBuffer: ArrayBuffer;
    let mimeType = contentType;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file") as File;
      if (!file) {
        return new Response(JSON.stringify({ error: "Fájl nem található a feltöltésben" }), {
          status: 400,
          headers: corsHeaders,
        });
      }
      fileBuffer = await file.arrayBuffer();
      mimeType = file.type || "image/jpeg";
      fileName = file.name || fileName;
    } else {
      fileBuffer = await request.arrayBuffer();
    }

    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const key = `uploads/${Date.now()}-${safeName}`;

    if (!env.R2_MEDIA) {
      return new Response(
        JSON.stringify({
          error: "A Cloudflare R2_MEDIA binding hiányzik a Cloudflare Pages beállításokból!",
          details: "Kérjük add hozzá a Cloudflare Dashboard -> Settings -> Functions -> R2 Bucket Bindings alatt: R2_MEDIA -> loloit-images",
        }),
        { status: 500, headers: corsHeaders }
      );
    }

    await env.R2_MEDIA.put(key, fileBuffer, {
      httpMetadata: { contentType: mimeType },
    });

    const domain = env.CLOUDFLARE_R2_CUSTOM_DOMAIN || "media.ilolit.com";
    const publicUrl = `https://${domain}/${key}`;

    return new Response(
      JSON.stringify({
        success: true,
        url: publicUrl,
        key: key,
        bucket: "loloit-images",
        mimeType: mimeType,
        size: fileBuffer.byteLength,
        storage: "cloudflare_r2",
      }),
      { status: 200, headers: corsHeaders }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err.message || "Hiba történt a Cloudflare R2 feltöltés során" }),
      { status: 500, headers: corsHeaders }
    );
  }
};

export const onRequestOptions: PagesFunction = async () => {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
};
