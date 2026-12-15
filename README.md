# Mihomo-Country-Override

适用于 **Mihomo（Clash.Meta）内核客户端** 的极简 JavaScript 覆写脚本：**国内走直连，国外全走你手动选定的国家节点**。

## 核心特点

- **通用多客户端**：采用标准 `function main(config)` 覆写入口，不覆写 `tun` / `mixed-port` 等客户端原生托管参数，可直接用于 **FlClash**、**Clash Verge Rev**、**Clash Party（原 Mihomo Party）**、**Clash Nyanpasu** 等支持 JS 覆写的 Mihomo 客户端。
- **极简分流**：局域网与国内域名/IP（结合 [Aethersailor/Custom_OpenClash_Rules](https://github.com/Aethersailor/Custom_OpenClash_Rules) 的 `.mrs` 补充直连规则与 `geosite:cn` / `geoip:cn`）全部直连；其余国外流量 100% 走 `🚀 节点选择`。
- **按国家归类、无「其他国家」**：`🚀 节点选择` 中只展示按国家归类的节点库，自动按订阅实际拥有的国家按需生成（内置 100+ 国家/地区识别及国旗 Emoji 自动解码），无空组、不堆积单节点。
- **纯手动 `select`**：所有策略组均为手动选择，不使用 `url-test` / `fallback`，绝不自动测速乱切节点。
- **零正则实现**：全脚本不使用任何正则表达式，彻底避免 QuickJS / 客户端编辑器中常见的正则解析兼容问题。
- **内置防 DNS 泄漏配置**：Fake-IP + `respect-rules: true` + 国内 DoH 直连解析 + 海外 DoH 跟随代理规则，所有 IP 类规则均带 `no-resolve`。

## 直接导入地址（开箱即用）

无需修改任何代码即可直接导入使用：

- **jsDelivr CDN（推荐）**：
  ```text
  https://cdn.jsdelivr.net/gh/tckeshuichong/Mihomo-Country-Override@main/mihomo-country-override.js
  ```
- **GitHub Raw**：
  ```text
  https://raw.githubusercontent.com/tckeshuichong/Mihomo-Country-Override/main/mihomo-country-override.js
  ```

## 客户端导入方法

### FlClash
1. 进入 **脚本** 页面，点击 **「+」**，选择 **通过链接导入**（填入上方地址）或 **导入本地文件**（下载 `mihomo-country-override.js`）。
2. 进入 **配置** → 选中你的机场订阅 → **扩展 / 覆写 → 脚本**，勾选启用本脚本并重新应用配置。
3. 将代理模式设为 **规则（Rule）**，在 **代理** 页的 `🚀 节点选择` 中选择目标国家，再进入对应国家组选定固定节点。

### Clash Verge Rev
1. 进入 **订阅** 页面，右键你的订阅 → **编辑脚本**（或在 **全局扩展脚本** 中新建），粘贴本脚本内容并保存（也可在支持远程覆写的版本中直接导入上述 URL）。
2. 启用脚本并保持模式为 **规则（Rule）**。

### Clash Party（原 Mihomo Party）
1. 进入 **覆写** → 点击导入远程 URL（填入上方地址）或新建 JS 覆写粘贴内容。
2. 在对应订阅的覆写设置中勾选启用，模式保持 **规则（Rule）**。

### Clash Nyanpasu
1. 进入 **Profiles / 链式脚本（JavaScript）**，新建或导入 `mihomo-country-override.js` 并关联到订阅。
2. 模式保持 **Rule**。

## 可选自定义参数（`OPTIONS`）

如需在本地添加个人私有直连域名、IP 或调整行为，只需编辑脚本顶部的 `OPTIONS` 对象：

```javascript
const OPTIONS = {
  enableJunkFilter: true,       // 是否过滤「剩余流量/到期/官网」等公告行
  useCustomDirectRules: true,   // 是否加载国内补充直连 .mrs 规则
  enableDns: true,              // 是否启用内置防 DNS 泄漏配置
  ruleBaseUrl: 'https://cdn.jsdelivr.net/gh/Aethersailor/Custom_OpenClash_Rules@main/rule',

  // 个人置顶直连（填写后自动加入置顶 DIRECT 规则，域名同步跳过 Fake-IP 并走国内 DNS）
  customDirectDomains: [],      // 域名后缀，如 ['example.com']
  customDirectExactDomains: [], // 精确域名，如 ['api.example.com']
  customDirectIps: [],          // 指定 IP / CIDR，如 ['1.2.3.4/32']
};
```

> **提示**：如客户端本身已在界面中开启了全局 DNS 覆写，可将 `enableDns` 改为 `false`，或关闭客户端界面中冲突的 DNS 覆写项。

## 致谢

- [MetaCubeX/mihomo](https://github.com/MetaCubeX/mihomo) — 核心引擎与 `.mrs` / GeoData 规则体系
- [Aethersailor/Custom_OpenClash_Rules](https://github.com/Aethersailor/Custom_OpenClash_Rules) — 社区维护的国内补充直连 `.mrs` 规则集与防 DNS 泄漏思路

## License

[MIT](./LICENSE)
