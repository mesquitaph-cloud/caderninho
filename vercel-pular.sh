#!/usr/bin/env bash
# Chamado pela Vercel (ignoreCommand no vercel.json). Saída 0 = não publica; 1 = publica.
# Pula só quando tudo o que mudou desde o último deploy bom desta branch está no .vercelignore.
# Em qualquer dúvida (primeiro deploy da branch, commit fora do clone, erro), publica.
prev="$VERCEL_GIT_PREVIOUS_SHA"
[ -n "$prev" ] && [ -f .vercelignore ] || exit 1

fora=()
while IFS= read -r l || [ -n "$l" ]; do
  l="${l%$'\r'}"
  case "$l" in
    ''|'#'*) ;;
    '!'*) exit 1 ;;
    '*.'*) fora+=(":(exclude)$l") ;;
    *) l="${l#/}"; fora+=(":(exclude,top)${l%/}") ;;
  esac
done < .vercelignore

git diff --quiet "$prev" HEAD -- . "${fora[@]}" && { echo "Nada do site mudou desde $prev: sem deploy."; exit 0; }
exit 1
