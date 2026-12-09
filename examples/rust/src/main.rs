//! Vachik voices from Rust: build.rs links the prebuilt library (scripts/fetch.sh), the FFI is declared here.
//!
//!     cd examples/rust && cargo run --release -- MODEL_DIR "नमस्ते, आप कैसे हैं?" out.wav
use std::ffi::{c_char, c_float, c_int, c_void, CStr, CString};
use std::io::Write;
use std::path::Path;

pub const SAMPLE_RATE: u32 = 16000;

#[repr(C)]
struct Anu { _private: [u8; 0] }
#[repr(C)]
struct Spanda { _private: [u8; 0] }

extern "C" {
    fn vachik_anu_load(path: *const c_char, err: *mut c_char, errlen: usize) -> *mut Anu;
    fn vachik_anu_free(v: *mut Anu);
    fn vachik_anu_synth(v: *mut Anu, text: *const c_char, speed: c_float, pcm: *mut *mut c_float, n: *mut c_int,
                        err: *mut c_char, errlen: usize) -> c_int;
    fn vachik_spanda_load(dir: *const c_char, err: *mut c_char, errlen: usize) -> *mut Spanda;
    fn vachik_spanda_free(v: *mut Spanda);
    fn vachik_spanda_synth(v: *mut Spanda, text: *const c_char, speed: c_float, pcm: *mut *mut c_float, n: *mut c_int,
                           err: *mut c_char, errlen: usize) -> c_int;
    fn vachik_free(p: *mut c_void);
}

enum Handle { Anu(*mut Anu), Spanda(*mut Spanda) }

/// One Anu or Spanda voice. Not `Sync`: use one `Voice` per thread.
pub struct Voice(Handle);

fn message(err: &[c_char]) -> String {
    unsafe { CStr::from_ptr(err.as_ptr()) }.to_string_lossy().into_owned()
}

impl Voice {
    /// A model folder as downloaded from Hugging Face (Spanda if it holds encoder.onnx, else Anu).
    pub fn open(dir: &str) -> Result<Voice, String> {
        let cdir = CString::new(dir).map_err(|e| e.to_string())?;
        let mut err = [0 as c_char; 512];
        let handle = if Path::new(dir).join("encoder.onnx").exists() {
            let p = unsafe { vachik_spanda_load(cdir.as_ptr(), err.as_mut_ptr(), err.len()) };
            if p.is_null() { return Err(message(&err)); }
            Handle::Spanda(p)
        } else {
            let p = unsafe { vachik_anu_load(cdir.as_ptr(), err.as_mut_ptr(), err.len()) };
            if p.is_null() { return Err(message(&err)); }
            Handle::Anu(p)
        };
        Ok(Voice(handle))
    }

    /// Text to 16 kHz mono samples (-1..1). speed <= 0: the voice's default.
    pub fn synth(&mut self, text: &str, speed: f32) -> Result<Vec<f32>, String> {
        let ctext = CString::new(text).map_err(|e| e.to_string())?;
        let mut err = [0 as c_char; 512];
        let (mut pcm, mut n) = (std::ptr::null_mut::<c_float>(), 0 as c_int);
        let rc = unsafe {
            match self.0 {
                Handle::Anu(p) => vachik_anu_synth(p, ctext.as_ptr(), speed, &mut pcm, &mut n, err.as_mut_ptr(), err.len()),
                Handle::Spanda(p) => vachik_spanda_synth(p, ctext.as_ptr(), speed, &mut pcm, &mut n, err.as_mut_ptr(), err.len()),
            }
        };
        if rc != 0 { return Err(message(&err)); }
        let out = unsafe { std::slice::from_raw_parts(pcm, n as usize) }.to_vec();
        unsafe { vachik_free(pcm as *mut c_void) };
        Ok(out)
    }
}

impl Drop for Voice {
    fn drop(&mut self) {
        unsafe {
            match self.0 {
                Handle::Anu(p) => vachik_anu_free(p),
                Handle::Spanda(p) => vachik_spanda_free(p),
            }
        }
    }
}

fn write_wav(path: &str, pcm: &[f32]) -> std::io::Result<()> {
    let mut f = std::io::BufWriter::new(std::fs::File::create(path)?);
    let data = pcm.len() as u32 * 2;
    f.write_all(b"RIFF")?;
    f.write_all(&(36 + data).to_le_bytes())?;
    f.write_all(b"WAVEfmt ")?;
    f.write_all(&16u32.to_le_bytes())?;
    f.write_all(&1u16.to_le_bytes())?;
    f.write_all(&1u16.to_le_bytes())?;
    f.write_all(&SAMPLE_RATE.to_le_bytes())?;
    f.write_all(&(SAMPLE_RATE * 2).to_le_bytes())?;
    f.write_all(&2u16.to_le_bytes())?;
    f.write_all(&16u16.to_le_bytes())?;
    f.write_all(b"data")?;
    f.write_all(&data.to_le_bytes())?;
    for x in pcm {
        f.write_all(&((x.clamp(-1.0, 1.0) * 32767.0).round() as i16).to_le_bytes())?;
    }
    f.flush()
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    if args.len() < 3 {
        eprintln!("usage: vachik-rs MODEL_DIR \"text\" [out.wav]");
        std::process::exit(2);
    }
    let out = args.get(3).map(String::as_str).unwrap_or("out.wav");
    let result = Voice::open(&args[1]).and_then(|mut v| v.synth(&args[2], 0.0));
    match result {
        Ok(pcm) => {
            write_wav(out, &pcm).expect("cannot write the WAV file");
            println!("{out}: {:.2} s", pcm.len() as f64 / SAMPLE_RATE as f64);
        }
        Err(e) => {
            eprintln!("error: {e}");
            std::process::exit(1);
        }
    }
}
