import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { isUUID } from 'class-validator';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SocialService } from './social.service';
import { CreateCommentDto, ListCommentsDto } from './dto/social.dto';
import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('social')
@Controller()
export class SocialController {
  constructor(private readonly social: SocialService) {}

  @Public()
  @Get('articles/:id/comments')
  articleComments(@Param('id', ParseUUIDPipe) id: string, @Query() q: ListCommentsDto) {
    return this.social.articleComments(id, q);
  }

  @ApiBearerAuth()
  @Post('articles/:id/comments')
  addArticleComment(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateCommentDto,
  ) {
    return this.social.addArticleComment(userId, id, dto);
  }

  @ApiBearerAuth()
  @Post('articles/:id/like')
  @ApiOperation({ summary: 'Toggle like on an article/community post' })
  likeArticle(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.social.toggleArticleLike(userId, id);
  }

  @ApiBearerAuth()
  @Get('articles/:id/like')
  articleLikeStatus(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.social.articleLikeStatus(userId, id);
  }

  @ApiBearerAuth()
  @Get('users/me/article-interactions')
  articleInteractions(@CurrentUser('id') userId: string, @Query('ids') ids?: string) {
    const articleIds = ids?.split(',') ?? [];
    if (articleIds.length > 100 || articleIds.some((id) => !isUUID(id))) {
      throw new BadRequestException('Provide up to 100 article IDs');
    }
    return this.social.articleInteractions(userId, articleIds);
  }

  @ApiBearerAuth()
  @Get('users/me/recent-activity')
  recentActivity(@CurrentUser('id') userId: string) {
    return this.social.recentActivity(userId);
  }

  @ApiBearerAuth()
  @Put('shorts/:id/bookmark')
  saveShort(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.social.setShortBookmark(userId, id, true);
  }

  @ApiBearerAuth()
  @Delete('shorts/:id/bookmark')
  removeShort(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.social.setShortBookmark(userId, id, false);
  }

  @Public()
  @Post('articles/:id/share')
  @ApiOperation({ summary: 'Record a share on an article/community post' })
  shareArticle(@Param('id', ParseUUIDPipe) id: string) {
    return this.social.recordShare('article', id);
  }

  @Public()
  @Post('shorts/:id/share')
  @ApiOperation({ summary: 'Record a share on a video short' })
  shareShort(@Param('id', ParseUUIDPipe) id: string) {
    return this.social.recordShare('short', id);
  }

  @ApiBearerAuth()
  @Post('articles/:id/bookmark')
  @ApiOperation({ summary: 'Toggle bookmark on an article' })
  bookmark(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.social.toggleBookmark(userId, id);
  }

  @ApiBearerAuth()
  @Get('articles/:id/bookmark')
  bookmarkStatus(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.social.bookmarkStatus(userId, id);
  }

  @ApiBearerAuth()
  @Put('articles/:id/bookmark')
  saveBookmark(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.social.setBookmark(userId, id, true);
  }

  @ApiBearerAuth()
  @Delete('articles/:id/bookmark')
  removeBookmark(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.social.setBookmark(userId, id, false);
  }

  @ApiBearerAuth()
  @Get('users/me/bookmarks')
  myBookmarks(@CurrentUser('id') userId: string) {
    return this.social.myBookmarks(userId);
  }

  @Public()
  @Get('shorts/:id/comments')
  shortComments(@Param('id', ParseUUIDPipe) id: string, @Query() q: ListCommentsDto) {
    return this.social.shortComments(id, q);
  }

  @ApiBearerAuth()
  @Post('shorts/:id/comments')
  addShortComment(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateCommentDto,
  ) {
    return this.social.addShortComment(userId, id, dto);
  }

  @ApiBearerAuth()
  @Post('troupes/:id/follow')
  @ApiOperation({ summary: 'Toggle follow on a troupe' })
  follow(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.social.toggleFollow(userId, id);
  }
}
