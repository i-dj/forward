# go.yesnas.com

用户打开 go.yesnas.com，就跳到自己的 NAS；别的程序用别的域名，也可以一样跳。它们定时上报内网和外网地址；这里只跳转，不经手登录和流量。

## 部署到 Vercel

1. 把这个文件夹推到一个 Git 仓库，在 Vercel 里导入（框架自动识别为 Next.js）；或者在这里运行 `npx vercel --prod`。
2. 项目 → Settings → Domains → 添加 `go.yesnas.com`。

## 加一个程序

1. 在 `lib/apps.ts` 加一行：域名对应的名字和图标，图标放进 `public`。
2. 推到 Git，等 Vercel 部署好，再到 Settings → Domains 添加域名。
3. 让那个程序按下面的办法上报。

### 上报

每 `next` 秒（网站回复里有）上报一次，地址变了马上报；失败了过几分钟再试。只走 IPv4。

```
POST https://它的域名/api/report
{ "secret": "…", "name": "客厅", "lan": "http://192.168.1.5:4533", "out": "https://music.example.com" }
→ { "next": 1800 }
```

- `secret`：64 位十六进制随机数，第一次运行时生成，要一直留着，不能给别人看。
- `lan`：内网 IPv4 地址。在 Docker 里要用宿主机的 IP，不是 172.17.x.x。
- `out`：外网地址，https 加域名；没有就留空。
- 关掉时发一次 `{ "secret": "…", "off": true }`。

### 专属链接（可选）

在外面用新设备时打开 `https://它的域名/特征码`，打开后浏览器就记住这台。

- 特征码 = sha256("yesnas-id:" + secret) 的前 32 个字符；编号 = sha256("yesnas-tag:" + 特征码) 的前 8 个字符，都是十六进制小写。
- 还没记住时，跳过去的网址带 `?my=编号`。编号和自己的一样，就在用户登录后打开一次专属链接，浏览器会记住并跳回来；不一样说明找错了。

## 数据

不用数据库：放在 Vercel 自带的 Runtime Cache 里，每个程序每 30 分钟上报一次（地址变了马上报），75 分钟没上报就过期。缓存万一被清掉，下次上报就补回来。

Runtime Cache 每个地区各存一份，所以函数只能放在一个地区（默认就是一个，不要在 Vercel 里加第二个）。

## 本机运行

`npm i && npm run dev`，`npm test` 跑测试。
