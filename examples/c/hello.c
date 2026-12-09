/* Vachik from C: text -> 16 kHz mono samples -> hello.raw (32-bit float). After scripts/fetch.sh, from the repository root:
 *
 *   cc examples/c/hello.c -Ivachik/include vachik/lib/libvachik_anu.a -lm -o hello          (static: nothing to ship)
 *   ./hello path/to/vachik-anu-hindi-17K "नमस्ते, आप कैसे हैं?"
 *
 * Or against the shared library:  cc examples/c/hello.c -Ivachik/include -Lvachik/lib -lvachik_anu -lm -o hello
 * (then the library must be found at run time: LD_LIBRARY_PATH / DYLD_LIBRARY_PATH=vachik/lib, or next to the .exe).
 * Spanda voices: the same calls with the vachik_spanda_ prefix, from vachik_spanda.h. */
#include <stdio.h>
#include "vachik_anu.h"

int main(int argc, char **argv) {
    char err[512];
    if (argc < 3) { fprintf(stderr, "usage: hello MODEL_DIR \"text\"   (library version %s)\n", vachik_version()); return 2; }
    vachik_anu *voice = vachik_anu_load(argv[1], err, sizeof err);
    if (!voice) { fprintf(stderr, "error: %s\n", err); return 1; }
    float *pcm; int n;
    if (vachik_anu_synth(voice, argv[2], 0, &pcm, &n, err, sizeof err)) { fprintf(stderr, "error: %s\n", err); vachik_anu_free(voice); return 1; }
    FILE *f = fopen("hello.raw", "wb");
    if (f) { fwrite(pcm, sizeof(float), (size_t)n, f); fclose(f); }
    printf("hello.raw: %d samples, %.2f s at %d Hz\n", n, (double)n / VACHIK_SAMPLE_RATE, VACHIK_SAMPLE_RATE);
    vachik_free(pcm);                                      /* buffers from the library are released by the library */
    vachik_anu_free(voice);
    return 0;
}
