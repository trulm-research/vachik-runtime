/* SPDX-License-Identifier: Apache-2.0 */
/* vachik-c: a dependency-free C99 runtime for Vachik Anu voices (17-105 KB Hindi / Telugu text-to-speech, 16 kHz).
 *
 *   char err[256];
 *   vachik_anu *v = vachik_anu_load("vachik-anu-hindi-17K", err, sizeof err);     // folder or model.safetensors
 *   float *pcm; int n;
 *   if (vachik_anu_synth(v, "नमस्ते", 1.0f, &pcm, &n, err, sizeof err) == 0) { ...16 kHz mono float...; free(pcm); }
 *   vachik_anu_free(v);
 *
 * Output matches the Python runtime (vachik.anu.Anu) to float precision, including its seeded noise. */
#ifndef VACHIK_ANU_H
#define VACHIK_ANU_H
#include <stddef.h>

/* the library version (semantic versioning); tools/version.sh changes it, a release is the git tag vX.Y.Z */
#define VACHIK_VERSION_MAJOR 0
#define VACHIK_VERSION_MINOR 1
#define VACHIK_VERSION_PATCH 0
#define VACHIK_VERSION "0.1.0"
const char *vachik_version(void);                 /* the version of the library actually linked or loaded */

#define VACHIK_SAMPLE_RATE 16000
typedef struct vachik_anu vachik_anu;

vachik_anu *vachik_anu_load(const char *path, char *err, size_t errlen);
/* the same from memory (browsers, embedded): the model.safetensors bytes and the config.json text (or NULL); data may be freed after */
vachik_anu *vachik_anu_load_mem(const void *data, size_t n, const char *config_json, char *err, size_t errlen);
void vachik_anu_free(vachik_anu *v);
/* speed <= 0: the model's default (config.json "speed", else 1.0). *pcm is malloc'd; the caller frees it. 0 = ok, -1 = error. */
int vachik_anu_synth(vachik_anu *v, const char *text, float speed, float **pcm, int *n, char *err, size_t errlen);
/* free() for the buffers this library returns (Anu and Spanda): for callers that cannot reach the library's own C runtime
 * (other languages, a Windows DLL). In C, plain free() is the same thing. */
void vachik_free(void *p);

/* lower-level steps (used by the parity tests) */
int vachik_anu_tokens(const char *text, int *ids, int max_ids, char *err, size_t errlen);
int vachik_anu_features(vachik_anu *v, const int *ids, int n_ids, float speed, float **feats, int *n_frames, int **durations,
                        char *err, size_t errlen);                                  /* feats: n_frames x 20, durations: n_ids */
int vachik_anu_vocode(vachik_anu *v, const float *feats, int n_frames, float **pcm, int *n);
const char *vachik_anu_voice(const vachik_anu *v);
size_t vachik_anu_weight_bytes(const vachik_anu *v);

#endif
