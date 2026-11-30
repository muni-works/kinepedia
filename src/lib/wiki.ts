// Where the records live and how to edit them. Every record is a file in the repo;
// editing a page means editing that file through a pull request.
import { execFileSync } from "node:child_process";

import { SITE } from "./site";

export const REPO = SITE.repo;
export const BRANCH = SITE.branch;
export const LICENSE_URL = "https://creativecommons.org/licenses/by-sa/4.0/";

const gh = `https://github.com/${REPO}`;
export const editUrl = (path: string) => `${gh}/edit/${BRANCH}/${path}`;
export const historyUrl = (path: string) => `${gh}/commits/${BRANCH}/${path}`;
export const fileUrl = (path: string) => `${gh}/blob/${BRANCH}/${path}`;
// a file opens in GitHub's editor; a folder opens its listing, where a new file can be added
export const editHref = (path: string) => (/\.\w+$/.test(path) ? editUrl(path) : `${gh}/tree/${BRANCH}/${path}`);

// a pre-filled correction issue (see .github/ISSUE_TEMPLATE/correction.yml)
export const correctionUrl = (fields: { record: string; field?: string; current?: string }) => {
  const q = new URLSearchParams({ template: "correction.yml", title: `Correction: ${fields.record}${fields.field ? ` · ${fields.field}` : ""}`, record: fields.record });
  if (fields.field) q.set("field", fields.field);
  if (fields.current) q.set("current", fields.current);
  return `${gh}/issues/new?${q.toString()}`;
};

// last edit and contributor count from git, read at build time; empty when the file is not committed yet
const git = (args: string[]) => {
  try {
    return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "";
  }
};
export const fileHistory = (path: string) => {
  const last = git(["log", "-1", "--format=%cs", "--", path]);
  const authors = new Set(git(["log", "--format=%an", "--", path]).split("\n").filter(Boolean));
  return { lastEdited: last || null, contributors: authors.size };
};
