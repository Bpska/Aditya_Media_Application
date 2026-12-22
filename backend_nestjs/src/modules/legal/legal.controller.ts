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
      (await this.prisma.legalPage.findUnique({
        where: { slug_language: { slug, language: lang } },
      })) ??
      (lang !== 'en'
        ? await this.prisma.legalPage.findUnique({
            where: { slug_language: { slug, language: 'en' } },
          })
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
  @Get('json')
  async json(
    @Query('slug') slugParam: string | undefined,
    @Query('lang') langParam: string | undefined,
  ) {
    const slug: 'privacy' | 'terms' | 'delete-account' =
      slugParam === 'terms' || slugParam === 'delete-account' ? slugParam : 'privacy';
    const lang: Language = langParam === 'od' || langParam === 'hi' ? langParam : 'en';
    const baseInfo = this.info();
    const row =
      (await this.prisma.legalPage.findUnique({
        where: { slug_language: { slug, language: lang } },
      })) ??
      (lang !== 'en'
        ? await this.prisma.legalPage.findUnique({
            where: { slug_language: { slug, language: 'en' } },
          })
        : null);

    const fallbackHtml =
      slug === 'terms'
        ? termsPage(baseInfo)
        : slug === 'delete-account'
          ? deletePage(baseInfo)
          : privacyPage(baseInfo);

    const rawHtml = row ? sanitizeLegalHtml(row.bodyHtml) : fallbackHtml;
    const plainText = rawHtml
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<\/(p|div|h1|h2|h3|li|tr)>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<li>/gi, '• ')
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    const updated = row
      ? row.updatedAt.toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
      : baseInfo.updated;

    return {
      slug,
      language: row?.language ?? 'en',
      title:
        row?.title ??
        (slug === 'terms'
          ? 'Terms of Service'
          : slug === 'delete-account'
            ? 'Delete Account'
            : 'Privacy Policy'),
      updated,
      content: plainText,
      contactEmail: baseInfo.email,
    };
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
