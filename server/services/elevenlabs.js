/**
 * Generates a 15-second maintainer voice briefing via ElevenLabs TTS (eleven_turbo_v2_5)
 * and returns a Base64 data URI (`data:audio/mpeg;base64,...`).
 */
export async function generateMaintainerAudioBriefing({
  issueNumber,
  rewardSol,
  contributorWallet,
  bountyId,
}) {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  const voiceId = process.env.ELEVENLABS_VOICE_ID || "JBFqnCBsd6RMkjVDRZzb";

  const shortWallet = contributorWallet
    ? `${contributorWallet.slice(0, 4)}...${contributorWallet.slice(-4)}`
    : "contributor";

  const cleanIssue = String(issueNumber || bountyId || "42").replace(/^#/, "");
  const formattedReward =
    rewardSol !== undefined && rewardSol !== null ? rewardSol : "escrowed";

  const text = `Bounty update: Pull request verified via Firecrawl for issue ${cleanIssue}. ${formattedReward} SOL has been released on Solana to contributor ${shortWallet}.`;

  if (!apiKey || apiKey.startsWith("sk_xxxx")) {
    console.warn(
      "[ElevenLabs] ELEVENLABS_API_KEY not configured; returning null audioBase64."
    );
    return {
      audioBase64: null,
      transcript: text,
      skipped: true,
    };
  }

  const endpoint = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(
    voiceId
  )}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "xi-api-key": apiKey,
      "Content-Type": "application/json",
      Accept: "audio/mpeg",
    },
    body: JSON.stringify({
      text,
      model_id: "eleven_turbo_v2_5",
      voice_settings: {
        stability: 0.55,
        similarity_boost: 0.78,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    console.warn(
      `[ElevenLabs] TTS error (${response.status}): ${errText.slice(0, 200)}`
    );
    return {
      audioBase64: null,
      transcript: text,
      error: `ElevenLabs HTTP ${response.status}`,
    };
  }

  const arrayBuffer = await response.arrayBuffer();
  const base64Audio = Buffer.from(arrayBuffer).toString("base64");

  return {
    audioBase64: `data:audio/mpeg;base64,${base64Audio}`,
    transcript: text,
    skipped: false,
  };
}
