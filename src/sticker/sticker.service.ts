import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { StickerPack, Sticker } from './interfaces/sticker.interface';

@Injectable()
export class StickerService {
  private readonly logger = new Logger(StickerService.name);
  private readonly botToken: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.botToken = this.configService.get<string>('BOT_TOKEN');
  }

  /**
   * Extract sticker pack name from URL
   */
  extractPackName(url: string): string | null {
    const regex = /(?:https?:\/\/)?((?:t|telegram)\.me\/addstickers\/)([a-zA-Z0-9_]+)/i;
    const match = url.match(regex);
    return match ? match[2] : null;
  }

  /**
   * Get sticker pack information from Telegram API
   */
  async getStickerPack(packName: string): Promise<StickerPack | null> {
    try {
      const url = `https://api.telegram.org/bot${this.botToken}/getStickerSet`;
      const response = await firstValueFrom(
        this.httpService.get(url, {
          params: { name: packName },
        })
      );

      if (response.data.ok) {
        const stickerSet = response.data.result;
        return {
          name: stickerSet.name,
          title: stickerSet.title,
          isAnimated: stickerSet.is_animated || false,
          isVideo: stickerSet.is_video || false,
          stickers: stickerSet.stickers.map((sticker: any) => ({
            fileId: sticker.file_id,
            fileUniqueId: sticker.file_unique_id,
            width: sticker.width,
            height: sticker.height,
            isAnimated: sticker.is_animated || false,
            isVideo: sticker.is_video || false,
            emoji: sticker.emoji,
          })),
        };
      }

      return null;
    } catch (error) {
      this.logger.error(`Error getting sticker pack ${packName}:`, error);
      return null;
    }
  }

  /**
   * Get file download URL for a sticker
   */
  async getStickerFileUrl(fileId: string): Promise<string | null> {
    try {
      const url = `https://api.telegram.org/bot${this.botToken}/getFile`;
      const response = await firstValueFrom(
        this.httpService.get(url, {
          params: { file_id: fileId },
        })
      );

      if (response.data.ok) {
        const filePath = response.data.result.file_path;
        return `https://api.telegram.org/file/bot${this.botToken}/${filePath}`;
      }

      return null;
    } catch (error) {
      this.logger.error(`Error getting file URL for ${fileId}:`, error);
      return null;
    }
  }

  /**
   * Download sticker file as buffer
   */
  async downloadStickerFile(fileUrl: string): Promise<Buffer | null> {
    try {
      const response = await firstValueFrom(
        this.httpService.get(fileUrl, {
          responseType: 'arraybuffer',
        })
      );

      return Buffer.from(response.data);
    } catch (error) {
      this.logger.error(`Error downloading sticker file from ${fileUrl}:`, error);
      return null;
    }
  }

  /**
   * Validate sticker pack URL
   */
  isValidStickerPackUrl(url: string): boolean {
    const regex = /^(?:https?:\/\/)?((?:t|telegram)\.me\/addstickers\/[a-zA-Z0-9_]+)$/i;
    return regex.test(url);
  }
}