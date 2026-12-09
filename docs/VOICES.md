# Voices

The engine contains no voice. Voices are model folders published at https://huggingface.co/viswamaicoe, downloaded
separately and passed to the engine as a folder (`-m` on the command line, `load` in the libraries).

## Supported voices

Two families are supported. **Anu** voices are one tiny file; **Spanda** voices are four small ONNX graphs and sound
clearer. All output is 16 kHz mono.

| Voice (repository under `viswamaicoe/`) | Family | Language | Model size | Licence |
|---|---|---|---|---|
| `vachik-anu-hindi-17K` | Anu | Hindi | 17.2 KB | CC-BY-4.0 |
| `vachik-anu-hindi-26K-binary` | Anu | Hindi | 25.3 KB | CC-BY-4.0 |
| `vachik-anu-hindi-53K` | Anu | Hindi | 52.2 KB | CC-BY-4.0 |
| `vachik-anu-hindi-105K-binary` | Anu | Hindi | 102.3 KB | CC-BY-4.0 |
| `vachik-anu-telugu-17K` | Anu | Telugu | 17.2 KB | CC-BY-4.0 |
| `vachik-anu-telugu-53K` | Anu | Telugu | 52.2 KB | CC-BY-4.0 |
| `vachik-spanda-hindi-1M` | Spanda | Hindi | 947 KB | CC-BY-4.0 |
| `vachik-spanda-hindi-5M` | Spanda | Hindi | 5.2 MB | CC-BY-4.0 |
| `vachik-spanda-hindi-callcentre-1M` | Spanda | Hindi | 947 KB | CC-BY-4.0 |
| `vachik-spanda-hindi-callcentre-5M` | Spanda | Hindi | 5.2 MB | CC-BY-4.0 |
| `vachik-spanda-telugu-callcentre-1M` | Spanda | Telugu | 947 KB | CC-BY-4.0 |
| `vachik-spanda-telugu-callcentre-5M` | Spanda | Telugu | 5.2 MB | CC-BY-4.0 |

Text must be in Devanagari (Hindi), Telugu or Kannada script; Kannada script is read with the Telugu sounds. The licence
of each voice is stated on its Hugging Face page and applies to anything you ship that contains the voice.

## Not supported

| Repository | Why |
|---|---|
| `vachik-spanda-english-1M`, `vachik-spanda-english-5M` | the engine has no English text front end: Latin-script text is refused |
| `vachik-bhava-indic-82M`, `vachik-bhava-indic-82M-full` | a different, much larger model family; use the Python `vachik` package |
| `vachik-tts-sample` | a sample collection, not a model folder |

## Downloading

```bash
scripts/fetch_voice.sh vachik-anu-hindi-17K vachik-spanda-hindi-1M     # into models/NAME/
scripts/fetch_voice.sh demo                                            # the voices the browser demo pages embed
scripts/fetch_voice.sh all                                             # every supported voice, about 19 MB
```

The script needs only `curl` and fetches just the files the engine reads. With the Hugging Face tool instead:
`hf download viswamaicoe/vachik-anu-hindi-17K --local-dir models/vachik-anu-hindi-17K`. Or download by hand from the
voice's "Files" page:

| Family | Files the engine reads |
|---|---|
| Anu | `model.safetensors` (and `config.json`, optional) |
| Spanda | `encoder.onnx`, `decoder.onnx`, `conditioning.onnx`, `vocoder_step.onnx`, `config.json`, `tokenizer.json` |

## Using a voice

```bash
vachik-anu -m models/vachik-anu-hindi-17K -o out.wav "नमस्ते, आप कैसे हैं?"
vachik-anu -m models/vachik-spanda-telugu-callcentre-1M -o out.wav "నమస్కారం, మీకు ఎలా సహాయం చేయగలను?"
```

The same folder path goes to every library wrapper: see [INTEGRATION.md](INTEGRATION.md). A folder holding
`encoder.onnx` is loaded as Spanda, anything else as Anu.

## Voices in the browser demo

`web/build.py MODELS_DIR OUT.html` embeds `vachik-anu-hindi-17K`, `-hindi-53K`, `-hindi-105K-binary`, `-telugu-17K` and
`-telugu-53K`. With `--spanda` it embeds `vachik-spanda-hindi-1M`, `vachik-spanda-hindi-callcentre-1M`,
`vachik-spanda-telugu-callcentre-1M`, `vachik-anu-hindi-17K` and `vachik-anu-telugu-17K`. `scripts/fetch_voice.sh demo`
downloads exactly these; `MODELS_DIR` is then `models`.
