import { GLTFLoader } from '/home/user/toon-runner/tools/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { RGBELoader } from '/home/user/toon-runner/tools/node_modules/three/examples/jsm/loaders/RGBELoader.js';
import * as SkeletonUtils from '/home/user/toon-runner/tools/node_modules/three/examples/jsm/utils/SkeletonUtils.js';
import { mergeGeometries } from '/home/user/toon-runner/tools/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
import * as CANNON from '/home/user/toon-runner/tools/node_modules/cannon-es/dist/cannon-es.js';
window.CANNON = CANNON; window.mergeGeometries = mergeGeometries; window.GLTFLoader = GLTFLoader; window.RGBELoader = RGBELoader; window.SkeletonUtils = SkeletonUtils;
