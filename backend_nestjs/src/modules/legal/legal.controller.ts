import { Controller, Get, Query, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { Language } from '@prisma/client';
import { Response } from 'express';
import { Public } from '../../common/decorators/public.decorator';
import { PrismaService } from '../../common/prisma/prisma.service';
import { sanitizeLegalHtml } from '../../common/security/html-sanitizer';
import { deletePage, escInfo, privacyPage, shell, termsPage, LegalInfo } from './legal.pages';

/**
 * Public HTML pages for Google Play: Privacy Policy, Terms and the
 * account-deletion web page. Reads admin-edited content from `legal_pages`
 * when present, falling back to the escaped default templates.
 */
@ApiExcludeController()
@Controller('legal')
export class LegalController {
  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  private info(): LegalInfo {
    return {
      appName: 'Aditya Media',
      owner: this.config.get<string>('LEGAL_OWNER_NAME') ?? 'Aditya Food & Media',
      developer: 'Logisaar Technology Pvt Ltd',
      email: this.config.get<string>('LEGAL_CONTACT_EMAIL') ?? 'account@adityafoodsandmedia.com',
      city: 'Bhubaneswar, Odisha, India',
      updated: this.config.get<string>('LEGAL_LAST_UPDATED') ?? '27 November 2026',
    };
  }

  private async render(
    slug: 'privacy' | 'terms' | 'delete-account',
    langParam: string | undefined,
    fallback: (i: LegalInfo) => string,
  ): Promise<string> {
    const lang: Language = langParam === 'od' || langParam === 'hi' ? langParam : 'en';
    const baseInfo = this.info();
    const row =
      (await this.prisma.legalPage.findUnique({ where: { slug_language: { slug, language: lang } } })) ??
      (lang !== 'en'
        ? await this.prisma.legalPage.findUnique({ where: { slug_language: { slug, language: 'en' } } })
        : null);

    if (!row) return fallback(baseInfo);

    const updated = row.updatedAt.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    return shell(row.title, escInfo({ ...baseInfo, updated }), sanitizeLegalHtml(row.bodyHtml));
  }

  @Public()
  @Get('privacy')
  async privacy(@Query('lang') lang: string | undefined, @Res() res: Response) {
    res.type('html').send(await this.render('privacy', lang, privacyPage));
  }

  @Public()
  @Get('terms')
  async terms(@Query('lang') lang: string | undefined, @Res() res: Response) {
    res.type('html').send(await this.render('terms', lang, termsPage));
  }

  @Public()
  @Get('delete-account')
  async deleteAccount(@Query('lang') lang: string | undefined, @Res() res: Response) {
    res.type('html').send(await this.render('delete-account', lang, deletePage));
  }
}
