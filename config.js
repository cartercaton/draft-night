// Draft Night settings. Fill these in once, then upload this file with index.html.
window.DRAFT_CONFIG = {
  // 1) Firebase: Project settings → Your apps → Web app → "SDK setup and configuration" → Config.
  //    Copy those values in here. databaseURL comes from Build → Realtime Database (top of the Data tab).
  firebase: {
    apiKey: "PASTE_HERE",
    authDomain: "PASTE_HERE",
    databaseURL: "PASTE_HERE",
    projectId: "PASTE_HERE",
    appId: "PASTE_HERE"
  },

  // 2) Optional: your Cloudflare Worker address (e.g. "https://draft-night-ai.yourname.workers.dev").
  //    Leave it empty to use the built-in categories and by-the-numbers grades.
  aiUrl: ""
};
