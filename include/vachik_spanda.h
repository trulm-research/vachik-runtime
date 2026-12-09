/* SPDX-License-Identifier: Apache-2.0 */
/* Vachik Spanda voices (PiVo-style acoustic model + FARGAN vocoder, 1M / 5M) in C99, read straight from the Hugging Face
 * folders (encoder.onnx, decoder.onnx, conditioning.onnx, vocoder_step.onnx, config.json, tokenizer.json): no ONNX Runtime.
 *   vachik_spanda *v = vachik_spanda_load("vachik-spanda-hindi-1M", err, sizeof err);
 *   vachik_spanda_synth(v, "नमस्ते", 0, &pcm, &n, err, sizeof err);  ... free(pcm); vachik_spanda_free(v); */
#ifndef VACHIK_SPANDA_H
#define VACHIK_SPANDA_H
#include <stddef.h>

typedef struct vachik_spanda vachik_spanda;

vachik_spanda *vachik_spanda_load(const char *dir, char *err, size_t errlen);
/* the same from memory: graphs = encoder, decoder, conditioning, vocoder_step .onnx bytes (copied); the two JSON texts */
vachik_spanda *vachik_spanda_load_mem(const void *const graphs[4], const size_t sizes[4], const char *config_json,
                                      const char *tokenizer_json, char *err, size_t errlen);
void vachik_spanda_free(vachik_spanda *v);
/* whole text: split into sentences (. ? ! ।), 0.25 s between them, like the Python runtime. speed <= 0: 1.0 */
int vachik_spanda_synth(vachik_spanda *v, const char *text, float speed, float **pcm, int *n, char *err, size_t errlen);
/* one sentence's decoder features (n_frames x 20, before sharpening) - parity tests */
int vachik_spanda_features(vachik_spanda *v, const char *text, float speed, float **feats, int *n_frames, char *err, size_t errlen);
const char *vachik_spanda_voice(const vachik_spanda *v);
size_t vachik_spanda_param_count(const vachik_spanda *v);

#endif
