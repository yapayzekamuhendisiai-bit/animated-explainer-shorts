import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
// WebGL (Three.js) scenes need a GPU-capable backend in headless Chrome.
Config.setChromiumOpenGlRenderer("angle");
