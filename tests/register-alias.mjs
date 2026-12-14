import { register } from "node:module";
import { pathToFileURL } from "node:url";

const rootUrl = pathToFileURL(process.cwd() + "/").href;

const hookSource = `
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const rootUrl = ${JSON.stringify(rootUrl)};
const rootDir = fileURLToPath(rootUrl);

function resolveTarget(specifier) {
  let candidate;
  if (specifier.startsWith("@/")) {
    candidate = path.join(rootDir, specifier.slice(2));
  } else {
    return null;
  }
  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return pathToFileURL(candidate).href;
  }
  for (const ext of [".ts", ".tsx", ".js", ".mjs"]) {
    if (fs.existsSync(candidate + ext)) {
      return pathToFileURL(candidate + ext).href;
    }
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  const mapped = resolveTarget(specifier);
  if (mapped) {
    return nextResolve(mapped, context);
  }
  if ((specifier.startsWith("./") || specifier.startsWith("../")) && !path.extname(specifier) && context.parentURL?.startsWith("file:")) {
    const parentDir = path.dirname(fileURLToPath(context.parentURL));
    const base = path.resolve(parentDir, specifier);
    for (const ext of [".ts", ".tsx", ".js", ".mjs"]) {
      if (fs.existsSync(base + ext)) {
        return nextResolve(pathToFileURL(base + ext).href, context);
      }
    }
  }
  return nextResolve(specifier, context);
}
`;

register("data:text/javascript," + encodeURIComponent(hookSource));
