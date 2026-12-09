// Vachik voices from Go with cgo, linked statically (the result is one self-contained binary).
//
//	scripts/setup.sh                       # in the repository root: vachik/lib/libvachik_anu.a
//	cd examples/go && go build -o vachik-go . && ./vachik-go MODEL_DIR "नमस्ते, आप कैसे हैं?" out.wav
package main

/*
#cgo CFLAGS: -I${SRCDIR}/../../include
#cgo LDFLAGS: ${SRCDIR}/../../vachik/lib/libvachik_anu.a -lm
#include <stdlib.h>
#include "vachik_anu.h"
#include "vachik_spanda.h"
*/
import "C"

import (
	"encoding/binary"
	"errors"
	"fmt"
	"math"
	"os"
	"path/filepath"
	"unsafe"
)

const SampleRate = 16000

// Voice is one Anu or Spanda voice. Use one Voice per goroutine at a time.
type Voice struct {
	anu    *C.vachik_anu
	spanda *C.vachik_spanda
}

// Open loads a model folder as downloaded from Hugging Face (Spanda if it holds encoder.onnx, else Anu).
func Open(dir string) (*Voice, error) {
	cdir := C.CString(dir)
	defer C.free(unsafe.Pointer(cdir))
	var cerr [512]C.char
	v := &Voice{}
	if _, err := os.Stat(filepath.Join(dir, "encoder.onnx")); err == nil {
		v.spanda = C.vachik_spanda_load(cdir, &cerr[0], C.size_t(len(cerr)))
	} else {
		v.anu = C.vachik_anu_load(cdir, &cerr[0], C.size_t(len(cerr)))
	}
	if v.anu == nil && v.spanda == nil {
		return nil, errors.New(C.GoString(&cerr[0]))
	}
	return v, nil
}

// Synth turns text into 16 kHz mono samples (-1..1). speed <= 0: the voice's default.
func (v *Voice) Synth(text string, speed float32) ([]float32, error) {
	ctext := C.CString(text)
	defer C.free(unsafe.Pointer(ctext))
	var cerr [512]C.char
	var pcm *C.float
	var n, rc C.int
	if v.spanda != nil {
		rc = C.vachik_spanda_synth(v.spanda, ctext, C.float(speed), &pcm, &n, &cerr[0], C.size_t(len(cerr)))
	} else {
		rc = C.vachik_anu_synth(v.anu, ctext, C.float(speed), &pcm, &n, &cerr[0], C.size_t(len(cerr)))
	}
	if rc != 0 {
		return nil, errors.New(C.GoString(&cerr[0]))
	}
	defer C.vachik_free(unsafe.Pointer(pcm))
	out := make([]float32, int(n))
	copy(out, unsafe.Slice((*float32)(unsafe.Pointer(pcm)), int(n)))
	return out, nil
}

func (v *Voice) Close() {
	if v.anu != nil {
		C.vachik_anu_free(v.anu)
		v.anu = nil
	}
	if v.spanda != nil {
		C.vachik_spanda_free(v.spanda)
		v.spanda = nil
	}
}

func writeWav(path string, pcm []float32) error {
	f, err := os.Create(path)
	if err != nil {
		return err
	}
	defer f.Close()
	data := uint32(len(pcm) * 2)
	header := struct {
		Riff             [4]byte
		Size             uint32
		WaveFmt          [8]byte
		FmtSize          uint32
		Format, Channels uint16
		Rate, ByteRate   uint32
		Align, Bits      uint16
		Data             [4]byte
		DataSize         uint32
	}{[4]byte{'R', 'I', 'F', 'F'}, 36 + data, [8]byte{'W', 'A', 'V', 'E', 'f', 'm', 't', ' '}, 16, 1, 1, SampleRate, SampleRate * 2, 2, 16,
		[4]byte{'d', 'a', 't', 'a'}, data}
	if err := binary.Write(f, binary.LittleEndian, header); err != nil {
		return err
	}
	s := make([]int16, len(pcm))
	for i, x := range pcm {
		s[i] = int16(math.Round(float64(max(-1, min(1, x))) * 32767))
	}
	return binary.Write(f, binary.LittleEndian, s)
}

func main() {
	if len(os.Args) < 3 {
		fmt.Fprintln(os.Stderr, "usage: vachik-go MODEL_DIR \"text\" [out.wav]")
		os.Exit(2)
	}
	out := "out.wav"
	if len(os.Args) > 3 {
		out = os.Args[3]
	}
	v, err := Open(os.Args[1])
	if err == nil {
		defer v.Close()
		var pcm []float32
		if pcm, err = v.Synth(os.Args[2], 0); err == nil {
			if err = writeWav(out, pcm); err == nil {
				fmt.Printf("%s: %.2f s\n", out, float64(len(pcm))/SampleRate)
			}
		}
	}
	if err != nil {
		fmt.Fprintln(os.Stderr, "error:", err)
		os.Exit(1)
	}
}
