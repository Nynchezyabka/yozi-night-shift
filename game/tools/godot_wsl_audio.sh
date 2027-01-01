#!/bin/sh
# Use locally installed WSL audio libraries if available; otherwise use system libraries.
audio_root="${HOME}/.local/opt/yozi-wsl-audio"
if [ -d "$audio_root" ]; then
    for dir in "$audio_root"/package-*/usr/lib/x86_64-linux-gnu; do
        [ -d "$dir" ] || continue
        LD_LIBRARY_PATH="$dir${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
        [ ! -d "$dir/pulseaudio" ] || LD_LIBRARY_PATH="$dir/pulseaudio:$LD_LIBRARY_PATH"
    done
    export LD_LIBRARY_PATH
fi
exec godot "$@"
