import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { AdminContentService } from './admin-content.service';
import { AdminListDto, AdminQuizListDto } from './dto/admin.dto';
import {
  BroadcastDto,
  CreatePollDto,
  CreateQuizDto,
  EventDto,
  GreetingTemplateDto,
  LegalPageDto,
  PanchangDto,
  PromoteDto,
  QuizCategoryDto,
  RewardDto,
  SaveAstrologyDto,
  SetPollActiveDto,
  SetRoleDto,
  SettingDto,
  TroupeDto,
  VillageDto,
} from './dto/content.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

class ShortStatusDto {
  @IsIn(['draft', 'published', 'archived']) status!: 'draft' | 'published' | 'archived';
}
class StaffNoticeDto {
  @IsString() @IsNotEmpty() @MaxLength(100) title!: string;
  @IsString() @IsNotEmpty() @MaxLength(400) body!: string;
  @IsOptional() @IsUUID() recipientId?: string;
}
const uuid = new ParseUUIDPipe();

@ApiTags('admin')
@ApiBearerAuth()
@Controller('admin')
export class AdminContentController {
  constructor(private readonly s: AdminContentService) {}

  @Roles('editor', 'admin', 'superadmin') @Get('categories') categories() {
    return this.s.categories();
  }
  @Roles('editor', 'admin', 'superadmin') @Get('articles/:id') article(
    @Param('id', uuid) id: string,
  ) {
    return this.s.article(id);
  }

  @Roles('editor', 'admin', 'superadmin') @Get('polls') polls(@Query() q: AdminListDto) {
    return this.s.polls(q);
  }
  @Roles('editor', 'admin', 'superadmin') @Post('polls') createPoll(
    @CurrentUser('id') a: string,
    @Body() d: CreatePollDto,
  ) {
    return this.s.createPoll(a, d);
  }
  @Roles('editor', 'admin', 'superadmin') @Patch('polls/:id') pollActive(
    @CurrentUser('id') a: string,
    @Param('id', uuid) id: string,
    @Body() d: SetPollActiveDto,
  ) {
    return this.s.setPollActive(a, id, d.isActive);
  }
  @Roles('admin', 'superadmin') @Delete('polls/:id') delPoll(
    @CurrentUser('id') a: string,
    @Param('id', uuid) id: string,
  ) {
    return this.s.deletePoll(a, id);
  }

  @Roles('editor', 'admin', 'superadmin') @Get('quiz-categories') quizCategories() {
    return this.s.quizCategories();
  }
  @Roles('editor', 'admin', 'superadmin') @Post('quiz-categories') createQuizCategory(
    @CurrentUser('id') a: string,
    @Body() d: QuizCategoryDto,
  ) {
    return this.s.saveQuizCategory(a, d);
  }
  @Roles('editor', 'admin', 'superadmin') @Patch('quiz-categories/:id') updateQuizCategory(
    @CurrentUser('id') a: string,
    @Param('id', uuid) id: string,
    @Body() d: QuizCategoryDto,
  ) {
    return this.s.saveQuizCategory(a, d, id);
  }
  @Roles('admin', 'superadmin') @Delete('quiz-categories/:id') delQuizCategory(
    @CurrentUser('id') a: string,
    @Param('id', uuid) id: string,
  ) {
    return this.s.deleteQuizCategory(a, id);
  }

  @Roles('editor', 'admin', 'superadmin')
  @Get('quizzes/recycle-bin')
  quizRecycleBin(@Query() q: AdminListDto) {
    return this.s.quizRecycleBin(q);
  }
  @Roles('editor', 'admin', 'superadmin')
  @Post('quizzes/recycle-bin/:id/restore')
  restoreQuiz(@CurrentUser('id') a: string, @Param('id', uuid) id: string) {
    return this.s.restoreQuizFromRecycleBin(a, id);
  }
  @Roles('admin', 'superadmin')
  @Delete('quizzes/recycle-bin/:id')
  purgeQuiz(@CurrentUser('id') a: string, @Param('id', uuid) id: string) {
    return this.s.purgeQuizFromRecycleBin(a, id);
  }

  @Roles('editor', 'admin', 'superadmin') @Get('quizzes') quizzes(@Query() q: AdminQuizListDto) {
    return this.s.quizzes(q);
  }
  @Roles('editor', 'admin', 'superadmin') @Post('quizzes') createQuiz(
    @CurrentUser('id') a: string,
    @Body() d: CreateQuizDto,
  ) {
    return this.s.saveQuiz(a, d);
  }
  @Roles('editor', 'admin', 'superadmin')
  @Patch('quizzes/:id')
  updateQuiz(
    @CurrentUser('id') a: string,
    @Param('id', uuid) id: string,
    @Body() d: CreateQuizDto,
  ) {
    return this.s.saveQuiz(a, d, id);
  }
  @Roles('admin', 'superadmin') @Delete('quizzes/:id') delQuiz(
    @CurrentUser('id') a: string,
    @Param('id', uuid) id: string,
  ) {
    return this.s.deleteQuiz(a, id);
  }

  @Roles('editor', 'admin', 'superadmin')
  @Get('astrology')
  astrology(@Query('date') date: string, @Query('language') language: 'od' | 'en' | 'hi' = 'od') {
    return this.s.astrology(date, language);
  }
  @Roles('editor', 'admin', 'superadmin') @Put('astrology') saveAstrology(
    @CurrentUser('id') a: string,
    @Body() d: SaveAstrologyDto,
  ) {
    return this.s.saveAstrology(a, d);
  }

  @Roles('editor', 'admin', 'superadmin') @Get('villages') villages(@Query() q: AdminListDto) {
    return this.s.villages(q);
  }
  @Roles('editor', 'admin', 'superadmin') @Post('villages') createVillage(
    @CurrentUser('id') a: string,
    @Body() d: VillageDto,
  ) {
    return this.s.createVillage(a, d);
  }
  @Roles('editor', 'admin', 'superadmin') @Patch('villages/:id') updateVillage(
    @CurrentUser('id') a: string,
    @Param('id', uuid) id: string,
    @Body() d: VillageDto,
  ) {
    return this.s.updateVillage(a, id, d);
  }
  @Roles('admin', 'superadmin') @Delete('villages/:id') delVillage(
    @CurrentUser('id') a: string,
    @Param('id', uuid) id: string,
  ) {
    return this.s.deleteVillage(a, id);
  }

  @Roles('editor', 'admin', 'superadmin') @Get('shorts') shorts(@Query() q: AdminListDto) {
    return this.s.shorts(q);
  }
  @Roles('editor', 'admin', 'superadmin') @Patch('shorts/:id') updateShort(
    @CurrentUser('id') a: string,
    @Param('id', uuid) id: string,
    @Body() d: { caption?: string; language?: 'od' | 'en' | 'hi'; troupeId?: string | null },
  ) {
    return this.s.updateShort(a, id, d);
  }
  @Roles('admin', 'superadmin') @Patch('shorts/:id/status') shortStatus(
    @CurrentUser('id') a: string,
    @Param('id', uuid) id: string,
    @Body() d: ShortStatusDto,
  ) {
    return this.s.setShortStatus(a, id, d.status);
  }
  @Roles('editor', 'admin', 'superadmin') @Patch('shorts/:id/thumbnail') shortThumbnail(
    @CurrentUser('id') a: string,
    @Param('id', uuid) id: string,
    @Body() d: { posterUrl: string },
  ) {
    return this.s.setShortThumbnail(a, id, d.posterUrl);
  }
  @Roles('admin', 'superadmin') @Delete('shorts/:id') delShort(
    @CurrentUser('id') a: string,
    @Param('id', uuid) id: string,
  ) {
    return this.s.deleteShort(a, id);
  }

  @Roles('admin', 'superadmin') @Get('rewards/summary') rewards() {
    return this.s.rewardsSummary();
  }
  @Roles('admin', 'superadmin') @Get('rewards/ledger') ledger(@Query() q: AdminListDto) {
    return this.s.ledger(q);
  }

  @Roles('admin', 'superadmin') @Get('notifications') notifs(@Query() q: AdminListDto) {
    return this.s.notificationHistory(q);
  }
  @Roles('admin', 'superadmin') @Post('notifications') broadcast(
    @CurrentUser('id') a: string,
    @Body() d: BroadcastDto,
  ) {
    return this.s.broadcast(a, d);
  }

  @Roles('superadmin') @Get('settings') settings() {
    return this.s.settings();
  }
  @Roles('editor', 'admin', 'superadmin') @Get('panel-appearance') panelAppearance() {
    return this.s.panelAppearance();
  }
  @Roles('editor', 'admin', 'superadmin') @Get('staff-notices') staffNotices(
    @CurrentUser('id') userId: string,
  ) {
    return this.s.staffNotices(userId);
  }
  @Roles('editor', 'admin', 'superadmin') @Patch('staff-notices/read') readStaffNotices(
    @CurrentUser('id') userId: string,
  ) {
    return this.s.readStaffNotices(userId);
  }
  @Roles('editor', 'admin', 'superadmin') @Patch('staff-notices/:id/read') readStaffNotice(
    @CurrentUser('id') userId: string,
    @Param('id', uuid) id: string,
  ) {
    return this.s.readStaffNotices(userId, id);
  }
  @Roles('admin', 'superadmin') @Get('staff-notice-recipients') staffNoticeRecipients() {
    return this.s.staffNoticeRecipients();
  }
  @Roles('admin', 'superadmin') @Post('staff-notices') sendStaffNotice(
    @CurrentUser('id') actor: string,
    @Body() d: StaffNoticeDto,
  ) {
    return this.s.sendStaffNotice(actor, d);
  }
  @Roles('superadmin') @Put('settings/:key') saveSetting(
    @CurrentUser('id') a: string,
    @Param('key') key: string,
    @Body() d: SettingDto,
  ) {
    return this.s.saveSetting(a, key, d.value);
  }
  @Roles('editor', 'admin', 'superadmin') @Get('my-permissions') myPermissions(
    @CurrentUser('id') userId: string,
  ) {
    return this.s.myPermissions(userId);
  }
  @Roles('superadmin') @Get('staff') staff() {
    return this.s.staff();
  }
  @Roles('superadmin') @Post('staff') promote(@CurrentUser('id') a: string, @Body() d: PromoteDto) {
    return this.s.promote(a, d);
  }
  @Roles('superadmin') @Patch('staff/:id') setRole(
    @CurrentUser('id') a: string,
    @Param('id', uuid) id: string,
    @Body() d: SetRoleDto,
  ) {
    return this.s.setRole(a, id, d.role);
  }

  @Roles('editor', 'admin', 'superadmin') @Put('panchang') savePanchang(
    @CurrentUser('id') a: string,
    @Body() d: PanchangDto,
  ) {
    return this.s.savePanchang(a, d);
  }

  @Roles('editor', 'admin', 'superadmin') @Get('events') events(@Query() q: AdminListDto) {
    return this.s.events(q);
  }
  @Roles('editor', 'admin', 'superadmin') @Post('events') createEvent(
    @CurrentUser('id') a: string,
    @Body() d: EventDto,
  ) {
    return this.s.createEvent(a, d);
  }
  @Roles('editor', 'admin', 'superadmin') @Patch('events/:id') updateEvent(
    @CurrentUser('id') a: string,
    @Param('id', uuid) id: string,
    @Body() d: EventDto,
  ) {
    return this.s.updateEvent(a, id, d);
  }
  @Roles('admin', 'superadmin') @Delete('events/:id') delEvent(
    @CurrentUser('id') a: string,
    @Param('id', uuid) id: string,
  ) {
    return this.s.deleteEvent(a, id);
  }

  @Roles('editor', 'admin', 'superadmin') @Get('troupes') troupes(@Query() q: AdminListDto) {
    return this.s.troupes(q);
  }
  @Roles('editor', 'admin', 'superadmin') @Post('troupes') createTroupe(
    @CurrentUser('id') a: string,
    @Body() d: TroupeDto,
  ) {
    return this.s.createTroupe(a, d);
  }
  @Roles('editor', 'admin', 'superadmin') @Patch('troupes/:id') updateTroupe(
    @CurrentUser('id') a: string,
    @Param('id', uuid) id: string,
    @Body() d: TroupeDto,
  ) {
    return this.s.updateTroupe(a, id, d);
  }
  @Roles('admin', 'superadmin') @Delete('troupes/:id') delTroupe(
    @CurrentUser('id') a: string,
    @Param('id', uuid) id: string,
  ) {
    return this.s.deleteTroupe(a, id);
  }

  @Roles('admin', 'superadmin') @Get('rewards/catalog') rewardsCatalog(@Query() q: AdminListDto) {
    return this.s.rewardsCatalog(q);
  }
  @Roles('admin', 'superadmin') @Post('rewards/catalog') createReward(
    @CurrentUser('id') a: string,
    @Body() d: RewardDto,
  ) {
    return this.s.createReward(a, d);
  }
  @Roles('admin', 'superadmin') @Patch('rewards/catalog/:id') updateReward(
    @CurrentUser('id') a: string,
    @Param('id', uuid) id: string,
    @Body() d: RewardDto,
  ) {
    return this.s.updateReward(a, id, d);
  }
  @Roles('admin', 'superadmin') @Delete('rewards/catalog/:id') delReward(
    @CurrentUser('id') a: string,
    @Param('id', uuid) id: string,
  ) {
    return this.s.deleteReward(a, id);
  }
  @Roles('admin', 'superadmin') @Get('rewards/redemptions') redemptions(@Query() q: AdminListDto) {
    return this.s.redemptions(q);
  }
  @Roles('admin', 'superadmin')
  @Patch('rewards/redemptions/:id/fulfill')
  fulfillRedemption(@CurrentUser('id') actor: string, @Param('id', uuid) id: string) {
    return this.s.fulfillRedemption(actor, id);
  }

  @Roles('editor', 'admin', 'superadmin') @Get('greetings') greetings(@Query() q: AdminListDto) {
    return this.s.greetings(q);
  }
  @Roles('editor', 'admin', 'superadmin') @Post('greetings') createGreeting(
    @CurrentUser('id') a: string,
    @Body() d: GreetingTemplateDto,
  ) {
    return this.s.createGreeting(a, d);
  }
  @Roles('editor', 'admin', 'superadmin') @Patch('greetings/:id') updateGreeting(
    @CurrentUser('id') a: string,
    @Param('id', uuid) id: string,
    @Body() d: GreetingTemplateDto,
  ) {
    return this.s.updateGreeting(a, id, d);
  }
  @Roles('admin', 'superadmin') @Delete('greetings/:id') delGreeting(
    @CurrentUser('id') a: string,
    @Param('id', uuid) id: string,
  ) {
    return this.s.deleteGreeting(a, id);
  }

  @Roles('admin', 'superadmin') @Get('legal') legalPages() {
    return this.s.legalPages();
  }
  @Roles('admin', 'superadmin') @Put('legal/:slug') saveLegal(
    @CurrentUser('id') a: string,
    @Param('slug') slug: string,
    @Body() d: LegalPageDto,
  ) {
    return this.s.saveLegalPage(a, slug, d);
  }

  @Roles('editor', 'admin', 'superadmin') @Get('recycle-bin') recycleBin(@Query() q: AdminListDto) {
    return this.s.recycleBin(q);
  }
  @Roles('editor', 'admin', 'superadmin') @Post('recycle-bin/:id/restore') restoreFromBin(
    @CurrentUser('id') a: string,
    @Param('id', uuid) id: string,
  ) {
    return this.s.restoreFromRecycleBin(a, id);
  }
  @Roles('admin', 'superadmin') @Delete('recycle-bin/:id') purgeFromBin(
    @CurrentUser('id') a: string,
    @Param('id', uuid) id: string,
  ) {
    return this.s.purgeFromRecycleBin(a, id);
  }
}
