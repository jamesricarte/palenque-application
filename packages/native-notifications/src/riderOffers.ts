import { notificationStorage } from "./storage";
import type { NotificationClient, NotificationRecord } from "./types";

type RiderOfferIdentity = Pick<NotificationRecord, "id" | "created_at">;

const offerWindowMs = 15 * 60_000;
const pageSize = 20;
const seenOffersKey = (userId: string) => `notifications.rider-offers.seen.${userId}`;

export const getRiderOfferKey = (offer: RiderOfferIdentity) =>
  `${offer.id}|${offer.created_at}`;

export const riderOfferCutoff = () => Date.now() - offerWindowMs;

async function readStoredKeys(userId: string): Promise<unknown[]> {
  try {
    const saved = await notificationStorage.get(seenOffersKey(userId));
    const keys: unknown = saved ? JSON.parse(saved) : [];

    return Array.isArray(keys) ? keys : [];
  } catch {
    return [];
  }
}

export async function readSeenRiderOffers(
  userId: string,
  localKeys: Set<string>,
  cutoff: number,
) {
  const storedKeys = await readStoredKeys(userId);
  const activeKeys = new Set<string>();

  for (const key of [...storedKeys, ...localKeys]) {
    if (typeof key !== "string") continue;

    const separator = key.indexOf("|");

    if (separator > 0 && Date.parse(key.slice(separator + 1)) >= cutoff) {
      activeKeys.add(key);
    } else {
      localKeys.delete(key);
    }
  }

  return activeKeys;
}

export async function saveSeenRiderOffers(userId: string, localKeys: Set<string>) {
  const activeKeys = await readSeenRiderOffers(
    userId,
    localKeys,
    riderOfferCutoff(),
  );

  await notificationStorage.set(seenOffersKey(userId), JSON.stringify([...activeKeys]));
}

export async function findUnseenRiderOffer(
  client: NotificationClient,
  userId: string,
  seen: Set<string>,
  cutoff: number,
  signal: AbortSignal,
) {
  const earliestCreation = new Date(cutoff).toISOString();
  let afterId = 0;

  while (!signal.aborted) {
    const { data, error } = await client
      .from("notifications")
      .select("id, audience, type, title, body, entity_id, read_at, created_at")
      .eq("user_id", userId)
      .eq("audience", "rider")
      .eq("type", "rider_delivery_offer")
      .gt("id", afterId)
      .is("read_at", null)
      .gte("created_at", earliestCreation)
      .order("id", { ascending: true })
      .limit(pageSize)
      .abortSignal(signal);

    if (error) throw error;

    const page = (data ?? []) as NotificationRecord[];
    const unseen = page.find((offer) => !seen.has(getRiderOfferKey(offer)));

    if (unseen) return unseen;
    if (page.length < pageSize) break;

    afterId = page[page.length - 1].id;
  }

  return null;
}
