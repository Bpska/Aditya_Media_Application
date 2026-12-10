import { NextResponse, type NextRequest } from 'next/server';
import { API, getTokens } from '@/lib/session';
import { isStaff } from '@/lib/rbac';

const MAX_BYTES = 100 * 1024 * 1024; // 100 MB

export async function POST(req: NextRequest) {
  const { at, role } = await getTokens();
  if (!at || !isStaff(role)) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const contentLength = Number(req.headers.get('content-length') ?? 0);
  if (contentLength > MAX_BYTES + 1024 * 1024) {
    return NextResponse.json({ message: 'Video exceeds 100 MB limit' }, { status: 413 });
  }

  try {
    const form = await req.formData();
    const file = form.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ message: 'Missing video file' }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ message: 'Video exceeds 100 MB limit' }, { status: 413 });
    }

    const upstreamForm = new FormData();
    upstreamForm.append('file', file, file.name);

    const res = await fetch(`${API}/media/upload-video`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${at}` },
      body: upstreamForm,
      signal: AbortSignal.timeout(300_000),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = json?.error?.message ?? json?.message ?? `Upload failed (${res.status})`;
      return NextResponse.json({ message: Array.isArray(msg) ? msg.join(', ') : msg }, { status: res.status });
    }

    return NextResponse.json(json.data ?? json);
  } catch (err) {
    return NextResponse.json(
      { message: (err as Error).message || 'Video upload failed' },
      { status: 500 },
    );
  }
}
