# Рендер кнопки и иконки: python tools/make-button.py, нужны numpy и Pillow
import numpy as np
from PIL import Image
N = 1600; OUT = 800
ax = (np.arange(N) + .5) / N * 2 - 1
X, Y = np.meshgrid(ax, -ax); R = np.hypot(X, Y) + 1e-9; T = np.arctan2(Y, X)
ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
AA = 1.5 / N * 2
inside = lambda r0: 1 - ss(r0 - AA, r0 + AA, R)
rng = np.random.default_rng(5)

def studio(nx, ny, nz, soft):
    """Отражение студии: большой софтбокс сверху, узкий слева снизу"""
    rx, ry = 2*nz*nx, 2*nz*ny
    top = ss(.30-soft, .30+soft, ry) * (1 - ss(.88-soft, .88+soft, ry)) * (1 - ss(.15, 1.0, np.abs(rx)))
    side = ss(-.95-soft, -.95+soft, rx) * (1 - ss(-.78-soft, -.78+soft, rx)) * (1 - ss(.5, .8, np.abs(ry+.1)))
    return .10 + .16*(ry+1)/2 + 1.0*top + .30*side

def normals(slope):  # slope = dz/dr
    k = 1/np.sqrt(1+slope**2); return -slope*X/R*k, -slope*Y/R*k, k

GOLD = np.array([1.0, .64, .24])
def gold(slope, brushed):
    nx, ny, nz = normals(slope)
    e = studio(nx, ny, nz, .28)
    lines = np.interp(R, np.linspace(0, 1.5, 2600), np.convolve(rng.normal(size=2600), [.25, .5, .25], 'same'))
    fan = .20 + .95*np.abs(np.cos(T-1.95))**9 + .42*np.abs(np.cos(T-.55))**14
    v = np.where(brushed, fan*(1+.07*lines), e*1.15 + .10)
    return (v[..., None]*GOLD + np.clip(v-.8, 0, 1)[..., None]*.22)

def save(rgb, a, name):
    rgb = np.clip(1-np.exp(-1.55*np.clip(rgb, 0, None)), 0, 1)**(1/1.7)
    im = np.dstack([rgb, a]); im[..., :3] *= im[..., 3:]
    s = N//OUT; im = im.reshape(OUT, s, OUT, s, 4).mean((1, 3))
    im[..., :3] /= np.maximum(im[..., 3:], 1e-6)
    out = Image.fromarray((np.clip(im, 0, 1)*255+.5).astype('u1'), 'RGBA')
    if name: out.save(name)
    return out

# Корпус: скруглённый край, шлифованная площадка с делениями, фаска внутрь, тёмный колодец
slope = np.zeros_like(R)
slope = np.where(R > .925, -2.6*(np.clip(R-.925, 0, None)/.055)**1.5, slope)
slope = np.where((R < .795), 1.5*((.795-R)/.035), slope)
base = gold(slope, (R >= .795) & (R <= .925))
step = 2*np.pi/60; idx = np.round(T/step); off = np.abs(T-idx*step)*R
major = np.mod(idx, 5) == 0
tick = (1-ss(np.where(major, .0055, .0028)-AA, np.where(major, .0055, .0028)+AA, off)) * ss(np.where(major, .822, .85)-AA, np.where(major, .822, .85)+AA, R) * (1-ss(.9-AA, .9+AA, R))
base = base*(1-.93*tick[..., None])
well = inside(.76)[..., None]
dark = (.004 + .03*ss(.70, .76, R)*ss(.1, -.9, Y/R))[..., None]*np.array([.8, .9, 1.1])
base = base*(1-well) + dark*well
baseimg = save(base, inside(.98), 'base.png')

# Колпачок: купол красной эмали с тонким золотым ободком
C = .715; q = np.clip(R/C, 0, 1)
sl = -.62*q - 1.9*np.clip((q-.86)/.14, 0, 1)**2
nx, ny, nz = normals(sl)
diff = np.clip(nx*-.25 + ny*.62 + nz*.74, 0, 1)
fres = .045 + .955*(1-nz)**5
refl = studio(nx, ny, nz, .13)
enamel = diff[..., None]**1.3*np.array([.74, .010, .010]) + (refl*(fres+.045))[..., None]*np.array([1, .80, .74])
rim = ss(.672-AA, .672+AA, R)[..., None]
cap = enamel*(1-rim) + gold(np.where(R > .69, -2.2*(R-.69)/.025, 2.0*(.69-R)/.018), np.zeros_like(R, bool))*rim
capimg = save(cap, inside(C), 'cap.png')

# Иконка: тот же предмет на фоне приложения, без прозрачности
bg = Image.new('RGBA', (OUT, OUT), '#0c1728')
def put(im, scale, dy=0):
    s = int(OUT*scale); im = im.resize((s, s), Image.LANCZOS); bg.alpha_composite(im, ((OUT-s)//2, (OUT-s)//2+dy))
put(baseimg, .9); put(capimg, .9)
bg.convert('RGB').resize((512, 512), Image.LANCZOS).save('icon.png')
