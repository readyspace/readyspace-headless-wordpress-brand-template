import { assetBody } from '@/lib/brand';
export const dynamic = 'force-dynamic';
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params,
    body = assetBody(file);
  if (!body) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(body), {
    headers: {
      'Content-Type': 'image/' + (file.endsWith('.jpg') ? 'jpeg' : file.split('.').pop()),
      'Cache-Control': 'no-store',
    },
  });
}
