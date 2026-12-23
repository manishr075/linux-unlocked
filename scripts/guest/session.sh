# Runs as the regular Tiny Core desktop user after X starts.
(
  xset m 1/1 0
  xset s off
  cd "$HOME"
  initial=$(cksum < "$HOME/Documents/hello.txt")
  sleep 1
  # Extensions may have populated the dock before the exclude list took effect.
  for item in Apps MountTool Exit; do
    wbar_rm_icon "t: $item"
  done
  wbar.sh </dev/null
  echo "READY $(uname -sr)" > /dev/ttyS0
  while IFS= read -r selection; do
    case "$selection" in
      files) fluff "$HOME/Documents" & ;;
      editor) editor "$HOME/Documents/hello.txt" & ;;
      terminal) aterm & ;;
      monitor) aterm -title "Processes" -e top & ;;
      system) aterm -title "System" -e sh -c 'uname -a; echo; free -m; echo; df -h /; echo; exec sh -i' & ;;
      read) aterm -title "Saved file" -e sh -c 'echo "$ cat ~/Documents/hello.txt"; cat ~/Documents/hello.txt; echo; exec sh -i' & ;;
      mint|dusk) hsetroot -fill "/opt/$selection.png" && wbar.sh </dev/null ;;
      check)
        if [ -f "$HOME/Documents/hello.txt" ] && [ "$(cksum < "$HOME/Documents/hello.txt")" != "$initial" ]; then
          echo SAVED > /dev/ttyS0
        else
          echo ORIGINAL > /dev/ttyS0
        fi ;;
      ping) echo "LIVE $(uname -sr)" > /dev/ttyS0 ;;
    esac
  done < /dev/ttyS0
) >/tmp/desktop.log 2>&1 &
