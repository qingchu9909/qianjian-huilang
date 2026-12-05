#!/usr/bin/env python3
"""把 src/ 里的外壳和脚本拼成一个 index.html（脚本共享同一个模块作用域，按文件名顺序拼接）。

页面里所有 __BUILD__ 换成站点文件内容的短哈希：贴图、three.js、字体的地址都带着它，
换过任何文件，老访客的浏览器缓存就自动失效。
"""
import glob, hashlib, os
here = os.path.dirname(os.path.abspath(__file__))
shell = open(os.path.join(here, 'src', 'shell.html'), encoding='utf-8').read()
parts = []
for f in sorted(glob.glob(os.path.join(here, 'src', '*.js'))):
    parts.append('/* ════ %s ════ */\n' % os.path.basename(f) + open(f, encoding='utf-8').read())
js = '\n'.join(parts)
assert '</script' not in js
out = shell.replace('/*__JS__*/', js)

h = hashlib.sha1(out.encode('utf-8'))
for pat in ('tex/*.jpg', 'tex/*.webp', 'vendor/*', 'fonts/*.woff2'):
    for f in sorted(glob.glob(os.path.join(here, pat))):
        h.update(os.path.relpath(f, here).replace(os.sep, '/').encode('utf-8'))
        h.update(open(f, 'rb').read())
build = h.hexdigest()[:10]
out = out.replace('__BUILD__', build)
assert '__BUILD__' not in out and '__SITE__' not in out

open(os.path.join(here, 'index.html'), 'w', encoding='utf-8').write(out)
print('index.html', len(out) // 1024, 'KB,', js.count('\n'), 'lines of script, build', build)
