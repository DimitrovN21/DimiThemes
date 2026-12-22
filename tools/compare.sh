# bash tools/compare.sh <outdir> <time> <chat>   needs Edge and Pillow
D="$1"; IDS="${4:-moonlit clawd cloud-drift honu-lagoon koi-pond jellyfish lantern-night fireflies neon-rain sakura-dusk snow-cabin star-voyage}"
node --no-warnings tools/render.mjs "$D" $2 $3 $IDS || exit 1
shot() { # its own profile and a time limit: a shared one can leave headless Edge hanging
  for try in 1 2; do rm -f "$D/$1.ref.png"
    timeout -k 2 20 "/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless=new --disable-gpu --hide-scrollbars --no-first-run --force-device-scale-factor=1 --user-data-dir="$(cygpath -w "$D/edge-$1")" --window-size=1400,860 --screenshot="$(cygpath -w "$D/$1.ref.png")" "file:///$D/$1.html" >/dev/null 2>&1
    [ -s "$D/$1.ref.png" ] && return; done; echo "no screenshot of $1"; }
export -f shot; export D
echo $IDS | tr ' ' '\n' | xargs -P 4 -I{} bash -c 'shot {}'
python - "$D" $IDS <<'P'
import sys
from PIL import Image, ImageChops, ImageStat
d=sys.argv[1]
import os
for i in [i for i in sys.argv[2:] if os.path.exists(f'{d}/{i}.ref.png')]:
    a=Image.open(f'{d}/{i}.ppm').convert('RGB');b=Image.open(f'{d}/{i}.ref.png').convert('RGB').crop((0,0,1400,860))
    x=ImageChops.difference(a,b);g=x.convert('L');h=g.histogram();n=sum(h)
    print(f"{i:15} mean diff {sum(ImageStat.Stat(x).mean)/3:5.2f}/255   pixels off by >40: {100*sum(h[41:])/n:5.2f}%")
    s=Image.new('RGB',(1400,430));s.paste(b.resize((700,430)),(0,0));s.paste(a.resize((700,430)),(700,0));s.save(f'{d}/{i}.pair.png')
P
