import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { IsInt, Max, Min } from 'class-validator';

class AnswerDto {
  @IsInt() @Min(0) @Max(9) chosen!: number;
}
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { EngagementService } from './engagement.service';
import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('engagement')
@Controller('engagement')
export class EngagementController {
  constructor(private readonly engagement: EngagementService) {}

  @Public()
  @Get('home')
  @ApiOperation({ summary: 'Published Home hero configuration' })
  home() {
    return this.engagement.homeSettings();
  }

  @Public()
  @Get('website')
  @ApiOperation({
    summary: 'Published Website CMS configuration (Hero, Services, Videos, FAQs, About)',
  })
  website() {
    return this.engagement.websiteConfig();
  }

  @Public()
  @Get('support')
  support() {
    return this.engagement.supportContacts();
  }

  @ApiBearerAuth()
  @Get('streak')
  @ApiOperation({ summary: 'My streak, points and whether I checked in today' })
  streak(@CurrentUser('id') userId: string) {
    return this.engagement.streak(userId);
  }

  @ApiBearerAuth()
  @Post('check-in')
  @ApiOperation({ summary: 'Daily check-in: streak + points' })
  checkIn(@CurrentUser('id') userId: string) {
    return this.engagement.checkIn(userId);
  }

  @Public()
  @Get('polls/active')
  activePolls() {
    return this.engagement.activePolls();
  }

  @Public()
  @Get('polls/results')
  pollResults() {
    return this.engagement.pollResults();
  }

  @ApiBearerAuth()
  @Post('polls/:id/vote/:optionId')
  vote(
    @Param('id', ParseUUIDPipe) pollId: string,
    @Param('optionId', ParseUUIDPipe) optionId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.engagement.vote(pollId, optionId, userId);
  }

  @Public()
  @Get('quiz/categories')
  quizCategories() {
    return this.engagement.quizCategories();
  }

  @Public()
  @Get('quiz/today')
  quizToday() {
    return this.engagement.quizToday();
  }

  @Public()
  @Get('quiz/today/questions')
  quizQuestions(@Query('categoryId') categoryId?: string) {
    return this.engagement.quizQuestions(undefined, categoryId);
  }

  @Public()
  @Get('quiz/leaderboard')
  @ApiOperation({ summary: 'Top quiz & streak leaderboard' })
  quizLeaderboard() {
    return this.engagement.quizLeaderboard();
  }

  @ApiBearerAuth()
  @Post('quiz/:id/answer')
  answer(
    @Param('id', ParseUUIDPipe) quizId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: AnswerDto,
  ) {
    return this.engagement.answerQuiz(quizId, userId, dto.chosen);
  }

  @Public()
  @Get('events/upcoming')
  events() {
    return this.engagement.upcomingEvents();
  }

  @Public()
  @Get('rewards')
  @ApiOperation({ summary: 'Rewards catalog in stock' })
  rewards() {
    return this.engagement.rewardsCatalog();
  }

  @ApiBearerAuth()
  @Post('rewards/:id/redeem')
  @ApiOperation({ summary: 'Redeem a reward with points (transactional, decrements stock)' })
  redeem(@Param('id', ParseUUIDPipe) id: string, @CurrentUser('id') userId: string) {
    return this.engagement.redeemReward(userId, id);
  }

  @ApiBearerAuth()
  @Get('rewards/me')
  myRedemptions(@CurrentUser('id') userId: string) {
    return this.engagement.myRedemptions(userId);
  }

  @Public()
  @Get('greetings')
  @ApiOperation({ summary: 'Active festival greeting card templates' })
  greetings() {
    return this.engagement.greetingTemplates();
  }
}
