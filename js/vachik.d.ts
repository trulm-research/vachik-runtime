export const SAMPLE_RATE: 16000;

type Bytes = ArrayBuffer | ArrayBufferView;

export class Voice {
  readonly family: "anu" | "spanda";
  readonly sampleRate: number;
  /** Text to 16 kHz mono samples (-1..1). speed <= 0: the voice's default. Throws an Error for text it cannot read. */
  synth(text: string, speed?: number): Float32Array;
  free(): void;
}

export class Engine {
  /** false for the Anu-only module (vachik-anu.wasm) */
  readonly hasSpanda: boolean;
  /** the engine's library version, e.g. "0.1.0" */
  readonly version: string | null;
  loadAnu(model: Bytes, configJson?: string | Bytes | null): Voice;
  loadSpanda(files: {
    encoder: Bytes; decoder: Bytes; conditioning: Bytes; vocoder_step: Bytes;
    config: string | Bytes; tokenizer: string | Bytes;
  }): Voice;
  /** Files by name: "model.safetensors" (+ "config.json"), or the Spanda folder's six files. */
  loadFiles(files: Record<string, Bytes>): Voice;
  /** Node.js / Deno / Bun: a model folder on disk. Browsers: a base URL (family "spanda" for a Spanda folder). */
  loadVoice(dir: string, family?: "anu" | "spanda" | null): Promise<Voice>;
}

export function loadEngine(
  source?: string | URL | Bytes | WebAssembly.Module,
  options?: { log?: (message: string) => void },
): Promise<Engine>;

/** Samples to the bytes of a 16-bit mono WAV file. */
export function encodeWav(pcm: Float32Array, sampleRate?: number): Uint8Array;
