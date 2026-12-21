import { http } from "./http";

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export type UploadPurpose = "CAT_PHOTO" | "AVATAR";

/** Checks a picked file before any upload starts. Returns an error message, or null if fine. */
export function validateImage(file: File): string | null {
  if (!IMAGE_TYPES.includes(file.type)) {
    return "Please choose a JPG, PNG or WebP image.";
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return "The image is too big. The limit is 5 MB.";
  }
  return null;
}

/**
 * Uploads in two steps, straight to the storage bucket so the file never passes through our API:
 *   1. ask our API for a short-lived signed URL (and the key the file will have),
 *   2. PUT the file to that URL.
 * Returns the key, which is what you then send when saving the cat or profile.
 */
export async function uploadImage(
  file: File,
  purpose: UploadPurpose,
): Promise<string> {
  const { key, uploadUrl } = await http<{ key: string; uploadUrl: string }>(
    "/uploads/presign",
    {
      method: "POST",
      body: JSON.stringify({ purpose, contentType: file.type }),
    },
  );

  const response = await fetch(uploadUrl, {
    method: "PUT",
    // Must match the type we asked for: it is part of the signed URL.
    headers: { "Content-Type": file.type },
    body: file,
  });
  if (!response.ok) {
    throw new Error("The photo could not be uploaded. Please try again.");
  }

  return key;
}
