# Telegram Stickers Downloader Bot

🎨 NestJS бот для скачивания стикерпаков из Telegram

## Возможности

- 📦 Скачивание стикерпаков по ссылке
- 🎯 Поддержка пересылки стикеров для определения пака
- 🖼️ Конвертация стикеров в PNG формат
- 📁 Создание ZIP архивов со стикерами
- ⚡ Асинхронное скачивание с контролем параллельности
- 🔧 Современная архитектура на NestJS

## Установка

1. Клонируйте репозиторий:
\`\`\`bash
git clone <repository-url>
cd telegram-stickers-bot
\`\`\`

2. Установите зависимости:
\`\`\`bash
npm install
\`\`\`

3. Создайте файл \`.env\` на основе \`.env.example\`:
\`\`\`bash
cp .env.example .env
\`\`\`

4. Настройте переменные окружения в \`.env\`:
\`\`\`env
BOT_TOKEN=your_bot_token_here
PORT=3000
NODE_ENV=development
DOWNLOAD_PATH=./downloads
MAX_CONCURRENT_DOWNLOADS=5
\`\`\`

## Получение токена бота

1. Найдите [@BotFather](https://t.me/botfather) в Telegram
2. Отправьте команду \`/newbot\`
3. Следуйте инструкциям для создания бота
4. Скопируйте полученный токен в файл \`.env\`

## Запуск

### Режим разработки
\`\`\`bash
npm run start:dev
\`\`\`

### Продакшн
\`\`\`bash
npm run build
npm run start:prod
\`\`\`

## Использование

1. Найдите вашего бота в Telegram
2. Отправьте команду \`/start\`
3. Отправьте ссылку на стикерпак (например: \`https://t.me/addstickers/название_пака\`)
4. Или перешлите любой стикер из нужного пака
5. Дождитесь скачивания и получите ZIP архив со всеми стикерами

## Поддерживаемые форматы ссылок

- \`https://t.me/addstickers/название_пака\`
- \`https://telegram.me/addstickers/название_пака\`
- \`t.me/addstickers/название_пака\`

## Команды бота

- \`/start\` - Приветственное сообщение
- \`/help\` - Справка по использованию

## Структура проекта

\`\`\`
src/
├── bot/                 # Модуль Telegram бота
│   ├── bot.module.ts
│   └── bot.service.ts
├── sticker/             # Модуль работы со стикерами
│   ├── interfaces/
│   ├── sticker.module.ts
│   └── sticker.service.ts
├── download/            # Модуль скачивания
│   ├── download.module.ts
│   └── download.service.ts
├── app.module.ts        # Главный модуль
└── main.ts             # Точка входа
\`\`\`

## Технологии

- **NestJS** - Фреймворк для Node.js
- **Telegraf** - Библиотека для Telegram Bot API
- **Sharp** - Обработка изображений
- **Archiver** - Создание ZIP архивов
- **TypeScript** - Типизированный JavaScript

## Ограничения

- Максимум 120 стикеров в паке
- Размер архива до 50MB (ограничение Telegram)
- Поддерживаются только публичные стикерпаки

## Разработка

### Линтинг
\`\`\`bash
npm run lint
\`\`\`

### Тестирование
\`\`\`bash
npm run test
npm run test:watch
npm run test:cov
\`\`\`

### Форматирование кода
\`\`\`bash
npm run format
\`\`\`

## Лицензия

MIT