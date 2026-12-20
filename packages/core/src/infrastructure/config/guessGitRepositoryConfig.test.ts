import fs from "fs";
import os from "os";
import path from "path";
import { guessGitRepositoryConfig } from "./guessGitRepositoryConfig";
import { Log4brainsConfig } from "./schema";

function makeConfig(url?: string): Log4brainsConfig {
  return {
    project: {
      name: "Test",
      tz: "UTC",
      adrFolder: "./docs/adr",
      ...(url ? { repository: { url } } : {})
    }
  };
}

describe("guessGitRepositoryConfig()", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "l4b-git-cfg-"));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("reads SSH origin URL from .git/config and converts it to HTTPS", () => {
    fs.mkdirSync(path.join(tmpDir, ".git"));
    fs.writeFileSync(
      path.join(tmpDir, ".git", "config"),
      [
        "[core]",
        "\trepositoryformatversion = 0",
        '[remote "origin"]',
        "\turl = git@github.com:thomvaill/log4brains.git",
        "\tfetch = +refs/heads/*:refs/remotes/origin/*"
      ].join("\n")
    );

    expect(guessGitRepositoryConfig(makeConfig(), tmpDir)).toEqual({
      url: "https://github.com/thomvaill/log4brains.git",
      provider: "github",
      viewFileUriPattern: "/blob/%branch/%path"
    });
  });

  it("ignores __proto__ sections without prototype pollution", () => {
    fs.mkdirSync(path.join(tmpDir, ".git"));
    fs.writeFileSync(
      path.join(tmpDir, ".git", "config"),
      [
        "[__proto__]",
        "\tpolluted = yes",
        '[remote "origin"]',
        "\turl = https://gitlab.com/org/repo"
      ].join("\n")
    );

    const result = guessGitRepositoryConfig(makeConfig(), tmpDir);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(result).toEqual({
      url: "https://gitlab.com/org/repo",
      provider: "gitlab",
      viewFileUriPattern: "/-/blob/%branch/%path"
    });
  });

  it("returns undefined when .git/config is missing and no URL is configured", () => {
    expect(guessGitRepositoryConfig(makeConfig(), tmpDir)).toBeUndefined();
  });
});
