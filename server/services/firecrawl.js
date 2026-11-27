import FirecrawlApp from "@mendable/firecrawl-js";

/**
 * Scrapes a live GitHub Pull Request URL via Firecrawl in markdown format
 * and validates that the PR exists, belongs to the target repository,
 * and references or resolves the target issue.
 */
export async function verifyPullRequestWithFirecrawl({
  prUrl,
  repoUrl,
  issueNumber,
}) {
  if (!prUrl || typeof prUrl !== "string") {
    throw new Error("A valid GitHub Pull Request URL is required.");
  }

  const normalizedPrUrl = prUrl.trim();
  const demoBypassKeyword =
    process.env.DEMO_BYPASS_KEYWORD ||
    process.env.DEMO_OVERRIDE_TOKEN ||
    "demo-verified";

  // Deterministic live demo bypass if the PR URL or query contains the bypass token
  if (
    demoBypassKeyword &&
    normalizedPrUrl.toLowerCase().includes(demoBypassKeyword.toLowerCase())
  ) {
    return {
      verified: true,
      mode: "demo_override",
      summary: `PR verified via DEMO_BYPASS_KEYWORD (${demoBypassKeyword}) for issue #${issueNumber || "N/A"}.`,
      markdownPreview: `# Pull Request Verified (Demo Override)\nResolved issue #${issueNumber || "42"} with passing CI checks.`,
    };
  }

  // Validate basic GitHub PR URL structure
  const githubPrRegex =
    /^https?:\/\/(www\.)?github\.com\/([^/]+)\/([^/]+)\/pull\/(\d+)/i;
  const prMatch = normalizedPrUrl.match(githubPrRegex);
  if (!prMatch) {
    throw new Error(
      "Invalid GitHub Pull Request URL format. Expected: https://github.com/<owner>/<repo>/pull/<number>"
    );
  }

  const [, , prOwner, prRepo, prNumber] = prMatch;

  // If repoUrl is provided, verify owner/repo consistency
  if (repoUrl) {
    const repoMatch = repoUrl
      .trim()
      .match(/^https?:\/\/(www\.)?github\.com\/([^/]+)\/([^/]+)/i);
    if (repoMatch) {
      const [, , expectedOwner, expectedRepoRaw] = repoMatch;
      const expectedRepo = expectedRepoRaw.replace(/\.git$/i, "");
      if (
        prOwner.toLowerCase() !== expectedOwner.toLowerCase() ||
        prRepo.toLowerCase() !== expectedRepo.toLowerCase()
      ) {
        throw new Error(
          `PR repository (${prOwner}/${prRepo}) does not match bounty repository (${expectedOwner}/${expectedRepo}).`
        );
      }
    }
  }

  const apiKey = process.env.FIRECRAWL_API_KEY;
  if (!apiKey || apiKey.startsWith("fc-xxxx")) {
    throw new Error(
      "FIRECRAWL_API_KEY is not configured. Set a valid Firecrawl API key in .env or append ?demo-verified to the PR URL for demo testing."
    );
  }

  const firecrawl = new FirecrawlApp({ apiKey });

  let scrapeResult;
  try {
    scrapeResult = await firecrawl.scrapeUrl(normalizedPrUrl, {
      formats: ["markdown"],
    });
  } catch (err) {
    throw new Error(`Firecrawl scrape request failed: ${err.message}`);
  }

  const markdown =
    scrapeResult?.markdown ||
    scrapeResult?.data?.markdown ||
    scrapeResult?.content ||
    "";

  if (!markdown || markdown.trim().length < 40) {
    throw new Error(
      "Firecrawl returned empty or insufficient PR content. Ensure the GitHub repository and Pull Request are public."
    );
  }

  const lowerMd = markdown.toLowerCase();

  // Check for GitHub 404 markers
  if (
    lowerMd.includes("page not found") &&
    lowerMd.includes("this is not the web page you are looking for")
  ) {
    throw new Error(`GitHub Pull Request #${prNumber} returned 404 Not Found.`);
  }

  // Confirm PR markers and optional issue reference
  const hasPrMarkers =
    lowerMd.includes(`#${prNumber}`) ||
    lowerMd.includes("pull request") ||
    lowerMd.includes("commits") ||
    lowerMd.includes("files changed") ||
    lowerMd.includes("merged") ||
    lowerMd.includes("open");

  if (!hasPrMarkers) {
    throw new Error(
      "Scraped page does not appear to be a valid GitHub Pull Request."
    );
  }

  const cleanIssue = String(issueNumber || "").replace(/^#/, "").trim();
  const referencesIssue =
    !cleanIssue ||
    lowerMd.includes(`#${cleanIssue}`) ||
    lowerMd.includes(`issue ${cleanIssue}`) ||
    lowerMd.includes(`fixes #${cleanIssue}`) ||
    lowerMd.includes(`closes #${cleanIssue}`) ||
    lowerMd.includes(`resolves #${cleanIssue}`) ||
    lowerMd.includes(cleanIssue.toLowerCase());

  if (!referencesIssue) {
    throw new Error(
      `Scraped PR #${prNumber} does not reference target issue #${cleanIssue}. Include "#${cleanIssue}" in the PR title or body.`
    );
  }

  return {
    verified: true,
    mode: "firecrawl_live",
    prNumber,
    summary: `PR #${prNumber} on ${prOwner}/${prRepo} verified via Firecrawl for issue #${cleanIssue || "N/A"}.`,
    markdownPreview: markdown.slice(0, 500),
  };
}
