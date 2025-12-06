import { NextResponse } from 'next/server';
import { generateAndSaveBriefing } from '@/services/briefingService';
import { auth } from '@clerk/nextjs/server';

export const maxDuration = 300; // 5 minutes timeout

export async function POST(req: Request) {
  const { userId } = await auth();
  
  if (!userId) {
    // For MVP demo purposes, if auth fails, we might want to allow it locally
    if (process.env.NODE_ENV === 'production') {
        return new NextResponse('Unauthorized', { status: 401 });
    }
  }

  try {
    console.log("Manual briefing generation triggered...");
    const briefing = await generateAndSaveBriefing();
    return NextResponse.json({ success: true, date: briefing.date });
  } catch (error) {
    console.error('Manual Trigger Failed:', error);
    return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
  }
}

