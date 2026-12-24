import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowDownRight, ArrowRight, BookOpen, Play } from 'lucide-react';
import MediaBranchLogo from '@/components/MediaBranchLogo';
import WebsiteArtwork from '@/components/WebsiteArtwork';
import T from '@/components/T';
import { getWebsiteConfig, mediaUrl, type WebsiteMediaPost } from '@/lib/api';
import { mediaBranches } from '@/lib/media-branches';

export const metadata: Metadata = {
  title: 'Media',
  description: 'Explore Aditya Samachar, Aditya Entertainment and other Aditya Media branches. Watch videos and read stories from Odisha.',
  alternates: { canonical: '/media' },
};

function youtubeEmbed(source: string) {
  if (!URL.canParse(source)) return null;
  const url = new URL(source);
  const parts = url.pathname.split('/').filter(Boolean);
  let id: string | null = null;
  if (url.hostname === 'youtu.be') id = parts[0];
  if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'www.youtube-nocookie.com'].includes(url.hostname)) {
    id = ['shorts', 'embed', 'live'].includes(parts[0]) ? parts[1] : url.searchParams.get('v');
  }
  return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
}

function PostCard({ post }: { post: WebsiteMediaPost }) {
  const video = post.kind === 'video';
  const url = mediaUrl(post.url);
  const image = mediaUrl(post.image);
  const embed = video && url ? youtubeEmbed(url) : null;
  const playable = video && url && (/^\/(?:api\/v1\/)?media\//.test(post.url) || /\.(?:mp4|webm|m3u8)(?:[?#]|$)/i.test(url));
  const external = url?.startsWith('https://');
  return (
    <article className="media-post editorial-card overflow-hidden">
      {embed ? (
        <iframe src={embed} title={post.title} loading="lazy" className="aspect-video w-full bg-brown-deep"
          allow="encrypted-media; fullscreen; picture-in-picture" allowFullScreen />
      ) : playable ? (
        <video src={url} controls playsInline preload="none" poster={image ?? undefined}
          className="aspect-video w-full bg-brown-deep" aria-label={post.title} />
      ) : image ? (
        <div className="relative aspect-video overflow-hidden bg-subtle">
          <Image src={image} fill unoptimized sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" alt="" className="object-cover" />
        </div>
      ) : null}
      <div className="space-y-3 p-5 sm:p-6">
        <span className="editorial-kicker inline-flex items-center gap-2">
          {video ? <Play size={13} aria-hidden /> : <BookOpen size={13} aria-hidden />}
          {video ? <T k="Video" /> : <T k="Story" />}
        </span>
        <h3 className="text-xl font-bold text-ink">{post.title}</h3>
        {post.body && <p className="whitespace-pre-wrap text-sm leading-7 text-muted">{post.body}</p>}
        {url && (
          <Link href={url} target={external ? '_blank' : undefined} rel={external ? 'noreferrer' : undefined}
            className="inline-flex items-center gap-2 font-bold text-brown hover:underline">
            {video ? <T k="Open video" /> : <T k="Read more" />} <ArrowRight size={16} aria-hidden />
          </Link>
        )}
      </div>
    </article>
  );
}

export default async function MediaPage() {
  const config = await getWebsiteConfig();
  const branches = mediaBranches(config);

  return (
    <>
      <header className="editorial-hero media-feature">
        <div className="editorial-shell grid items-center gap-10 py-12 sm:py-16 md:grid-cols-[1.1fr_1fr] lg:py-20">
          <div className="site-rise">
            <p className="editorial-kicker"><T k="Aditya Media" /></p>
            <h1 className="editorial-title mt-4"><T k="Media" /></h1>
            <p className="mt-5 max-w-md text-base leading-8 text-white/80"><T k="Explore Odisha news, community stories, music and performances from our media branches." /></p>
            <Link href="/videos" className="editorial-link mt-7"><T k="Browse the video archive" /> <ArrowRight size={17} aria-hidden /></Link>
          </div>
          <WebsiteArtwork config={config} placement="media" className="site-hero-art" />
        </div>
      </header>
      <div className="editorial-shell py-10 sm:py-14">
        {branches.length ? (
          <>
            <h2 className="text-3xl font-bold text-ink sm:text-4xl"><T k="Media branches" /></h2>
            <nav aria-label="Media branches" className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] gap-3">
              {branches.map((branch) => (
                <Link key={branch.id} href={`#${branch.id}`} className="network-link flex items-center gap-4 p-4 font-bold text-ink hover:text-brown">
                  <MediaBranchLogo logo={branch.logo} />
                  <span>{branch.name}</span>
                  <ArrowDownRight size={20} className="ml-auto shrink-0" aria-hidden />
                </Link>
              ))}
            </nav>
            <div className="mt-10 space-y-10">
              {branches.map((branch) => (
                <section key={branch.id} id={branch.id} aria-labelledby={`${branch.id}-title`} className="branch-section scroll-mt-28">
                  <div className="flex items-center gap-4 sm:gap-6">
                    <MediaBranchLogo logo={branch.logo} />
                    <div>
                      <h2 id={`${branch.id}-title`} className="text-2xl font-bold text-ink sm:text-4xl">{branch.name}</h2>
                      {branch.description && <p className="mt-2 text-sm leading-6 text-muted sm:text-base">{branch.description}</p>}
                    </div>
                  </div>
                  {branch.posts.length ? (
                    <div className="branch-posts mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                      {branch.posts.map((post) => <PostCard key={post.id} post={post} />)}
                    </div>
                  ) : <p className="mt-5 border-t border-line pt-5 text-sm text-muted"><T k="New videos and stories will appear here once published." /></p>}
                </section>
              ))}
            </div>
          </>
        ) : <p className="text-muted"><T k="New media branches will appear here once published." /></p>}
      </div>
    </>
  );
}
