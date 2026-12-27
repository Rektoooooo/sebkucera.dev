// All editable site content lives here.
// Every fact on an app page comes from that project's README or its App Store listing.

export const LINKS = {
  email: 'sebastian.kucera@icloud.com',
  github: 'https://github.com/Rektoooooo',
  linkedin: 'https://www.linkedin.com/in/sebastian-kucera-31719b1b0/',
  x: 'https://x.com/Rektoooooo',
}

export const ME = {
  first: 'Sebastian',
  last: 'Kučera',
  role: 'iOS developer in Prague',
  pitch: 'I build iOS apps with SwiftUI and tools for the Mac.',
  avatar: '/img/avatar.webp',
}

// The About section ("Meet the developer").
export const ABOUT = [
  'I started writing Swift in my bedroom about five years ago and never really stopped. Today I build native iPhone and Mac apps with SwiftUI, four of them on the App Store, plus tools for developers like Bow and CC Settings.',
  'I study software engineering at Unicorn University in Prague, and I care about the last ten percent: haptics, empty states, spacing. The stuff everyone feels but nobody sees.',
]
export const FACTS = [
  { icon: 'pin', text: 'Prague, Czechia' },
  { icon: 'cap', text: 'Unicorn University' },
  { icon: 'code', text: 'Writing Swift for ~5 years' },
]
export const STACK = ['Swift', 'SwiftUI', 'SwiftData', 'CloudKit', 'HealthKit', 'WidgetKit', 'StoreKit 2', 'TypeScript', 'React', 'Next.js', 'Electron', 'Supabase']

// "What I do" and the business pitch.
export const SERVICES = [
  { icon: 'phone', tint: 'tint-blue', title: 'iPhone & iPad apps', text: 'Native SwiftUI apps from the first sketch to the App Store, with HealthKit, widgets, Apple Watch and subscriptions when you need them.' },
  { icon: 'mac', tint: 'tint-violet', title: 'Mac apps & tools', text: 'Native Mac apps and menu-bar utilities, signed, notarized and installable with Homebrew.' },
  { icon: 'globe', tint: 'tint-pink', title: 'Websites & web apps', text: 'Fast, polished sites and web apps in React and Next.js, for clients like Autoškola Trefa and LocalCoder.' },
]
export const HIRE = {
  eyebrow: 'For businesses',
  title: 'Need an app or a website for your business?',
  text: 'Tell me what you have in mind: what it should do, who it’s for and when you need it. I usually reply within a day, often with questions.',
  subject: 'Project inquiry',
  status: 'Taking on new projects',
  icons: ['shadowlift', 'drivepass', 'myhabitowl', 'bow'],
}

// Sidebar "What's new" card.
// Easter eggs: the "About This Developer" window (menu bar logo, or tap the avatar) and Spotlight (⌘K).
export const SYSTEM_INFO = {
  version: 'Sebastian 26',
  specs: [
    ['Chip', 'Swift 6 + SwiftUI'],
    ['Memory', 'About five years of Swift'],
    ['Startup Disk', 'Prague, Czechia'],
    ['Graphics', 'Pixel-perfect, mostly'],
    ['Cooling', 'Espresso'],
  ],
  serial: 'HIRE-ME-2026',
}
// The hidden game: opens from the Chip row in About This Developer, the lit castle window on the wallpaper, or
// Spotlight ("nand", "chip", "game").
export const NAND = {
  url: import.meta.env?.VITE_NAND_URL ?? 'https://nand.sebthe.dev/',
  title: 'Nothing but NAND',
  loading: 'Powering up 12,989 NAND gates…',
  offline: 'The chip isn’t answering right now. Try again in a minute.',
}
export const SPOTLIGHT_JOKES = [
  { words: ['nand', 'chip', 'game', 'play', 'gate', 'hra'], title: 'Nothing but NAND', text: 'You found it. A game running on 12,989 simulated gates. Press Return.', action: 'nand' },
  { words: ['coffee', 'espresso', 'kava', 'káva'], title: 'Espresso level: dangerously high', text: 'Every app here was built on it.' },
  { words: ['password', 'heslo', '1234'], title: 'Nice try', text: 'The password is scrolling.' },
  { words: ['hello', 'hi', 'hey', 'ahoj'], title: 'Ahoj! 👋', text: 'Press Return to say hi by email.', action: 'email' },
  { words: ['konami', 'party', 'confetti'], title: 'Party mode', text: 'Press Return. You know you want to.', action: 'party' },
  { words: ['sudo', 'hire'], title: 'sudo hire sebastian', text: 'Permission granted. Press Return.', action: 'email' },
]

// Screenshot helper: /img/shots/<app>-<n>.webp with its pixel size (prevents layout shift).
const PHONE = [560, 1217]
// iPhone posters from site/screenshot-kit/phones.html.
const POSTER = [840, 1824]
// Mac apps' App Store-style shots from site/screenshot-kit (16:10).
const MAC = [1600, 1000]
const shots = (id, count, size = PHONE) =>
  Array.from({ length: count }, (_, i) => ({ src: `/img/shots/${id}-${i + 1}.webp`, w: size[0], h: size[1] }))
const gh = (repo) => `https://github.com/Rektoooooo/${repo}`

// Every app gets an App Store–style page at #/app/<id>.
// `repo` / `appStoreId` feed the release snapshot (scripts/releases.mjs) behind "What's New" and the timeline;
// `launched` puts an app with neither on the timeline.
// `card` is how it looks on the Discover page; `strip` is the row of facts under the header.
export const APPS = {
  drivepass: {
    name: 'DrivePass',
    subtitle: 'Pass the Czech driving test',
    icon: '/img/apps/drivepass.webp',
    appStoreId: 6763370703,
    action: { label: 'Open drivepass.cz', href: 'https://drivepass.cz' },
    secondary: { label: 'App Store', href: 'https://apps.apple.com/app/czech-driving-test-drivepass/id6763370703' },
    card: {
      eyebrow: 'Featured · Web & iPhone',
      title: 'Pass the Czech driving test. Have fun doing it.',
      tagline: 'Driving-test prep, plus a platform for driving schools',
      cta: 'VISIT',
      bg: 'bg-drivepass',
    },
    strip: [
      { label: 'Price', value: 'Free', note: 'No ads' },
      { label: 'Questions', value: '1,136', note: 'Official bank' },
      { label: 'Platform', value: 'Web', note: 'iPhone & iPad' },
      { label: 'Language', value: '4', note: 'CS, EN, UK, VI' },
      { label: 'Built with', value: 'SwiftUI', note: '+ Next.js' },
    ],
    shotsKind: 'phone',
    shots: shots('drivepass', 6),
    description: [
      'DrivePass turns studying for the Czech driving theory test into something you actually want to open. You learn on a Duolingo-style path, review with spaced repetition, and take mock exams in the exact official format: 25 questions, 30 minutes, 43 points out of 50 to pass.',
      'Driving schools get their own side. Instructors can message students, sync lessons with Apple Calendar, and handle documents and payments from the web.',
    ],
    features: [
      'All 1,136 official questions',
      'All 329 road signs',
      'Spaced repetition that knows when you’re ready',
      'Mock exams in the official format',
      'Junction-priority trainer',
      'Czech, English, Ukrainian and Vietnamese',
    ],
    info: [
      ['For', 'Learner drivers and driving schools'],
      ['Platforms', 'Web, iPhone and iPad'],
      ['Languages', 'Czech, English, Ukrainian, Vietnamese'],
      ['Price', 'Free theory practice, no ads'],
      ['Data', 'Stored in the EU'],
      ['Built with', 'SwiftUI, Next.js, Supabase'],
    ],
    links: [
      ['Website', 'https://drivepass.cz'],
      ['App Store', 'https://apps.apple.com/app/czech-driving-test-drivepass/id6763370703'],
    ],
  },

  shadowlift: {
    name: 'ShadowLift',
    subtitle: 'Fitness Tracker',
    icon: '/img/apps/shadowlift.webp',
    appStore: true,
    appStoreId: 6743451583,
    action: { label: 'View in App Store', href: 'https://apps.apple.com/app/shadowlift/id6743451583' },
    row: 'Workout tracker with HealthKit sync',
    strip: [
      { label: 'Price', value: 'Free', note: 'In-app purchases' },
      { label: 'Age', value: '13+', note: 'Years old' },
      { label: 'Category', value: 'Fitness', note: 'Health & Fitness' },
      { label: 'Requires', value: 'iOS 26', note: 'iPhone & iPad' },
      { label: 'Language', value: 'EN', note: 'English' },
    ],
    shotsKind: 'phone',
    shots: shots('shadowlift', 5, POSTER),
    description: [
      'ShadowLift is a workout log for people who actually lift. Build your own split, log every set (warm-ups, drop sets, sets to failure) and let it spot your personal records. Progress photos, a muscle radar chart and weight and BMI charts show how far you’ve come.',
      'It works offline, syncs through iCloud and Apple Health, and the Pro + AI plan adds workout summaries generated on-device with Apple Intelligence.',
    ],
    features: [
      'Custom splits, with five templates to start from',
      'Warm-up, drop, failure and other set types',
      'Automatic personal-record detection',
      'Progress photos with a pose overlay',
      'Apple Health and iCloud sync',
      'On-device AI summaries (Pro + AI)',
    ],
    info: [
      ['Category', 'Health & Fitness'],
      ['Compatibility', 'iPhone and iPad with iOS 26 or later'],
      ['Languages', 'English'],
      ['Age rating', '13+'],
      ['Price', 'Free, with in-app purchases'],
      ['Built with', 'SwiftUI, SwiftData, CloudKit, HealthKit'],
    ],
    links: [
      ['Website', 'https://shadowlift.app'],
      ['Source code', gh('ShadowLift')],
    ],
  },

  nyoodle: {
    name: 'Nyoodle',
    subtitle: 'Cute cat puzzle',
    icon: '/img/apps/nyoodle.webp',
    appStore: true,
    appStoreId: 6851417601,
    action: { label: 'View in App Store', href: 'https://apps.apple.com/app/id6851417601' },
    row: 'A puzzle about very long cats',
    launched: { date: '2026-12-26', note: 'Free on the App Store' },
    strip: [
      { label: 'Price', value: 'Free', note: 'Ads, in-app purchases' },
      { label: 'Age', value: '13+', note: 'Years old' },
      { label: 'Category', value: 'Puzzle', note: 'Games' },
      { label: 'Requires', value: 'iOS 26', note: 'iPhone & iPad' },
      { label: 'Language', value: 'EN', note: 'English' },
    ],
    shotsKind: 'phone',
    shots: shots('nyoodle', 5, POSTER),
    description: [
      'These cats are very long, and they all want to go home. Pull each one to the cushion of its colour and fill every tile. Cats may never cross, so sooner or later one of them has to take the long way round.',
      'There’s a new board every day, 2,000 levels with more after that, and a 90-second Rush for when you’re in a hurry. No account, and no lives that run out.',
    ],
    features: [
      'A new daily board, the same for everybody',
      '2,000 levels, and more after that',
      'Rush: as many small boards as you can in 90 seconds',
      'A weekly challenge of five boards, one try each',
      'Cats to collect, with silly hats and a room of their own',
      'Optional rankings, no account needed',
    ],
    info: [
      ['Category', 'Games, Puzzle'],
      ['Compatibility', 'iPhone and iPad with iOS 26 or later'],
      ['Languages', 'English'],
      ['Age rating', '13+'],
      ['Price', 'Free, with ads and in-app purchases'],
      ['Built with', 'SwiftUI'],
    ],
    links: [['Website', 'https://nyoodle.sebthe.dev']],
  },
  myhabitowl: {
    name: 'MyHabitOwl',
    subtitle: 'Build better habits',
    icon: '/img/apps/myhabitowl.webp',
    appStore: true,
    appStoreId: 6757938878,
    action: { label: 'View in App Store', href: 'https://apps.apple.com/app/myhabitowl/id6757938878' },
    row: 'Habits, streaks and focus sessions',
    strip: [
      { label: 'Price', value: 'Free', note: 'In-app purchases' },
      { label: 'Age', value: '9+', note: 'Years old' },
      { label: 'Category', value: 'Lifestyle', note: 'Habits' },
      { label: 'Also on', value: 'Watch', note: 'Premium' },
      { label: 'Language', value: 'EN', note: 'English' },
    ],
    shotsKind: 'phone',
    shots: shots('myhabitowl', 5, POSTER),
    description: [
      'MyHabitOwl is a habit tracker with an owl who keeps you honest. Track yes/no habits, numbers or timed habits, keep your streaks alive, and chain habits together so one leads into the next.',
      'There’s a built-in focus timer, Apple Health integration for sleep, water and calories, Home Screen widgets, and an Apple Watch app with Premium.',
    ],
    features: [
      'Yes/no, numeric and timed habits',
      'Streaks and completion charts',
      'Habit chains',
      'Pomodoro-style focus timer',
      'Apple Health: sleep, water, calories',
      'Widgets, and an Apple Watch app with Premium',
    ],
    info: [
      ['Category', 'Lifestyle'],
      ['Compatibility', 'iPhone and iPad with iOS 26 or later'],
      ['Apple Watch', 'Companion app with Premium'],
      ['Languages', 'English'],
      ['Age rating', '9+'],
      ['Price', 'Free, with in-app purchases'],
      ['Built with', 'SwiftUI, SwiftData, WidgetKit'],
    ],
    links: [['Source code', gh('HabitFlow')]],
  },

  clawdisland: {
    name: 'Clawd Island',
    subtitle: 'Claude Code, right by your Mac’s camera',
    icon: '/img/apps/clawdisland.webp',
    repo: 'clawd-island-releases',
    action: { label: 'Try free for 3 days', href: 'https://clawdisland.sebthe.dev' },
    card: {
      eyebrow: 'Developer tools',
      title: 'Claude Code, right by your camera',
      tagline: 'Approve, answer and reply from the island',
      cta: 'TRY',
      bg: 'bg-clawd',
    },
    row: 'Claude Code sessions around your camera',
    strip: [
      { label: 'Price', value: '$9.99', note: 'After 3 free days' },
      { label: 'License', value: 'One-time', note: '1, 2 or 4 Macs' },
      { label: 'Requires', value: 'macOS 14', note: 'Apple silicon' },
      { label: 'Works with', value: 'Claude', note: 'Code and the app' },
      { label: 'Clawd', value: '16', note: 'LED moods' },
    ],
    shotsKind: 'mac',
    shots: shots('clawdisland', 4, MAC),
    description: [
      'Clawd Island is a small black island around the camera at the top of your MacBook’s screen. It shows what every Claude Code session is doing, and Clawd, a little LED mascot, animates differently for each state: thinking, writing, waiting for you or done.',
      'When Claude asks a question, wants a permission or has a plan ready, it pops out of the island and you answer right there, with the diff in front of you. You can reply to a finished session, jump to its exact terminal tab with ⌃G, and keep an eye on your usage limits, all without switching windows.',
    ],
    features: [
      'Every Claude Code session at a glance',
      'Answer questions, permissions and plans from the island',
      'Reply to a session without switching apps',
      'Jump to the exact tab or session with ⌃G',
      'Usage limits in the pill and the menu bar',
      'StayAwake built in for a lid-shut Mac',
    ],
    info: [
      ['Category', 'Developer tools'],
      ['Compatibility', 'macOS 14 or later, Apple silicon'],
      ['Works with', 'Claude Code in Terminal, iTerm2, Ghostty and tmux, and the Claude app'],
      ['Price', 'Free for 3 days, then a one-time license'],
      ['Licenses', '$9.99 for 1 Mac, $14.99 for 2, $24.99 for 4'],
      ['Built with', 'Swift, SwiftUI, AppKit'],
    ],
    links: [
      ['Website', 'https://clawdisland.sebthe.dev'],
      ['Releases', gh('clawd-island-releases')],
    ],
  },

  bow: {
    name: 'Bow',
    subtitle: 'A browser in the spirit of Arc',
    icon: '/img/apps/bow.webp',
    repo: 'bow',
    action: { label: 'Download for Mac', href: `${gh('bow')}/releases/latest` },
    secondary: { label: 'Website', href: 'https://bowbrowser.sebthe.dev' },
    card: {
      eyebrow: 'Browser',
      title: 'A browser in the spirit of Arc',
      tagline: 'Sidebar tabs, Spaces, Peek, Split View',
      cta: 'GET',
      bg: 'bg-bow',
    },
    strip: [
      { label: 'Price', value: 'Free', note: 'Open source' },
      { label: 'License', value: 'MIT', note: 'On GitHub' },
      { label: 'Requires', value: 'macOS 13', note: 'Apple silicon' },
      { label: 'Built with', value: 'Electron', note: 'TypeScript' },
    ],
    shotsKind: 'mac',
    shots: shots('bow', 4, MAC),
    description: [
      'Bow is an open-source Mac browser in the spirit of Arc. Tabs live in a vertical sidebar, Spaces keep work and life apart, and tabs you haven’t touched in a while tidy themselves away.',
      'Peek opens links in a preview, Split View puts two pages side by side, and the Command Bar (⌘T) gets you anywhere. It blocks ads and trackers, and it can import your Arc setup.',
    ],
    features: [
      'Vertical sidebar with pinned tabs and folders',
      'Spaces with their own profiles',
      'Peek and Split View',
      'Command Bar (⌘T)',
      'Ad and tracker blocking',
      'Import from Arc',
    ],
    info: [
      ['Category', 'Web browser'],
      ['Compatibility', 'macOS 13 or later, Apple silicon'],
      ['License', 'MIT'],
      ['Price', 'Free'],
      ['Built with', 'Electron, TypeScript'],
    ],
    links: [
      ['Website', 'https://bowbrowser.sebthe.dev'],
      ['Source code', gh('bow')],
    ],
  },

  airflow: {
    name: 'Airflow',
    subtitle: 'Fan control for Apple silicon Macs',
    icon: '/img/apps/airflow.webp',
    launched: { date: '2026-11-30', note: '$4.99, with a 7-day free trial' },
    action: { label: 'Try free for 7 days', href: 'https://airflow.sebthe.dev' },
    card: {
      eyebrow: 'Menu bar',
      title: 'Fan control that can’t lock you out',
      tagline: 'Presets, curves and a 95 °C failsafe',
      cta: 'TRY',
      bg: 'bg-airflow',
    },
    row: 'Fan control with a failsafe',
    strip: [
      { label: 'Price', value: '$4.99', note: '7-day free trial' },
      { label: 'One license', value: '3 Macs', note: 'Every account' },
      { label: 'Requires', value: 'macOS 26', note: 'Apple silicon' },
      { label: 'Failsafe', value: '95 °C', note: 'Back to macOS' },
      { label: 'Lives in', value: 'Menu bar', note: 'No Dock icon' },
    ],
    shotsKind: 'mac',
    shots: shots('airflow', 4, MAC),
    description: [
      'Airflow puts your Mac’s fans in the menu bar. Pick a preset (Auto, Full blast or one of your own), give each fan a fixed speed or a curve that follows the CPU, GPU or any other sensor, and watch live fan speeds and temperatures.',
      'It’s built so it can’t lock you out. One background helper owns the fans for every account on the Mac, every change is checked against what the fans actually do, and if the CPU or GPU stays at 95 °C while you’re holding a fan down, the fans go back to macOS. Hotkeys, Shortcuts and a command-line tool (airflowctl) are included.',
    ],
    features: [
      'Presets: Auto, Full blast and your own',
      'Temperature curves you drag into shape',
      'Live fan speeds and temperatures',
      'Every change confirmed against the real fans',
      '95 °C failsafe hands the fans back to macOS',
      'Hotkeys, Shortcuts and airflowctl',
    ],
    info: [
      ['Category', 'Utilities'],
      ['Compatibility', 'Apple silicon Mac with macOS 26 or later'],
      ['Price', '7-day free trial, then $4.99 once'],
      ['Devices', 'One license covers up to 3 Macs, every account on each'],
      ['Built with', 'Swift 6, SwiftUI'],
    ],
    links: [['Website', 'https://airflow.sebthe.dev']],
  },

  juice: {
    name: 'Juice',
    subtitle: 'The battery icon, opened up',
    icon: '/img/apps/juice.webp',
    launched: { date: '2026-12-09', note: 'Free, for Apple silicon Macs' },
    action: { label: 'Download for Mac', href: 'https://juice.sebthe.dev/Juice.dmg' },
    secondary: { label: 'Website', href: 'https://juice.sebthe.dev' },
    card: {
      eyebrow: 'Menu bar',
      title: 'The battery icon, opened up',
      tagline: 'Where the power goes, app by app, in watts',
      cta: 'GET',
      bg: 'bg-juice',
    },
    row: 'Where the power goes, app by app',
    strip: [
      { label: 'Price', value: 'Free', note: 'No account' },
      { label: 'Requires', value: 'macOS 26', note: 'Apple silicon' },
      { label: 'At idle', value: '0.0002 W', note: 'Itself' },
      { label: 'Lives in', value: 'Menu bar', note: 'No Dock icon' },
    ],
    shotsKind: 'mac',
    shots: shots('juice', 2, MAC),
    description: [
      'Juice takes the place of Apple’s battery icon with one that looks the same, pixel for pixel. Click it and a Liquid Glass panel opens with the time left, how many watts the adapter gives, how much the Mac uses and how much goes into the battery.',
      'Below that, every app’s energy in watts over the last 10 seconds (or since you unplugged), a battery chart for the last hour or day with charging shaded green, and your battery’s health. You can switch Energy Mode right there, and Juice tells you when the battery reaches your charge limit, runs low, or an app is draining it.',
    ],
    features: [
      'Looks exactly like Apple’s battery icon',
      'Power flow: adapter, Mac and battery, in watts',
      'Per-app energy, now or since unplugged',
      'Battery chart for 1 h or 24 h',
      'Health: capacity and cycle count',
      'Energy Mode from the panel, plus 3 notifications',
    ],
    info: [
      ['Category', 'Utilities'],
      ['Compatibility', 'macOS 26 or later, Apple silicon'],
      ['Price', 'Free, no account'],
      ['Updates', 'Inside the app, with Sparkle'],
      ['Built with', 'Swift 6, SwiftUI, AppKit'],
    ],
    links: [['Website', 'https://juice.sebthe.dev']],
  },

  hog: {
    name: 'Hog',
    subtitle: 'What’s hogging your Mac?',
    icon: '/img/apps/hog.webp',
    repo: 'Hog',
    action: { label: 'Download for Mac', href: `${gh('Hog')}/releases/latest/download/Hog.dmg` },
    secondary: { label: 'Website', href: 'https://hog.sebthe.dev' },
    card: {
      eyebrow: 'Menu bar',
      title: 'What’s hogging your Mac?',
      tagline: 'A nicer Activity Monitor, in Liquid Glass',
      cta: 'GET',
      bg: 'bg-hog',
    },
    row: 'A nicer Activity Monitor',
    strip: [
      { label: 'Price', value: 'Free', note: 'Open source' },
      { label: 'Requires', value: 'macOS 26', note: 'Apple silicon' },
      { label: 'Lives in', value: 'Menu bar', note: 'Plus a window' },
      { label: 'Window', value: '11', note: 'Pages' },
      { label: 'Analytics', value: 'None', note: 'Update check only' },
    ],
    shotsKind: 'mac',
    shots: shots('hog', 3, MAC),
    description: [
      'Hog is a nicer Activity Monitor that lives in the menu bar. Click its two small gauges for a one-line verdict on what’s using your Mac the most, glowing rings for CPU, memory, GPU and heat, a live graph, and the six heaviest apps, which you can quit right from the list.',
      'Its window goes deeper: apps with their helpers counted in, processor, memory, energy and heat, network, disk, ports, startup items and the last 24 hours. Leftovers finds the dev servers, simulators and test browsers that kept running after you closed their terminal, and quits them together. Alerts, off until you turn them on, tell you when an app hogs a core or its memory keeps growing.',
    ],
    features: [
      'A one-line verdict on what’s using your Mac',
      'Rings for CPU, memory, GPU and heat',
      'Quit the heaviest apps from the menu bar',
      'Leftovers: dev servers and simulators left running',
      'Ports, startup items and 24 hours of history',
      'Alerts when an app hogs a core or keeps growing',
    ],
    info: [
      ['Category', 'Utilities'],
      ['Compatibility', 'macOS 26 or later, Apple silicon'],
      ['Price', 'Free'],
      ['Updates', 'Inside the app, with Sparkle'],
      ['Privacy', 'No analytics; checks GitHub for updates once a day'],
      ['Built with', 'Swift'],
    ],
    links: [
      ['Website', 'https://hog.sebthe.dev'],
      ['Source code', gh('Hog')],
    ],
  },

  'cc-settings': {
    name: 'CC Settings',
    subtitle: 'Claude Code settings, native on your Mac',
    icon: '/img/apps/cc-settings.webp',
    repo: 'CC-Settings',
    action: { label: 'Download for Mac', href: `${gh('CC-Settings')}/releases/latest` },
    card: {
      eyebrow: 'Developer tools',
      title: 'No more hand-editing JSON',
      tagline: 'A native Mac app for your Claude Code settings',
      cta: 'GET',
      bg: 'bg-cc',
    },
    strip: [
      { label: 'Price', value: 'Free', note: 'Open source' },
      { label: 'License', value: 'MIT', note: 'On GitHub' },
      { label: 'Requires', value: 'macOS 26', note: 'or later' },
      { label: 'Built with', value: 'SwiftUI', note: 'Swift 6' },
      { label: 'Install', value: 'brew', note: 'or DMG' },
    ],
    shotsKind: 'mac',
    shots: shots('cc-settings', 1, MAC),
    description: [
      'CC Settings is a native Mac app for managing Claude Code, so you never have to hand-edit its JSON again. It covers settings, permissions, hooks, MCP servers, skills, commands, agents and CLAUDE.md files, with profiles you can switch between and per-project overrides.',
      'Saves are instant and field-level, so it never overwrites keys it doesn’t know about. There’s also a session history browser, usage stats and global search.',
    ],
    features: [
      'Every Claude Code setting in one window',
      'Profiles and per-project overrides',
      'Editors for hooks, MCP servers, skills and agents',
      'Never overwrites keys it doesn’t know',
      'Session history and usage stats',
      'Global search',
    ],
    info: [
      ['Category', 'Developer tools'],
      ['Compatibility', 'macOS 26 or later'],
      ['Install', 'brew install --cask rektoooooo/tap/cc-settings'],
      ['License', 'MIT'],
      ['Price', 'Free'],
      ['Built with', 'SwiftUI, Swift 6'],
    ],
    links: [['Source code', gh('CC-Settings')]],
  },

  stayawake: {
    name: 'StayAwake',
    subtitle: 'Close the lid. Claude keeps working.',
    icon: '/img/apps/stayawake.webp',
    repo: 'StayAwake',
    action: { label: 'Download for Mac', href: `${gh('StayAwake')}/releases/latest` },
    card: {
      eyebrow: 'Menu bar',
      title: 'Close the lid. Claude keeps working.',
      tagline: 'Keeps your Mac awake while Claude Code works',
      cta: 'GET',
      bg: 'bg-stay',
    },
    strip: [
      { label: 'Price', value: 'Free', note: 'Open source' },
      { label: 'License', value: 'MIT', note: 'On GitHub' },
      { label: 'Requires', value: 'macOS 13', note: 'Apple silicon' },
      { label: 'Lives in', value: 'Menu bar', note: 'No Dock icon' },
    ],
    shotsKind: 'mac',
    shots: shots('stayawake', 1, MAC),
    description: [
      'Close your MacBook’s lid and it goes to sleep, whatever Claude Code was in the middle of. StayAwake fixes that from the menu bar: turn on Follow Claude Code and your Mac stays awake exactly while Claude is working, then sleeps again after five quiet minutes.',
      'Battery and thermal guards keep it safe, live bars show your 5-hour and 7-day usage, and quitting the app always restores normal sleep.',
    ],
    features: [
      'Follow Claude Code: awake only while it works',
      'Sleeps again after 5 quiet minutes',
      'Battery guard below 20%, plus a thermal guard',
      'Live 5-hour and 7-day usage bars',
      'Optional auto-resume after a usage limit',
      'Quitting restores normal sleep',
    ],
    info: [
      ['Category', 'Utilities'],
      ['Compatibility', 'macOS 13 or later, Apple silicon'],
      ['License', 'MIT'],
      ['Price', 'Free'],
      ['Built with', 'Swift, AppKit'],
    ],
    links: [['Source code', gh('StayAwake')]],
  },

  mealprepai: {
    name: 'MealPrepAI',
    subtitle: 'AI meal plans that hit your macros',
    icon: '/img/apps/mealprepai.webp',
    action: { label: 'View on GitHub', href: gh('MealPrepAI') },
    strip: [
      { label: 'Platform', value: 'iPhone', note: 'iOS 26' },
      { label: 'AI', value: 'Claude', note: 'via Firebase' },
      { label: 'Health', value: 'Synced', note: 'Apple Health' },
      { label: 'Built with', value: 'SwiftUI', note: 'SwiftData' },
    ],
    shotsKind: 'phone',
    shots: shots('mealprepai', 5, POSTER),
    description: [
      'MealPrepAI plans your week of meals around your calorie and macro targets, then turns the plan into a grocery list sorted by aisle. Don’t like a meal? Swap it with one tap.',
      'It handles diets and allergies from the first launch, keeps a searchable recipe library and syncs nutrition to Apple Health. The plans come from Claude, called through Firebase Cloud Functions.',
    ],
    features: [
      'Weekly plans that hit your calories and macros',
      'One-tap meal swap',
      'Grocery lists sorted by aisle',
      'Searchable recipe library',
      'Diets and allergies built in',
      'Apple Health nutrition sync',
    ],
    info: [
      ['Compatibility', 'iPhone with iOS 26 or later'],
      ['Built with', 'SwiftUI, SwiftData, HealthKit, StoreKit 2'],
      ['AI', 'Claude via Firebase Cloud Functions'],
    ],
    links: [['Source code', gh('MealPrepAI')]],
  },

  mycartally: {
    name: 'MyCarTally',
    subtitle: 'What your car really costs',
    icon: '/img/apps/mycartally.webp',
    action: { label: 'View on GitHub', href: gh('mycartally-ios') },
    strip: [
      { label: 'Platform', value: 'iPhone', note: 'SwiftUI' },
      { label: 'Receipts', value: 'Scan', note: 'Vision OCR' },
      { label: 'Data', value: 'Local', note: 'Stays on device' },
      { label: 'Export', value: 'CSV', note: 'and PDF' },
    ],
    shots: [],
    description: [
      'MyCarTally keeps track of what your car really costs. Scan a fuel or service receipt and it reads the numbers for you, then tracks consumption in L/100 km, maintenance reminders and every expense, across as many cars as you have.',
      'Charts show where the money goes, you can export to CSV or PDF, there’s a Home Screen widget, and all your data stays on your device.',
    ],
    features: [
      'Receipt scanner (Vision OCR)',
      'Fuel tracking in L/100 km',
      'Maintenance reminders',
      'Multiple vehicles',
      'Charts, plus CSV and PDF export',
      'Home Screen widget',
    ],
    info: [
      ['Platform', 'iPhone'],
      ['Built with', 'SwiftUI, SwiftData, Vision, Swift Charts, WidgetKit'],
      ['Privacy', 'Data stays on your device'],
    ],
    links: [['Source code', gh('mycartally-ios')]],
  },

  applytailor: {
    name: 'ApplyTailor',
    subtitle: 'AI-tailored job applications',
    icon: '/img/apps/applytailor.webp',
    action: { label: 'Open applytailor.com', href: 'https://applytailor.com' },
    strip: [
      { label: 'Platform', value: 'Web', note: 'Any browser' },
      { label: 'AI', value: 'Claude', note: 'Anthropic' },
      { label: 'Built with', value: 'React', note: 'Supabase' },
    ],
    shotsKind: 'mac',
    shots: [
      { src: '/img/shots/applytailor-1.webp', w: 1400, h: 788 },
      { src: '/img/shots/applytailor-2.webp', w: 1297, h: 643 },
    ],
    description: [
      'ApplyTailor reads a job description and writes the application for it: CV bullets tailored to the role, a cover letter, and a match score with the keywords you’re missing.',
      'Smart Reply drafts professional answers to recruiter emails, and you set up your base profile once and reuse it for every application.',
    ],
    features: [
      'Tailored CV bullets',
      'Keyword analysis and match score',
      'Cover letters',
      'Smart replies to recruiter emails',
      'One reusable base profile',
    ],
    info: [
      ['Platform', 'Web'],
      ['Built with', 'React, Supabase, Claude, Stripe'],
    ],
    links: [
      ['Website', 'https://applytailor.com'],
      ['Source code', gh('applytailor')],
    ],
  },

  homerow: {
    name: 'Home Row',
    subtitle: 'Touch-typing trainer in the browser',
    icon: '/img/apps/homerow.webp',
    repo: 'home-row',
    site: 'homerow.sebthe.dev',
    launched: { date: '2026-11-23', note: 'Free, in your browser' },
    card: {
      eyebrow: 'Web',
      title: 'Type with all ten fingers.',
      tagline: 'Free touch-typing lessons in your browser',
      cta: 'OPEN',
      bg: 'bg-homerow',
    },
    action: { label: 'Start practising', href: 'https://homerow.sebthe.dev' },
    strip: [
      { label: 'Platform', value: 'Web', note: 'Any browser' },
      { label: 'Lessons', value: '22', note: 'Ten fingers' },
      { label: 'Price', value: 'Free', note: 'No account' },
      { label: 'Coach', value: 'Claude', note: 'Optional' },
    ],
    shotsKind: 'mac',
    shots: [
      { src: '/img/shots/homerow-1.webp', w: 1400, h: 875 },
      { src: '/img/shots/homerow-2.webp', w: 1400, h: 875 },
      { src: '/img/shots/homerow-3.webp', w: 1400, h: 875 },
    ],
    description: [
      'Home Row teaches you to type with all ten fingers, without looking. A one-minute typing check gives you a personal plan, then 22 short lessons go from the home row through the top and bottom rows to capitals, punctuation and numbers, with the next key lit on the keyboard and the finger that presses it.',
      'Practice is built around your weakest key or letter pair, and you can type real passages, code snippets or your own text, or take a 15 to 120 second test. Claude can coach you too: copy your progress into a chat and paste back lessons written for your weakest keys. It’s free, there’s no account, and your progress stays in your browser.',
    ],
    features: [
      '22 lessons, from the home row to numbers',
      'Practice built around your weakest keys',
      'Real passages, code snippets or your own text',
      'Timed tests with a share card',
      'Levels, a daily streak and 21 achievements',
      'Four key sounds, made in the browser',
      'Claude coach that writes lessons for you',
    ],
    info: [
      ['Platform', 'Web, any browser'],
      ['Price', 'Free, no account'],
      ['Privacy', 'Progress stays in your browser'],
      ['Built with', 'HTML, CSS and JavaScript, no framework'],
    ],
    links: [
      ['Website', 'https://homerow.sebthe.dev'],
      ['Source code', gh('home-row')],
    ],
  },

  redstone: {
    name: 'Computational Redstone',
    subtitle: 'Agent skills for redstone computers',
    icon: '/img/apps/redstone.webp',
    action: { label: 'View on GitHub', href: gh('computational-redstone') },
    strip: [
      { label: 'Components', value: '195', note: 'From 19 worlds' },
      { label: 'Skills', value: '8', note: 'For Claude Code' },
      { label: 'Minecraft', value: 'Java', note: '1.18.2' },
      { label: 'Built with', value: 'Python', note: 'Toolchain' },
    ],
    shots: [],
    description: [
      'Computational Redstone is an agent skill library and toolchain for building computers out of Minecraft redstone. Eight skills go from logic gates and number systems up to arithmetic, memory, displays and a full CPU.',
      'The toolchain reads Minecraft world files directly, without running the game, extracts redstone builds as reusable components (195 so far, from 19 published worlds) and generates .litematic schematics.',
    ],
    features: [
      'Eight skills, from logic gates to a CPU',
      'Reads world files without Minecraft',
      '195 reusable components from 19 worlds',
      'Generates .litematic schematics',
    ],
    info: [
      ['Works with', 'Claude Code skills'],
      ['Minecraft', 'Java Edition 1.18.2 conventions'],
      ['Built with', 'Python'],
    ],
    links: [['Source code', gh('computational-redstone')]],
  },
}

// Client work: websites built for other people. Same page layout as the apps (kind: 'client').
Object.assign(APPS, {
  trefa: {
    kind: 'client',
    name: 'Autoškola Trefa',
    subtitle: 'Driving and motorcycle school, Prague 6',
    icon: '/img/apps/trefa.webp',
    site: 'autoskolatrefa.cz',
    action: { label: 'Visit autoskolatrefa.cz', href: 'https://www.autoskolatrefa.cz' },
    strip: [
      { label: 'Client', value: 'Trefa', note: 'Driving school' },
      { label: 'Location', value: 'Prague', note: 'Prague 6' },
      { label: 'Built with', value: 'Next.js', note: 'Tailwind CSS' },
      { label: 'Language', value: 'CS', note: 'Czech' },
      { label: 'Built', value: '2026', note: 'Feb – May' },
    ],
    shotsKind: 'mac',
    shots: [
      { src: '/img/shots/trefa-1.webp', w: 1400, h: 875 },
      { src: '/img/shots/trefa-2.webp', w: 1400, h: 875 },
    ],
    description: [
      'A new website for Autoškola Trefa, a driving and motorcycle school in Prague 6. It covers every licence they teach, from mopeds and motorbikes to cars, trucks and buses, plus refresher lessons, express courses and getting a licence back.',
      'The school runs it themselves: a built-in admin lets them edit news, prices, course dates, the team, the fleet, the gallery and the FAQ without touching code, and the contact form emails them directly.',
    ],
    features: [
      'Pages for every course and licence group',
      'Fleet, training ground and gallery',
      'Prices, FAQ, news and reviews',
      'Gift vouchers and a careers page',
      'Admin for news, prices, dates and team',
      'Contact form that emails the school',
    ],
    info: [
      ['Client', 'Autoškola & Motoškola Trefa'],
      ['Location', 'Prague 6'],
      ['Built', 'February – May 2026'],
      ['Language', 'Czech'],
      ['Built with', 'Next.js, React, Tailwind CSS, Framer Motion, Resend'],
    ],
    links: [['Website', 'https://www.autoskolatrefa.cz']],
  },

  b24: {
    kind: 'client',
    name: 'B24 Studios',
    subtitle: 'Website for an iOS development studio',
    icon: '/img/apps/b24.webp',
    site: 'b24studios.dev',
    action: { label: 'Visit b24studios.dev', href: 'https://b24studios.dev' },
    strip: [
      { label: 'Client', value: 'B24', note: 'iOS studio' },
      { label: 'Highlight', value: '3D', note: 'Real-time scene' },
      { label: 'Built with', value: 'React', note: 'Three.js' },
      { label: 'Built', value: '2026', note: 'February' },
    ],
    shotsKind: 'mac',
    shots: [
      { src: '/img/shots/b24-1.webp', w: 1400, h: 875 },
      { src: '/img/shots/b24-2.webp', w: 1400, h: 875 },
      { src: '/img/shots/b24-3.webp', w: 560, h: 1212 },
    ],
    description: [
      'A website for B24 Studios, an iOS development studio. It opens on a real-time 3D scene rendered with Three.js, then walks through the studio’s apps, among them ShadowLift, Habit Owl and Stoppr, and the team behind them.',
    ],
    features: [
      'Real-time 3D hero (Three.js)',
      'A section for each of the studio’s apps',
      'Team section',
      'Scroll animations with Framer Motion',
    ],
    info: [
      ['Client', 'B24 Studios'],
      ['Built', 'February 2026'],
      ['Built with', 'React, Three.js (React Three Fiber), Framer Motion, Vite'],
    ],
    links: [['Website', 'https://b24studios.dev']],
  },

  localcoder: {
    kind: 'client',
    name: 'LocalCoder',
    subtitle: 'An on-prem AI coding assistant',
    icon: '/img/apps/localcoder.webp',
    site: 'localcoder-site.vercel.app',
    action: { label: 'Visit the website', href: 'https://localcoder-site.vercel.app' },
    strip: [
      { label: 'Client', value: 'LocalCoder', note: 'AI for companies' },
      { label: 'Languages', value: 'CS', note: '+ English' },
      { label: 'Built with', value: 'Next.js', note: 'shadcn/ui' },
      { label: 'Built', value: '2026', note: 'April' },
    ],
    shotsKind: 'mac',
    shots: [
      { src: '/img/shots/localcoder-1.webp', w: 1400, h: 875 },
      { src: '/img/shots/localcoder-2.webp', w: 1400, h: 875 },
      { src: '/img/shots/localcoder-3.webp', w: 560, h: 1212 },
    ],
    description: [
      'A website for LocalCoder, a turnkey AI coding assistant for Czech companies. It runs entirely on their own Apple Silicon hardware, so the source code never leaves the building.',
      'The site is in Czech and English, has a light and a dark theme, and a pilot-request form that emails the team.',
    ],
    features: [
      'Czech and English',
      'Light and dark theme',
      'Pilot-request form with email',
      'Product, hardware and security sections',
    ],
    info: [
      ['Client', 'LocalCoder'],
      ['Built', 'April 2026'],
      ['Languages', 'Czech, English'],
      ['Built with', 'Next.js, React, Tailwind CSS, shadcn/ui, next-intl, Resend'],
    ],
    links: [['Website', 'https://localcoder-site.vercel.app']],
  },
})

// What goes where on the Discover page (ids from APPS).
export const DISCOVER = {
  featured: 'drivepass',
  // The iPhone section: two big cards, then rows.
  appStore: ['shadowlift', 'nyoodle'],
  appStoreRows: ['myhabitowl'],
  // The Mac section: three highlights as big cards, the other Mac apps as rows under them.
  mac: ['clawdisland', 'bow', 'cc-settings'],
  macRows: ['airflow', 'juice', 'hog', 'stayawake'],
  more: ['mealprepai', 'mycartally', 'applytailor', 'redstone'],
  // Websites: Home Row (Sebastian's own) plus sites built for clients.
  websites: ['homerow', 'trefa', 'b24', 'localcoder'],
}

// Lock-screen notifications. `app` opens that app's page; `href` jumps to a section.
export const NOTIFICATIONS = [
  { from: 'Sebastian', icon: '/img/avatar.webp', note: 'now', text: 'I build iOS apps with SwiftUI and tools for the Mac.', href: '#about' },
  { from: 'DrivePass', app: 'drivepass', note: 'featured', text: 'Playful prep for the Czech driving test, plus a platform for driving schools.' },
  { from: 'Bow', app: 'bow', note: 'open source', text: 'A browser in the spirit of Arc, for macOS.' },
]

// The Dock (Mac): app ids, with null for a divider. The menu bar apps live in the menu bar instead.
export const DOCK = ['drivepass', 'shadowlift', 'nyoodle', 'myhabitowl', null, 'clawdisland', 'bow', 'cc-settings', 'homerow', 'mealprepai']

// Menu bar apps that really open from the site's own menu bar: a capture of each one's panel, with its
// pixel size. Juice isn't listed: like the real app, it takes the place of the battery icon.
// tip: where the picture's own arrow is, from its left edge. It hangs right under the app's icon (no arrow: centred).
export const MENU_APPS = [
  { id: 'stayawake', src: '/img/mac/stayawake.webp', w: 602, h: 991, tip: '53.2%' },
  { id: 'hog', src: '/img/mac/hog.webp', w: 720, h: 1300 },
  { id: 'airflow', src: '/img/mac/airflow.webp', w: 912, h: 1779 },
]
export const JUICE_PANEL = { id: 'juice', src: '/img/mac/juice.webp', w: 682, h: 1550 }

// Story cards on Today: the headline, and the real captures they show (class names in index.css, "stories").
export const STORIES = {
  drivepass: {
    title: 'Pass the Czech driving test.', by: 'DrivePass, web and iPhone', wide: true, cta: 'See DrivePass',
    art: [['story-back', '/img/shots/drivepass-2.webp', 560, 1217], ['story-front', '/img/shots/drivepass-1.webp', 560, 1217]],
  },
  clawdisland: {
    title: 'Claude Code, right by your camera', by: 'Clawd Island', wide: true,
    art: [['', '/img/mac/island-panel.webp', 1296, 452]],
  },
  bow: { title: 'A browser in the spirit of Arc', by: 'Bow', art: [['', '/img/mac/bow.webp', 1552, 1012]] },
  'cc-settings': { title: 'No more hand-editing JSON', by: 'CC Settings', art: [['', '/img/mac/cc-settings.webp', 1600, 1023]] },
  // iPhone apps: three real phones fanned out, the last one in front.
  shadowlift: {
    title: 'For people who actually lift', by: 'Build your split, log every set, and let it spot your records.', wide: true, fan: true, icon: true, cta: 'See ShadowLift',
    art: [['fan-l', '/img/ios/shadowlift-ai.webp', 560, 1104], ['fan-r', '/img/ios/shadowlift-radar.webp', 560, 1104], ['fan-c', '/img/ios/shadowlift-main.webp', 560, 1104]],
  },
  nyoodle: {
    title: 'Very long cats. Small puzzles.', by: 'Pull each cat to its cushion, fill every tile, and never let them cross.', wide: true, fan: true, icon: true, cta: 'See Nyoodle',
    art: [['fan-l', '/img/ios/nyoodle-home.webp', 560, 1174], ['fan-r', '/img/ios/nyoodle-cats.webp', 560, 1174], ['fan-c', '/img/ios/nyoodle-stretch.webp', 560, 1174]],
  },
}

// The colour each app page opens in.
export const TINTS = {
  drivepass: '#a9dcff', clawdisland: '#ffc3a6', bow: '#d9ccff', 'cc-settings': '#ffd3ad', shadowlift: '#ffc4bf', nyoodle: '#ffd9a0', myhabitowl: '#d6c4ff',
  airflow: '#dcd6ff', juice: '#c3efd0', hog: '#ffc6cf', stayawake: '#d3eecf', homerow: '#ffe0b0', mealprepai: '#d9f0c4', mycartally: '#cfe0ff',
  applytailor: '#ffdcb8', redstone: '#ffc9bd',
}
