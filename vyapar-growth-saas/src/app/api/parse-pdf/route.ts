import { NextRequest, NextResponse } from 'next/server';
import { parseThermalLabelText } from '@/lib/parsers/pdfParser';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file) {
      return NextResponse.json({ error: 'No PDF file uploaded' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParse = require('pdf-parse');
    const data = await pdfParse(buffer);
    const pages = data.text.split(/\f/).filter((p: string) => p.trim().length > 0);
    const chunks = pages.length > 0 ? pages : [data.text];

    const orders = chunks
      .map((txt: string, idx: number) => parseThermalLabelText(txt, idx + 1))
      .filter(Boolean);

    if (orders.length === 0) {
      return NextResponse.json(
        { error: 'No valid Flipkart/Meesho order labels found in PDF.' },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, orders });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to parse PDF';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
