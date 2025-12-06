import { getLatestBriefing } from "@/services/briefingService";
import HomeLayout from "@/components/HomeLayout";
import { generateAndSaveBriefing } from "@/services/briefingService";

// Force dynamic rendering to ensure cache is read at runtime
export const dynamic = 'force-dynamic';

export default async function Home() {
  const briefing = await getLatestBriefing();

  // Server Action to trigger generation (passed to client component)
  async function triggerGeneration() {
    'use server';
    await generateAndSaveBriefing(true);
  }

  return <HomeLayout briefing={briefing} onGenerate={triggerGeneration} />;
}
