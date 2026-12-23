#!/bin/sh
# Tiny Core calls this after loading extensions, before the graphical login.
sethostname unlocked
chmod 660 /dev/ttyS0
chown tc:staff /dev/ttyS0
stty -F /dev/ttyS0 raw -echo 115200
echo "STARTING" > /dev/ttyS0
# The guest has no network or drives. Hide the package installer, mount
# utility and power menu on the dock. The host provides a clean restart.
for item in Apps MountTool Exit; do
  echo "t: $item" >> /etc/sysconfig/tcedir/xwbar.lst
done
cd /home/tc
mkdir -p .X.d Documents
cp /opt/session.sh .X.d/unlocked
cp /opt/terminal.conf .Xdefaults
cp /opt/background.sh .setbackground
chmod +x .setbackground
printf 'This text file lives in Linux.\n\nChange a line and save with Ctrl+S. Open it again in Files,\nor type this in Terminal to see the same file.\n\n    cat ~/Documents/hello.txt\n' > Documents/hello.txt
chown -R tc:staff /home/tc
