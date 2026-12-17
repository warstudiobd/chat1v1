export type User = {
  id: string;
  uid: number;
  username: string;
  avatarUrl: string | null;
  coinBalance: string;
  diamondBalance: string;
  wealthLevel: number;
  charmLevel: number;
  vipTier: number;
  svipTier: number;
};

export type CmsSection = "HOME_TAB" | "GIFT_CAT" | "STORE_CAT" | "BANNER" | "ROOM_TAG" | "EVENT";

export type CmsRow = {
  id: string;
  section: CmsSection;
  title: string;
  description?: string | null;
  parentId?: string | null;
  iconUrl: string | null;
  sortOrder: number;
  metadata: Record<string, unknown>;
};

export type CmsConfig = Partial<Record<CmsSection, CmsRow[]>>;

export type RoomSummary = {
  id: string;
  roomUid: number;
  title: string;
  coverUrl: string | null;
  categoryId: string | null;
  category: CmsRow | null;
  seatCount: number;
  isLive: boolean;
  isLocked: boolean;
  viewerCount: number;
  announcement?: string | null;
  owner: { id: string; username: string; avatarUrl: string | null };
  /** Only occupied seats are returned by the list endpoint. */
  occupiedSeats?: { seatIndex: number }[];
  password?: string | null;
};

export type SeatUser = { id: string; username: string; avatarUrl: string | null };

export type Seat = {
  seatIndex: number;
  userId: string | null;
  isLocked: boolean;
  isMuted: boolean;
  user: SeatUser | null;
};

export type RoomDetail = RoomSummary & {
  announcement: string | null;
  seats: Seat[];
};

export type Gift = {
  id: string;
  name: string;
  coinCost: number;
  diamondValue: number;
  iconUrl: string | null;
  animationUrl: string | null;
  isLucky: boolean;
  comboEnabled: boolean;
  categoryId: string | null;
};

export type StoreItem = {
  id: string;
  name: string;
  itemType: "FRAME" | "ENTRY_EFFECT" | "MIC_WAVE" | "BUBBLE" | string;
  priceCoins: number;
  durationDays: number;
  previewUrl: string | null;
  tier: number | null;
  categoryId?: string | null;
  animationType?: string;
  isActive?: boolean;
};

export type InventoryEntry = {
  id: string;
  isEquipped: boolean;
  expiresAt: string | null;
  item: StoreItem;
};

export type ChatMessage = {
  id: string;
  userId: string;
  text: string;
  at: number;
};
