"""Vachik voices from Python with ctypes (no compiler, no pip packages): needs the shared library (scripts/fetch.sh).

    python3 examples/python/vachik.py MODEL_DIR "नमस्ते, आप कैसे हैं?" out.wav

As a module:
    from vachik import Voice
    with Voice("vachik-anu-hindi-17K") as v:
        pcm = v.synth("नमस्ते")          # array('f'), 16 kHz mono, -1..1
The library is looked up in $VACHIK_LIB, then in vachik/lib/ of this repository."""
import array, ctypes, os, sys, wave
from pathlib import Path

SAMPLE_RATE = 16000


def _library():
    name = {"darwin": "libvachik_anu.dylib", "win32": "vachik_anu.dll"}.get(sys.platform, "libvachik_anu.so")
    root = Path(__file__).resolve().parents[2]
    for p in [os.environ.get("VACHIK_LIB"), root / "build" / name, root / "build/shared" / name, root / "vachik/lib" / name, name]:
        if p and (p == name or Path(p).exists()):
            return ctypes.CDLL(str(p))
    raise OSError(f"{name} not found: run scripts/fetch.sh or set VACHIK_LIB")


_lib = _library()
_c, _fpp, _ip = ctypes.c_char_p, ctypes.POINTER(ctypes.POINTER(ctypes.c_float)), ctypes.POINTER(ctypes.c_int)
for _kind in ("anu", "spanda"):
    getattr(_lib, f"vachik_{_kind}_load").restype = ctypes.c_void_p
    getattr(_lib, f"vachik_{_kind}_load").argtypes = [_c, _c, ctypes.c_size_t]
    getattr(_lib, f"vachik_{_kind}_free").restype = None
    getattr(_lib, f"vachik_{_kind}_free").argtypes = [ctypes.c_void_p]
    getattr(_lib, f"vachik_{_kind}_synth").restype = ctypes.c_int
    getattr(_lib, f"vachik_{_kind}_synth").argtypes = [ctypes.c_void_p, _c, ctypes.c_float, _fpp, _ip, _c, ctypes.c_size_t]
_lib.vachik_version.restype = ctypes.c_char_p
VERSION = _lib.vachik_version().decode()          # the version of the loaded library
_lib.vachik_free.restype = None
_lib.vachik_free.argtypes = [ctypes.c_void_p]


class Voice:
    """One Anu or Spanda voice (a model folder as downloaded from Hugging Face). Use one Voice per thread."""

    def __init__(self, model_dir):
        self._kind = "spanda" if (Path(model_dir) / "encoder.onnx").exists() else "anu"
        err = ctypes.create_string_buffer(512)
        self._h = getattr(_lib, f"vachik_{self._kind}_load")(os.fsencode(str(model_dir)), err, len(err))
        if not self._h:
            raise ValueError(err.value.decode("utf-8", "replace"))

    def synth(self, text, speed=0.0):
        """Text -> array('f') of 16 kHz mono samples. speed <= 0: the voice's default."""
        pcm, n, err = ctypes.POINTER(ctypes.c_float)(), ctypes.c_int(), ctypes.create_string_buffer(512)
        synth = getattr(_lib, f"vachik_{self._kind}_synth")
        if synth(self._h, text.encode("utf-8"), speed, ctypes.byref(pcm), ctypes.byref(n), err, len(err)):
            raise ValueError(err.value.decode("utf-8", "replace"))
        try:
            return array.array("f", pcm[: n.value])
        finally:
            _lib.vachik_free(pcm)

    def close(self):
        if self._h:
            getattr(_lib, f"vachik_{self._kind}_free")(self._h)
            self._h = None

    __enter__ = lambda self: self
    __exit__ = lambda self, *a: self.close()


def write_wav(path, pcm):
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SAMPLE_RATE)
        w.writeframes(array.array("h", (round(max(-1.0, min(1.0, x)) * 32767) for x in pcm)).tobytes())


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    with Voice(sys.argv[1]) as voice:
        samples = voice.synth(sys.argv[2])
    out = sys.argv[3] if len(sys.argv) > 3 else "out.wav"
    write_wav(out, samples)
    print(f"{out}: {len(samples) / SAMPLE_RATE:.2f} s")
