export type AnimationType = "AUTO" | "SVGA" | "LOTTIE";

export type Gift = {
  id: string;
  name: string;
  coinCost: number;
  diamondValue: number;
  iconUrl: string | null;
  animationUrl: string | null;
  animationType: AnimationType;
  isLucky: boolean;
  comboEnabled: boolean;
  isActive: boolean;
  categoryId: string | null;
};

export type StoreItemType = "FRAME" | "ENTRY_EFFECT" | "MIC_WAVE" | "BUBBLE" | "ROOM_THEME" | "VIP" | "SVIP";

export type StoreItem = {
  id: string;
  name: string;
  itemType: StoreItemType;
  priceCoins: number;
  durationDays: number;
  previewUrl: string | null;
  animationUrl: string | null;
  animationType: AnimationType;
  tier: number | null;
  isActive: boolean;
  categoryId: string | null;
};

export type CmsSection = "HOME_TAB" | "GIFT_CAT" | "STORE_CAT" | "BANNER" | "ROOM_TAG";

export type CmsRow = {
  id: string;
  section: CmsSection;
  title: string;
  iconUrl: string | null;
  sortOrder: number;
  isActive: boolean;
};

export type Report = {
  id: string;
  reason: string;
  details: string | null;
  status: "OPEN" | "ACTIONED" | "DISMISSED";
  roomId: string | null;
  createdAt: string;
  reporter: { id: string; uid: number; username: string };
  targetUser: { id: string; uid: number; username: string; lastDeviceId: string | null; isBanned: boolean };
};

export type Ban = {
  id: string;
  scope: "ACCOUNT" | "DEVICE";
  deviceId: string | null;
  reason: string;
  expiresAt: string | null;
  liftedAt: string | null;
  createdAt: string;
  user: { id: string; uid: number; username: string } | null;
};
