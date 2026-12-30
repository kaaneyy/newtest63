const pictures = {};
const imagePaths = {
  coast: "assets/characters/coast.webp",
  units: "assets/characters/idle-main.webp",
  more: "assets/characters/idle-extra.webp",
  hurt: "assets/characters/hurt.webp",
  wind: "assets/characters/windup.webp",
  strike: "assets/characters/strike.webp",
  guard: "assets/characters/guard.webp",
  leap: "assets/characters/leap.webp",
  faces: "assets/characters/portraits.webp",
  battle: "assets/scenes/colosseum.webp",
};
for (const [name, path] of Object.entries(imagePaths)) {
  const img = new Image();
  pictures[name] = img;
  img.src = path;
}
// Load combat art alongside the lobby. Delay the battle clock on slow connections.
let artReady = false;
Promise.all(Object.values(pictures).map((img) => img.decode()))
  .then(() => {
    artReady = true;
  })
  .catch(() => {
    artReady = true;
    toast("Some artwork could not load. Refresh to retry.");
  });
