"""Rebuild the specific P40 hybrid from local BF16 and the public GSQ-RCO IQ3_S base."""

import argparse
import concurrent.futures as cf
import ctypes as C
import hashlib
import json
import math
import mmap
import struct
from pathlib import Path

d = Path(__file__).resolve().parent


def num(f, fmt):
    return struct.unpack("<" + fmt, f.read(struct.calcsize("<" + fmt)))[0]


def txt(f):
    return f.read(num(f, "Q")).decode()


def val(f, t):
    if t == 8:
        return txt(f)
    if t == 9:
        a = num(f, "I")
        n = num(f, "Q")
        for i in range(n):
            val(f, a)
        return n
    return num(f, "BbHhIif?xxQqd"[t])


def parse(src):
    with src.open("rb") as f:
        assert f.read(8) == b"GGUF\x03\0\0\0"
        n, k = num(f, "Q"), num(f, "Q")
        meta = {}
        addr = {}
        for i in range(k):
            key = txt(f)
            t = num(f, "I")
            addr[key] = (f.tell(), t)
            meta[key] = val(f, t)
        ts = {}
        for i in range(n):
            key = txt(f)
            shape = [num(f, "Q") for j in range(num(f, "I"))]
            ts[key] = (f.tell(), num(f, "I"), num(f, "Q"), shape)
        align = meta.get("general.alignment", 32)
        base = (f.tell() + align - 1) // align * align
        f.seek(0)
        header = bytearray(f.read(base))
    return meta, addr, ts, align, base, header


BASE_HASH = "646f88d3fc5837a5d1c2a5e698c26669c800ca3a693ad069301708849ea984a5"
WRITERS = {
    "attn_output": "self_attn.o_proj",
    "attn_gate": "self_attn.gate_proj",
    "ffn_down": "mlp.down_proj",
    "ffn_gate": "mlp.gate_proj",
    "ffn_up": "mlp.up_proj",
    "attn_q": "self_attn.q_proj",
}


def rebuild(bf16, src, output, dll, workers):
    with src.open("rb") as file:
        if hashlib.file_digest(file, "sha256").hexdigest() != BASE_HASH:
            raise ValueError("The base must be the reviewed ISTA-DASLab IQ3_S GGUF.")
    index = json.loads((bf16 / "model.safetensors.index.json").read_text())[
        "weight_map"
    ]
    meta, addr, ts, align, base, header = parse(src)
    offsets = [t[2] for t in ts.values()] + [src.stat().st_size - base]
    pos = addr["general.name"][0]
    title = b"Muse Glimmer Open GSQ-RCO N"
    table = []
    cur = 0
    for i, (key, (ptr, t, old, shape)) in enumerate(ts.items()):
        field = key.split(".")[2] if key.startswith("blk.") else ""
        # Keep RCO attention queries unless the source used a two-bit format.
        if field in WRITERS and (field != "attn_q" or t in (10, 16, 17, 22)):
            layer = key.split(".")[1]
            weight = f"model.language_model.layers.{layer}.{WRITERS[field]}.weight"
            t = 12
            n = math.prod(shape) // 256 * 144
        else:
            weight = None
            n = offsets[i + 1] - old
        struct.pack_into("<IQ", header, ptr, t, cur)
        table.append((weight, shape, old, cur, n))
        cur += (n + align - 1) // align * align
    header[pos : pos + 8 + len(meta["general.name"].encode())] = (
        struct.pack("<Q", len(title)) + title
    )
    header += bytes((-len(header)) % align)
    if len(header) + cur != 17548475904:
        raise ValueError("Unexpected Glimmer layout")
    fn = C.CDLL(str(dll.resolve())).convert
    fn.argtypes = [
        C.c_void_p,
        C.c_void_p,
        C.c_int,
        C.c_int,
        C.c_int,
        C.POINTER(C.c_double),
    ]
    partial = output.with_suffix(".partial")
    if output.exists():
        raise FileExistsError(output)
    with partial.open("x+b") as out, src.open("rb") as gg:
        out.write(header)
        out.truncate(len(header) + cur)
        with mmap.mmap(out.fileno(), 0) as dst:

            def convert(task):
                key, shape, _, offset, _ = task
                start = len(header) + offset
                if not key:
                    return (0, 0, 0)
                shard = (bf16 / index[key]).resolve()
                if not shard.is_relative_to(bf16.resolve()):
                    raise ValueError(key)
                with shard.open("rb") as f:
                    h = json.loads(f.read(int.from_bytes(f.read(8), "little")))
                    x = h[key]
                    a, b = x["data_offsets"]
                    rows, cols = x["shape"]
                    if (
                        x["dtype"] != "BF16"
                        or [cols, rows] != shape
                        or b - a != 2 * rows * cols
                    ):
                        raise ValueError(key)
                    f.seek(a, 1)
                    data = bytearray(b - a)
                    if f.readinto(data) != b - a:
                        raise EOFError(key)
                if key.endswith(".q_proj.weight"):
                    # Undo rotate-half storage for the interleaved 32 x 128 RoPE layout.
                    data = bytearray().join(
                        memoryview(data)[r * cols * 2 : (r + 1) * cols * 2]
                        for head in range(32)
                        for j in range(64)
                        for k in range(2)
                        for r in [head * 128 + k * 64 + j]
                    )
                stats = (C.c_double * 3)()
                if fn(
                    C.addressof(C.c_char.from_buffer(data)),
                    C.addressof(C.c_char.from_buffer(dst, start)),
                    rows,
                    cols,
                    12,
                    stats,
                ):
                    raise ValueError("Reconstruction check failed: " + key)
                return tuple(stats)

            for key, shape, old, offset, n in table:
                if key:
                    continue
                gg.seek(base + old)
                start = len(header) + offset
                if gg.readinto(memoryview(dst)[start : start + n]) != n:
                    raise EOFError(src)
            with cf.ThreadPoolExecutor(workers) as pool:
                energy, err, ref = map(sum, zip(*pool.map(convert, table)))
                print(
                    "Relative error, reference and fitted",
                    math.sqrt(ref / energy),
                    math.sqrt(err / energy),
                )
    partial.rename(output)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    for name in ("bf16", "src", "output", "dll"):
        cli.add_argument(name, type=Path)
    cli.add_argument("--workers", type=int, default=12)
    rebuild(**vars(cli.parse_args()))
