export type App = {
  /** 存数据用，定了就不要改，也不能重复 */ id: string
  /** 左上角和标题上的名字 */ name: string
  /** 图标，放在 public 文件夹里 */ icon: string
  /** 页面里怎么称呼它，比如「没有找到 NAS」 */ noun: { zh: string; en: string }
}

/** 每个域名对应一个程序。加新的：在这里加一行，再到 Vercel 的 Settings → Domains 添加域名 */
export const apps: Record<string, App> = {
  'go.yesnas.com': { id: 'yesnas', name: 'YesNAS', icon: '/yesnas.svg', noun: { zh: 'NAS', en: 'NAS' } },
}

/** 访问的域名是哪个程序；不认识的（本机、Vercel 的预览地址）用第一个 */
export function appOf(h: Headers, all = apps) {
  const host = (h.get('host') ?? '').toLowerCase().split(':')[0]
  const site = Object.hasOwn(all, host) ? host : Object.keys(all)[0]
  return { ...all[site], site }
}
