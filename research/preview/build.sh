#!/usr/bin/env bash
# CSK Chinese Language Centre — editorial design concept.
#
# Constraints, deliberate:
#   * No photographs or photo placeholders. Typography and rules only.
#   * No gradients, no glow, no neon. Warm paper, ink, one oxblood accent.
#   * No emoji or pictographic icons.
#   * No Burmese script. ImageMagick has no OpenType shaping (no HarfBuzz/Pango
#     in this environment), so Burmese renders with dotted-circle artifacts and
#     broken clusters. Showing broken Burmese to a Burmese school is worse than
#     omitting it. Chinese and Latin shape correctly, so those are used.
set -e
F=/tmp
SER5=$F/f-nr500.ttf; SER5I=$F/f-nr500i.ttf; SER6=$F/f-nr600.ttf; SER4I=$F/f-nr400i.ttf
EN7=$F/fonts-inter700.ttf; EN6=$F/fonts-inter600.ttf; EN5=$F/fonts-inter500.ttf; EN4=$F/fonts-inter400.ttf
CN7=$F/fonts-noto-sans-sc-sc-700-normal.ttf; CN4=$F/fonts-noto-sans-sc-sc-400-normal.ttf

PAPER='#f7f5f0'; INK='#15171a'; RULE='#d2ccc0'; MUTED='#6b665c'; ACCENT='#77302f'

convert -size 1440x1250 xc:"$PAPER" \
  -fill "$INK" -draw "rectangle 0,0 1440,6" \
  \
  -fill "$INK" -font "$EN7" -pointsize 16 -annotate +96+74 'CSK' \
  -fill "$MUTED" -font "$EN6" -pointsize 11 -annotate +152+73 'CHINESE LANGUAGE CENTRE' \
  -fill "$MUTED" -font "$EN6" -pointsize 11 -annotate +1030+73 'COURSES     HSK     TIMETABLE     CONTACT' \
  -fill "$RULE" -draw "rectangle 96,98 1344,99" \
  \
  -fill "$ACCENT" -font "$EN7" -pointsize 12 -annotate +96+156 'ESTABLISHED 2003     MAHAR AUNG MYAY, MANDALAY' \
  \
  -fill "$INK" -font "$SER5" -pointsize 88 -annotate +94+278 'Learn Chinese' \
  -fill "$INK" -font "$SER5I" -pointsize 88 -annotate +94+374 'in Mandalay.' \
  \
  -fill "$INK" -font "$CN7" -pointsize 26 -annotate +96+442 '你好，欢迎来到 CSK 中文中心' \
  \
  -fill "$MUTED" -font "$SER5" -pointsize 24 -annotate +96+502 'Structured HSK preparation, from a first tone to HSK 6.' \
  -fill "$MUTED" -font "$SER5" -pointsize 24 -annotate +96+538 'Taught in Burmese, English and Chinese.' \
  \
  -fill "$INK" -draw "rectangle 96,596 398,648" \
  -fill "$PAPER" -font "$EN6" -pointsize 14 -annotate +140+628 'See the course list' \
  -fill "$MUTED" -font "$SER5" -pointsize 18 -annotate +428+628 'or call 09 778 882114' \
  \
  -fill "$RULE" -draw "rectangle 96,708 1344,709" \
  -fill "$INK" -font "$SER5" -pointsize 26 -annotate +96+762 '2003' \
  -fill "$MUTED" -font "$EN4" -pointsize 12 -annotate +96+788 'Established' \
  -fill "$INK" -font "$SER5" -pointsize 26 -annotate +430+762 '92%' \
  -fill "$MUTED" -font "$EN4" -pointsize 12 -annotate +430+788 'Recommend · 324 reviews' \
  -fill "$INK" -font "$SER5" -pointsize 26 -annotate +764+762 'HSK 1–6' \
  -fill "$MUTED" -font "$EN4" -pointsize 12 -annotate +764+788 'Levels taught' \
  -fill "$INK" -font "$SER5" -pointsize 26 -annotate +1098+762 '3' \
  -fill "$MUTED" -font "$EN4" -pointsize 12 -annotate +1098+788 'Languages of instruction' \
  -fill "$RULE" -draw "rectangle 96,822 1344,823" \
  \
  -fill "$INK" -font "$SER5" -pointsize 36 -annotate +96+890 'Courses' \
  -fill "$MUTED" -font "$EN4" -pointsize 13 -annotate +252+889 'Fees and intake dates are set by the school.' \
  \
  -fill "$RULE" -draw "rectangle 96,920 1344,921" \
  -fill "$MUTED" -font "$EN6" -pointsize 10 -annotate +96+950 'LEVEL' \
  -fill "$MUTED" -font "$EN6" -pointsize 10 -annotate +320+950 'COURSE' \
  -fill "$MUTED" -font "$EN6" -pointsize 10 -annotate +800+950 'DETAIL' \
  -fill "$MUTED" -font "$EN6" -pointsize 10 -annotate +1244+950 'FEE (MMK)' \
  -fill "$RULE" -draw "rectangle 96,966 1344,967" \
  \
  -fill "$INK" -font "$SER5" -pointsize 18 -annotate +96+1002 'Beginner' \
  -fill "$INK" -font "$SER5" -pointsize 18 -annotate +320+1002 'Chinese from first principles' \
  -fill "$MUTED" -font "$EN4" -pointsize 13 -annotate +800+1001 'Pinyin, tones and everyday conversation.' \
  -fill "$MUTED" -font "$EN4" -pointsize 13 -annotate +1244+1001 'On request' \
  -fill "$RULE" -draw "rectangle 96,1022 1344,1023" \
  \
  -fill "$INK" -font "$SER5" -pointsize 18 -annotate +96+1058 'HSK 2–3' \
  -fill "$INK" -font "$SER5" -pointsize 18 -annotate +320+1058 'Speaking 口语' \
  -fill "$MUTED" -font "$EN4" -pointsize 13 -annotate +800+1057 '360 speaking patterns, 600 words. Three months.' \
  -fill "$INK" -font "$EN5" -pointsize 14 -annotate +1244+1057 '180,000' \
  -fill "$RULE" -draw "rectangle 96,1078 1344,1079" \
  \
  -fill "$INK" -font "$SER5" -pointsize 18 -annotate +96+1114 'HSK 4–6' \
  -fill "$INK" -font "$SER5" -pointsize 18 -annotate +320+1114 'Intensive' \
  -fill "$MUTED" -font "$EN4" -pointsize 13 -annotate +800+1113 'For university entry and scholarships in China.' \
  -fill "$MUTED" -font "$EN4" -pointsize 13 -annotate +1244+1113 'On request' \
  -fill "$RULE" -draw "rectangle 96,1134 1344,1135" \
  \
  -fill "$MUTED" -font "$EN4" -pointsize 12 -annotate +96+1178 'Yay Ni Canal Street, between 39A and 40th, between 72nd and 73rd' \
  -fill "$MUTED" -font "$EN4" -pointsize 12 -annotate +96+1200 'Maha Aung Myay, Mandalay     ·     09 778 882114     ·     chinesecsk@gmail.com' \
  \
  -fill '#8b8579' -font "$EN4" -pointsize 11 -annotate +1000+1178 'Design concept, not a live site.' \
  -fill '#8b8579' -font "$EN4" -pointsize 11 -annotate +1000+1200 'Prepared December 2026.' \
  design-concept.png

convert design-concept.png -strip -quality 92 design-concept.jpg
rm -f design-concept.png
echo built
