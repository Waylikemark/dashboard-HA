// The version for people (package.json, see CHANGELOG.md) and the code of this exact build. The code comes from the content of the
// file, so it can only be in its name (calm-dashboard-app-1.7.0-a1b2c3d4.js), see vite.config.js. Not there in test mode.
export function versionText(version, url) {
  const build = /-([0-9a-f]{8})\.js(?:[?#]|$)/.exec(url)?.[1];
  return build ? `${version} (${build})` : version;
}

export const VERSION = versionText(__VERSION__, import.meta.url);
