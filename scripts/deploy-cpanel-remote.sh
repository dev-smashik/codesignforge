#!/usr/bin/env bash
set -Eeuo pipefail

action="${1:?action required: deploy, rollback, or finalize}"
app_root="${2:?cPanel application root required}"
revision="${3:?Git revision required}"
mode="${4:-tar}"

if [[ ! "$app_root" =~ ^/home/[a-zA-Z0-9._-]+/[a-zA-Z0-9._/-]+$ || "${app_root%/}" == /home/*/public_html ]]; then
  echo "Refusing an unsafe application root (the public_html document root itself is not allowed)." >&2
  exit 2
fi
if [[ "$app_root" =~ (^|/)\.\.?(/|$) ]]; then
  echo "Refusing an application root containing traversal segments." >&2
  exit 2
fi
if [[ "$app_root" != "$HOME/"* ]]; then
  echo "Application root must be inside this cPanel account's home directory." >&2
  exit 2
fi
if [[ ! "$revision" =~ ^[a-f0-9]{40}$ ]]; then
  echo "Refusing an invalid deployment revision." >&2
  exit 2
fi

parent="$(dirname "$app_root")"
stage="${app_root}.staging-${revision}"
backup="${app_root}.previous"
archive="$HOME/.codesignforge-${revision}.tar.gz"

case "$action" in
  deploy)
    if [[ -e "$stage" ]]; then
      echo "Staging path already exists; refusing to overwrite it: $stage" >&2
      exit 3
    fi
    mkdir -p "$parent" "$stage"
    if [[ "$mode" == "overlay" ]]; then
      core_archive="$HOME/.codesignforge-${revision}-core.tar.gz"
      deps_archive="$HOME/.codesignforge-${revision}-deps.tar.gz"
      assets_archive="$HOME/.codesignforge-${revision}-assets.tar.gz"
      [[ -f "$core_archive" ]] || { echo "Core overlay archive not found: $core_archive" >&2; rm -rf -- "$stage"; exit 3; }
      if [[ -d "$app_root" ]]; then
        cp -a "$app_root/." "$stage/"
        rm -rf -- "$stage/.next"
      fi
      tar -xzf "$core_archive" -C "$stage"
      rm -f -- "$core_archive"
      if [[ -f "$deps_archive" ]]; then
        rm -rf -- "$stage/node_modules"
        tar -xzf "$deps_archive" -C "$stage"
        rm -f -- "$deps_archive"
      fi
      if [[ -f "$assets_archive" ]]; then
        rm -rf -- "$stage/public"
        tar -xzf "$assets_archive" -C "$stage"
        rm -f -- "$assets_archive"
      fi
      [[ -f "$stage/server.js" && -f "$stage/startup.js" && -f "$stage/.codesignforge-managed" && -d "$stage/node_modules" && -d "$stage/public" ]] || {
        echo "The overlay artifact is incomplete; application root was not changed." >&2
        rm -rf -- "$stage"
        exit 4
      }
    else
      [[ -f "$archive" ]] || { echo "Deployment archive not found: $archive" >&2; rm -rf -- "$stage"; exit 3; }
      tar -xzf "$archive" -C "$stage"
      rm -f -- "$archive"
      [[ -f "$stage/server.js" && -f "$stage/startup.js" && -f "$stage/.codesignforge-managed" ]] || {
        echo "The artifact is incomplete; application root was not changed." >&2
        rm -rf -- "$stage"
        exit 4
      }
    fi
    if [[ -e "$app_root" ]]; then
      [[ -f "$app_root/server.js" ]] || { echo "Existing application root is not a recognizable Node app; refusing to replace it." >&2; exit 4; }
      if [[ -e "$backup" ]]; then
        [[ -f "$backup/.codesignforge-managed" ]] || { echo "An existing unmarked backup needs manual inspection: $backup" >&2; exit 4; }
        rm -rf -- "$backup"
      fi
      if [[ -d "$app_root/tmp" ]]; then cp -a "$app_root/tmp" "$stage/tmp"; fi
      mv -- "$app_root" "$backup"
    elif [[ -e "$backup" ]]; then
      echo "Application root is missing but a backup exists; refusing to overwrite it." >&2
      exit 4
    fi
    if ! mv -- "$stage" "$app_root"; then
      [[ ! -e "$backup" ]] || mv -- "$backup" "$app_root"
      exit 5
    fi
    if ! mkdir -p "$app_root/tmp" || ! touch "$app_root/tmp/restart.txt"; then
      failed="${app_root}.failed-${revision}"
      [[ ! -e "$failed" ]] || { echo "Could not roll back: failed-release path already exists." >&2; exit 5; }
      mv -- "$app_root" "$failed"
      [[ ! -e "$backup" ]] || mv -- "$backup" "$app_root"
      exit 5
    fi
    echo "Deployment $revision installed. Passenger restart requested."
    ;;
  rollback)
    [[ -f "$backup/.codesignforge-managed" || -f "$backup/server.js" ]] || {
      echo "No previous app bundle is available to restore." >&2
      exit 6
    }
    failed="${app_root}.failed-${revision}"
    [[ ! -e "$failed" ]] || { echo "Failed-release path already exists: $failed" >&2; exit 6; }
    [[ ! -e "$app_root" ]] || mv -- "$app_root" "$failed"
    mv -- "$backup" "$app_root"
    mkdir -p "$app_root/tmp"
    touch "$app_root/tmp/restart.txt"
    echo "Restored the previous application bundle."
    ;;
  finalize)
    if [[ -f "$backup/.codesignforge-managed" ]]; then
      rm -rf -- "$backup"
      echo "Previous managed bundle removed after successful health check."
    else
      echo "Previous unmarked bundle preserved for manual inspection."
    fi
    ;;
  *)
    echo "Unknown deployment action: $action" >&2
    exit 2
    ;;
esac
