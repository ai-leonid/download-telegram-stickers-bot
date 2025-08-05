import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as archiver from 'archiver';
import * as sharp from 'sharp';
import { StickerService } from '../sticker/sticker.service';
import { StickerPack, DownloadProgress } from '../sticker/interfaces/sticker.interface';

@Injectable()
export class DownloadService {
  private readonly logger = new Logger(DownloadService.name);
  private readonly downloadPath: string;
  private readonly maxConcurrentDownloads: number;

  constructor(
    private readonly stickerService: StickerService,
    private readonly configService: ConfigService,
  ) {
    this.downloadPath = this.configService.get<string>('DOWNLOAD_PATH', './downloads');
    this.maxConcurrentDownloads = this.configService.get<number>('MAX_CONCURRENT_DOWNLOADS', 5);
  }

  /**
   * Download entire sticker pack and create ZIP archive
   */
  async downloadStickerPack(
    stickerPack: StickerPack,
    progressCallback?: (progress: DownloadProgress) => void,
  ): Promise<string> {
    const tempDir = path.join(this.downloadPath, `temp_${Date.now()}_${stickerPack.name}`);
    const archivePath = path.join(this.downloadPath, `${stickerPack.name}.zip`);

    try {
      // Create temporary directory
      await fs.mkdir(tempDir, { recursive: true });
      await fs.mkdir(this.downloadPath, { recursive: true });

      this.logger.log(`Starting download of sticker pack: ${stickerPack.name}`);

      // Download stickers with concurrency control
      await this.downloadStickersWithConcurrency(
        stickerPack,
        tempDir,
        progressCallback,
      );

      // Create ZIP archive
      await this.createZipArchive(tempDir, archivePath, stickerPack.title);

      // Clean up temporary directory
      await this.removeDirectory(tempDir);

      this.logger.log(`Successfully created archive: ${archivePath}`);
      return archivePath;

    } catch (error) {
      this.logger.error('Error downloading sticker pack:', error);
      
      // Clean up on error
      try {
        await this.removeDirectory(tempDir);
      } catch (cleanupError) {
        this.logger.error('Error cleaning up temp directory:', cleanupError);
      }

      throw error;
    }
  }

  /**
   * Download stickers with concurrency control
   */
  private async downloadStickersWithConcurrency(
    stickerPack: StickerPack,
    outputDir: string,
    progressCallback?: (progress: DownloadProgress) => void,
  ): Promise<void> {
    const stickers = stickerPack.stickers;
    let completed = 0;

    // Process stickers in batches
    for (let i = 0; i < stickers.length; i += this.maxConcurrentDownloads) {
      const batch = stickers.slice(i, i + this.maxConcurrentDownloads);
      
      const promises = batch.map(async (sticker, batchIndex) => {
        const globalIndex = i + batchIndex;
        const fileName = `sticker_${globalIndex.toString().padStart(3, '0')}`;
        
        try {
          await this.downloadSingleSticker(sticker.fileId, outputDir, fileName);
          completed++;
          
          if (progressCallback) {
            progressCallback({
              current: completed,
              total: stickers.length,
              percentage: Math.round((completed / stickers.length) * 100),
              currentFile: fileName,
            });
          }
        } catch (error) {
          this.logger.error(`Error downloading sticker ${fileName}:`, error);
          // Continue with other stickers even if one fails
        }
      });

      await Promise.all(promises);
    }
  }

  /**
   * Download single sticker and convert to PNG
   */
  private async downloadSingleSticker(
    fileId: string,
    outputDir: string,
    fileName: string,
  ): Promise<void> {
    try {
      // Get file URL
      const fileUrl = await this.stickerService.getStickerFileUrl(fileId);
      if (!fileUrl) {
        throw new Error(`Could not get file URL for ${fileId}`);
      }

      // Download file
      const fileBuffer = await this.stickerService.downloadStickerFile(fileUrl);
      if (!fileBuffer) {
        throw new Error(`Could not download file from ${fileUrl}`);
      }

      // Convert to PNG using Sharp
      const outputPath = path.join(outputDir, `${fileName}.png`);
      
      await sharp(fileBuffer)
        .png()
        .resize(512, 512, {
          fit: 'inside',
          withoutEnlargement: true,
        })
        .toFile(outputPath);

      this.logger.debug(`Successfully downloaded and converted: ${fileName}.png`);

    } catch (error) {
      this.logger.error(`Error processing sticker ${fileName}:`, error);
      throw error;
    }
  }

  /**
   * Create ZIP archive from directory
   */
  private async createZipArchive(
    sourceDir: string,
    outputPath: string,
    title: string,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const output = require('fs').createWriteStream(outputPath);
      const archive = archiver('zip', {
        zlib: { level: 9 }, // Maximum compression
      });

      output.on('close', () => {
        this.logger.log(`Archive created: ${outputPath} (${archive.pointer()} bytes)`);
        resolve();
      });

      archive.on('error', (err) => {
        this.logger.error('Archive error:', err);
        reject(err);
      });

      archive.pipe(output);

      // Add files to archive
      archive.directory(sourceDir, title);
      archive.finalize();
    });
  }

  /**
   * Remove directory recursively
   */
  private async removeDirectory(dirPath: string): Promise<void> {
    try {
      await fs.rm(dirPath, { recursive: true, force: true });
    } catch (error) {
      this.logger.error(`Error removing directory ${dirPath}:`, error);
    }
  }

  /**
   * Clean up downloaded files
   */
  async cleanup(filePath: string): Promise<void> {
    try {
      await fs.unlink(filePath);
      this.logger.log(`Cleaned up file: ${filePath}`);
    } catch (error) {
      this.logger.error(`Error cleaning up file ${filePath}:`, error);
    }
  }

  /**
   * Get download statistics
   */
  async getDownloadStats(): Promise<{
    totalFiles: number;
    totalSize: number;
  }> {
    try {
      const files = await fs.readdir(this.downloadPath);
      let totalSize = 0;
      
      for (const file of files) {
        const filePath = path.join(this.downloadPath, file);
        const stats = await fs.stat(filePath);
        if (stats.isFile()) {
          totalSize += stats.size;
        }
      }

      return {
        totalFiles: files.length,
        totalSize,
      };
    } catch (error) {
      this.logger.error('Error getting download stats:', error);
      return { totalFiles: 0, totalSize: 0 };
    }
  }
}