#!/usr/bin/env python3
"""从 tex/*.jpg 生成网页实际下载的 WebP：
   tex/<名>.webp    1024 像素的高清图（颜色、法线、粗糙度各用一档质量）
   tex/<名>.s.webp  512 像素的小图，先下它把楼搭起来，高清图到了再换
JPG 原图留着：解不了 WebP 的老浏览器还用它。改过任何一张 JPG，重跑一次这个脚本，再跑 build.py。
"""
import glob, os
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))
# 颜色图、法线图、粗糙度图的质量：粗糙度本身是细碎噪点，压狠一点看不出来
Q_HI = {'d': 86, 'n': 86, 'r': 78}
Q_LO = 55
LO = 512

total_hi = total_lo = 0
for src in sorted(glob.glob(os.path.join(here, 'tex', '*.jpg'))):
    name = os.path.basename(src)[:-4]
    kind = name.split('_')[1][0]
    im = Image.open(src)
    im.load()
    # 粗糙度只用一个通道
    im = im.convert('L') if kind == 'r' else im.convert('RGB')
    hi = os.path.join(here, 'tex', name + '.webp')
    im.save(hi, 'WEBP', quality=Q_HI[kind], method=6)
    lo = os.path.join(here, 'tex', name + '.s.webp')
    im.resize((LO, LO), Image.LANCZOS).save(lo, 'WEBP', quality=Q_LO, method=6)
    total_hi += os.path.getsize(hi)
    total_lo += os.path.getsize(lo)
    print('%-14s %4d KB  %3d KB' % (name, os.path.getsize(hi) // 1024, os.path.getsize(lo) // 1024))
print('高清 %d KB，小图 %d KB' % (total_hi // 1024, total_lo // 1024))
