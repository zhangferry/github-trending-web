// Legacy array contract used by the weekly digest and src/utils/github.ts.
import { createDataService } from "./openpulse/data.js";

const data = createDataService();
const json = (body, status = 200) => Response.json(body, {
  status,
  headers: { "Cache-Control": "no-store" },
});

export async function onRequest({ request }) {
  if (request.method !== "GET") return json({ error: "Method not allowed" }, 405);

  const query = new URL(request.url).searchParams;
  const since = query.get("since") || "daily";
  const lang = query.get("lang") || "";
  if (!["daily", "weekly", "monthly"].includes(since)) {
    return json({ error: "Invalid time range" }, 400);
  }

  try {
    const result = await data.trending({ since, language: lang.toLowerCase() === "all" ? "" : lang });
    // An array has nowhere to disclose the age of OpenPulse's fallback snapshot.
    if (result.source !== "live" || result.window !== since) {
      return json({ error: "Live GitHub Trending data unavailable" }, 503);
    }
    return json(result.repositories.map(repo => ({
      repo: `/${repo.fullName}`,
      desc: repo.description,
      lang: repo.language,
      stars: repo.stars,
      forks: repo.forks,
      change: repo.growth,
      build_by: repo.contributors.map(author => ({ by: `/${author.login}`, avatar: author.avatarUrl })),
    })));
  } catch {
    return json({ error: "Live GitHub Trending data unavailable" }, 503);
  }
}
