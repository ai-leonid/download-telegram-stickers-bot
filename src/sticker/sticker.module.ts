import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { StickerService } from './sticker.service';

@Module({
  imports: [HttpModule],
  providers: [StickerService],
  exports: [StickerService],
})
export class StickerModule {}