Codec call (60 min) - build resources

scripts/       Python and shell used to build the video
  utter.py       voices the Colonel and synthsona lines (espeak-ng + channel vocoder), builds audio stems
  vocode.py      channel vocoder used by utter.py
  portraits.py   draws the effigy portrait and grayscale synthsona portrait
  disturb.py     adds dropouts, crackle and hum to the 17 disturbing lines
  render.py      renders the codec-style frames (prep/test/seg modes), writes subtitles
  final.sh       joins segments, burns subtitles, muxes audio, embeds the cover image
  final.sh       joins segments, burns subtitles, muxes audio, embeds the cover image
  vhs_pass.sh    VHS look, subtitles and interference audio: the step behind the final file
inputs/        script text and the flipped synthsona image
portraits/     effigy.png and synth_gray.png used on the codec screen
subtitles/     ASS (burned-in) and SRT subtitle files
audio_meta/    line timings and flagged-line lists

Order of steps:
  1. python3 utter.py        (needs script2.txt in the working folder)
  2. python3 portraits.py
  3. python3 disturb.py
  4. python3 render.py prep ; python3 render.py seg <start> <end> <out.mp4>   (4 segments of 10800 frames at 12 fps)
  5. bash final.sh           (join segments, add audio, embed cover)
  6. bash vhs_pass.sh        (VHS look and burned-in subtitles; run on the joined video)

Not included: rendered video segments, the 1.9 GB intermediate join, the original reference video.
Dependencies: ffmpeg, espeak-ng, python3 with numpy, scipy, Pillow.
