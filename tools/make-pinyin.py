"""src/pinyin-table.ts: which characters are read how, without tones. Claude Code, 2026-12-26

python3 -I tools/make-pinyin.py <folder with kMandarin_8105.txt and kXHC1983.txt>
Both files are from https://github.com/mozillazg/pinyin-data (MIT, vendor/pinyin-data/LICENSE), commit 5294a278.
The characters are the 8105 of the first; the readings are those of both, all of them: 重 is chong and zhong."""
import sys, unicodedata
from pathlib import Path

def read(path):
    out = {}
    for line in path.read_text("utf-8").splitlines():
        line = line.split("#")[0].strip()
        if not line: continue
        code, sounds = line.split(":")
        out[chr(int(code[2:], 16))] = [plain(s) for s in sounds.strip().split(",")]
    return out

def plain(s):
    s = unicodedata.normalize("NFD", s.strip()).replace("ü", "v")
    return "".join(c for c in s if c.isascii() and c.isalpha())

folder = Path(sys.argv[1])
common, more = read(folder / "kMandarin_8105.txt"), read(folder / "kXHC1983.txt")
by_sound = {}
for c, sounds in common.items():
    for s in dict.fromkeys(sounds + more.get(c, [])):
        if s: by_sound.setdefault(s, []).append(c)
lines = "\n".join(s + "".join(sorted(by_sound[s])) for s in sorted(by_sound))
Path(__file__).parent.parent.joinpath("src/pinyin-table.ts").write_text(
    "// Made by tools/make-pinyin.py from https://github.com/mozillazg/pinyin-data (MIT, vendor/pinyin-data/LICENSE). Not by hand.\n"
    "/** A line for each sound: the letters, then the characters read like that. ü is v. */\n"
    f"export const SOUNDS = `{lines}`;\n", "utf-8")
print(len(common), "characters,", len(by_sound), "sounds")
