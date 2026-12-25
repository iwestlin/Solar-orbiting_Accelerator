#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p output
node check.js
node export.js
c++ -std=c++17 -O3 -ffast-math -pthread render.cpp -o render
for cam in camera*.txt; do echo "$cam"; ./render "$cam" -1; done
make_view(){
  ./render "camera$1.txt" "$2" "$3" "$4" "$5" "$6.ppm"
  node encode.js "$6.ppm" "output/$6.png"
  echo "output/$6.png"
}
make_view 0 0 3840 2160 3 main
make_view 0 2 800 1000 3 center
make_view 0 1 800 1000 3 left
make_view 0 3 800 1000 3 right
make_view -0.7 0 1920 1080 2 west
make_view 0.7 0 1920 1080 2 east
./render camera0.txt 0 2880 1620 2 oil.ppm oil
node encode.js oil.ppm output/oil.png
node gallery.js
node test-gallery.js
