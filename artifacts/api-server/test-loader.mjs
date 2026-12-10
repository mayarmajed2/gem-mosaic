import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (err) {
      if (
        (specifier.startsWith("./") || specifier.startsWith("../")) &&
        !specifier.endsWith(".ts") &&
        !specifier.endsWith(".js") &&
        !specifier.endsWith(".mjs") &&
        context.parentURL
      ) {
        const candidate = `${specifier}.ts`;
        const resolvedUrl = new URL(candidate, context.parentURL);
        if (existsSync(fileURLToPath(resolvedUrl))) {
          return nextResolve(candidate, context);
        }
        const indexCandidate = `${specifier}/index.ts`;
        const resolvedIndexUrl = new URL(indexCandidate, context.parentURL);
        if (existsSync(fileURLToPath(resolvedIndexUrl))) {
          return nextResolve(indexCandidate, context);
        }
      }
      throw err;
    }
  },
});
