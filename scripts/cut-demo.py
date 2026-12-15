"""Join the takes from scripts/record-demo.py into the README demo: hard picture cuts, short sound fades, even
loudness, H.264 and AAC so every browser plays it.

  python3 scripts/cut-demo.py WORK_DIR      # reads WORK_DIR/takes/NAME/take.webm, writes WORK_DIR/farthest-round-demo.mp4
"""
import subprocess, sys
from pathlib import Path
S = Path(sys.argv[1]); seg = S/'seg'; seg.mkdir(exist_ok=True)
EDIT = [('title', 0.6, 10.6), ('title', 13.4, 16.8), ('store', 2.4, 8.6), ('trail', 2.4, 11.8), ('river', 2.4, 10.4),
        ('event', 2.4, 10.6), ('pitch', 9.4, 24.2), ('ipo', 2.4, 8.6), ('crew', 2.4, 8.4), ('ipo', 21.4, 26.0)]
parts = []
for i, (t, a, b) in enumerate(EDIT):
    d = b - a; out = seg/f'{i:02d}.mkv'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{a}', '-t', f'{d}', '-i', str(S/'takes'/t/'take.webm'),
        '-vf', 'fps=30,format=yuv444p', '-af', f'aresample=48000,afade=t=in:d=0.15,afade=t=out:st={d-0.25:.2f}:d=0.25',
        '-c:v', 'libx264', '-qp', '0', '-preset', 'veryfast', '-c:a', 'pcm_s16le', str(out)], check=True)
    parts.append(out)
(S/'list.txt').write_text(''.join(f"file '{p}'\n" for p in parts))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(S/'list.txt'),
    '-vf', 'format=yuv420p', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000',
    '-c:v', 'libx264', '-crf', '18', '-preset', 'slow', '-tune', 'animation', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', str(S/'farthest-round-demo.mp4')], check=True)
