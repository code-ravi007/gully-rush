import { GLTFLoader } from '../tools/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { RGBELoader } from '../tools/node_modules/three/examples/jsm/loaders/RGBELoader.js';
import * as SkeletonUtils from '../tools/node_modules/three/examples/jsm/utils/SkeletonUtils.js';
import { mergeGeometries } from '../tools/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
import * as CANNON from '../tools/node_modules/cannon-es/dist/cannon-es.js';
import { MeshoptDecoder } from '../tools/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
window.MeshoptDecoder = MeshoptDecoder; window.CANNON = CANNON; window.mergeGeometries = mergeGeometries; window.GLTFLoader = GLTFLoader; window.RGBELoader = RGBELoader; window.SkeletonUtils = SkeletonUtils;
