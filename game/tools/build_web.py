#!/usr/bin/env python3
"""Export an isolated web build without editor-only autoloads."""
import argparse
from pathlib import Path
import shutil
import subprocess
import tempfile

PROJECT = Path(__file__).resolve().parents[1]
HELPER = '_mcp_game_helper="*res://addons/godot_ai/runtime/game_helper.gd"'
PLUGIN = 'enabled=PackedStringArray("res://addons/godot_ai/plugin.cfg")'


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--out', required=True, type=Path, help='new, empty output directory')
    args = parser.parse_args()
    output = args.out.resolve()
    if output.exists():
        parser.error(f'output already exists; choose a new directory: {output}')
    with tempfile.TemporaryDirectory(prefix='yozi-web-build-') as temporary:
        staged = Path(temporary) / 'game'
        shutil.copytree(PROJECT, staged, ignore=shutil.ignore_patterns('.godot'))
        config = staged / 'project.godot'
        text = config.read_text(encoding='utf-8')
        if text.count(HELPER) > 1 or text.count(PLUGIN) > 1:
            raise RuntimeError('unexpected duplicate editor settings')
        text = text.replace(HELPER, '').replace(PLUGIN, 'enabled=PackedStringArray()')
        config.write_text(text, encoding='utf-8')
        output.mkdir(parents=True)
        subprocess.run(['godot', '--headless', '--path', str(staged), '--import'], check=True)
        subprocess.run(['godot', '--headless', '--path', str(staged), '--export-release',
                        'Web', str(output / 'index.html')], check=True)
        print(f'Web build: {output / "index.html"}', flush=True)


if __name__ == '__main__':
    main()
