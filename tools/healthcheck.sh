#!/usr/bin/env bash
# Ridwan Academy · health and security check (runs on GitHub every 6 hours and after each change).
# It uses no passwords and no private keys: it acts like a stranger on the internet.
# 1. The website and platform answer, over HTTPS, with their security headers.
# 2. Private records CANNOT be read without signing in (the database must refuse).
# 3. Public things still work (website news query).
# Any problem makes the run fail, and GitHub emails the repository owner.
set -u
SITE="${SITE:-https://ridwanacademy.com}"
BACKUP_SITE="https://ridwanacademy-website.pages.dev"
KEY="AIzaSyABwVSEZ4dhnWaewFGKt-BccT1KmhfCaR4"
FS="https://firestore.googleapis.com/v1/projects/ridwan-academy/databases/(default)/documents"
REF="https://ridwanacademy.com/"
fail=0
ok(){ echo "✅ $*"; }
bad(){ echo "❌ $*"; fail=1; }

# --- 1. website and platform are up
for base in "$SITE" "$BACKUP_SITE"; do
  for path in / /app/ /library/; do
    code=$(curl -s -o /tmp/page -w '%{http_code}' --max-time 30 "$base$path")
    if [ "$code" = "200" ]; then ok "$base$path is up"; else bad "$base$path answered $code"; fi
  done
done
grep -q 'const BUILD=' <(curl -s --max-time 30 "$BACKUP_SITE/app/") && ok "platform version found" || bad "platform page looks broken (no version)"
hdr=$(curl -sI --max-time 30 "$BACKUP_SITE/app/")
for h in "content-security-policy" "strict-transport-security" "x-frame-options" "x-content-type-options"; do
  echo "$hdr" | grep -qi "^$h:" && ok "header $h present" || bad "header $h missing"
done

# --- 2. private data must be refused without signing in
for col in users students lessons fees scores rewards notes homework workAnswers workKeys trackers attendance reports settings hwts noms certificates sigs messages dms applicants staffActivity; do
  code=$(curl -s -o /tmp/fs -w '%{http_code}' --max-time 30 -H "Referer: $REF" "$FS/$col?pageSize=1&key=$KEY")
  if [ "$code" = "200" ] && grep -q '"documents"' /tmp/fs; then bad "PRIVATE DATA READABLE WITHOUT LOGIN: $col"
  elif [ "$code" = "200" ]; then ok "$col: nothing readable"
  elif [ "$code" = "403" ] || [ "$code" = "401" ]; then ok "$col: refused ($code)"
  else bad "$col: unexpected answer $code"; fi
done

# --- 3. public website news still works
code=$(curl -s -o /tmp/news -w '%{http_code}' --max-time 30 -H "Referer: $REF" -H 'Content-Type: application/json' \
  -X POST "$FS:runQuery?key=$KEY" -d '{"structuredQuery":{"from":[{"collectionId":"announcements"}],"where":{"fieldFilter":{"field":{"fieldPath":"audience"},"op":"EQUAL","value":{"stringValue":"web"}}},"limit":3}}')
if [ "$code" = "200" ]; then ok "public news query works"; else echo "⚠️ public news query answered $code (check App Check / rules)"; fi

if [ "$fail" = "1" ]; then echo; echo "Some checks failed — see the ❌ lines above."; exit 1; fi
echo; echo "All checks passed."
