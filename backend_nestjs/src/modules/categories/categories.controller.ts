import { Body, Controller, Delete, Get, Post, Patch, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CategoriesService } from './categories.service';
import { CategoryDto } from './dto/category.dto';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('categories')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Public()
  @Get()
  list() {
    return this.categories.list();
  }

  @ApiBearerAuth()
  @Roles('editor', 'admin', 'superadmin')
  @Post()
  create(@Body() dto: CategoryDto) {
    return this.categories.create(dto);
  }

  @ApiBearerAuth()
  @Roles('editor', 'admin', 'superadmin')
  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CategoryDto) {
    return this.categories.update(id, dto);
  }

  @ApiBearerAuth()
  @Roles('admin', 'superadmin')
  @Delete(':id')
  @ApiOperation({ summary: 'Deactivate a category (soft delete; articles are kept)' })
  deactivate(@Param('id', ParseUUIDPipe) id: string) {
    return this.categories.deactivate(id);
  }
}
