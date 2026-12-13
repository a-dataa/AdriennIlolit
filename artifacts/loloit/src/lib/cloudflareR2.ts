// Cloudflare R2 Media Storage Client & Utility Helper for www.ilolit.com

export interface UploadResult {
  url: string;
  fallbackUrl?: string;
  key: string;
  mimeType: string;
  size: number;
}

export async function uploadImageToCloudflare(file: File): Promise<UploadResult> {
  try {
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch(`/api/upload?filename=${encodeURIComponent(file.name)}`, {
      method: "POST",
      body: formData,
    });

    if (res.ok) {
      const data = await res.json();
      return {
        url: data.url,
        fallbackUrl: data.url,
        key: data.key || `media-${Date.now()}`,
        mimeType: file.type || "image/jpeg",
        size: file.size,
      };
    }
  } catch (err) {
    console.warn("Cloudflare R2 upload offline, fallback to object URL:", err);
  }

  const previewUrl = URL.createObjectURL(file);
  return {
    url: previewUrl,
    key: `local-${Date.now()}-${file.name}`,
    mimeType: file.type || "image/jpeg",
    size: file.size,
  };
}

export async function uploadVideoToCloudflare(file: File): Promise<UploadResult> {
  try {
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch(`/api/upload?filename=${encodeURIComponent(file.name)}`, {
      method: "POST",
      body: formData,
    });

    if (res.ok) {
      const data = await res.json();
      return {
        url: data.url,
        fallbackUrl: data.url,
        key: data.key || `video-${Date.now()}`,
        mimeType: file.type || "video/mp4",
        size: file.size,
      };
    }
  } catch (err) {
    console.warn("Cloudflare video upload offline, fallback to object URL:", err);
  }

  const previewUrl = URL.createObjectURL(file);
  return {
    url: previewUrl,
    key: `local-video-${Date.now()}-${file.name}`,
    mimeType: file.type || "video/mp4",
    size: file.size,
  };
}
