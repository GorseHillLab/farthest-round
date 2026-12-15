"""Join the takes from scripts/record-demo.py into the README demo: short fades through black between scenes, one
shanty under the whole video (the title tune, recorded looping by `music:idle:90`), even loudness, H.264 and AAC so
every browser plays it.

  python3 scripts/cut-demo.py WORK_DIR      # reads WORK_DIR/takes/NAME/take.webm, writes WORK_DIR/farthest-round-demo.mp4
"""
import subprocess, sys
from pathlib import Path

S = Path(sys.argv[1]); seg = S / 'seg'; seg.mkdir(exist_ok=True)
EDIT = [('title', 0.6, 10.6), ('title', 13.4, 16.8), ('store', 2.4, 8.6), ('trail', 2.4, 11.8), ('river', 2.4, 10.4),
        ('event', 2.4, 10.6), ('pitch', 9.4, 21.0), ('ipo', 2.4, 8.6), ('crew', 2.4, 8.4), ('ipo', 21.4, 26.0)]
FADE = 0.6  # seconds through black between two scenes
MUSIC = S / 'takes' / 'music' / 'take.webm'

parts = []
for i, (t, a, b) in enumerate(EDIT):
    out = seg / f'v{i:02d}.mkv'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{a}', '-t', f'{b - a}', '-i', str(S / 'takes' / t / 'take.webm'),
                    '-an', '-vf', 'fps=30,format=yuv444p', '-c:v', 'libx264', '-qp', '0', '-preset', 'veryfast', str(out)], check=True)
    parts.append((out, b - a))

# chain the scenes: each fade starts FADE seconds before the running end
inputs, chain, end = [], [], parts[0][1]
for p, _ in parts:
    inputs += ['-i', str(p)]
label = '[0:v]'
for i in range(1, len(parts)):
    nxt = f'[x{i}]' if i < len(parts) - 1 else '[vout]'
    chain.append(f'{label}[{i}:v]xfade=transition=fadeblack:duration={FADE}:offset={end - FADE:.3f}{nxt}')
    end += parts[i][1] - FADE
    label = nxt
total = end
music = (f'[{len(parts)}:a]atrim=0:{total:.3f},asetpts=PTS-STARTPTS,aresample=48000,'
         f'afade=t=in:d=0.3,afade=t=out:st={total - 3:.3f}:d=3,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[aout]')
subprocess.run(['ffmpeg', '-v', 'error', '-y', *inputs, '-i', str(MUSIC),
                '-filter_complex', ';'.join(chain + [music]), '-map', '[vout]', '-map', '[aout]',
                '-c:v', 'libx264', '-crf', '18', '-preset', 'slow', '-tune', 'animation', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
                '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', str(S / 'farthest-round-demo.mp4')], check=True)
print(f'{total:.1f} s')
