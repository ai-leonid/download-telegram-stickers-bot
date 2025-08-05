import { Module } from '@nestjs/common';
import { BotService } from './bot.service';
import { StickerModule } from '../sticker/sticker.module';
import { DownloadModule } from '../download/download.module';

@Module({
  imports: [StickerModule, DownloadModule],
  providers: [BotService],
  exports: [BotService],
})
export class BotModule {}