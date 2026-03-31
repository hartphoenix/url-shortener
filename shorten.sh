#!/bin/bash
# Usage: ./shorten.sh <long-url> [custom-code]

if [ -z "$1" ]; then
  echo "Usage: ./shorten.sh <long-url> [custom-code]"
  exit 1
fi

URL="$1"
CODE="$2"

if [ -n "$CODE" ]; then
  curl -s -X POST http://localhost:3000/urls \
    -H 'Content-Type: application/json' \
    -d "{\"url\":\"$URL\",\"shortCode\":\"$CODE\"}" | python3 -m json.tool
else
  curl -s -X POST http://localhost:3000/urls \
    -H 'Content-Type: application/json' \
    -d "{\"url\":\"$URL\"}" | python3 -m json.tool
fi
