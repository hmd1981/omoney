#!/usr/bin/env bash
# Generates the 1200x630 Open Graph / Twitter card images used site-wide.
# Deterministic: same input assets always produce byte-identical output.
set -euo pipefail

cd "$(dirname "$0")/.."   # apps/web
OUT="public/images/social"
mkdir -p "$OUT"

FONT="/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_REG="/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

# The supplied logo sits on a near-black navy plate. Compositing it in Screen
# mode drops that plate into the gradient instead of pasting a visible square.
convert public/images/omoney-logo.png -resize 190x190 /tmp/omoney-logo-og.png

make_card() {
  local name="$1" subtitle="$2"
  convert -size 1200x630 gradient:'#0f2036-#050b13' \
    -fill '#dec58d' -draw 'rectangle 0,0 8,630' \
    -font "$FONT" -pointsize 104 -fill '#f5ecd4' -annotate +330+300 'OMoney' \
    -font "$FONT_REG" -pointsize 33 -fill '#c9d3de' -annotate +332+362 "$subtitle" \
    -font "$FONT" -pointsize 26 -fill '#dec58d' -annotate +332+436 'omoney.online' \
    \( /tmp/omoney-logo-og.png \) -compose Screen -gravity northwest -geometry +80+215 -composite \
    -quality 90 "$OUT/$name.png"
  echo "wrote $OUT/$name.png"
}

make_card omoney-og-fa "Currency Exchange & International Remittance"
make_card omoney-og-en "Currency Exchange & International Remittance"
make_card omoney-og-ar "Currency Exchange & International Remittance"
