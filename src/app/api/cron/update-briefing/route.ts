import { NextResponse } from 'next/server';
import { generateAndSaveBriefing } from '@/services/briefingService';

export const maxDuration = 300; // Allow 5 minutes for execution (Vercel Pro)

export async function GET(req: Request) {
  // Simple security check
  const authHeader = req.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    // Allow local dev without secret
    if (process.env.NODE_ENV === 'production') {
        return new NextResponse('Unauthorized', { status: 401 });
    }
  }

  try {
    const briefing = await generateAndSaveBriefing();
    return NextResponse.json({ success: true, date: briefing.date });
  } catch (error) {
    console.error('Cron Job Failed:', error);
    return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
  }
}

