#!/bin/sh
# 重新生成 index.html，只把网页用得到的文件拷进一个干净的临时目录，发布到 Cloudflare Pages 的 qianjian-huilang 项目。
# src/、.git、脚本这些不上传。第一次用先跑 npx wrangler@4.170.0 login。
# 钉在 4.170.0：更新的 wrangler 会把 Pages 项目改走 Workers 的流程。
set -e
cd "$(dirname "$0")"
python3 build.py
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
cp -R index.html _headers icon-180.png og.jpg fonts vendor tex "$out"/
(cd "$out" && npx --yes wrangler@4.170.0 pages deploy . --project-name qianjian-huilang --branch main --commit-dirty=true)
