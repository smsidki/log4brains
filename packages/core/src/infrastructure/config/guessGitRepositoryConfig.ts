import fs from "fs";
import gitUrlParse from "git-url-parse";
import path from "path";
import { GitRepositoryConfig, Log4brainsConfig, gitProviders } from "./schema";

function readOriginUrlFromGitConfig(configPath: string): string | undefined {
  let content: string;
  try {
    content = fs.readFileSync(configPath, "utf8");
  } catch {
    return undefined;
  }

  let inOriginSection = false;
  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (line && !line.startsWith("#") && !line.startsWith(";")) {
      if (line.startsWith("[") && line.endsWith("]")) {
        inOriginSection = /^\[remote\s+"origin"\]$/i.test(line);
      } else if (inOriginSection) {
        const match = /^url\s*=\s*(.+)$/i.exec(line);
        if (match) {
          return match[1].trim().replace(/^"(.*)"$/, "$1");
        }
      }
    }
  }
  return undefined;
}

export function guessGitRepositoryConfig(
  existingConfig: Log4brainsConfig,
  workdir: string
): GitRepositoryConfig | undefined {
  // URL
  let url = existingConfig.project.repository?.url;
  if (!url) {
    // Read .git/config directly to stay synchronous without prototype-pollutable INI parsers
    url = readOriginUrlFromGitConfig(path.join(workdir, ".git/config"));
  }
  if (!url) {
    return undefined;
  }

  const urlInfo = gitUrlParse(url);
  if (
    !urlInfo.protocol.includes("https") &&
    !urlInfo.protocol.includes("http")
  ) {
    // Probably an SSH URL -> we try to convert it to HTTPS
    url = urlInfo.toString("https");
  }

  url = url.replace(/\/$/, ""); // remove a possible trailing-slash

  // PROVIDER
  let provider = existingConfig.project.repository?.provider;
  if (!provider || !gitProviders.includes(provider)) {
    // Try to guess from the URL
    provider =
      gitProviders.filter((p) => urlInfo.resource.includes(p)).pop() ||
      "generic";
  }

  // PATTERN
  let viewFileUriPattern =
    existingConfig.project.repository?.viewFileUriPattern;
  if (!viewFileUriPattern) {
    switch (provider) {
      case "gitlab":
        viewFileUriPattern = "/-/blob/%branch/%path";
        break;

      case "bitbucket":
        viewFileUriPattern = "/src/%branch/%path";
        break;

      case "github":
      default:
        viewFileUriPattern = "/blob/%branch/%path";
        break;
    }
  }

  return {
    url,
    provider,
    viewFileUriPattern
  };
}
