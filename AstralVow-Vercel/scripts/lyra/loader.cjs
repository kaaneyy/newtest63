// Run with esbuild@0.25.0 and three@0.160.0 installed via NODE_PATH.
// Reuse the global WebGL library that powers the arena.
const { build } = require("esbuild");
const path = require("node:path");
const root = path.dirname(require.resolve("three"));
build({
  stdin: {
    contents: `export {GLTFLoader} from './loaders/GLTFLoader.js';
               export {clone} from './utils/SkeletonUtils.js';`,
    resolveDir: path.resolve(root, "../examples/jsm"),
  },
  bundle: true,
  minify: true,
  globalName: "AstralGLTF",
  banner: { js: "/* Three.js r160 GLTFLoader and SkeletonUtils | MIT | see licenses/three.txt */" },
  outfile: path.resolve(__dirname,"../../public/vendor/gltf.min.js"),
  plugins: [{
    name: "shared-three",
    setup(builder) {
      builder.onResolve({filter:/^three$/}, () => ({path:"three",namespace:"global"}));
      builder.onLoad({filter:/.*/,namespace:"global"}, () => ({contents:"module.exports = globalThis.THREE;"}));
    }
  }]
});
