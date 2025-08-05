import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { DownloadService } from './download.service';
import { StickerModule } from '../sticker/sticker.module';

@Module({
  imports: [HttpModule, StickerModule],
  providers: [DownloadService],
  exports: [DownloadService],
})
export class DownloadModule {}