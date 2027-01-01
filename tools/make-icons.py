"""Gera favicon, ícones do app e o logo sem fundo a partir de design/logo-original.png.

Uso (na raiz do repositório, com Pillow instalado): python tools/make-icons.py
"""

from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'design' / 'logo-original.png'
APP = ROOT / 'app'
PAPER = (241, 228, 207, 255)  # --paper do styles.css
TRANSPARENT = (0, 0, 0, 0)
BACKGROUND_TOLERANCE = 30


def cut_out_logo():
    """Apaga o creme de fora da explosão e corta a sobra, deixando o logo com fundo transparente."""
    image = Image.open(SOURCE).convert('RGBA')
    width, height = image.size
    for corner in [(0, 0), (width - 1, 0), (0, height - 1), (width - 1, height - 1)]:
        if image.getpixel(corner)[3]:
            ImageDraw.floodfill(image, corner, TRANSPARENT, thresh=BACKGROUND_TOLERANCE)
    return image.crop(image.getbbox())


def place_on_square(logo, size, fill_ratio, background):
    """Centraliza o logo num quadrado; fill_ratio é quanto o maior lado dele ocupa."""
    scale = size * fill_ratio / max(logo.size)
    resized = logo.resize((round(logo.width * scale), round(logo.height * scale)), Image.LANCZOS)
    canvas = Image.new('RGBA', (size, size), background)
    canvas.alpha_composite(resized, ((size - resized.width) // 2, (size - resized.height) // 2))
    return canvas


def maskable_ratio(logo):
    """Maior ocupação que ainda cabe no círculo seguro (raio de 40% do lado) dos ícones maskable."""
    alpha = logo.getchannel('A').load()
    center_x, center_y = logo.width / 2, logo.height / 2
    farthest = max(
        ((x - center_x) ** 2 + (y - center_y) ** 2) ** 0.5
        for x in range(0, logo.width, 2)
        for y in range(0, logo.height, 2)
        if alpha[x, y] > 128
    )
    return 0.4 * max(logo.size) / farthest


def main():
    logo = cut_out_logo()
    for size in (192, 512):
        place_on_square(logo, size, 0.94, PAPER).convert('RGB').save(APP / f'icon-{size}.png', optimize=True)
    maskable = place_on_square(logo, 512, maskable_ratio(logo), PAPER)
    maskable.convert('RGB').save(APP / 'icon-maskable-512.png', optimize=True)
    place_on_square(logo, 180, 0.9, PAPER).convert('RGB').save(APP / 'apple-touch-icon.png', optimize=True)
    for size in (16, 32):
        place_on_square(logo, size, 1, TRANSPARENT).save(APP / f'favicon-{size}.png', optimize=True)
    place_on_square(logo, 48, 1, TRANSPARENT).save(APP / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
    place_on_square(logo, 480, 1, TRANSPARENT).quantize(128).save(APP / 'logo.png', optimize=True)


if __name__ == '__main__':
    main()
