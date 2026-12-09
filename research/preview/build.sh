set -e
F=/tmp
EN8=$F/fonts-inter800.ttf; EN7=$F/fonts-inter700.ttf; EN6=$F/fonts-inter600.ttf; EN5=$F/fonts-inter500.ttf; EN4=$F/fonts-inter400.ttf
MM7=$F/fonts-padauk700.ttf; MM4=$F/fonts-padauk400.ttf
CN7=$F/fonts-noto-sans-sc-sc-700-normal.ttf; CN4=$F/fonts-noto-sans-sc-sc-400-normal.ttf
BG='#0a0d0f'; PANEL='#12171a'; LINE='#1f272c'; NEON='#9eff00'; MUT='#7b858d'; WHITE='#ffffff'

convert -size 1400x1120 xc:"$BG" \
  -fill '#0e1214' -draw "rectangle 0,0 1400,64" \
  -fill '#262e33' -draw "roundrectangle 28,25 40,37 6,6" \
  -fill '#262e33' -draw "roundrectangle 52,25 64,37 6,6" \
  -fill '#262e33' -draw "roundrectangle 76,25 88,37 6,6" \
  -fill '#0a0d0f' -draw "roundrectangle 150,18 1250,46 8,8" \
  -fill '#5a656d' -font "$EN4" -pointsize 15 -annotate +172+38 'cskchinese.com  ·  Mandalay' \
  \
  -fill '#14191c' -draw "rectangle 0,64 1400,133" \
  -fill "$LINE" -draw "rectangle 0,132 1400,133" \
  -fill "$NEON" -draw "roundrectangle 80,84 142,122 10,10" \
  -fill '#000000' -font "$EN8" -pointsize 19 -annotate +93+111 'CSK' \
  -fill "$WHITE" -font "$EN7" -pointsize 21 -annotate +144+112 'Chinese Language Centre' \
  -fill "$MUT" -font "$EN4" -pointsize 14 -annotate +480+111 'Courses    HSK Prep    Timetable    About    Contact' \
  -fill "$NEON" -draw "roundrectangle 1188,85 1320,121 8,8" \
  -fill '#0a0d0f' -font "$EN7" -pointsize 15 -annotate +1218+108 'Enrol Now' \
  \
  -fill '#101619' -draw "rectangle 80,168 1320,545" \
  -fill "$NEON" -draw "roundrectangle 120,200 330,232 16,16" \
  -fill '#0a0d0f' -font "$EN7" -pointsize 13 -annotate +144+221 'SINCE 2003  ·  MANDALAY' \
  -fill "$WHITE" -font "$MM7" -pointsize 50 -annotate +120+302 'မင်္ဂလာပါ။ တရုတ်စာကို' \
  -fill "$WHITE" -font "$MM7" -pointsize 50 -annotate +120+382 'သင်ယူကြရအောင်' \
  -fill "$NEON" -font "$CN7" -pointsize 34 -annotate +120+436 '你好，欢迎来到 CSK 中文中心' \
  -fill "$MUT" -font "$EN5" -pointsize 18 -annotate +120+478 'Learn Chinese with structured HSK preparation, from beginner to HSK 6.' \
  -fill "$MUT" -font "$EN5" -pointsize 18 -annotate +120+504 'Taught in Burmese, English and Chinese.' \
  \
  -fill "$NEON" -draw "roundrectangle 872,236 1082,288 9,9" \
  -fill '#0a0d0f' -font "$EN7" -pointsize 18 -annotate +904+269 'Register for a class' \
  -fill '#1b2226' -draw "roundrectangle 1096,236 1270,288 9,9" \
  -fill "$WHITE" -font "$EN7" -pointsize 18 -annotate +1124+269 'Call 09 778 882114' \
  -fill '#e9eef1' -draw "roundrectangle 872,312 1270,510 12,12" \
  -fill '#c3ccd2' -draw "roundrectangle 894,334 1078,488 8,8" \
  -fill '#7b858d' -font "$EN4" -pointsize 13 -annotate +948+418 'class photo' \
  -fill '#c3ccd2' -draw "roundrectangle 1094,334 1248,488 8,8" \
  -fill '#7b858d' -font "$EN4" -pointsize 13 -annotate +1136+418 'teacher' \
  \
  -fill "$LINE" -draw "rectangle 80,582 1320,583" \
  -fill "$NEON" -font "$EN8" -pointsize 36 -annotate +80+640 '2003' \
  -fill "$MUT" -font "$EN4" -pointsize 14 -annotate +80+666 'Teaching since' \
  -fill "$NEON" -font "$EN8" -pointsize 36 -annotate +330+640 '92%' \
  -fill "$MUT" -font "$EN4" -pointsize 14 -annotate +330+666 'Recommend · 324 reviews' \
  -fill "$NEON" -font "$EN8" -pointsize 36 -annotate +660+640 'HSK 1–6' \
  -fill "$MUT" -font "$EN4" -pointsize 14 -annotate +660+666 'Levels taught' \
  -fill "$NEON" -font "$EN8" -pointsize 36 -annotate +980+640 '3' \
  -fill "$MUT" -font "$EN4" -pointsize 14 -annotate +980+666 'Languages supported' \
  \
  -fill "$WHITE" -font "$EN7" -pointsize 25 -annotate +80+740 'Courses' \
  -fill "$MUT" -font "$EN4" -pointsize 15 -annotate +190+740 'Fees and intake dates are set by the school.' \
  \
  -fill "$PANEL" -draw "roundrectangle 80,768 466,962 14,14" \
  -fill '#1e272b' -draw "roundrectangle 104,792 142,830 9,9" \
  -fill "$NEON" -font "$EN7" -pointsize 15 -annotate +114+816 '01' \
  -fill "$WHITE" -font "$EN7" -pointsize 19 -annotate +104+872 'Beginner Chinese' \
  -fill "$MUT" -font "$EN4" -pointsize 14 -annotate +104+898 'Pinyin, tones and everyday' \
  -fill "$MUT" -font "$EN4" -pointsize 14 -annotate +104+918 'conversation from day one.' \
  -fill "$NEON" -font "$EN6" -pointsize 14 -annotate +104+948 'Beginner' \
  \
  -fill "$PANEL" -draw "roundrectangle 487,768 873,962 14,14" \
  -fill '#1e272b' -draw "roundrectangle 511,792 549,830 9,9" \
  -fill "$NEON" -font "$EN7" -pointsize 15 -annotate +521+816 '02' \
  -fill "$WHITE" -font "$EN7" -pointsize 19 -annotate +511+872 'HSK 2 & 3 Speaking' \
  -fill "$MUT" -font "$EN4" -pointsize 14 -annotate +511+898 '360 speaking patterns and' \
  -fill "$MUT" -font "$EN4" -pointsize 14 -annotate +511+918 '600 words, exam focused.' \
  -fill "$NEON" -font "$EN6" -pointsize 14 -annotate +511+948 'HSK 2–3' \
  \
  -fill "$PANEL" -draw "roundrectangle 894,768 1320,962 14,14" \
  -fill '#1e272b' -draw "roundrectangle 918,792 956,830 9,9" \
  -fill "$NEON" -font "$EN7" -pointsize 15 -annotate +928+816 '03' \
  -fill "$WHITE" -font "$EN7" -pointsize 19 -annotate +918+872 'HSK 4–6 Intensive' \
  -fill "$MUT" -font "$EN4" -pointsize 14 -annotate +918+898 'For university entry and' \
  -fill "$MUT" -font "$EN4" -pointsize 14 -annotate +918+918 'scholarships in China.' \
  -fill "$NEON" -font "$EN6" -pointsize 14 -annotate +918+948 'HSK 4–6' \
  \
  -fill '#14191c' -draw "rectangle 0,1012 1400,1120" \
  -fill "$LINE" -draw "rectangle 0,1011 1400,1012" \
  -fill "$WHITE" -font "$EN7" -pointsize 16 -annotate +80+1050 'CSK Chinese Language Centre' \
  -fill "$MUT" -font "$EN4" -pointsize 14 -annotate +80+1074 'Yay Ni Canal St, bet. 39A & 40th St / 72nd & 73rd St, Mahar Aung Myay, Mandalay' \
  -fill "$NEON" -font "$EN6" -pointsize 14 -annotate +80+1096 '09 778 882114     ·     chinesecsk@gmail.com' \
  -fill '#5f6a71' -font "$EN4" -pointsize 13 -annotate +1015+1074 'Design concept only — placeholder imagery, not a live site.' \
  -fill '#5f6a71' -font "$EN4" -pointsize 13 -annotate +1015+1096 'Content from CSK public pages. Dec 2026.' \
  csk-preview.png
echo built
