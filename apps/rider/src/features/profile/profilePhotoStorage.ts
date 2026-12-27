import { supabase } from "@/src/config/supabaseClient";

const updatePhotoPath = (
  userId: string,
  previousPath: string | null,
  nextPath: string | null,
) => {
  const update = supabase
    .from("users")
    .update({ profile_image_path: nextPath })
    .eq("user_id", userId);

  const matchingUpdate =
    previousPath === null
      ? update.is("profile_image_path", null)
      : update.eq("profile_image_path", previousPath);

  return matchingUpdate.select("user_id").maybeSingle();
};

export class ProfilePhotoChangedError extends Error {
  constructor() {
    super("Your profile photo has changed. Please try again.");
  }
}

const wasRejected = (status: number | undefined) =>
  status !== undefined && status >= 400 && status < 500 && status !== 408;

const deleteUnusedPhoto = async (path: string) => {
  try {
    const removal = await supabase.storage.from("users").remove([path]);

    if (removal.error) console.error(removal.error);
  } catch (error) {
    console.error(error);
  }
};

export const saveProfilePhoto = async (
  userId: string,
  previousPath: string | null,
  base64: string,
): Promise<string> => {
  const bytes = Uint8Array.from(atob(base64), (character) =>
    character.charCodeAt(0),
  );
  const suffix = Math.random().toString(36).slice(2);
  const path = `profile-images/${userId}/${Date.now()}-${suffix}.jpg`;

  const upload = await supabase.storage.from("users").upload(path, bytes, {
    contentType: "image/jpeg",
    upsert: false,
  });

  if (upload.error) throw new Error(upload.error.message);

  const update = await updatePhotoPath(userId, previousPath, path);

  if (!update.data) {
    if (!update.error || wasRejected(update.status)) {
      await deleteUnusedPhoto(path);
    }

    if (update.error) throw new Error(update.error.message);
    throw new ProfilePhotoChangedError();
  }

  if (previousPath) await deleteUnusedPhoto(previousPath);

  return path;
};

export const removeProfilePhoto = async (
  userId: string,
  previousPath: string,
): Promise<void> => {
  const update = await updatePhotoPath(userId, previousPath, null);

  if (!update.data) {
    if (update.error) throw new Error(update.error.message);
    throw new ProfilePhotoChangedError();
  }

  const storage = supabase.storage.from("users");
  const removal = await storage.remove([previousPath]);

  if (
    !removal.error ||
    removal.error.status === 404 ||
    removal.error.statusCode === "404"
  ) {
    return;
  }

  if (wasRejected(removal.error.status)) {
    const restoration = await updatePhotoPath(userId, null, previousPath);

    if (restoration.error) console.error(restoration.error);
  }

  throw new Error(removal.error.message);
};
