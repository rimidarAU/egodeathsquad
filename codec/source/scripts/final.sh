set -e
cd "$(dirname "$0")"
for k in 0 1 2 3; do echo "file 's$k.mp4'"; done > m/r60/list.txt
ffmpeg -v error -y -f concat -safe 0 -i m/r60/list.txt -c copy m/r60/video_nosub.mp4
ffmpeg -v error -y -i m/r60/video_nosub.mp4 -i m/mix.wav -vf "ass=m/subs.ass" -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 22 -pix_fmt yuv420p -c:a aac -b:a 160k -ar 44100 -ac 2 -t 3600 -movflags +faststart m/r60/video_sub.mp4
ffmpeg -v error -y -ss 1500 -i m/r60/video_sub.mp4 -frames:v 1 m/r60/thumb.png
ffmpeg -v error -y -i m/r60/video_sub.mp4 -i m/r60/thumb.png -map 0 -map 1 -c copy -disposition:v:1 attached_pic out/codec_call_60min.mp4
ffprobe -v error -show_entries format=duration,size -of default=nw=1 out/codec_call_60min.mp4
