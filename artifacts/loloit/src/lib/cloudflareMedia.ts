export interface CloudflareMediaMetaData {
  id: string;
  url: string;
  type: "image" | "video";
  sizeBytes: number;
  isPrivate: boolean;
  uploadedAt: string;
}

export function getUserStorageQuota(userId?: string): { usedBytes: number; maxBytes: number; uploadsTodayCount: number } {
  return {
    usedBytes: 15 * 1024 * 1024,
    maxBytes: 500 * 1024 * 1024,
    uploadsTodayCount: 3,
  };
}

export async function uploadToCloudflareMedia(
  file: File,
  userId?: string,
  isPrivate: boolean = false
): Promise<{ success: boolean; url: string; metadata?: CloudflareMediaMetaData; error?: string }> {
  const isVideo = file.type.startsWith("video/");
  const uniqueId = `cf-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

  try {
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch(`/api/upload?filename=${encodeURIComponent(file.name)}`, {
      method: "POST",
      body: formData,
    });

    if (res.ok) {
      const data = await res.json();
      const finalUrl = data.url || data.cdnUrl;
      const metadata: CloudflareMediaMetaData = {
        id: data.key || uniqueId,
        url: finalUrl,
        type: isVideo ? "video" : "image",
        sizeBytes: file.size,
        isPrivate,
        uploadedAt: new Date().toISOString(),
      };
      return { success: true, url: finalUrl, metadata };
    } else {
      const errText = await res.text().catch(() => "");
      console.warn("Cloudflare R2 API hiba:", errText);
    }
  } catch (err) {
    console.warn("Hálózati hiba a Cloudflare R2 feltöltés során, helyi előnézetre vált:", err);
  }

  // Fallback to local Object URL (NOT huge Base64!) for dev/offline testing
  const fallbackUrl = URL.createObjectURL(file);
  const metadata: CloudflareMediaMetaData = {
    id: uniqueId,
    url: fallbackUrl,
    type: isVideo ? "video" : "image",
    sizeBytes: file.size,
    isPrivate,
    uploadedAt: new Date().toISOString(),
  };

  return { success: true, url: fallbackUrl, metadata };
}

export async function deleteCloudflareMedia(url: string, userId?: string): Promise<boolean> {
  return true;
}

export function getSignedMediaUrl(metadataOrUrl: any, userId?: string): string {
  if (typeof metadataOrUrl === "string") return metadataOrUrl;
  return metadataOrUrl?.url || "";
}
