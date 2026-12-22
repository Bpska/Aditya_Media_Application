import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../common/prisma/prisma.service';
import { ChatDto } from './dto/chat.dto';

@Injectable()
export class ChatbotService {
  private readonly logger = new Logger('ChatbotService');

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async ask(userId: string, dto: ChatDto) {
    let session;
    if (dto.sessionId) {
      session = await this.prisma.chatSession.findUnique({ where: { id: dto.sessionId } });
      if (!session) throw new NotFoundException('Chat session not found');
      // IDOR guard: never let a user append to, or read the history of, another user's session.
      if (session.userId !== userId)
        throw new ForbiddenException('This chat session does not belong to you');
    } else {
      session = await this.prisma.chatSession.create({
        data: { userId, language: dto.language ?? 'od' },
      });
    }

    const sessionId = session.id;
    await this.prisma.chatMessage.create({
      data: { sessionId, role: 'user', content: dto.message },
    });

    const answer = await this.callAiService(dto);

    await this.prisma.chatMessage.create({
      data: { sessionId, role: 'assistant', content: answer },
    });
    return { sessionId, answer };
  }

  private async callAiService(dto: ChatDto): Promise<string> {
    const url = this.config.get<string>('ai.url');
    const key = this.config.get<string>('ai.key');
    try {
      const res = await fetch(`${url}/chat`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
        body: JSON.stringify({ message: dto.message, language: dto.language ?? 'od' }),
      });
      if (!res.ok) throw new Error(`AI service ${res.status}`);
      const data = (await res.json()) as { answer?: string };
      return data.answer ?? 'Sorry, I could not find an answer.';
    } catch (err) {
      this.logger.warn(`AI service unavailable: ${(err as Error).message}`);
      return 'The assistant is temporarily unavailable. Please try again shortly.';
    }
  }
}
