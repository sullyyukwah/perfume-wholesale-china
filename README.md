# perfumewholesalechina.com 网站源文件

这个文件夹是网站 `https://perfumewholesalechina.com/` 的源文件，配合 **Pages CMS** 后台编辑使用。

## 怎么改网站内容

1. 打开 [Pages CMS](https://app.pagescms.org/) 并用 GitHub 账号 `sullyyukwah` 登录。
2. 选择项目 **perfume-wholesale-china**。
3. 打开「网站内容」，就能像填表格一样修改：
   - 首屏文字与图片（Hero）
   - 产品分类卡片（6 个）
   - 热卖产品（16 个）
   - 常见问题 FAQ
   - 联系方式、页脚、SEO 标题描述
   - 各板块标题
4. 改完点 **Save**。改动会自动提交到 GitHub，Cloudflare Pages 会在 1-2 分钟内自动重新生成并上线。

## 文件说明

- `content/site.json` — 所有可编辑内容（由 Pages CMS 写入）
- `src/template.html` — 页面模板（设计/结构）
- `build.js` — 零依赖构建脚本，把 JSON 填入模板
- `images/v4/` — 产品图片（Pages CMS 上传的新图片也存这里）
- `dist/index.html` — 构建产物（不提交到 git，由 Cloudflare Pages 生成）
- `.pages.yml` — Pages CMS 的后台表单配置

## 本地构建（可选）

需要 Node.js 18+：

```bash
node build.js
```

输出在 `dist/`。
