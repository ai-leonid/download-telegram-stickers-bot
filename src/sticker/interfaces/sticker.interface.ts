export interface Sticker {
  fileId: string;
  fileUniqueId: string;
  width: number;
  height: number;
  isAnimated: boolean;
  isVideo: boolean;
  emoji?: string;
}

export interface StickerPack {
  name: string;
  title: string;
  isAnimated: boolean;
  isVideo: boolean;
  stickers: Sticker[];
}

export interface DownloadProgress {
  current: number;
  total: number;
  percentage: number;
  currentFile?: string;
}