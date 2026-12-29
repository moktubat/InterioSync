// Fails fast with a clear message when the wrong Node version would run the app.
const [major] = process.versions.node.split(".").map(Number);
if (major !== 24) {
  console.error(
    `\n  Jamspace OS needs Node 24, but this is Node ${process.versions.node}.\n` +
      `  Run:  nvm use      (reads .nvmrc)   then try again.\n` +
      `  No nvm?  Install Node 24 LTS from https://nodejs.org\n`,
  );
  process.exit(1);
}
