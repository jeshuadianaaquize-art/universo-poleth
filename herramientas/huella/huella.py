# Genera imagenes/web/huella.webp: una huella dactilar sintética (no es de nadie).
# Método tipo SFinGe: un campo de orientaciones con dos núcleos y dos deltas, y
# filtros de Gabor repetidos desde puntos al azar hasta que crecen las crestas,
# con sus bifurcaciones y cortes naturales. Uso: python huella.py [salida]
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom
from numpy.fft import irfft2, rfft2

AN, AL, PERIODO, N = 512, 640, 17.0, 24
rng = np.random.default_rng(21)
y, x = np.mgrid[0:AL, 0:AN].astype(np.float32)
z = (x - AN / 2) / 256 + 1j * (AL * .47 - y) / 256
nucleos, deltas = [-.05 + .16j, .06 - .12j], [-.86 - .92j, .92 - .84j]
ang = sum(np.angle(z - d) for d in deltas) - sum(np.angle(z - n) for n in nucleos)
teta = .5 * -ang
teta = np.mod(teta + .10 * gaussian_filter(rng.standard_normal((AL, AN)), 60) * 60, np.pi)

k = 41; r = np.arange(k) - k // 2; ky, kx = np.meshgrid(r, r, indexing='ij'); filtros = []
for i in range(N):
    a = np.pi * i / N; u = kx * np.sin(a) + ky * np.cos(a)          # u: perpendicular a la cresta
    g = np.cos(2 * np.pi * u / PERIODO) * np.exp(-(kx**2 + ky**2) / (2 * 6.6**2)); g -= g.mean()
    m = np.zeros((AL, AN), np.float32); m[:k, :k] = g / np.abs(g).sum(); m = np.roll(m, (-(k // 2), -(k // 2)), (0, 1)); filtros.append(rfft2(m))
pos = teta / np.pi * N; i0 = np.floor(pos).astype(int) % N; f = (pos - np.floor(pos)).astype(np.float32); i1 = (i0 + 1) % N
img = np.where(rng.random((AL, AN)) < .004, 1., 0.) + .02 * rng.standard_normal((AL, AN))
for paso in range(26):
    F = rfft2(img); capas = np.stack([irfft2(F * h, (AL, AN)) for h in filtros]).astype(np.float32)
    v = np.take_along_axis(capas, i0[None], 0)[0] * (1 - f) + np.take_along_axis(capas, i1[None], 0)[0] * f
    img = np.tanh(v / (gaussian_filter(np.abs(v), 20) + 1e-5) * 1.6)

def nube(s): n = gaussian_filter(rng.standard_normal((AL, AN)), s); return n / n.std()
cresta = 1 / (1 + np.exp(-(img + .10 + .16 * nube(26) + .10 * nube(2.2)) * 7))          # grosor irregular
poros = np.zeros((AL, AN)); p = rng.random((AL, AN)) < .0030; poros[p & (img > .80)] = 1
cresta *= 1 - np.clip(gaussian_filter(poros, 1.35) * 13, 0, .85)
for (ax, ay, bx, by, w) in [(90, 455, 300, 500, 1.5), (330, 120, 420, 215, 1.2), (150, 520, 380, 560, 1.3)]:      # pliegues de la piel
    t = np.clip(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax)**2 + (by - ay)**2), 0, 1)
    d = np.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay) - 5 * np.sin(t * 5)); cresta *= 1 - .85 * np.exp(-(d / w)**2) * np.clip(np.sin(np.pi * t), 0, 1)**.4
presion = np.clip(.86 + .10 * nube(38) + .05 * nube(9), .45, 1)
ex, ey = (x - AN / 2) / 222, (y - AL * .49) / np.where(y < AL * .49, 296, 306)
borde = np.abs(ex)**2.35 + np.abs(ey)**2.25 + .035 * nube(14) + .02 * nube(3)
img = cresta * presion * np.clip((1 - borde) * 7, 0, 1)
Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).save(sys.argv[1] if len(sys.argv) > 1 else '../../imagenes/web/huella.webp', quality=82)
