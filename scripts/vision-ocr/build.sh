#!/bin/bash
# Build the Apple Vision OCR helper into ~/.cache/matchcut/vision-ocr
set -e
mkdir -p "$HOME/.cache/matchcut"
swiftc -O "$(dirname "$0")/main.swift" -o "$HOME/.cache/matchcut/vision-ocr"
