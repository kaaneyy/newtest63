# Vesper’s castle portrait

Put **visit.mp4** or **visit.gif** in this folder and redeploy. Use lowercase filenames. The game tries the MP4 first and plays it muted, inline and on repeat. For a GIF, export with looping set to Forever.

A 360 × 640 portrait (9:16) fills the desktop portrait slot. A landscape clip (16:9) gets a wider layout. The media scales down on small screens and keeps its aspect ratio.

Vesper’s original portrait stays visible until playback starts. If neither file loads, the room keeps its usual layout. The visit voice remains a separate MP3.

The numbered MP4 and JPG are optimized copies for the current GIF. Leave them in place. The build matches them by the first 16 hexadecimal digits of the GIF’s SHA-256 hash, so replacing `visit.gif` or adding `visit.mp4` automatically bypasses the old copies.
