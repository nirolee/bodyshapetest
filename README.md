# bodyshapetest.org

Body shape calculator built on the FFIT nine-shape rules (Simmons, Istook & Devarajan 2004; Sokolowski 2020 revision), with the rule that fired shown, a label-stability note (smallest single-measurement change that flips the label), and waist-to-hip percentiles from NHANES 2017–2023. Astro 静态页面运行于 Cloudflare Pages。免费计算和图像处理留在本机，选购穿搭卡时由独立的 Pages Functions 处理收款和交付。

- Rules: `src/lib/body-shape.js` (tests in `tests/`), display names in `src/lib/shapes.js`
- Percentiles: `src/data/whr_percentiles.json` (NHANES BMX_J + BMX_L, adults 18+, unweighted)
- Pages: `src/content/guides/*.js` (each exports `{ path, en }`), tool pages under `src/pages/`
- Type check: `npm run check`; build: `npm run build`; test: `npm test`

Result-card content lives in `BodyCalculator.astro` (English/Traditional Chinese).
The order is shape → existing stability sentence + gauge → definition/visuals →
rule → NHANES percentile → meaning/cut suggestions → guide links → sharing.
`src/lib/shape-advice.js` supplies three or four cut suggestions for each of the
nine FFIT shapes, inferred from proportions rather than claimed study findings.
`src/data/shape-affiliates.js` has `SHAPE_AFFILIATES[en|zh][shape]` arrays of
`{ label, href, note }`; all are empty, so no affiliate markup appears. Approved
links only require data edits. Men's pages use the separate `RatioCalculator`
and retain their own content/events; the shared PNG renderer remains compatible.
PNG downloads reuse the full stability sentence below the shape name, wrap both
languages, and grow beyond 1080×1350 when needed to avoid clipping.

Custom GA events and allowed parameters are centralized in `src/lib/analytics.js`:

- `find_shape`: every female calculator submit, including validation failures;
  `has_high_hip` is a boolean for a supplied positive high-hip input.
- `result_shown`: once per rendered result (also restored share URLs), with FFIT
  `shape`, `stability` (`near`, `stable`, `rock_solid`) and `whr_bucket`
  (`p0_24`, `p25_49`, `p50_74`, `p75_100`). URL restoration does not emit `find_shape`.
- `needs_high_hip`: each calculation that requests the additional measurement.
- `share_copy`: successful copy; `share_download`: PNG download initiated.
  Neither sends a link, filename or measurement, and a download is not a receipt
  confirming that the user saved the file.

The historical `find_shape` / `result_shown` events above remain female-only.
For cross-tool reporting, use the common events introduced on 2026-11-08:

- `tool_submit`: each attempt; `tool_result`: after its result is made visible.
- `tool_validation_error`: `missing_input`, `out_of_range`, or `needs_high_hip`.
- Only `tool` (`female`, `men`, `whr`, `kibbe`) and `source` (`manual`,
  `shared_link`) are allowed, plus the bounded error reason. No measurements,
  ratios, quiz answers, shape labels or arbitrary URLs are included.
- Restored share URLs count as `shared_link` attempts/results; manual resubmits
  count as `manual`. Keep those separate when comparing manual completion.
- Event/user totals are not an ordered session funnel. Check custom-dimension
  registration before using the new parameters in GA reports; page-path and
  event-name reports remain usable without that registration.

Unknown events/parameters are dropped, invalid enum values are rejected, and
missing or throwing gtag is ignored. The existing gtag loader/queue is reused;
no dependency, cookie or storage mechanism is added. `Analytics.astro` strips
query strings and hashes from GA's page location and referrer, including the
automatic page view, because shared result URLs contain measurements. Actual
GA4 delivery/report configuration must be checked in the property after release.

Do not change `body-shape.js` classification thresholds without updating the
methodology pages and stability explanation.

Browser verification uses `astro preview` and an external `playwright-core`
installation (no production dependency). Build first, then run preview in one
terminal:

```sh
npm run preview -- --host 127.0.0.1 --port 4321
```

In another terminal, point to your existing Playwright module and Chromium:

```sh
PLAYWRIGHT_MODULE=/path/to/playwright-core/index.mjs CHROME_PATH=/path/to/chrome node scripts/result-smoke.mjs
```

The smoke test blocks external requests and checks both languages, all nine
shapes, all stability states, event payloads, sanitized GA URLs, sharing, PNG
text bounds, mobile layout, compact guides, unavailable GA and men's/WHR
regressions. PNGs/screenshots go to `/tmp/bodyshape-results` by default.
Stop the preview with `fuser -k 4321/tcp`; do not kill by process-name matching.

Chinese measurement-path verification (same preview and external Playwright setup):

```sh
PLAYWRIGHT_MODULE=/path/to/playwright-core/index.mjs CHROME_PATH=/path/to/chrome node scripts/measurement-smoke.mjs
```

This blocks external requests and checks Chinese/English calculators and the
Chinese waist-to-hip tool at 320, 390 and 1280 px: validation, 45/220 cm input
limits, high-hip follow-up, repeated unit conversion and exact rule boundaries,
restored inch results, stale-result clearing, keyboard focus, header clearance,
and all five men's result-to-guide links. Synthetic screenshots and a JSON
summary go to `./measurement-evidence` (override with `RESULT_ARTIFACTS`). Unit
conversion preserves the original measurement precision until the user edits
that field; changing units clears the old result and requires recalculation.

## 个人穿搭卡与收款

英语和繁体中文入口为 `/style-pack/` 和 `/zh/style-pack/`。免费工具和完整样卡继续开放。单次商品为三套穿搭，标价 US$4.90，适用税额在 Waffo 结账时另列。素材只用平铺上衣照或插图。规则引擎根据六项选择生成穿搭，付款后可保存 PNG 总览、离线 HTML 和打印版。

- `src/lib/studio/pack-options.js` 集中定义商品、价格和允许的选项。示例在构建时生成，个人搭配只由 `server/personal-plan.js` 在订单通过校验后生成。
- `functions/api/style/[action].js` 处理 `/api/style/*`。其他路径继续用 Astro 输出的静态文件。普通 `astro preview` 不提供付款接口，页面保留免费体验。
- 专用 D1 绑定为 `BODY_ORDERS`，数据库名为 `bodyshapetest-orders`。按项目 `migrations/` 顺序迁移。生产连接必须只绑定这一个订单库。预览不绑定正式库。不要复用其他网站的商品、订单库或密钥。
- 正式变量为 `BODY_ENVIRONMENT=prod`、`BODY_ORIGIN=https://bodyshapetest.org`、`BODY_STORE_ID`、`BODY_STORE_SLUG` 和 `BODY_PRODUCT_ID`。最后三项从商户后台核对。正式建单需签名。在 Cloudflare Pages 的 Production 环境中以加密密钥保存本站的 `BODY_WAFFO_MERCHANT_ID` 和 `BODY_WAFFO_PRIVATE_KEY`（PKCS#8）。只供服务端使用，勿写入仓库、构建日志或预览环境。缺少有效凭据时停止新建结账。商品 metadata 的 sku 须与代码的 OFFER.key 对应。定价为 USD 4.90，关闭优惠码。
- 正式回调为 `https://bodyshapetest.org/api/style/webhook`，测试回调为同域 `/api/style/webhook-test`。使用 HTTP Raw JSON，订阅 `checkout.completed`、`checkout.expired`、`order.completed`、`refund.succeeded` 和 `chargeback.filed`。验签使用各自环境的 Waffo 公开密钥，按原始请求体校验。正式开放前确认店铺通过审核、域名正确、正式价格与商品一致、通知可以到达。
- 只有 `BODY_CHECKOUT=enabled` 且配置和迁移齐全时才接受新订单。设为 `off` 可暂停新结账，不切断已购取件和退款。暂停收款时保留原有绑定和商品标识。`GET /api/style/config` 只公开状态与标价。
- 不以浏览器返回或客户端自称成功作为交付依据。会话通知和订单通知通过订单编号配对，同时校验店铺、环境、商品、金额、税额与付款状态。回调可重试和乱序，退款或拒付优先。勿在日志中记录原始通知、取件码、收银链接或顾客资料。
- 浏览器保存随机取件码，回跳只用短尾码匹配本机记录。数据库保存摘要、枚举选项和订单核验所需的字段，照片和原始三围不进入订单库。取件页不加载 GA4。前置漏斗事件为 `pack_offer_view`、`pack_offer_open` 和 `pack_closet_open`，不等同于成交。正式成交和首次取件以正式订单汇总为准。
- 本地测试使用 Node 22.18 或更新版本与内存 SQLite。运行 `npm test`、`npm run build`、`npm run check`、`npm run check:links`、`npm run lint:tdk`。上线后核对 Cloudflare 的生产提交、API 状态、静态路由和手机取件流程，不能把测试结账会话当作已实付。

## 本地类型检查

`npm ci` 后运行 `npm run check`。开发依赖固定为 `@astrojs/check@0.9.9` 与 `typescript@5.9.3`，与本轮基线诊断工具一致。表格仍要求三列；动态内容通过 `tableRow` 校验后构成元组，缺列、多列或非文字数据会让构建失败。没有关闭 strictNullChecks 或增加 any。

本轮浏览器回归沿用上面的两个 smoke 脚本；Windows 下外部模块使用 `file:///C:/.../index.mjs`，`CHROME_PATH` 使用本机现有 Chromium，产物目录用 `RESULT_ARTIFACTS` 指到当前工作目录，且全部外部请求会被拦截。
