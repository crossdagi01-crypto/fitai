-- Add telegramChatId field to User model for Telegram notification support
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "telegramChatId" TEXT;

-- Create index for efficient lookups by telegramChatId
CREATE INDEX IF NOT EXISTS "User_telegramChatId_idx" ON "User"("telegramChatId");
