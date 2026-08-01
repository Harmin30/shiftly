import os
import base64
from PIL import Image

project_root = "/Users/apple/Desktop/shiftly"
public_dir = os.path.join(project_root, "public")
icons_dir = os.path.join(public_dir, "icons")

# Primary master image stored directly in project repository
master_path = os.path.join(public_dir, "app-icon-master.png")

# Fallback to brain media artifact if project master file does not exist yet
if not os.path.exists(master_path):
    artifact_master = "/Users/apple/.gemini/antigravity-ide/brain/075c77f9-4791-4e4a-8164-e742d6c80b75/media__1785558755966.png"
    if os.path.exists(artifact_master):
        master_path = artifact_master

if not os.path.exists(master_path):
    raise FileNotFoundError(f"Master image file not found at {master_path}")

img = Image.open(master_path).convert("RGBA")
print(f"Loaded master logo from {master_path} (size: {img.size})")

os.makedirs(icons_dir, exist_ok=True)

# List of target files to generate
targets = [
    # Root public/ targets
    (os.path.join(public_dir, "android-chrome-192x192.png"), (192, 192)),
    (os.path.join(public_dir, "android-chrome-512x512.png"), (512, 512)),
    (os.path.join(public_dir, "apple-touch-icon.png"), (180, 180)),
    (os.path.join(public_dir, "favicon-16x16.png"), (16, 16)),
    (os.path.join(public_dir, "favicon-32x32.png"), (32, 32)),
    (os.path.join(public_dir, "favicon-48x48.png"), (48, 48)),

    # public/icons/ subfolder targets
    (os.path.join(icons_dir, "icon-16x16.png"), (16, 16)),
    (os.path.join(icons_dir, "icon-32x32.png"), (32, 32)),
    (os.path.join(icons_dir, "icon-48x48.png"), (48, 48)),
    (os.path.join(icons_dir, "icon-72x72.png"), (72, 72)),
    (os.path.join(icons_dir, "icon-96x96.png"), (96, 96)),
    (os.path.join(icons_dir, "icon-128x128.png"), (128, 128)),
    (os.path.join(icons_dir, "icon-144x144.png"), (144, 144)),
    (os.path.join(icons_dir, "icon-152x152.png"), (152, 152)),
    (os.path.join(icons_dir, "icon-180x180.png"), (180, 180)),
    (os.path.join(icons_dir, "apple-touch-icon.png"), (180, 180)),
    (os.path.join(icons_dir, "icon-192x192.png"), (192, 192)),
    (os.path.join(icons_dir, "icon-256x256.png"), (256, 256)),
    (os.path.join(icons_dir, "icon-384x384.png"), (384, 384)),
    (os.path.join(icons_dir, "icon-512x512.png"), (512, 512)),
    (os.path.join(icons_dir, "icon-1024x1024.png"), (1024, 1024)),
    (os.path.join(icons_dir, "icon-maskable-192x192.png"), (192, 192)),
    (os.path.join(icons_dir, "icon-maskable-512x512.png"), (512, 512)),
]

for dest_path, size in targets:
    resized = img.resize(size, Image.Resampling.LANCZOS)
    resized.save(dest_path, "PNG")
    print(f"Generated {os.path.relpath(dest_path, project_root)} ({size[0]}x{size[1]})")

# Save project copy as master logo file for repository
project_master_copy = os.path.join(public_dir, "app-icon-master.png")
if master_path != project_master_copy:
    img.save(project_master_copy, "PNG")
    print(f"Saved master logo copy to {os.path.relpath(project_master_copy, project_root)}")

# Generate favicon.ico with multi-resolution sizes
ico_path = os.path.join(public_dir, "favicon.ico")
ico_img = img.resize((32, 32), Image.Resampling.LANCZOS)
ico_img.save(ico_path, format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])
print(f"Generated {os.path.relpath(ico_path, project_root)} (ICO multi-resolution)")

# Generate favicon.svg linking high-res PNG data URL
png_512_path = os.path.join(public_dir, "android-chrome-512x512.png")
with open(png_512_path, "rb") as f:
    b64_data = base64.b64encode(f.read()).decode("utf-8")

svg_content = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <image href="data:image/png;base64,{b64_data}" width="512" height="512"/>
</svg>'''

svg_path = os.path.join(public_dir, "favicon.svg")
with open(svg_path, "w", encoding="utf-8") as f:
    f.write(svg_content)
print(f"Generated {os.path.relpath(svg_path, project_root)} (SVG vector wrapper)")

print("All PWA icon assets generated cleanly from master uploaded logo.")
