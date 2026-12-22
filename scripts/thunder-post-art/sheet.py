# contact sheet for eyeballing: blender -b -P sheet.py -- out.png cols files...
import bpy, sys, numpy as np
a = sys.argv[sys.argv.index('--') + 1:]; cols = int(a[1]); ims = []
for f in a[2:]:
    i = bpy.data.images.load(f); w, h = i.size; p = np.empty(w * h * 4, 'f4'); i.pixels.foreach_get(p); ims.append(p.reshape(h, w, 4)[::-1])
W = max(i.shape[1] for i in ims); H = max(i.shape[0] for i in ims); R = -(-len(ims) // cols); o = np.zeros((R * H, cols * W, 4), 'f4'); o[...] = (.35, .42, .4, 1)
for k, i in enumerate(ims):
    y, x = k // cols * H, k % cols * W; h, w = i.shape[:2]; al = i[..., 3:]; o[y:y+h, x:x+w, :3] = i[..., :3] * al + o[y:y+h, x:x+w, :3] * (1 - al)
im = bpy.data.images.new('o', cols * W, R * H); im.pixels.foreach_set(o[::-1].ravel()); im.filepath_raw = a[0]; im.file_format = 'PNG'; im.save()
