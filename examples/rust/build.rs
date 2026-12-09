// Links the prebuilt static library from ../../vachik/lib (scripts/setup.sh puts it there); VACHIK_LIB_DIR overrides the folder.
fn main() {
    let dir = std::env::var("VACHIK_LIB_DIR").unwrap_or_else(|_| format!("{}/../../vachik/lib", env!("CARGO_MANIFEST_DIR")));
    println!("cargo:rustc-link-search=native={dir}");
    println!("cargo:rustc-link-lib=static=vachik_anu");
    println!("cargo:rerun-if-env-changed=VACHIK_LIB_DIR");
    println!("cargo:rerun-if-changed={dir}/libvachik_anu.a");
}
