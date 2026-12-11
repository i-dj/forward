/** x 是程序的称呼，site 是域名 */
const zh = (x: string, site: string) => ({
  opening: (name: string) => `正在打开 ${name}`,
  open: (name: string) => `打开 ${name}`,
  go: '打开',
  leave: '将从外网打开',
  choose: `选择你的 ${x}`,
  home: '内网',
  away: '外网',
  none: `没有找到 ${x}`,
  noneHelp: [`${x} 正在运行，并已连上互联网`, `和 ${x} 在同一个网络，没有开 VPN 或代理`, `${x} 的设置里打开了 ${site}`],
  offline: `${x} 不在线`,
  offlineHelp: [`${x} 正在运行，并已连上互联网`, `${x} 的设置里打开了 ${site}`],
  noOut: '现在打不开',
  noOutHelp: [`回到 ${x} 所在的网络再打开`, '或者先配好外网访问'],
  stuck: `没有打开？请确认和 ${x} 在同一个网络`,
  others: '其他设备',
  retry: '重试',
  error: '暂时打不开',
  errorHelp: ['请稍后再试'],
})
export type Words = ReturnType<typeof zh>
const en = (x: string, site: string): Words => ({
  opening: (name) => `Opening ${name}`,
  open: (name) => `Open ${name}`,
  go: 'Open',
  leave: 'This opens over the internet',
  choose: `Choose your ${x}`,
  home: 'Local',
  away: 'Remote',
  none: `No ${x} found`,
  noneHelp: [`Your ${x} is running and connected to the internet`, 'You’re on the same network, without a VPN or proxy', `${site} is turned on in your ${x} settings`],
  offline: `${x} is offline`,
  offlineHelp: [`Your ${x} is running and connected to the internet`, `${site} is turned on in your ${x} settings`],
  noOut: 'Can’t open it from here',
  noOutHelp: [`Try again on the same network as your ${x}`, 'Or set up remote access first'],
  stuck: `Didn’t open? Make sure you’re on the same network as your ${x}`,
  others: 'Other devices',
  retry: 'Try again',
  error: 'Something went wrong',
  errorHelp: ['Please try again later'],
})
export type Lang = 'zh' | 'en'
/** 看浏览器最想要的语言 */
export const langOf = (accept: string | null): Lang => (/^\s*zh\b/i.test(accept ?? '') ? 'zh' : 'en')

/** 页面的语言、程序和文字；app 可以传给浏览器端 */
export type Voice = { lang: Lang; noun: { zh: string; en: string }; site: string }
export const words = ({ lang, noun, site }: Voice) => (lang === 'zh' ? zh : en)(noun[lang], site)
