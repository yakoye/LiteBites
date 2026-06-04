# LiteBites 本地调试与 Cloudflare Pages 部署说明

本文档记录 LiteBites 项目的本地开发、局域网访问、Nest 服务方式运行，以及 Cloudflare Pages 部署流程。

项目路径：

```powershell
C:\Users\color\Downloads\LiteBites
```

---

# 1. 环境准备

本项目建议使用 Node.js 22+。

先确认 Node.js、npm、npx 是否可用：

```powershell
node -v        # 查看 Node.js 版本
npm.cmd -v     # 查看 npm 版本
npx.cmd -v     # 查看 npx 版本
```

首次进入项目后，安装依赖：

```powershell
cd C:\Users\color\Downloads\LiteBites     # 进入项目目录

npm.cmd install --ignore-scripts          # 安装依赖，跳过 postinstall 脚本
```

## 注意事项

* 后续统一使用 `npm.cmd` 和 `npx.cmd`，避免 PowerShell 的 `npm.ps1` 执行策略问题。
* 如果普通 `npm install` 报 `fullstack-cli` 相关错误，就使用：

```powershell
npm.cmd install --ignore-scripts
```

* 不要只安装单独的 `node.exe`，需要安装完整 Node.js 环境，里面包含 `node`、`npm`、`npx`。

---

# 2. 前端本地调试

这是最常用的开发方式，适合修改页面、样式、图片、图标、搜索交互等，支持热更新。

```powershell
cd C:\Users\color\Downloads\LiteBites     # 进入项目目录

npm.cmd run dev                           # 启动 Vite 前端开发服务

start http://127.0.0.1:5173/              # 浏览器打开本地前端页面
```

也可以手动打开：

```text
http://127.0.0.1:5173/
```

或者：

```text
http://localhost:5173/
```

## 注意事项

* 日常改页面，优先使用这个方式。
* 修改代码后，页面通常会自动热更新。
* 不要直接双击 `client/index.html` 或 `dist/client/index.html`。
* 如果 5173 端口被占用，Vite 可能会自动切换到其他端口，以终端输出为准。

---

# 3. 手机局域网访问

如果希望手机和电脑在同一个 Wi-Fi 下访问当前页面，需要让 Vite 监听局域网地址。

```powershell
cd C:\Users\color\Downloads\LiteBites     # 进入项目目录

npm.cmd run dev -- --host 0.0.0.0         # 启动局域网可访问的 Vite 服务
```

启动后终端会输出类似：

```text
➜  Local:   http://localhost:5173/
➜  Network: http://192.168.0.21:5173/
➜  Network: http://172.25.48.1:5173/
➜  Network: http://172.21.80.1:5173/
```

手机和电脑连接同一个 Wi-Fi 后，手机浏览器访问：

```text
http://192.168.0.21:5173/
```

一般优先使用 `192.168.x.x` 这一类地址。

## 注意事项

* 手机不能访问 `localhost`，必须访问电脑的局域网 IP。
* 手机和电脑必须连接同一个 Wi-Fi。
* 如果电脑显示多个 `Network` 地址，一般优先选 `192.168.x.x`。
* 如果手机打不开，大概率是 Windows 防火墙拦截了 Node.js 或 5173 端口。
* 可以在 Windows 防火墙中允许 Node.js 通过网络。

---

# 4. Nest 服务器方式本地运行

这个方式会先构建前端和后端，然后由 Nest 服务运行页面。

适合本地验证“服务器方式”是否正常。

```powershell
cd C:\Users\color\Downloads\LiteBites     # 进入项目目录

npm.cmd run build:prod                    # 构建前端和后端

npm.cmd run start:server:local            # 启动本地 Nest 服务

start http://localhost:3000/              # 浏览器打开本地服务器页面
```

也可以手动打开：

```text
http://localhost:3000/
```

## 注意事项

* `npm.cmd run dev` 是前端开发方式，端口通常是 5173。
* `npm.cmd run start:server:local` 是 Nest 服务器方式，端口通常是 3000。
* 如果只是改页面，优先使用 `npm.cmd run dev`。
* 如果要验证构建后的服务器运行效果，再使用 Nest 方式。

如果出现 3000 端口被占用：

```text
Error: listen EADDRINUSE: address already in use ::1:3000
```

可以执行：

```powershell
netstat -ano | findstr :3000              # 查看占用 3000 端口的进程

taskkill /PID 进程PID /F                  # 结束对应进程
```

然后重新启动：

```powershell
npm.cmd run start:server:local            # 重新启动本地 Nest 服务
```

---

# 5. 构建产物说明

正式构建命令：

```powershell
cd C:\Users\color\Downloads\LiteBites     # 进入项目目录

npm.cmd run build:prod                    # 构建正式版本
```

构建后会生成：

```text
dist
├── client
│   ├── assets
│   ├── favi-orig.png
│   ├── favi.png
│   ├── favicon.svg
│   ├── images
│   └── index.html
├── server
│   ├── app.module.js
│   ├── main.js
│   └── modules
├── shared
└── tsconfig.node.tsbuildinfo
```

其中：

```text
dist/client
```

是前端静态网页目录。

Cloudflare Pages 部署时，使用的就是：

```text
dist/client
```

## 注意事项

* Cloudflare Pages 部署的是静态网页，所以只部署 `dist/client`。
* 不要部署整个 `dist`。
* 不要部署整个 `LiteBites` 项目目录。
* `dist/server` 是 Nest 后端编译产物，Cloudflare Pages 静态部署不需要它。

---

# 6. Cloudflare Pages 第一次部署

第一次部署前，先在本地构建项目。

```powershell
cd C:\Users\color\Downloads\LiteBites     # 进入项目目录

npm.cmd install --ignore-scripts          # 安装依赖，跳过 fullstack-cli 脚本

npm.cmd run build:prod                    # 构建正式版本

dir dist\client                           # 确认 dist/client 目录存在
```

如果 `dist/client` 下能看到这些内容，说明构建成功：

```text
index.html
assets
images
favicon.svg
favi.png
```

## 方式一：Cloudflare 网页后台上传

进入 Cloudflare 后台：

```text
Workers & Pages
```

创建 Pages 项目：

```text
Create application → Pages → Upload assets
```

项目名可以填写：

```text
litebites
```

上传目录选择：

```text
C:\Users\color\Downloads\LiteBites\dist\client
```

部署完成后，Cloudflare 会生成类似地址：

```text
https://litebites.pages.dev
```

## 方式二：命令行部署

如果已经登录 Wrangler，可以执行：

```powershell
cd C:\Users\color\Downloads\LiteBites                                      # 进入项目目录

npx.cmd wrangler pages deploy dist/client --project-name=litebites --branch=production
```

第一次执行时会打开浏览器，要求登录 Cloudflare。

登录成功后，Wrangler 会把 `dist/client` 上传到 Cloudflare Pages。

## 注意事项

* 第一次命令行部署时，如果提示项目不存在，可以选择创建新项目。
* 如果命令行自动创建项目失败，可以先在 Cloudflare 网页后台手动创建 Pages 项目，然后再用命令行部署。
* 项目名要和 Cloudflare Pages 后台中的项目名一致。
* 如果项目名不是 `litebites`，需要把命令中的 `--project-name=litebites` 改成真实项目名。

---

# 7. Cloudflare Pages 以后更新部署

以后每次修改网页后，发布到 Cloudflare Pages 只需要重新构建并部署。

```powershell
cd C:\Users\color\Downloads\LiteBites                                      # 进入项目目录

npm.cmd run build:prod                                                     # 重新构建正式版本

npx.cmd wrangler pages deploy dist/client --project-name=litebites --branch=production
```

部署完成后，打开线上地址确认：

```text
https://litebites.pages.dev
```

如果希望自动打开浏览器，可以执行：

```powershell
start https://litebites.pages.dev                                           # 打开线上页面
```

## 注意事项

* 修改代码后，必须先执行 `npm.cmd run build:prod`，否则 `dist/client` 还是旧版本。
* 部署命令上传的是 `dist/client`，不是源码目录。
* 如果线上页面没有立刻变化，可以强制刷新浏览器：

```text
Ctrl + F5
```

* favicon 容易被浏览器缓存，如果图标没更新，可以换文件名再引用。

---

# 8. 图片和静态资源

菜谱图片放在：

```text
client/public/images
```

页面中使用：

```text
/images/文件名.jpg
```

例如：

```tsx
<img src="/images/example.jpg" />
```

构建后图片会进入：

```text
dist/client/images
```

## 注意事项

* 图片路径不要写成本地磁盘路径。
* 不要写：

```text
C:\Users\color\Downloads\LiteBites\...
```

* 页面里应该使用 Web 路径，例如：

```text
/images/xxx.jpg
```

* 图片文件名尽量避免中文、空格和特殊符号。

---

# 9. favicon 修改

favicon 文件可能位于：

```text
client/public/favicon.svg
client/public/favi.png
client/public/favi-orig.png
```

构建后会进入：

```text
dist/client/favicon.svg
dist/client/favi.png
dist/client/favi-orig.png
```

修改后重新构建并部署：

```powershell
cd C:\Users\color\Downloads\LiteBites                                      # 进入项目目录

npm.cmd run build:prod                                                     # 重新构建

npx.cmd wrangler pages deploy dist/client --project-name=litebites --branch=production
```

## 注意事项

* Chrome 会缓存 favicon。
* 如果 favicon 没变化，可以尝试 `Ctrl + F5`。
* 也可以打开开发者工具，勾选 `Disable cache` 后刷新。
* 最稳的方法是换一个 favicon 文件名，然后同步修改 HTML 引用。

---

# 10. 常见问题集中处理

## npm install 报 fullstack-cli 错误

报错：

```text
'fullstack-cli' 不是内部或外部命令，也不是可运行的程序
```

解决：

```powershell
npm.cmd install --ignore-scripts          # 跳过 postinstall 脚本安装依赖
```

---

## PowerShell 禁止运行 npm.ps1

报错：

```text
无法加载文件 C:\Program Files\nodejs\npm.ps1，因为在此系统上禁止运行脚本
```

解决方式一，直接使用：

```powershell
npm.cmd run dev                           # 使用 npm.cmd 代替 npm

npm.cmd run build:prod                    # 构建项目

npx.cmd wrangler pages deploy dist/client --project-name=litebites --branch=production
```

解决方式二，修改当前用户 PowerShell 策略：

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

---

## 3000 端口被占用

报错：

```text
Error: listen EADDRINUSE: address already in use ::1:3000
```

解决：

```powershell
netstat -ano | findstr :3000              # 查看占用端口的 PID

taskkill /PID 进程PID /F                  # 结束对应进程
```

---

## 手机打不开局域网页面

检查：

```text
1. 手机和电脑是否在同一个 Wi-Fi
2. 是否访问的是 192.168.x.x:5173
3. 是否使用了 npm.cmd run dev -- --host 0.0.0.0
4. Windows 防火墙是否拦截 Node.js
5. 电脑是否开了代理或 VPN
```

---

## Cloudflare Pages 页面刷新 404

如果页面使用前端路由，例如：

```text
/recipe/1
/search
/about
```

刷新可能 404。

可以在：

```text
client/public
```

下创建文件：

```text
_redirects
```

内容写：

```text
/* /index.html 200
```

然后重新构建并部署：

```powershell
npm.cmd run build:prod                                                     # 重新构建

npx.cmd wrangler pages deploy dist/client --project-name=litebites --branch=production
```

---

# 11. 推荐操作流程

## 日常开发

```powershell
cd C:\Users\color\Downloads\LiteBites     # 进入项目目录

npm.cmd run dev                           # 启动前端开发服务

start http://127.0.0.1:5173/              # 打开本地页面
```

---

## 手机查看

```powershell
cd C:\Users\color\Downloads\LiteBites     # 进入项目目录

npm.cmd run dev -- --host 0.0.0.0         # 启动局域网访问模式
```

手机访问终端输出的 `Network` 地址。

---

## 本地测服务器方式

```powershell
cd C:\Users\color\Downloads\LiteBites     # 进入项目目录

npm.cmd run build:prod                    # 构建项目

npm.cmd run start:server:local            # 启动本地 Nest 服务

start http://localhost:3000/              # 打开本地服务器页面
```

---

## 发布到 Cloudflare Pages

```powershell
cd C:\Users\color\Downloads\LiteBites                                      # 进入项目目录

npm.cmd run build:prod                                                     # 构建正式版本

npx.cmd wrangler pages deploy dist/client --project-name=litebites --branch=production
```

---

# 12. 一句话总结

本地开发：

```powershell
npm.cmd run dev
```

手机访问：

```powershell
npm.cmd run dev -- --host 0.0.0.0
```

本地服务器方式：

```powershell
npm.cmd run build:prod
npm.cmd run start:server:local
```

部署 Cloudflare Pages：

```powershell
npm.cmd run build:prod
npx.cmd wrangler pages deploy dist/client --project-name=litebites --branch=production
```

Cloudflare Pages 的部署目录是：

```text
dist/client
```



# 13.图片处理



使用Riot软件批处理，图片大小至少能压缩90%

W:1024 H:1024 px  jpg格式
✅Keep aspect ratio
Resampling fiter:Catmull- Rom (slow)

---

# 14. 图片添加与自动优化

以后添加图片时，只需要准备一张原图，并提供 `name`、`title`、`alt`、`desc`。脚本会自动生成网页需要的多尺寸 WebP 图片，前端 `ResponsiveImage` 组件会根据屏幕和位置选择合适图片加载。

## 第一次安装

```powershell
cd C:\Users\color\Downloads\LiteBites

npm.cmd install --ignore-scripts
npm.cmd install -D sharp
```

如果普通 `npm install` 遇到 `fullstack-cli` 相关报错，继续使用：

```powershell
npm.cmd install --ignore-scripts
```

## 添加一张图片

```powershell
cd C:\Users\color\Downloads\LiteBites

npm.cmd run image:add -- --src "C:\Users\color\Pictures\food.jpg" --name "tomato-egg" --title "番茄炒蛋" --alt "番茄炒蛋成品图" --desc "简单家常菜，适合日常晚餐"
```

脚本会完成：

```text
1. 把原图归档到 client/src/data/image-originals
2. 生成 /images/generated/tomato-egg-320.webp
3. 生成 /images/generated/tomato-egg-480.webp
4. 生成 /images/generated/tomato-egg-768.webp
5. 生成 /images/generated/tomato-egg-1200.webp
6. 更新 client/src/data/image-manifest.json
7. 输出页面可以使用的 imageKey
```

注意：原图归档目录不在 `client/public` 下，所以不会被 Vite 复制到 `dist/client`，Cloudflare Pages 发布时也不会上传这些原图。页面里只使用 Web 路径，例如：

```text
/images/generated/tomato-egg-480.webp
```

不要在页面代码里写 Windows 本地路径。

## 批量优化现有图片

如果 `client/public/images` 里已有 JPG/PNG 图片，可以执行：

```powershell
npm.cmd run image:optimize
```

这个命令会为现有图片生成 `client/public/images/generated` 下的 WebP 文件，并更新 `client/src/data/image-manifest.json`。

## 本地查看

```powershell
npm.cmd run dev
```

打开：

```text
http://127.0.0.1:5173/
```

## 发布

```powershell
npm.cmd run build:prod
npx.cmd wrangler pages deploy dist/client --project-name=litebites --branch=production
```

Cloudflare Pages 部署目录仍然是：

```text
dist/client
```

## 加载规则

列表图默认使用 `lazy loading`。

首页首屏关键图使用 `priority`，会设置 `loading="eager"` 和 `fetchPriority="high"`。

原图只用于本地归档，页面默认不会加载原图。
