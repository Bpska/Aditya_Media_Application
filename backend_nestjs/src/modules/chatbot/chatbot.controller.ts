import { Body, Controller, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ChatbotService } from './chatbot.service';
import { ChatDto } from './dto/chat.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('chatbot')
@ApiBearerAuth()
@Controller('chatbot')
export class ChatbotController {
  constructor(private readonly chatbot: ChatbotService) {}

  @Post('message')
  @ApiOperation({
    summary: 'Send a message to the AI assistant (proxied to the FastAPI RAG service)',
  })
  message(@CurrentUser('id') userId: string, @Body() dto: ChatDto) {
    return this.chatbot.ask(userId, dto);
  }
}
