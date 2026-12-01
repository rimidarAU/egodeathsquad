# VHS look + burned-in subtitles + mixed audio (the step that made the final file)
VF="scale=480:270:flags=bilinear,scale=1280:720:flags=bicubic,boxblur=luma_radius=1.2:luma_power=1,chromashift=crh=4:cbh=-4,noise=alls=14:allf=t+u,eq=saturation=1.15:contrast=1.05:brightness=0.01,vignette=PI/5"
ffmpeg -y -i video_nosub.mp4 -i mix_dist.wav -filter_complex "[0:v]$VF,ass=subs.ass[v]" -map "[v]" -map 1:a \
  -c:v libx264 -preset veryfast -crf 28 -maxrate 4M -bufsize 8M -pix_fmt yuv420p \
  -c:a aac -b:a 128k -ar 44100 -ac 2 -t 3600 -movflags +faststart vhs_sub2.mp4
