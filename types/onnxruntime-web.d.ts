declare module "onnxruntime-web" {
  import * as ort from "./node_modules/onnxruntime-web/types";
  export = ort;
}

declare module "onnxruntime-web/webgpu" {
  import * as ort from "onnxruntime-web";
  export = ort;
}
