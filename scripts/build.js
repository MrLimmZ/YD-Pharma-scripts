// scripts/build.js — esbuild: production build, watch, or dev server.
//   node scripts/build.js           -> minified main.js + main.css
//   node scripts/build.js --serve   -> dev server on :4710 with live reload

const esbuild = require("esbuild");
const { sassPlugin } = require("esbuild-sass-plugin");
const sass = require("sass");
const fs = require("fs");

// CSS à coller dans l'embed Webflow « Global Styles » (voir src/styles/embed.scss)
// Compile un fichier SCSS en <style> prêt à coller dans un embed Webflow
function writeEmbed(src, out, name) {
  const css = sass.compile(src, { style: "compressed" }).css;
  const html = `<style>\n${css}\n</style>\n`;
  fs.writeFileSync(out, html);
  console.log(`✅ Embed ${name} : ${out} (${html.length} caractères, limite Webflow 50 000)`);
}

function buildEmbed() {
  writeEmbed("src/styles/embed.scss", "webflow/global-styles-embed.html", "Global Styles");
  writeEmbed("src/styles/embed-grain.scss", "webflow/grain-styles-embed.html", "Grain (composants)");
}

const isWatch = process.argv.includes("--watch");
const isServe = process.argv.includes("--serve");
const isDev = isWatch || isServe;

async function run() {
  buildEmbed();
  const ctx = await esbuild.context({
    entryPoints: [
      { in: "src/index.js", out: "main" },
      { in: "src/styles/main.scss", out: "main" },
    ],
    bundle: true,
    outdir: ".",
    minify: !isDev,
    sourcemap: isDev,
    target: ["es2018"],
    legalComments: "none",
    define: { __BUILD_DATE__: JSON.stringify(new Date().toISOString().slice(0, 16).replace("T", " ")) },
    logLevel: "info",
    plugins: [sassPlugin()],
  });

  if (isServe) {
    await ctx.watch();
    const { host, port } = await ctx.serve({
      servedir: ".",
      port: 4710,
      cors: { origin: "*" },
    });

    const displayHost = host && host !== "0.0.0.0" ? host : "localhost";
    console.log(`\n✅ Dev server sur http://${displayHost}:${port}`);
    console.log(`   → http://${displayHost}:${port}/main.css`);
    console.log(`   → http://${displayHost}:${port}/main.js`);
    console.log(`   → Live reload actif sur http://${displayHost}:${port}/esbuild\n`);
    console.log('Astuce : lance ensuite "npx cloudflared tunnel --url http://localhost:4710"');
    console.log("pour tester depuis ton site .webflow.io (staging).\n");
  } else if (isWatch) {
    await ctx.watch();
    console.log("Watching...");
  } else {
    await ctx.rebuild();
    await ctx.dispose();
    console.log("✅ Build terminé : main.js + main.css");
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});