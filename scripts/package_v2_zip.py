from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "duitkuV2-update.zip"
INCLUDE = [
    "src",
    "public",
    "scripts",
    "supabase",
    "dist",
    ".env.example",
    ".gitignore",
    "index.html",
    "package-lock.json",
    "package.json",
    "PANDUAN_SETUP_DUITKU.md",
    "postcss.config.js",
    "README.md",
    "tailwind.config.js",
    "vercel.json",
    "vite.config.js",
]

if OUT.exists():
    OUT.unlink()

with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as archive:
    for item in INCLUDE:
        path = ROOT / item
        if not path.exists():
            continue
        files = [file for file in path.rglob("*") if file.is_file()] if path.is_dir() else [path]
        for file in files:
            archive.write(file, file.relative_to(ROOT).as_posix())

print(OUT)
print(OUT.stat().st_size)
