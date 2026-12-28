import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CastingApplicationStatus, CastingType, ContentStatus, Prisma } from '@prisma/client';
import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RedisService } from '../../common/redis/redis.service';
import { clampPagination } from '../../common/utils/pagination';
import { AdminListDto } from '../admin/dto/admin.dto';
import { AuditionMailerService } from './audition-mailer.service';

const publicationStates = ['draft', 'published', 'archived'] as const;
const reviewStates = ['reviewing', 'accepted', 'declined'] as const;
const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

class OpportunityDto {
  @Transform(trim) @IsString() @IsNotEmpty() @MaxLength(160) title!: string;
  @Transform(trim) @IsString() @IsNotEmpty() @MaxLength(6000) description!: string;
  @Transform(trim) @IsString() @IsNotEmpty() @MaxLength(160) location!: string;
  @Transform(trim) @IsString() @IsNotEmpty() @MaxLength(2000) eligibility!: string;
  @IsEnum(CastingType) type!: CastingType;
  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(2048)
  imageUrl?: string | null;
  @IsDateString({ strict: true }) deadline!: string;
  @IsIn(publicationStates) status!: (typeof publicationStates)[number];
}

class OpportunityQuery extends AdminListDto {
  @IsOptional() @IsEnum(CastingType) type?: CastingType;
}

class ApplyDto {
  @Transform(trim) @IsString() @IsNotEmpty() @MaxLength(2000) statement!: string;
  @IsOptional() @Transform(trim) @IsEmail() @MaxLength(120) email?: string;
}

class ReviewDto {
  @IsIn(reviewStates) status!: (typeof reviewStates)[number];
  @Transform(trim) @IsString() @IsNotEmpty() @MaxLength(1000) note!: string;
}

class ToggleOpportunityStatusDto {
  @IsIn(publicationStates) status!: (typeof publicationStates)[number];
}

@Injectable()
export class OpportunitiesService {
  constructor(
    private readonly db: PrismaService,
    private readonly redis: RedisService,
    private readonly mailer: AuditionMailerService,
  ) {}

  private async isAuditionsOpen(): Promise<boolean> {
    return this.redis.getOrSet('auditions:open', 30, async () => {
      const row = await this.db.read.appSetting.findUnique({
        where: { key: 'auditions.open' },
        select: { value: true },
      });
      return row?.value !== false;
    });
  }

  async list(query: OpportunityQuery, isPublic: boolean) {
    const { page, limit } = clampPagination(query.page, query.limit);
    const { type, search, status } = query;
    if (isPublic && !(await this.isAuditionsOpen())) {
      return {
        items: [],
        total: 0,
        page,
        limit,
        totalPages: 0,
        hasMore: false,
        auditionsOpen: false,
      };
    }
    if (!isPublic && status && !publicationStates.some((state) => state === status)) {
      throw new BadRequestException('Invalid publication status');
    }
    const loader = async () => {
      const where: Prisma.CastingOpportunityWhereInput = {
        type,
        status: isPublic ? ContentStatus.published : (status as ContentStatus | undefined),
        deadline: isPublic ? { gt: new Date() } : undefined,
        OR: search?.trim()
          ? [
              { title: { contains: search.trim(), mode: 'insensitive' } },
              { location: { contains: search.trim(), mode: 'insensitive' } },
            ]
          : undefined,
      };
      const reader = isPublic ? this.db.read : this.db;
      const [items, total] = await Promise.all([
        reader.castingOpportunity.findMany({
          where,
          orderBy: [{ deadline: 'asc' }, { id: 'asc' }],
          skip: (page - 1) * limit,
          take: limit,
        }),
        reader.castingOpportunity.count({ where }),
      ]);
      const totalPages = Math.ceil(total / limit);
      return {
        items,
        total,
        page,
        limit,
        totalPages,
        hasMore: page < totalPages && total > 0,
        auditionsOpen: true,
      };
    };

    if (!isPublic || search?.trim()) {
      return loader();
    }
    const ver = await this.redis.getVersion('opportunities');
    return this.redis.getOrSet(
      `opportunities:list:${ver}:t${type ?? 'all'}:p${page}:l${limit}`,
      30,
      loader,
    );
  }

  async detail(id: string) {
    const ver = await this.redis.getVersion('opportunities');
    const row = await this.redis.getOrSet(`opportunities:detail:${ver}:${id}`, 45, () =>
      this.db.read.castingOpportunity.findFirst({ where: { id, status: 'published' } }),
    );
    if (!row) throw new NotFoundException('Opportunity not found');
    return row;
  }

  async mine(userId: string) {
    const [saved, rawApplications] = await this.db.$transaction([
      this.db.savedOpportunity.findMany({
        where: { userId, opportunity: { status: 'published' } },
        select: { createdAt: true, opportunityId: true, opportunity: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.db.castingApplication.findMany({
        where: { userId },
        select: {
          id: true,
          serialNumber: true,
          status: true,
          statement: true,
          createdAt: true,
          opportunityId: true,
          opportunity: {
            select: { id: true, title: true, location: true, type: true, deadline: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const appIds = rawApplications.map((a) => a.id);
    const notesByAppId = new Map<string, string>();
    if (appIds.length > 0) {
      const logs = await this.db.auditLog.findMany({
        where: { entity: 'casting_application', entityId: { in: appIds } },
        orderBy: { createdAt: 'desc' },
        select: { entityId: true, meta: true },
      });
      for (const log of logs) {
        if (!log.entityId || notesByAppId.has(log.entityId)) continue;
        const note =
          log.meta && typeof log.meta === 'object' && !Array.isArray(log.meta)
            ? (log.meta as Record<string, unknown>).note
            : null;
        if (typeof note === 'string' && note.trim()) {
          notesByAppId.set(log.entityId, note.trim());
        }
      }
    }

    const applications = rawApplications.map((app) => ({
      ...app,
      reviewerNote: notesByAppId.get(app.id) ?? null,
    }));

    return { saved, applications };
  }

  async save(id: string, userId: string) {
    await this.detail(id);
    await this.db.savedOpportunity.createMany({
      data: { opportunityId: id, userId },
      skipDuplicates: true,
    });
    return { saved: true };
  }

  async unsave(id: string, userId: string) {
    await this.db.savedOpportunity.deleteMany({ where: { opportunityId: id, userId } });
    return { saved: false };
  }

  async apply(id: string, userId: string, statement: string, submittedEmail?: string) {
    if (!(await this.isAuditionsOpen())) {
      throw new ConflictException('Auditions are currently closed by admin');
    }
    const { created, isNew, opportunity, user } = await this.db.$transaction(async (tx) => {
      // Serialize publishes, deadline changes, and concurrent submissions for this opportunity.
      const [row] = await tx.$queryRaw<
        {
          status: ContentStatus;
          deadline: Date;
          title: string;
          location: string;
          type: CastingType;
        }[]
      >`
        SELECT status, deadline, title, location, type FROM casting_opportunities WHERE id = ${id}::uuid FOR UPDATE
      `;
      const key = { opportunityId: id, userId };
      const current = await tx.castingApplication.findUnique({
        where: { opportunityId_userId: key },
      });
      if (current) {
        return { created: current, isNew: false, opportunity: row, user: null };
      }
      if (row?.status !== 'published') throw new NotFoundException('Opportunity not found');
      if (row.deadline <= new Date()) throw new ConflictException('Applications are closed');

      // Concurrency-safe unique serial number via PostgreSQL sequence
      const [{ nextval }] = await tx.$queryRaw<{ nextval: bigint }[]>`
        SELECT nextval('audition_serial_seq') AS nextval
      `;
      const year = new Date().getFullYear();
      const serialNumber = `AM-AUD-${year}-${String(nextval).padStart(4, '0')}`;

      const appRow = await tx.castingApplication.create({
        data: { ...key, statement, serialNumber },
      });
      const applicant = await tx.user.findUnique({
        where: { id: userId },
        select: { name: true, email: true, phone: true },
      });
      return { created: appRow, isNew: true, opportunity: row, user: applicant };
    });

    const extractedFromStatement =
      statement.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0]?.toLowerCase() ?? null;
    const targetEmail =
      submittedEmail?.trim().toLowerCase() ||
      user?.email?.trim().toLowerCase() ||
      extractedFromStatement;

    if (isNew && targetEmail && !user?.email) {
      await this.db.user
        .updateMany({ where: { id: userId, email: null }, data: { email: targetEmail } })
        .catch(() => {});
    }

    let emailQueued = false;
    if (isNew && targetEmail) {
      const queued = await this.mailer.enqueueAuditionConfirmation({
        applicantName: user?.name || 'Applicant',
        applicantEmail: targetEmail,
        applicantPhone: user?.phone,
        serialNumber: created.serialNumber,
        auditionTitle: opportunity?.title || 'Aditya Media Audition',
        auditionCategory: opportunity?.type === 'casting' ? 'Casting Call' : 'Audition',
        location: opportunity?.location,
        registeredAt: created.createdAt,
      });
      emailQueued = queued.queued;
    }

    return {
      ...created,
      emailSent: emailQueued,
      emailQueued,
      emailTarget: targetEmail,
      emailError: null,
    };
  }

  async write(actorId: string, dto: OpportunityDto, id?: string) {
    const deadline = new Date(dto.deadline);
    if (!/(Z|[+-]\d{2}:\d{2})$/i.test(dto.deadline) || !Number.isFinite(deadline.valueOf())) {
      throw new BadRequestException('Deadline must include a UTC offset');
    }
    const data = { ...dto, imageUrl: dto.imageUrl ?? null, deadline };
    const saved = await this.db.$transaction(async (tx) => {
      if (
        id &&
        !(await tx.castingOpportunity.findUnique({ where: { id }, select: { id: true } }))
      ) {
        throw new NotFoundException('Opportunity not found');
      }
      const row = id
        ? await tx.castingOpportunity.update({ where: { id }, data })
        : await tx.castingOpportunity.create({ data });
      await tx.auditLog.create({
        data: {
          actorId,
          action: id ? 'update' : 'create',
          entity: 'casting_opportunity',
          entityId: row.id,
          meta: { status: row.status },
        },
      });
      return row;
    });
    await this.redis.bumpVersion('opportunities');
    return saved;
  }

  async setStatus(id: string, actorId: string, status: (typeof publicationStates)[number]) {
    const existing = await this.db.castingOpportunity.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException('Opportunity not found');
    const updated = await this.db.$transaction(async (tx) => {
      const row = await tx.castingOpportunity.update({ where: { id }, data: { status } });
      await tx.auditLog.create({
        data: {
          actorId,
          action: 'status',
          entity: 'casting_opportunity',
          entityId: id,
          meta: { status },
        },
      });
      return row;
    });
    await this.redis.bumpVersion('opportunities');
    return updated;
  }

  async applications({ page, limit, status, search }: AdminListDto) {
    if (status && !Object.values(CastingApplicationStatus).some((state) => state === status)) {
      throw new BadRequestException('Invalid application status');
    }
    const q = search?.trim();
    const where: Prisma.CastingApplicationWhereInput = {
      status: status as CastingApplicationStatus | undefined,
      ...(q
        ? {
            OR: [
              { serialNumber: { contains: q, mode: 'insensitive' } },
              { user: { name: { contains: q, mode: 'insensitive' } } },
              { user: { phone: { contains: q, mode: 'insensitive' } } },
              { user: { email: { contains: q, mode: 'insensitive' } } },
              { opportunity: { title: { contains: q, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };
    const [items, total] = await this.db.$transaction([
      this.db.castingApplication.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          serialNumber: true,
          status: true,
          statement: true,
          createdAt: true,
          opportunity: { select: { title: true } },
          user: { select: { name: true, phone: true, email: true, id: true } },
        },
      }),
      this.db.castingApplication.count({ where }),
    ]);
    return { items, total, page, limit };
  }

  sendTestConfirmationEmail(to: string) {
    return this.mailer.sendAuditionConfirmation({
      applicantName: 'Test Applicant',
      applicantEmail: to,
      applicantPhone: '+91 90000 00000',
      serialNumber: `AM-AUD-${new Date().getFullYear()}-0001`,
      auditionTitle: 'Aditya Media Lead Actor Audition',
      auditionCategory: 'Audition',
      location: 'Bhubaneswar, Odisha',
      registeredAt: new Date(),
    });
  }

  history(id: string) {
    return this.db.auditLog.findMany({
      where: { entity: 'casting_application', entityId: id },
      orderBy: { createdAt: 'desc' },
      select: { id: true, createdAt: true, meta: true },
    });
  }

  review(id: string, actorId: string, dto: ReviewDto) {
    return this.db.$transaction(async (tx) => {
      const row = await tx.castingApplication.findUnique({
        where: { id },
        select: { status: true },
      });
      if (!row) throw new NotFoundException('Application not found');
      if (row.status === dto.status) return row;
      if (row.status === 'accepted' || row.status === 'declined')
        throw new ConflictException('Review is closed');
      const result = await tx.castingApplication.updateMany({
        where: { id, status: row.status },
        data: { status: dto.status },
      });
      if (!result.count) throw new ConflictException('Application changed. Refresh and retry.');
      await tx.auditLog.create({
        data: {
          actorId,
          action: 'review',
          entity: 'casting_application',
          entityId: id,
          meta: { previous: row.status, status: dto.status, note: dto.note },
        },
      });
      return { status: dto.status };
    });
  }
}

@ApiTags('opportunities')
@Controller('opportunities')
class OpportunitiesController {
  constructor(private readonly opportunities: OpportunitiesService) {}

  @Public()
  @Get()
  list(@Query() query: OpportunityQuery) {
    return this.opportunities.list(query, true);
  }

  @ApiBearerAuth()
  @Get('mine')
  mine(@CurrentUser('id') userId: string) {
    return this.opportunities.mine(userId);
  }

  @Public()
  @Get(':id')
  detail(@Param('id', ParseUUIDPipe) id: string) {
    return this.opportunities.detail(id);
  }

  @ApiBearerAuth()
  @Put(':id/save')
  save(@Param('id', ParseUUIDPipe) id: string, @CurrentUser('id') userId: string) {
    return this.opportunities.save(id, userId);
  }

  @ApiBearerAuth()
  @Delete(':id/save')
  unsave(@Param('id', ParseUUIDPipe) id: string, @CurrentUser('id') userId: string) {
    return this.opportunities.unsave(id, userId);
  }

  @ApiBearerAuth()
  @Post(':id/applications')
  apply(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @Body() body: ApplyDto,
  ) {
    return this.opportunities.apply(id, userId, body.statement, body.email);
  }
}

@ApiTags('admin opportunities')
@ApiBearerAuth()
@Roles('editor', 'admin', 'superadmin')
@Controller('admin/opportunities')
class AdminOpportunitiesController {
  constructor(private readonly opportunities: OpportunitiesService) {}

  @Get()
  list(@Query() query: OpportunityQuery) {
    return this.opportunities.list(query, false);
  }

  @Post()
  create(@CurrentUser('id') actorId: string, @Body() dto: OpportunityDto) {
    return this.opportunities.write(actorId, dto);
  }

  @Patch(':id')
  edit(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') actorId: string,
    @Body() dto: OpportunityDto,
  ) {
    return this.opportunities.write(actorId, dto, id);
  }

  @Patch(':id/status')
  setStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') actorId: string,
    @Body() dto: ToggleOpportunityStatusDto,
  ) {
    return this.opportunities.setStatus(id, actorId, dto.status);
  }

  @Roles('admin', 'superadmin')
  @Get('applications')
  applications(@Query() query: AdminListDto) {
    return this.opportunities.applications(query);
  }

  @Roles('admin', 'superadmin')
  @Get('applications/:id/history')
  history(@Param('id', ParseUUIDPipe) id: string) {
    return this.opportunities.history(id);
  }

  @Roles('admin', 'superadmin')
  @Post('test-email')
  testEmail(@Body() body: { to: string }) {
    if (!body?.to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.to.trim())) {
      throw new BadRequestException('Valid recipient email ("to") is required');
    }
    return this.opportunities.sendTestConfirmationEmail(body.to.trim());
  }

  @Roles('admin', 'superadmin')
  @Patch('applications/:id')
  review(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') actorId: string,
    @Body() dto: ReviewDto,
  ) {
    return this.opportunities.review(id, actorId, dto);
  }
}

@Module({
  controllers: [OpportunitiesController, AdminOpportunitiesController],
  providers: [OpportunitiesService, AuditionMailerService],
})
export class OpportunitiesModule {}
