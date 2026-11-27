import { NextRequest } from "next/server";
import {
  env,
  pipeline,
  RawImage,
  type BackgroundRemovalPipeline,
} from "@huggingface/transformers";

const MODEL_ID = "onnx-community/BiRefNet_lite-ONNX";
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;

type GlobalWithBgPipeline = typeof globalThis & {
  __bgRemoverPipeline?: Promise<BackgroundRemovalPipeline>;
};

const globalCache = globalThis as GlobalWithBgPipeline;

function getServerSegmenter(): Promise<BackgroundRemovalPipeline> {
  if (!globalCache.__bgRemoverPipeline) {
    env.allowLocalModels = false;
    globalCache.__bgRemoverPipeline = pipeline("background-removal", MODEL_ID, {
      dtype: "fp32",
    })
      .then((created) => created as BackgroundRemovalPipeline)
      .catch((err) => {
        globalCache.__bgRemoverPipeline = undefined;
        throw err;
      });
  }
  return globalCache.__bgRemoverPipeline;
}

/**
 * Warms up the server-side BiRefNet Lite background removal model.
 */
export async function GET(request: NextRequest) {
  // Touch request URL so Next.js Cache Components runs warmup at request time
  void request.nextUrl.searchParams;
  try {
    await getServerSegmenter();
    return Response.json({ ok: true, model: MODEL_ID });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to initialize AI model.";
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}

/**
 * Removes image background using BiRefNet Lite via Transformers.js + ONNX Runtime Node.
 */
export async function POST(request: NextRequest) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: "Expected multipart/form-data body." }, { status: 400 });
  }

  const fileEntry = formData.get("image");
  if (!(fileEntry instanceof Blob)) {
    return Response.json({ error: "Missing image file." }, { status: 400 });
  }

  if (fileEntry.size === 0 || fileEntry.size > MAX_IMAGE_BYTES) {
    return Response.json(
      { error: "Image must be between 1 byte and 20 MB." },
      { status: 413 },
    );
  }

  try {
    const [segmenter, inputImage] = await Promise.all([
      getServerSegmenter(),
      RawImage.fromBlob(fileEntry),
    ]);

    const output = await segmenter(inputImage);
    const resultImage = Array.isArray(output) ? output[0] : output;
    const pngBuffer = await resultImage.toSharp().png().toBuffer();

    return new Response(new Uint8Array(pngBuffer), {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Background removal failed on server.";
    return Response.json({ error: message }, { status: 500 });
  }
}
