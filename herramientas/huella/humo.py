# Genera imagenes/web/misha_humo.webp a partir de una foto de Misha sin fondo.
# Mitad izquierda: distancia al borde de su silueta (128 = borde), que abajo se
# afina hasta un punto. Mitad derecha: luces y sombras de su carita y su ropa.
# Uso, desde la raíz: python herramientas/huella/humo.py
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_opening, distance_transform_edt, gaussian_filter, label

U, AN, AL = 560, 600, 700                                  # U píxeles = 1 = alto de la gatita
f = Image.open('imagenes/gato5.png').convert('RGBA'); esc = .70
corte = int(452 * esc); f = f.resize((int(f.width * esc), int(f.height * esc)), Image.LANCZOS)
a = np.asarray(f).astype(np.float32); alfa = a[..., 3] / 255; gris = (a[..., :3] @ [.3, .59, .11]) / 255
top, izq = int(AL - .10 * U - U), int(AN / 2 - 207 * esc)   # la nariz queda en el centro
forma = np.zeros((AL, AN)); luz = np.zeros((AL, AN)); h = min(corte, a.shape[0])
forma[top:top + h, izq:izq + a.shape[1]] = alfa[:h]; luz[top:top + h, izq:izq + a.shape[1]] = gris[:h] * alfa[:h]
m = binary_opening(forma > .5, iterations=5)                # fuera hilitos sueltos
lab, n = label(m); m = lab == (1 + np.argmax([np.sum(lab == i + 1) for i in range(n)]))
# De la ropita para abajo: una cola de humo que baja serpenteando hasta el punto
y0 = top + h - 40; fila = np.where(m[y0])[0]; l0, r0 = fila[0], fila[-1]; punta = AL - .10 * U
for y in range(y0, int(punta)):
    t = (y - y0) / (punta - y0); c = (l0 + r0) / 2 * (1 - t) + AN / 2 * t + 26 * np.sin(t * 6.0) * (1 - t); w = (r0 - l0) / 2 * (1 - t)**1.55 + 3
    m[y] = False; m[y, int(c - w):int(c + w) + 1] = True
m = gaussian_filter(m.astype(float), 3) > .5
d = np.where(m, distance_transform_edt(m), -distance_transform_edt(~m)); d = gaussian_filter(d, 1.2)
dist = np.clip(128 + d * 1.6, 0, 255)
peso = (forma > .5).astype(float) * m; loc = lambda s: gaussian_filter(luz * peso, s) / (gaussian_filter(peso, s) + 1e-3)
media = loc(34); var = np.sqrt(np.maximum(gaussian_filter((luz - media)**2 * peso, 34) / (gaussian_filter(peso, 34) + 1e-3), 1e-4))
det = np.clip(.50 + (gaussian_filter(luz, .7) - media) / var * .22 + (media - .45) * .35, 0, 1)
baja = np.clip((np.arange(AL)[:, None] - (y0 - 60)) / 60, 0, 1); pk = gaussian_filter(peso, 2) * (1 - baja); det = det * pk + .46 * (1 - pk)
Image.fromarray(np.concatenate([dist, det * 255], 1).astype(np.uint8)).save('imagenes/web/misha_humo.webp', quality=88)
ojo = lambda x, y: (round((izq + x * esc - AN / 2) / U, 3), round((AL - .10 * U - top - y * esc) / U, 3))
print('ojos', ojo(157, 170), ojo(262, 174))
