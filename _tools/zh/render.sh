#!/bin/bash
# Build the site for the preview server, one build at a time, because several people may be translating.
#   bash _tools/zh/render.sh BUILD_DIR SERVED_DIR
cd "$(dirname "$0")/../.."
flock /tmp/blog-zh.lock bash -c "bundle exec jekyll build -q -d '$1' 2>&1 | grep -vi faraday; cp -r '$1/.' '$2/'"
