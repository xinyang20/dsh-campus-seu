# DSH Campus · SEU

[![CI](https://github.com/xinyang20/dsh-campus-seu/actions/workflows/ci.yml/badge.svg)](https://github.com/xinyang20/dsh-campus-seu/actions/workflows/ci.yml)
[![Code license: MIT](https://img.shields.io/badge/code-MIT-green.svg)](LICENSE)
[![DSH compatibility](https://github.com/xinyang20/dsh-campus-seu/actions/workflows/compatibility.yml/badge.svg)](https://github.com/xinyang20/dsh-campus-seu/actions/workflows/compatibility.yml)

把东南大学的校园绿、校训、建筑与叮东带进 DSH Web。

一个独立维护的单校校园主题插件，支持九龙湖与四牌楼两种风景，跟随宿主浅色、深色和系统外观。与东南大学及 DeepSeek 官方无隶属或背书关系。

![浅色主题，开启可选叮东](https://raw.githubusercontent.com/xinyang20/dsh-campus-seu/main/docs/screenshots/v0.3/light-mascot.jpg)

截图开启了可选叮东，安装后的默认值为关闭。截图中的摄影与角色素材说明见 [素材来源](ATTRIBUTION.md)。

## 功能

- **校园氛围**：校园绿与金色点缀、完整校徽、「止于至善」校训、1902 侧栏铭牌，连同宿主菜单一起适配。
- **两种校区风景**：九龙湖李文正图书馆、四牌楼大礼堂；缩略图下拉列表支持键盘导航。
- **可选叮东**：内置透明背景的挥手重建形象，独立开关；支持替换为自己的本地图片，随时恢复内置形象。
- **按需显示**：主题、欢迎卡、校训和叮东均可开关；关闭主题恢复宿主外观。
- **集中设置**：仅使用「设置 → 校园主题(SEU)」入口，位于内置设置项下方。素材来源和署名统一收纳在设置中。
- **响应式布局**：适配浅色、深色、窄窗口、矮窗口及主栏宽度变化，保留宿主输入框与会话交互。

<details>
<summary>查看深色、窄窗口和设置效果</summary>

![深色主题](https://raw.githubusercontent.com/xinyang20/dsh-campus-seu/main/docs/screenshots/v0.3/dark-mascot.jpg)

<img src="https://raw.githubusercontent.com/xinyang20/dsh-campus-seu/main/docs/screenshots/v0.3/dark-narrow.jpg" alt="窄窗口深色主题" width="390">

![主题设置](https://raw.githubusercontent.com/xinyang20/dsh-campus-seu/main/docs/screenshots/v0.3/settings-mascot.jpg)

</details>

## 安装

### 推荐使用 npm

在 DSH 的「插件 → 添加插件」里输入 `dsh-campus-seu`。使用前可以通过 `pnpm view dsh-campus-seu version` 确认正式版已经上架。也可在终端中为指定的 Web profile 安装，请将 `YOUR_PROFILE` 替换为目标 profile 名称。

```sh
dsh plugin --profile YOUR_PROFILE add dsh-campus-seu --ignore-scripts
```

按宿主提示重启或刷新，在「设置 → 校园主题(SEU)」调整主题，叮东默认关闭。此插件只提供 Web 界面，不改变 CLI 或 TUI。

### 更新与迁移

在主题设置中点「管理插件」打开 DSH 插件详情页。支持注册表更新的宿主会在插件管理页检查新版本，由用户确认安装。主题只读取宿主返回的安装状态，不轮询 GitHub，不自动卸载、重装或重启。旧版宿主没有跳转入口时，请手动打开「插件」。无管理权限时请在有权限的宿主上操作。

Git 标签、Release 附件和本地目录不会自动切换成 npm 来源。固定 Git 提交也只能在同仓库及同一子目录内更新。迁移前请确认 npm 上存在兼容版本，记下原版本、来源、启用状态和恢复方法。在同一 profile 的「插件」页移除旧来源，再添加同名 npm 包。重启后核对版本、来源、启用状态和偏好。保留原浏览器和站点数据，以便继续使用校区和叮东偏好。迁移失败时用原来源恢复。

指定版本、重装和回退属于手动操作。必要时先移除当前包，再添加 `dsh-campus-seu@版本号` 或安装原始附件。恢复到 GitHub 来源后，后续需要重新迁移才能使用注册表更新。

### GitHub 与离线安装

[GitHub Releases](https://github.com/xinyang20/dsh-campus-seu/releases) 提供版本说明和压缩包。以下安装方式任选一种，远程安装要求相应版本已经发布。

```sh
dsh plugin --profile YOUR_PROFILE add github:xinyang20/dsh-campus-seu#v0.4.2 --ignore-scripts
dsh plugin --profile YOUR_PROFILE add https://github.com/xinyang20/dsh-campus-seu/releases/download/v0.4.2/dsh-campus-seu-0.4.2.tgz --ignore-scripts
dsh plugin --profile YOUR_PROFILE add ./dsh-campus-seu-0.4.2.tgz --ignore-scripts
```

卸载可用 `dsh plugin --profile YOUR_PROFILE remove dsh-campus-seu`。

## 使用与数据

所有设置即时生效。偏好仅保存在当前浏览器的 `dsh-campus-seu.preferences.v1` 中，并在同源标签页间同步；不改写 DSH 自身的外观偏好，不修改对话数据。

自选叮东图片支持 PNG、JPEG、WebP，最大 512 KiB，在当前浏览器中保存，不上传。「恢复内置形象」仅清除自选图片，保留叮东显示开关；「恢复主题默认设置」会清除本插件的偏好，恢复主题启用、九龙湖欢迎卡和校训，关闭叮东。

## 本地开发

当前开发运行时需要 Node.js `>=24.9.0` 和 pnpm `10.33.2`。依赖与宿主版本由锁文件固定。

```sh
git clone https://github.com/xinyang20/dsh-campus-seu.git
cd dsh-campus-seu
pnpm install --frozen-lockfile --ignore-scripts
pnpm run check
pnpm run dev
```

`dev` 在本目录 `.runtime/dsh-home` 中创建隔离的 Web profile，默认仅监听 `127.0.0.1:39395`。打开终端输出的本地认证地址即可预览。它不复制现有账号、模型密钥或用户 DSH 配置。

仓库提交预构建的 `lib/client.js`，修改源码后请运行 `pnpm run check` 并同步提交构建产物。CI 会检查构建、自动测试、已提交产物一致性和打包。

生成分发包：

```sh
pnpm run check
pnpm pack --pack-destination .runtime/dist
pnpm run verify-package
```

分发包只包含插件入口、客户端产物、素材、补丁和必要说明，不含开发实例、认证配置、缓存、截图或用户自选图片。

## 兼容性与验证

**允许加载的范围** 从 DSH 0.2.1-rc.2、0.2.2-rc.1、0.2.3-alpha.2、0.3.0-rc.1 和 0.4.0-rc.1 分段起算，保留历史上排除的早期预发布区间。从 0.4.0-rc.1 起，DSH 引擎和对应 peer 不设上限。未来预发布版和大版本通过版本判断不代表已经完成运行验证。Cordis 和 Node.js 仍有独立要求。

**真实宿主验证** 当前测试目标包括 0.2.1-rc.2、0.2.3-alpha.4、0.3.0-rc.5、0.4.0-rc.1。实际通过的宿主和插件版本以 [Actions 记录](https://github.com/xinyang20/dsh-campus-seu/actions/workflows/compatibility.yml) 和各版本发布说明为准。开发基线仍为 0.2.1-rc.3，兼容性测试使用 Node.js 24.22.3 或更新的 24.x、pnpm 10.33.2 和 Chrome。

PR 和主分支验证源码构建的候选包。每天北京时间 10:17 的任务从 npm 读取一次 latest 并锁定确切版本。手动任务也能单独验证 GitHub 附件。发布包验证不会改清单或重新打包。测试使用隔离的 DSH_HOME，验证启动、素材认证、主题、更新入口和布局。失败按来源、宿主和类别跟踪，复测通过后关闭对应问题。

```sh
pnpm --silent run check:host discover
pnpm run check:host test 0.4.0-rc.1
pnpm run check:host verify 0.4.0-rc.1 github 0.4.1
pnpm run check:host verify 0.4.0-rc.1 npm 0.4.2
```

本地注册表演练需先准备 0.4.0-rc.1 宿主及 `.runtime/dist` 内的 0.4.1 和当前版本安装包，然后执行 `pnpm exec node scripts/registry-test.mjs 0.4.1`。它只在回环地址提供这两个版本。

## 发布

从版本标签构建一次，用 `pnpm exec node scripts/inspect-package.mjs v0.4.2` 核对文件和清单。首发使用本人授权的 npm 登录，GitHub 草稿和 npm 使用同一份已经验证的压缩包。确认 npm 上的确切版本、标签及 DSH 安装结果后再公开 GitHub Release。若 npm 已成功，先核对已上传内容，继续完成 GitHub 发布，避免重复发布。

自动发布默认关闭。确认首发完成、版本标签已保护且在 npm 配好 GitHub Actions Trusted Publisher 后，使用仓库 `xinyang20/dsh-campus-seu`、工作流 `release.yml`、环境 `npm`，设置仓库变量 `NPM_TRUSTED_PUBLISHING=enabled`。仅受保护的版本标签触发正式流程，预发布使用 next 与 GitHub 预发布标记。维护者需限制标签创建和 npm 环境审批权限。

欢迎卡扩展了 `conversation.hero.brand.mark` 品牌插槽的布局；升级宿主后需重新检查外观。其他插件同时占用该插槽或覆盖相同颜色时，显示受优先级与覆盖顺序影响。仍使用 DSH `0.2.0-rc.2` 时，请安装 [v0.3.0](https://github.com/xinyang20/dsh-campus-seu/releases/tag/v0.3.0)。

当前自动测试涵盖 DSH 官方兼容性检查、设置持久化、输入校验、素材路由边界及外观清理生命周期。真实 DSH 中的浅色、深色、窄窗口和设置交互记录见 [界面验证记录](https://github.com/xinyang20/dsh-campus-seu/blob/main/docs/VALIDATION.md)。这些检查不包含模型回答质量或所有第三方插件组合。

## 开源与素材

**插件代码采用 [MIT License](LICENSE)。图片和品牌素材使用各自的许可或权利说明。** 两张建筑照片分别采用 CC BY-SA 4.0、CC BY-SA 3.0；校徽及叮东角色不因代码开源获得额外授权。内置叮东是 AI 重建形象，不是官方标准图。

完整范围见 [NOTICE.md](NOTICE.md)、[素材来源与署名](ATTRIBUTION.md) 和 [叮东生成记录](docs/dingdong-generation.md)。界面截图中出现的素材同样适用这些说明。

仓库使用 `dsh` 和官方约定的 `dsh-plugin` topics。打包遵循 [DSH 插件发布文档](https://deepseek-harness.github.io/deepseek-harness/develop/basic/publish)，发现规则见 [DSH README](https://github.com/deepseek-ai/deepseek-harness#community-and-support)。
