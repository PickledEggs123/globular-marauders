#!/usr/bin/env bash

find . -type f -name "*.glb" -exec sh -c './gltfpack -cz -tc -kn -km -ke -vpf -vtf -vnf -gt -gn 15 -kv -i "$1" -o "$(echo "$1" | cut -d'.' -f1)ddd.glb" -v && rm "$1" && mv "$(echo "$1" | cut -d'.' -f1)ddd.glb" "$1"' bash {} \;