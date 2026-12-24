import { BadRequestException } from '@nestjs/common';

const bundledLogos = new Set(['/brands/aditya-samachar.jpeg', '/brands/aditya-entertainment.jpeg']);

export const localWebsiteVideo = /^\/(?:api\/v1\/)?media\/[0-9a-f-]{36}\/video$/i;

function record(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new BadRequestException('Invalid media branch or post');
  }
  return value as Record<string, unknown>;
}

function field(value: unknown, label: string, max: number, required = false) {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) {
    throw new BadRequestException(`Enter a valid ${label} (maximum ${max} characters)`);
  }
  return value.trim();
}

function identifier(value: unknown, seen: Set<string>) {
  const id = field(value, 'identifier', 64, true);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || seen.has(id)) {
    throw new BadRequestException(
      'Media identifiers must be unique, with lowercase letters, numbers and hyphens',
    );
  }
  seen.add(id);
  return id;
}

function published(value: unknown) {
  if (typeof value !== 'boolean') throw new BadRequestException('Choose a publication status');
  return value;
}

function httpsLink(value: string) {
  const url = URL.canParse(value) ? new URL(value) : null;
  return url?.protocol === 'https:' && !url.username && !url.password;
}

export async function normalizeWebsiteMedia(
  value: unknown,
  isImage: (source: string) => Promise<boolean>,
  isVideo: (source: string) => Promise<boolean>,
) {
  if (
    !Array.isArray(value) ||
    value.length > 24 ||
    Buffer.byteLength(JSON.stringify(value)) > 450_000
  ) {
    throw new BadRequestException(
      'Use up to 24 media branches and keep the collection under 450 KB',
    );
  }
  const checkImage = async (source: string) => {
    if (source && !bundledLogos.has(source) && !(await isImage(source))) {
      throw new BadRequestException('Choose a library image or enter a public HTTPS image URL');
    }
    return source;
  };

  const branchIds = new Set<string>();
  return Promise.all(
    value.map(async (rawBranch: unknown) => {
      const branch = record(rawBranch);
      const id = identifier(branch.id, branchIds);
      if (!Array.isArray(branch.posts) || branch.posts.length > 40) {
        throw new BadRequestException('Use up to 40 posts per media branch');
      }
      const postIds = new Set<string>();
      return {
        id,
        name: field(branch.name, 'branch name', 100, true),
        description: field(branch.description, 'branch description', 400),
        published: published(branch.published),
        logo: await checkImage(field(branch.logo, 'branch logo', 2048)),
        posts: await Promise.all(
          branch.posts.map(async (rawPost: unknown) => {
            const post = record(rawPost);
            const kind = post.kind;
            if (kind !== 'story' && kind !== 'video')
              throw new BadRequestException('Choose a post type');
            const isPublished = published(post.published);
            const url = field(post.url, 'post URL', 2048, isPublished && kind === 'video');
            const body = field(post.body, 'post content', 6000);
            if (isPublished && kind === 'story' && !body && !url) {
              throw new BadRequestException('Add content or a link before publishing a story');
            }
            if (url && !httpsLink(url)) {
              const allowed =
                kind === 'video'
                  ? localWebsiteVideo.test(url) && (await isVideo(url))
                  : /^\/(?:articles\/[\w-]+|blog|events|services|shorts|videos)$/.test(url);
              if (!allowed)
                throw new BadRequestException(
                  'Enter a valid website link, uploaded video, or public HTTPS URL',
                );
            }
            return {
              id: identifier(post.id, postIds),
              title: field(post.title, 'post title', 140, true),
              kind,
              body,
              url,
              published: isPublished,
              image: await checkImage(field(post.image, 'post image', 2048)),
            };
          }),
        ),
      };
    }),
  );
}
