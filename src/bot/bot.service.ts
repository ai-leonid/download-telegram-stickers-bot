import { Injectable, Logger } from '@nestjs/common';
import { Update, Ctx, Start, Help, On, Message } from 'nestjs-telegraf';
import { Context } from 'telegraf';
import { StickerService } from '../sticker/sticker.service';
import { DownloadService } from '../download/download.service';

@Update()
@Injectable()
export class BotService {
  private readonly logger = new Logger(BotService.name);

  constructor(
    private readonly stickerService: StickerService,
    private readonly downloadService: DownloadService,
  ) {}

  private escapeMarkdown(text: string): string {
    return text.replace(/[_*[\]()~`>#+=|{}.!-]/g, '\\$&');
  }

  @Start()
  async start(@Ctx() ctx: Context) {
    const welcomeMessage = `
🎨 *Добро пожаловать в Telegram Stickers Downloader Bot!*

Этот бот поможет вам скачать стикерпаки из Telegram.

*Как использовать:*
• Отправьте ссылку на стикерпак (например: https://t.me/addstickers/название_пака)
• Или перешлите стикер из нужного пака
• Бот автоматически скачает все стикеры и отправит их в виде архива

*Команды:*
/start - Показать это сообщение
/help - Помощь

Просто отправьте ссылку на стикерпак и начнем! 🚀
    `;

    await ctx.reply(welcomeMessage, { parse_mode: 'Markdown' });
  }

  @Help()
  async help(@Ctx() ctx: Context) {
    const helpMessage = `
📖 *Помощь по использованию бота*

*Поддерживаемые форматы ссылок:*
• https://t.me/addstickers/название_пака
• https://telegram.me/addstickers/название_пака
• t.me/addstickers/название_пака

*Что делает бот:*
1. Получает информацию о стикерпаке
2. Скачивает все стикеры в высоком качестве
3. Конвертирует их в PNG формат
4. Упаковывает в ZIP архив
5. Отправляет вам готовый архив

*Ограничения:*
• Максимум 120 стикеров в паке
• Размер архива до 50MB
• Поддерживаются только публичные стикерпаки

Если у вас есть вопросы, просто отправьте ссылку на стикерпак! 😊
    `;

    await ctx.reply(helpMessage, { parse_mode: 'Markdown' });
  }

  @On('text')
  async onText(@Message('text') text: string, @Ctx() ctx: Context) {
    this.logger.log(`Received text message: ${text}`);

    // Check if the message contains a sticker pack link
    const stickerPackRegex = /(?:https?:\/\/)?((?:t|telegram)\.me\/addstickers\/[\w\d_]+)/gi;
    const matches = text.match(stickerPackRegex);

    if (matches && matches.length > 0) {
      const stickerPackUrl = matches[0];
      await this.processStickerPack(ctx, stickerPackUrl);
    } else {
      // Check if it's a general Telegram link but not a sticker pack
      const generalTelegramRegex = /(?:https?:\/\/)?((?:t|telegram)\.me\/[\w\d_]+)/gi;
      const generalMatches = text.match(generalTelegramRegex);
      
      if (generalMatches && generalMatches.length > 0) {
        await ctx.reply(
          '❌ Это ссылка на канал или чат, а не на стикерпак.\n\n' +
          'Для скачивания стикеров нужна ссылка вида:\n' +
          'https://t.me/addstickers/название_пака'
        );
      } else {
        await ctx.reply(
          '❌ Пожалуйста, отправьте корректную ссылку на стикерпак.\n\n' +
          'Пример: https://t.me/addstickers/название_пака'
        );
      }
    }
  }

  @On('sticker')
  async onSticker(@Ctx() ctx: Context) {
    this.logger.log('Received sticker message');

    try {
      const sticker = (ctx.message as any).sticker;
      if (sticker && sticker.set_name) {
        const stickerPackUrl = `https://t.me/addstickers/${sticker.set_name}`;
        await ctx.reply(`🔍 Обнаружен стикерпак: ${sticker.set_name}\nНачинаю скачивание...`);
        await this.processStickerPack(ctx, stickerPackUrl);
      } else {
        await ctx.reply('❌ Не удалось определить стикерпак для этого стикера.');
      }
    } catch (error) {
      this.logger.error('Error processing sticker:', error);
      await ctx.reply('❌ Произошла ошибка при обработке стикера.');
    }
  }

  private async processStickerPack(ctx: Context, stickerPackUrl: string) {
    try {
      await ctx.reply('🔄 Начинаю обработку стикерпака...');

      // Extract sticker pack name from URL
      const packName = this.stickerService.extractPackName(stickerPackUrl);
      if (!packName) {
        await ctx.reply('❌ Некорректная ссылка на стикерпак.');
        return;
      }

      // Get sticker pack info
      const stickerPack = await this.stickerService.getStickerPack(packName);
      if (!stickerPack) {
        await ctx.reply('❌ Стикерпак не найден или недоступен.');
        return;
      }

      await ctx.reply(
        `📦 Найден стикерпак: ${stickerPack.title}\n` +
        `🎨 Стикеров: ${stickerPack.stickers.length}\n` +
        `⏳ Начинаю скачивание...`
      );

      // Download stickers
      const archivePath = await this.downloadService.downloadStickerPack(
        stickerPack,
        (progress) => {
          // You can implement progress updates here if needed
          this.logger.log(`Download progress: ${progress}%`);
        }
      );

      // Send the archive
      await ctx.replyWithDocument(
        { source: archivePath, filename: `${packName}.zip` },
        {
          caption: `✅ Стикерпак готов!\n\n📦 ${stickerPack.title}\n🎨 ${stickerPack.stickers.length} стикеров`
        }
      );

      // Clean up
      await this.downloadService.cleanup(archivePath);

      this.logger.log(`Successfully processed sticker pack: ${packName}`);
    } catch (error) {
      this.logger.error(`Error processing sticker pack: ${error.message}`);
      await ctx.reply(
        `❌ Ошибка при обработке стикерпака\n\n${error.message}`
      );
    }
  }
}