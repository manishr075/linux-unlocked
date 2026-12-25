// Short, single-edition reference entries. A date puts the article on the timeline,
// a highlight also lists it under achievements. Internal links use stable article IDs.
export type Passage = [heading: string, text: string, sources: string[]];
export interface Story {
  id: string;
  title: string;
  category: 'Overview' | 'Origins' | 'Distributions' | 'Desktops' | 'Development' | 'Linux in use';
  summary: string;
  year?: number;
  highlight?: string;
  location?: string;
  sections: Passage[];
}

export const STORIES: Story[] = [
  {
    id: 'linux',
    title: 'Linux',
    category: 'Overview',
    summary:
      'Linux is a kernel, the part of an operating system that manages hardware and shares resources between programs. The name also refers to a family of systems built around it.',
    sections: [
      [
        'What the kernel does',
        'Save a picture in a browser. The browser picks a name and asks the operating system to write the file. The [kernel](atlas-kernel-subsystems) checks permissions, finds the right filesystem and passes the work to a storage driver. It can let another program use the processor while the first one waits.',
        ['about-linux', 'kernel-org'],
      ],
      [
        'What a distribution adds',
        'Most people install a [distribution](atlas-distributions-guide) such as Debian or Ubuntu. It brings together a kernel, libraries, a package manager and a choice of applications. Many distributions include [GNU tools](gnu), which is why you will also see the name GNU/Linux. A graphical desktop is another choice. Two people can use the same distribution and see very different screens.',
        ['gnu-linux', 'debian-org'],
      ],
      [
        'How it started',
        'In [1991](linus-torvalds), a student in Helsinki shared a kernel for a particular kind of PC. A [licence change](linux-gpl) helped other people distribute it. Today the same project supplies code for machines as different as an [Android phone](android), a [supercomputer](frontier) and a [Mars helicopter](ingenuity). They run different builds and different software on top.',
        ['minix-post', 'linux-35', 'android-platform', 'frontier', 'ingenuity-paper'],
      ],
      [
        'See it for yourself',
        'Open Terminal in the live desktop. Run uname -s to see the kernel name, then uname -r for the release. Open the file manager and look around. The files, desktop and apps you see belong to the Tiny Core distribution. The first command simply says Linux.',
        ['kernel-releases', 'gnu-linux'],
      ],
    ],
  },
  {
    id: 'unix',
    year: 1969,
    title: 'Unix at Bell Labs',
    category: 'Origins',
    summary:
      'Decades before Linux, a small group at Bell Labs developed a way for many programs and users to share one computer.',
    sections: [
      [
        'A small machine',
        'Ken Thompson and Dennis Ritchie began work on Unix in 1969. One early version ran on a PDP-7. The team developed a tree of files and directories and a command interpreter that ran as a regular program. A new command could therefore be an ordinary file containing a program.',
        ['unix-chm', 'unix-paper'],
      ],
      [
        'Why the ideas travelled',
        'In Unix, one program can write output into a pipe while another reads it. Consider ls | wc -l. One tool lists names and the other counts lines. Neither tool needs to know which program is at the other end. This [design](atlas-fundamentals-unix-philosophy) is still visible in Linux shells.',
        ['unix-paper', 'gnu-org'],
      ],
      [
        'The Linux connection',
        'The [GNU Project](gnu) set out to make a free Unix-compatible system. Later, [Linus Torvalds](linus-torvalds) wrote a separate kernel that could run existing tools. “Unix-like” describes the family resemblance in how these systems work.',
        ['gnu-tools', 'linux-001'],
      ],
    ],
  },
  {
    id: 'gnu',
    year: 1983,
    title: 'The GNU Project',
    category: 'Origins',
    summary:
      'GNU supplied tools that early Linux developers could use immediately, including a compiler and a shell.',
    sections: [
      [
        'The announcement',
        'On 27 September 1983, Richard Stallman announced plans for a freely shareable system compatible with [Unix](unix). Work began in 1984. The name GNU expands recursively to “GNU’s Not Unix”. The goal covered the whole operating system, from tools for programmers to programs people could use every day.',
        ['gnu-announcement', 'gnu-tools'],
      ],
      [
        'The tools came first',
        'A compiler translates source code into a program a computer can run. A [shell](atlas-shells-bash-zsh) takes commands and starts programs. In his [1991 message](linus-torvalds), Torvalds reported that he already had two GNU programs working, the GCC compiler and the Bash shell.',
        ['minix-post', 'gnu-tools'],
      ],
      [
        'Why names differ',
        'A typical [Debian](debian) system pairs GNU software with the Linux kernel. Other systems make different choices. [Android](android) uses the kernel with its own application framework and runtime. A kernel name alone tells you little about which commands a system includes.',
        ['gnu-linux', 'android-platform'],
      ],
    ],
  },
  {
    id: 'linus-torvalds',
    year: 1991,
    title: 'Linus Torvalds and the first Linux release',
    category: 'Origins',
    summary:
      'A request for feedback on a student project in Helsinki became the starting point for a public kernel project.',
    sections: [
      [
        'A question for MINIX users',
        'On 25 August 1991, Linus Torvalds wrote to comp.os.minix, a discussion group for users of a teaching operating system. He wanted to know which features people liked and disliked. His own system targeted 386 and 486 PCs. The [GNU](gnu) programs Bash and GCC were already working on it.',
        ['minix-post', 'gnu-linux'],
      ],
      [
        'What version 0.01 contained',
        'The announcement and the first source release were separate events. The 0.01 notes describe a kernel built on two machines. Readers had to adjust configuration files and compile it for their hardware. Even the calls to mount and unmount filesystems were unfinished. Reading the source was a more realistic first step than installing it.',
        ['linux-001'],
      ],
      [
        'From two machines to many',
        'A [new licence](linux-gpl) and volunteer projects such as [Debian](debian) changed who could package and distribute the system. Later the scale of the work prompted Torvalds to start a second project, [Git](git).',
        ['linux-012', 'debian-history', 'git-history'],
      ],
    ],
  },
  {
    id: 'linux-gpl',
    year: 1992,
    title: 'Linux and the GNU GPL',
    category: 'Origins',
    summary:
      'Early Linux restricted charging money for copies. Moving to the GNU General Public License opened the door to commercial distribution.',
    sections: [
      [
        'A change in the release notes',
        'In the notes for Linux 0.12, [Torvalds](linus-torvalds) proposed removing the ban on distributing Linux for money. He asked contributors to speak up if they objected. The kernel adopted version 2 of the GNU GPL in 1992.',
        ['linux-012', 'linux-35'],
      ],
      [
        'What sharing means',
        'A company can sell a product that includes Linux. The GPL sets conditions for distributing copies, including how recipients can obtain corresponding source code for a distributed binary. A business can also charge for support or maintenance. These are different questions from the price of a download.',
        ['gpl-2'],
      ],
      [
        'Where the boundary lies',
        'The kernel documents an explicit exception for its system call interface. An ordinary application can open a file through a [system call](atlas-kernel-subsystems) without adopting the kernel’s licence merely because it made that call. A [distribution](debian) brings together many programs with their own licences.',
        ['kernel-license', 'debian-org'],
      ],
    ],
  },
  {
    id: 'debian',
    year: 1993,
    title: 'Debian',
    category: 'Distributions',
    summary:
      'Ian Murdock founded Debian on 16 August 1993 with a plan to build a Linux distribution in public.',
    sections: [
      [
        'A distribution as a shared project',
        'A working system needs far more than a [kernel](linux). Someone has to choose programs, make them build together and decide what happens when one changes. Murdock invited people to share this work from the start. Debian grew from a small group into a project with maintainers around the world.',
        ['debian-history'],
      ],
      [
        'The work inside a package',
        'Imagine installing a photo editor. It may depend on libraries for reading several image formats. Debian packages record these relationships. A tool such as [APT](atlas-package-management) can use them to find the other packages needed to complete the installation.',
        ['apt-guide', 'debian-about'],
      ],
      [
        'What came from it',
        'The first [Ubuntu](ubuntu) release drew on Debian’s package collection. [Raspberry Pi OS](raspberry-pi) builds on Debian too. In 2025 the project added a new official processor target, [64-bit RISC-V](risc-v). Each connection shows a different way a distribution can grow.',
        ['ubuntu-release', 'pi-os', 'debian-13'],
      ],
    ],
  },
  {
    id: 'linux-1',
    year: 1994,
    title: 'Linux 1.0',
    category: 'Development',
    summary:
      'On 14 March 1994, the Linux kernel reached version 1.0. The public archives still preserve that release and its fixes.',
    sections: [
      [
        'Reading the archive',
        'The University of Helsinki recorded the 1.0 date in its announcement for the following year’s 1.2 release. Open the 1.0 archive and compare two kinds of files. A full source archive contains a version of the kernel. A patch describes the changes needed to move from an earlier version.',
        ['linux-10', 'linux-archive'],
      ],
      [
        'What the number tells you',
        'A kernel release and a distribution release have separate clocks. A [Debian](debian) release can receive kernel fixes while keeping its own release name. In the live desktop, uname -r prints the kernel release. The number next to Tiny Core identifies the distribution.',
        ['gnu-linux', 'man-pages'],
      ],
      [
        'How the work changed',
        'Early kernel developers circulated patches and archives. With [Git](git), maintainers could record the history of a series of changes and merge branches. Patches still matter today because they give reviewers a specific change to discuss.',
        ['git-history', 'kernel-patches'],
      ],
    ],
  },
  {
    id: 'kde',
    year: 1998,
    title: 'KDE 1.0',
    category: 'Desktops',
    summary:
      'KDE’s first stable release made a case for a Unix desktop where applications behaved like parts of the same system.',
    sections: [
      [
        'A desktop with shared conventions',
        'On 12 July 1998 the KDE team released version 1.0. Unix had graphical programs already. The team wanted someone moving between a file manager, a text editor and a help viewer to recognise familiar menus and controls in each application.',
        ['kde-release'],
      ],
      [
        'What a desktop changes',
        'A file manager offers windows, icons and menus. The [filesystem](atlas-filesystem-fhs) underneath still uses paths. A person who learned to manage files with a mouse could open a terminal and work with the same documents.',
        ['kde-release', 'gnu-linux'],
      ],
      [
        'A choice that survived',
        'Today KDE’s desktop is called Plasma. It is one of several [desktop environments](atlas-desktop-environments) available on Linux. The following year, [GNOME](gnome) reached its own 1.0 release. The two projects share conventions for describing applications to the desktop.',
        ['freedesktop', 'gnome-release'],
      ],
    ],
  },
  {
    id: 'gnome',
    year: 1999,
    title: 'GNOME 1.0',
    category: 'Desktops',
    summary:
      'GNOME 1.0 brought a desktop, a toolkit and a set of graphical applications to Unix-like systems in March 1999.',
    sections: [
      [
        'Common tasks',
        'On 3 March the GNOME project announced its first major release at LinuxWorld. Its announcement focused on the actions people perform repeatedly, such as starting a program and finding a document. Integrating those actions was a project of its own, separate from developing the [kernel](linux).',
        ['gnome-release', 'about-linux'],
      ],
      [
        'Why applications cross desktops',
        'GNOME and [KDE](kde) can both use desktop entry files. A launcher reads a name, an icon and an instruction for starting a program. With this shared convention, an application can appear in different menus without its author building a menu for each environment.',
        ['freedesktop', 'desktop-entry'],
      ],
      [
        'Compare the layers',
        'Try switching layouts in the desktop simulator. Notice which controls move and which files stay put. On an installed machine, the distribution also decides which [desktop](atlas-desktop-environments) and applications to offer by default.',
        ['gnu-linux', 'ubuntu-release'],
      ],
    ],
  },
  {
    id: 'ubuntu',
    year: 2004,
    title: 'Ubuntu 4.10',
    category: 'Distributions',
    summary:
      'The first Ubuntu release, nicknamed Warty Warthog, paired Debian packages with a selected desktop and a six-month release plan.',
    sections: [
      [
        'A short list of defaults',
        'On 20 October 2004, Mark Shuttleworth announced the first Ubuntu release. The project drew on [Debian](debian) and chose a small set of applications for the installation CD. Someone setting up a PC could get a working desktop before deciding which other tools to install.',
        ['ubuntu-release'],
      ],
      [
        'Two different clocks',
        'The version 4.10 records the year and month of release. The original plan called for a new release every six months and 18 months of support for each. A release interval says when the next version arrives. A support window says how long a particular version gets fixes.',
        ['ubuntu-release'],
      ],
      [
        'What to check today',
        'Support periods have changed since that first release. Check the dates for the exact version you plan to use. Other projects, including [Kerala’s school desktop](kerala-schools), select a particular Ubuntu base and change the software around it.',
        ['ubuntu-cycle', 'kite-os'],
      ],
    ],
  },
  {
    id: 'git',
    year: 2005,
    title: 'Git and kernel development',
    category: 'Development',
    highlight: 'Version control',
    summary:
      'When the Linux community needed a different way to manage patches, Linus Torvalds started Git. Its design lets developers work on separate histories and bring them together.',
    sections: [
      [
        'A problem of scale',
        'In the early years, developers circulated patches and source archives. They later used BitKeeper, a proprietary version control system. When the arrangement allowing free use ended in 2005, [Torvalds](linus-torvalds) and other developers needed a system that could handle the kernel’s size and many parallel branches.',
        ['git-history'],
      ],
      [
        'A change can travel',
        'Imagine two developers fixing different drivers. Each can make a commit in a local repository. A maintainer can examine the two changes, test them together and merge them. The resulting history records where the work came from. A project can use Git without depending on a particular hosting website.',
        ['git-history', 'git-basics'],
      ],
      [
        'Review still matters',
        'Linux contributors send changes to the people responsible for the relevant subsystem. A patch explains both the problem and the proposed fix. Reviewers can suggest revisions before a maintainer accepts the change. Git keeps the history of accepted changes, while discussion often happens on mailing lists.',
        ['kernel-patches', 'kernel-process'],
      ],
    ],
  },
  {
    id: 'android',
    year: 2008,
    title: 'Android and the Linux kernel',
    category: 'Linux in use',
    highlight: 'Mobile phones',
    summary:
      'The T-Mobile G1 put Android in people’s pockets. Its software paired a Linux kernel with a new environment for mobile apps.',
    sections: [
      [
        'The first Android phone',
        'In 2008 the T-Mobile G1 shipped with the first public version of Android and a store called Android Market. Under the phone interface was a familiar division of labour. The [Linux kernel](linux) handled resources and device access while a different set of tools supported mobile applications.',
        ['android-g1', 'android-platform'],
      ],
      [
        'Following a camera request',
        'When an app asks for a photo, Android’s framework provides a camera interface. A hardware abstraction layer connects that interface to a device-specific implementation. Kernel drivers communicate with the hardware. App developers can use the framework without writing a new driver for each phone.',
        ['android-platform'],
      ],
      [
        'Why a desktop program may not run',
        'A program can depend on a particular runtime, window system or library. Android provides its own application framework and runtime. Sharing a kernel with [Debian](debian) does not supply those other pieces. Android also adapts long-term Linux releases for its hardware and software needs.',
        ['android-kernel', 'android-platform'],
      ],
    ],
  },
  {
    id: 'raspberry-pi',
    year: 2012,
    title: 'Raspberry Pi and Linux',
    category: 'Linux in use',
    highlight: '$35 at launch',
    summary:
      'The original Raspberry Pi Model B gave students a small computer they could use for experiments without changing the family PC.',
    sections: [
      [
        'A computer on one board',
        'Raspberry Pi launched the Model B on 29 February 2012 for $35. The board needed power, storage and peripherals. The original configuration included two USB ports, Ethernet, an HDMI connection and an SD card slot.',
        ['pi-launch'],
      ],
      [
        'A familiar system on different hardware',
        'Raspberry Pi OS is based on [Debian](debian). That makes many of the usual package names and shell commands familiar. The processor matters too. An application compiled for an x86 PC usually needs a different build for the Arm processor on a Pi.',
        ['pi-os', 'debian-about'],
      ],
      [
        'A first comparison',
        'Run uname -m on a Pi and again in the live browser desktop. The command identifies the machine architecture reported by each kernel. The shell syntax can stay the same even when the machine code underneath it differs.',
        ['man-pages', 'pi-os'],
      ],
    ],
  },
  {
    id: 'top500',
    year: 2017,
    title: 'Linux takes the entire TOP500',
    category: 'Linux in use',
    highlight: '500 of 500',
    summary:
      'In November 2017 every machine on the TOP500 supercomputer list ran a Linux-based operating system for the first time.',
    sections: [
      [
        'The last two systems',
        'Two IBM POWER systems running AIX fell off the list that November. Their departure brought the Linux share to 500 out of 500. A change in membership produced the milestone. The two machines did not have to switch operating systems for the percentage to change.',
        ['top500-linux', 'top500-2017'],
      ],
      [
        'What the list measures',
        'TOP500 ranks submitted systems by performance on a benchmark that solves a dense system of linear equations. The ranking describes that workload, and the operating system count describes those entries. Neither figure measures the share of Linux on personal computers.',
        ['linpack', 'top500-2017'],
      ],
      [
        'One family, different systems',
        'A shared kernel family leaves room for specialised hardware, libraries and scheduling tools. At Oak Ridge, [Frontier](frontier) combines a Linux-based Cray operating system with accelerators and a job scheduler. Its users ask for computing resources in batches.',
        ['frontier'],
      ],
    ],
  },
  {
    id: 'proton',
    year: 2018,
    title: 'Proton and Steam Play',
    category: 'Linux in use',
    highlight: 'PC gaming',
    summary:
      'In August 2018 Valve introduced a Steam Play beta that let Linux users run selected Windows games through Proton.',
    sections: [
      [
        'What the player sees',
        'Steam Play had already let customers access different platform builds with one purchase. The 2018 beta added another route. A [Linux](linux) user could launch a supported Windows build from the Steam client, even when the developer had never shipped a native Linux version.',
        ['steam-play'],
      ],
      [
        'What the game sees',
        'Proton uses Wine and related components to provide interfaces a Windows game expects. For example, a graphics translation layer can turn Direct3D calls into Vulkan operations. SteamOS, a Linux [distribution](atlas-distributions-guide), uses this approach on the Steam Deck.',
        ['proton-source', 'steam-proton', 'steamos'],
      ],
      [
        'Where compatibility can stop',
        'A game may reach its main menu and still refuse to join an online match. Some anti-cheat systems require the publisher to enable support. Check the game’s official status, then compare recent ProtonDB reports for your graphics hardware. Test the mode you actually play.',
        ['steam-proton', 'protondb', 'areweanticheatyet'],
      ],
    ],
  },
  {
    id: 'ingenuity',
    year: 2021,
    title: 'Linux on Mars',
    category: 'Linux in use',
    highlight: '72 flights',
    summary:
      'NASA’s Ingenuity helicopter carried a Linux computer to Mars. On 19 April 2021 it made the first powered, controlled flight on another planet.',
    sections: [
      [
        'A shadow on the ground',
        'Look at the photograph from Ingenuity’s first flight. The dark shape is the helicopter’s own shadow. The camera pointed down for a reason. By tracking how features on the ground moved between images, the helicopter could estimate how fast it was travelling over the surface.',
        ['first-flight', 'ingenuity-paper'],
      ],
      [
        'Which part ran Linux?',
        'The helicopter’s Snapdragon processor ran [Linux](linux). It handled visual navigation, commands, radio communication and data from the mission. The team used JPL’s F Prime flight software framework. Separate microcontrollers processed sensor readings and ran the flight-control calculations that kept the aircraft stable.',
        ['ingenuity-paper', 'fprime'],
      ],
      [
        'Five planned tests, 72 flights',
        'NASA originally planned up to five flights in 30 days. Ingenuity went on to scout routes for the Perseverance rover. Its last flight took place on 18 January 2024. After the landing, images showed damage to a rotor blade. The mission ended with more than two hours in the air.',
        ['ingenuity-mission'],
      ],
    ],
  },
  {
    id: 'frontier',
    year: 2022,
    title: 'Frontier reaches exascale',
    category: 'Linux in use',
    highlight: '1.102 exaflop/s',
    summary:
      'At Oak Ridge National Laboratory, Frontier became the first system on the TOP500 list to sustain over a quintillion floating-point operations per second on its benchmark.',
    sections: [
      [
        'The one followed by 18 zeros',
        'One exaflop per second means 1,000,000,000,000,000,000 floating-point operations per second. Frontier recorded 1.102 exaflop/s in the June 2022 [TOP500](top500) ranking. The figure describes a particular test that solves linear equations. Real scientific jobs have their own bottlenecks.',
        ['frontier-benchmark', 'frontier-highlights', 'linpack'],
      ],
      [
        'Where Linux fits',
        'Frontier runs Cray OS, based on SUSE Linux Enterprise Server. Researchers request time on groups of compute nodes. A node combines a CPU, memory and GPU accelerators. The scheduler assigns resources, and the application has to divide up its work to use them.',
        ['frontier'],
      ],
      [
        'Why a bigger job can wait',
        'Imagine splitting a calculation into a thousand parts. If each part needs results from all the others, time spent moving data can dominate the calculation. The interconnect between machines and the layout of the program matter alongside processor speed.',
        ['frontier', 'linpack'],
      ],
    ],
  },
  {
    id: 'real-time-linux',
    year: 2024,
    title: 'Real-time Linux',
    category: 'Development',
    highlight: 'Linux 6.12',
    summary:
      'After roughly two decades of work, Linux 6.12 brought the PREEMPT_RT real-time option into the mainline kernel.',
    sections: [
      [
        'A deadline you can hear',
        'Imagine a music program filling an audio buffer every few milliseconds. It can finish most buffers early and still produce a click if one arrives too late. The longest delay matters. Real-time work asks how predictably a system responds to an event.',
        ['linux-35', 'rt-kernel'],
      ],
      [
        'Making work interruptible',
        'With PREEMPT_RT, a higher-priority task can interrupt more work inside the kernel. Many interrupt handlers run as schedulable threads. If a high-priority task needs a lock held by a lower-priority task, priority inheritance can temporarily boost the holder so it can finish.',
        ['rt-kernel'],
      ],
      [
        'An option, with trade-offs',
        'Linux 6.12 arrived in November 2024. The release made real-time support available on supported architectures. A distribution still has to enable it, and a system designer still has to test the hardware, drivers and workload against the actual deadline.',
        ['linux-35', 'kernel-releases', 'rt-kernel'],
      ],
    ],
  },
  {
    id: 'risc-v',
    year: 2025,
    title: 'Debian on RISC-V',
    category: 'Distributions',
    highlight: '64-bit RISC-V',
    summary:
      'Debian 13, released on 9 August 2025, made riscv64 an officially supported architecture for the first time.',
    sections: [
      [
        'What a port involves',
        'An instruction set describes the operations a processor understands. A program built for an x86 laptop contains different machine instructions from a program built for RISC-V. A distribution port brings together a working kernel, a compiler, libraries, packages and installation tools for the target architecture.',
        ['debian-13', 'debian-ports'],
      ],
      [
        'Why distribution support matters',
        'Getting the [Linux kernel](linux) to start on a board is one step. A complete distribution also has to make applications installable and updatable. Official [Debian](debian) support gives people access to packages built for that processor family. Hardware support can still vary by board.',
        ['debian-13', 'debian-ports'],
      ],
      [
        'The distance from 1991',
        'The [first public Linux notes](linus-torvalds) described an i386 PC with specific hardware. Over time, porting became a regular part of releases. In the same edition that added riscv64, Debian ended the regular installer for i386.',
        ['linux-001', 'debian-13'],
      ],
    ],
  },
  {
    id: 'linux-at-35',
    year: 2026,
    title: 'Thirty-five years of Linux',
    category: 'Development',
    summary:
      'The Linux Foundation’s 35-year retrospective follows the people and engineering decisions behind a project that began with a single Usenet post.',
    sections: [
      [
        'Two documents, 35 years apart',
        'Read the [1991 announcement](linus-torvalds) beside the Foundation’s 2026 retrospective. The first describes a project tied to one kind of PC. The second follows contributors adapting Linux to machines that range from handheld devices to scientific computers.',
        ['minix-post', 'linux-35', 'linux-anniversary'],
      ],
      [
        'Who decides what goes in?',
        'The kernel has maintainers for different subsystems. A change to a driver goes to people familiar with that hardware. They review the proposal and can collect accepted changes in a [Git](git) tree. Changes travel up through maintainers before reaching the mainline kernel.',
        ['kernel-patches', 'kernel-process'],
      ],
      [
        'Read one case closely',
        'Page 28 of the report follows [real-time Linux](real-time-linux) over two decades. It is a useful counterpoint to a release date. A feature can be in use and under review for years before the remaining pieces arrive in an official release.',
        ['linux-35', 'rt-kernel'],
      ],
    ],
  },
  {
    id: 'kerala-schools',
    location: 'India',
    title: 'Linux in Kerala’s schools',
    category: 'Linux in use',
    highlight: 'Education',
    summary:
      'Kerala Infrastructure and Technology for Education (KITE) built a Linux desktop around the software teachers and pupils use in class.',
    sections: [
      [
        'A distribution for a classroom',
        'KITE’s software catalogue lists editions of KITE GNU/Linux based on [Ubuntu](ubuntu). The base supplies the operating system and its packages. A school can then distribute a common selection of applications to its labs, including software for learning and creating educational material.',
        ['kite-os', 'kite-schools'],
      ],
      [
        'Why a common setup helps',
        'Imagine a teacher preparing a lesson on one machine and teaching it on another. The lesson is easier to repeat if the same application and file format work in both places. KITE describes sharing and adapting learning material as a reason to use free software.',
        ['kite-schools'],
      ],
      [
        'A lesson for a personal switch',
        'Pick one piece of coursework and open a copy on Linux. Check the layout, edit it, export it and ask a classmate to open the result. If your course requires a particular exam browser, check that separately before changing your main computer.',
        ['kite-os', 'mint-guide'],
      ],
    ],
  },
];
