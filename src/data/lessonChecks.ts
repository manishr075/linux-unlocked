export interface LessonCheck {
  question: string;
  answers: [string, string, string];
  correct: 0 | 1 | 2;
  why: string;
  command: string;
  observe: string;
}

export const lessonChecks: Record<string, LessonCheck> = {
  'what-is-linux': {
    question:
      'Two laptops run different distributions. Which part could have exactly the same version on both?',
    answers: ['The app store', 'The Linux kernel', 'The distribution release'],
    correct: 1,
    why: 'A distribution packages a kernel with other software. Two distributions can ship the same kernel release and still use different apps and settings.',
    command: 'uname -sr',
    observe: 'Read the kernel name and release together. The distribution name lives in /etc/os-release.',
  },
  'what-is-an-os': {
    question:
      'You listen to music while a browser loads a page. What gives each process a turn on a single CPU core?',
    answers: ['The scheduler', 'The file manager', 'The package manager'],
    correct: 0,
    why: 'The scheduler decides which runnable task gets CPU time next. A program waiting for a download can give way to the audio player.',
    command: 'ps aux',
    observe: 'Find the audio service and the shell. Each has its own process ID.',
  },
  'linux-kernel': {
    question: 'An application needs to read data from a drive. Which boundary does it usually cross first?',
    answers: ['The boot menu', 'The package repository', 'The system call interface'],
    correct: 2,
    why: 'A program can call read() on an open file. The kernel handles the request and can return cached data without touching the drive.',
    command: 'lspci -nnk | grep "Kernel driver"',
    observe: 'Look for the nvme driver. It connects the kernel to a storage controller.',
  },
  'linux-vs-windows-macos': {
    question:
      'A class depends on a specific spreadsheet macro. What would give you the best evidence before switching?',
    answers: [
      'Compare desktop screenshots',
      'Test a copy of the workbook end to end',
      'Compare the size of each download',
    ],
    correct: 1,
    why: 'Opening the workbook is only the first check. Run the macro on sample data, save a copy and compare the result with the original workflow.',
    command: 'apt list --installed',
    observe:
      'Find LibreOffice in this simulated package list. Installation alone cannot tell you whether your macro works.',
  },
  'linux-distributions': {
    question: 'Your friend asks which distribution you installed. Where would you look first?',
    answers: ['/etc/os-release', 'The wallpaper', 'The terminal font'],
    correct: 0,
    why: 'The distribution normally supplies its name and version in os-release. Many distributions offer the same desktop and themes.',
    command: 'cat /etc/os-release',
    observe: 'Find PRETTY_NAME. Compare that human-readable name with the output of uname -sr.',
  },
  'desktop-environments': {
    question:
      'You like the software on your system but want new windows to arrange themselves. What could you change?',
    answers: ['The filesystem', 'The kernel release', 'The window layout'],
    correct: 2,
    why: 'A tiling window manager can arrange applications automatically. You can try the tiling preset in the desktop simulator without changing your files.',
    command: 'ps aux | grep compositor',
    observe: 'The compositor appears as a user process. It assembles the windows you see on screen.',
  },
  'file-systems': {
    question:
      'Your current directory is /home/learner/projects. Which path points to the file /home/learner/welcome.txt?',
    answers: ['./welcome.txt', '../welcome.txt', '/welcome.txt'],
    correct: 1,
    why: 'Two dots move up to the parent directory. A single dot means the current directory. A leading slash starts at the root.',
    command: 'ls -la /home/learner',
    observe: 'Look for the projects directory and welcome.txt at the same level.',
  },
  'package-managers': {
    question:
      'You want to see whether OBS is available before installing it. Which command only searches the catalog?',
    answers: ['apt search obs', 'apt install obs', 'apt remove obs'],
    correct: 0,
    why: 'Search reads package information. Install and remove request changes to the installed software.',
    command: 'apt search obs',
    observe:
      'Read the result, then inspect the installed apps in the simulated desktop. Searching has left them unchanged.',
  },
  'open-source-software': {
    question:
      'A project publishes its source online. What tells you the conditions for sharing your modified version?',
    answers: ['Its download count', 'Its price', 'Its license'],
    correct: 2,
    why: 'The license sets the permissions and conditions. Look for the project’s license file and any notices covering bundled components.',
    command: 'cat /proc/version',
    observe:
      'This build string identifies the running kernel. You would still need the corresponding license to check redistribution terms.',
  },
  'linux-in-servers': {
    question:
      'You have a shell on a server with no desktop. How could you inspect a service without interrupting it?',
    answers: ['Restart it', 'Read its status', 'Disable it at boot'],
    correct: 1,
    why: 'A status query gives you evidence before you make a change. Restarting can interrupt users and hide clues about the original problem.',
    command: 'systemctl status NetworkManager',
    observe: 'Find the active state. This is an example from the simulated machine.',
  },
  'linux-in-embedded': {
    question:
      'A device has enough storage for an app but runs out of memory after launch. Which resource should you inspect?',
    answers: ['Available RAM', 'Free space on the SD card', 'The monitor resolution'],
    correct: 0,
    why: 'Storage holds the installed files. A running program also needs working memory. Check how much RAM is available while it runs.',
    command: 'free -h',
    observe: 'Compare free and available memory. Some memory used for caches can be reclaimed.',
  },
  'linux-in-development': {
    question:
      'Your script needs a count of matching log lines. How do you send the output of grep directly to wc?',
    answers: ['Change directory with cd', 'Join the commands with &&', 'Connect them with a pipe'],
    correct: 2,
    why: 'A pipe feeds the first command’s standard output into the next command’s standard input. The && operator runs the next command only after success.',
    command: 'cat /var/log/syslog | grep -i pipewire | wc -l',
    observe:
      'The result is a line count. Remove the last pipe and wc -l in the playground to inspect those lines.',
  },
};
