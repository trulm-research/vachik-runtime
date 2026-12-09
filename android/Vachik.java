package org.vachik;

import java.nio.charset.StandardCharsets;

/**
 * Vachik voices for Java / Kotlin (Android and desktop JVMs), over the JNI library libvachik_jni.
 * Android: copy this file to app/src/main/java/org/vachik/ and the libvachik_jni.so files (one per ABI) to
 * app/src/main/jniLibs/ABI/. The class must stay in the package org.vachik: the library's JNI functions carry that name.
 *
 * <pre>
 *   try (Vachik voice = Vachik.open(modelDir.getPath())) {          // a model folder on disk
 *       float[] pcm = voice.synth("नमस्ते", 0f);                     // 16 kHz mono, -1..1: AudioTrack ENCODING_PCM_FLOAT
 *   }
 * </pre>
 * Errors (unreadable model, text the front end refuses) are thrown as IllegalArgumentException.
 */
public final class Vachik implements AutoCloseable {
    public static final int SAMPLE_RATE = 16000;

    static { System.loadLibrary("vachik_jni"); }

    private long handle;

    private Vachik(long handle) { this.handle = handle; }

    /** A model folder on disk as downloaded from Hugging Face: Anu (model.safetensors) or Spanda (encoder.onnx ...). */
    public static Vachik open(String modelDir) {
        return new Vachik(nativeOpen(modelDir.getBytes(StandardCharsets.UTF_8)));
    }

    /** An Anu voice from memory, e.g. read from assets: the model.safetensors bytes and the config.json text (or null). */
    public static Vachik openAnu(byte[] safetensors, String configJson) {
        return new Vachik(nativeOpenAnu(safetensors, configJson == null ? null : configJson.getBytes(StandardCharsets.UTF_8)));
    }

    /** Text to 16 kHz mono samples. speed &lt;= 0: the voice's default. One call at a time per voice. */
    public synchronized float[] synth(String text, float speed) {
        if (handle == 0) throw new IllegalStateException("closed");
        return nativeSynth(handle, text.getBytes(StandardCharsets.UTF_8), speed);
    }

    @Override public synchronized void close() {
        if (handle != 0) { nativeClose(handle); handle = 0; }
    }

    private static native long nativeOpen(byte[] path);
    private static native long nativeOpenAnu(byte[] model, byte[] configOrNull);
    private static native float[] nativeSynth(long handle, byte[] text, float speed);
    private static native void nativeClose(long handle);
}
