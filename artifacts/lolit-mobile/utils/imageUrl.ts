export type ListingImageLike = string | { url?: string; thumbnail?: string | null } | null | undefined;

export function getImageUrl(image: ListingImageLike): string | undefined {
  if (!image) return undefined;
  if (typeof image === "string") return image;
  return image.url ?? image.thumbnail ?? undefined;
}
