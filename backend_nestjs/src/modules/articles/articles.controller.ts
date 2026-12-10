import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ArticlesService } from './articles.service';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';
import { QueryArticleDto } from './dto/query-article.dto';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('articles')
@Controller('articles')
export class ArticlesController {
  constructor(private readonly articles: ArticlesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List published articles (feed), filter + paginate' })
  list(@Query() q: QueryArticleDto) {
    return this.articles.list(q);
  }

  @Public()
  @Get(':slug')
  @ApiOperation({ summary: 'Get one article by slug and increment views' })
  bySlug(@Param('slug') slug: string) {
    return this.articles.bySlug(slug);
  }

  @ApiBearerAuth()
  @Roles('editor', 'admin', 'superadmin')
  @Post()
  create(@CurrentUser('id') authorId: string, @Body() dto: CreateArticleDto) {
    return this.articles.create(authorId, dto);
  }

  @ApiBearerAuth()
  @Roles('editor', 'admin', 'superadmin')
  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateArticleDto) {
    return this.articles.update(id, dto);
  }

  @ApiBearerAuth()
  @Roles('admin', 'superadmin')
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.articles.softDelete(id);
  }
}
