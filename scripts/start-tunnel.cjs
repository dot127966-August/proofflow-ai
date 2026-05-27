const fs = require("node:fs");
const path = require("node:path");
const lt = require("localtunnel");

async function main() {
  const outputPath = path.join(process.cwd(), "tunnel-url.txt");

  try {
    const tunnel =
      (await lt({ port: 3000, subdomain: "proofflow-ai-demo" }).catch(() => null)) ||
      (await lt({ port: 3000 }));

    fs.writeFileSync(outputPath, `${tunnel.url}\n`, "utf8");
    console.log(tunnel.url);

    tunnel.on("close", () => {
      try {
        fs.writeFileSync(outputPath, "", "utf8");
      } catch {}
      process.exit(0);
    });
  } catch (error) {
    fs.writeFileSync(
      outputPath,
      `ERROR: ${error instanceof Error ? error.message : String(error)}\n`,
      "utf8"
    );
    throw error;
  }
}

main();
