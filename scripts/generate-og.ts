import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const OG_DIR = path.resolve('public/og');

interface OgSpec {
  filename: string;
  badge: string;
  title: string;
  subtitle: string;
  chips: string[];
  accentNote: string;
}

const SPECS: OgSpec[] = [
  {
    filename: 'og-home.png',
    badge: '版本查 VersionCheck · banbencha.com',
    title: '我的设备能用哪个版本？',
    subtitle: '一站查询代理客户端、操作系统、内核版本与机场订阅适用关系，79 家品牌透明核算。',
    chips: ['28 款客户端', '4 类代理内核', '79 家品牌档案', '37 条兼容规则'],
    accentNote: '查版本 · 查兼容 · 查适合自己设备的机场',
  },
  {
    filename: 'og-pillar.png',
    badge: 'S++ 万字旗舰研究支柱 · 16 完整章节',
    title: '机场客户端版本与兼容性完整指南',
    subtitle: '从操作系统、x64/ARM64 处理器架构到 Mihomo / sing-box 内核与订阅格式全景拆解。',
    chips: ['27,300+ 纯正文汉字', '可复算覆盖率研究', '官方 Releases 溯源'],
    accentNote: 'banbencha.com/research/client-compatibility/',
  },
  {
    filename: 'og-tools.png',
    badge: '本地离线交互工具套件 · 隐私零上传',
    title: '版本兼容性查询、版本对比与费用试算',
    subtitle: '客户端与内核独立校验、官方 Release 差异对比、真实月付资格与流量倍率核算。',
    chips: ['兼容性查询器', 'Version Diff', '费用试算器', '流量倍率计算'],
    accentNote: '纯浏览器本地计算 · 严禁粘贴订阅 URL 或密钥',
  },
  {
    filename: 'og-pricing.png',
    badge: '透明消费数据中心 · 商业与客观严格分离',
    title: '79 家机场 560 档套餐与 716 报价分支',
    subtitle: '周期套餐与一次性总量包物理分表，人民币与美元独立核算，隔离双值冲突与伪月付。',
    chips: ['79 家核实品牌', '716 报价分支', '34 推广 / 45 中立', '全库标注未测试'],
    accentNote: 'banbencha.com/pricing/ · 关闭推广客观排序不变',
  },
  {
    filename: 'og-articles.png',
    badge: '深度原创技术研究 · 单一规范归属',
    title: '内核选型、架构识别、协议矩阵与迁移指南',
    subtitle: 'Mihomo vs sing-box、x64/ARM64 安装包、YAML/JSON 订阅、TUN 与 CFW 平滑迁移。',
    chips: ['11 篇独立深度研究', '24 个核心专题', '逐字同步 FAQPage'],
    accentNote: 'banbencha.com/articles/',
  },
];

function buildHtml(spec: OgSpec): string {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1200px; height: 630px; overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
    background: radial-gradient(circle at 86% 18%, rgba(195,255,32,0.18), transparent 34%),
                linear-gradient(135deg, #061B70 0%, #082BA8 58%, #103DD4 100%);
    color: #FFFFFF;
    position: relative;
    padding: 58px 68px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .grid-bg {
    position: absolute; inset: 0;
    background-image: linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px),
                      linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px);
    background-size: 48px 48px;
    pointer-events: none;
  }
  .slash {
    position: absolute; right: -44px; top: -40px; width: 140px; height: 740px;
    background: linear-gradient(180deg, #C3FF20 0%, #89E810 100%);
    transform: skewX(-16deg);
    opacity: 0.92;
  }
  .top-row {
    position: relative; z-index: 2;
    display: flex; align-items: center; justify-content: space-between;
  }
  .brand {
    display: flex; align-items: center; gap: 14px;
  }
  .brand-name { font-size: 28px; font-weight: 800; letter-spacing: 0.5px; }
  .brand-domain { font-size: 16px; color: #BFD2FF; font-weight: 600; margin-top: 2px; }
  .pill-badge {
    background: rgba(195,255,32,0.16);
    border: 1.5px solid rgba(195,255,32,0.65);
    color: #C3FF20;
    font-size: 18px; font-weight: 700;
    padding: 8px 18px; border-radius: 999px;
    margin-right: 72px;
  }
  .hero {
    position: relative; z-index: 2;
    max-width: 960px;
  }
  h1 {
    font-size: 56px; font-weight: 900; line-height: 1.22;
    letter-spacing: -0.5px; margin-bottom: 20px;
    text-shadow: 0 4px 20px rgba(3, 12, 54, 0.35);
  }
  .sub {
    font-size: 25px; line-height: 1.55; color: #DCE7FF; font-weight: 500;
    max-width: 880px;
  }
  .footer {
    position: relative; z-index: 2;
    display: flex; flex-direction: column; gap: 18px;
  }
  .chips { display: flex; flex-wrap: wrap; gap: 12px; }
  .chip {
    background: rgba(255,255,255,0.13);
    border: 1px solid rgba(255,255,255,0.28);
    border-radius: 10px;
    padding: 9px 18px;
    font-size: 19px; font-weight: 700; color: #FFFFFF;
  }
  .accent-line {
    font-size: 18px; font-weight: 700; color: #C3FF20; letter-spacing: 0.4px;
  }
</style>
</head>
<body>
  <div class="grid-bg"></div>
  <div class="slash"></div>
  <div class="top-row">
    <div class="brand">
      <svg viewBox="0 0 44 44" width="52" height="52">
        <path d="M4 8h9.5l8.5 21 8.5-21H40L26.2 38h-8.4L4 8z" fill="#C3FF20" />
        <polygon points="31.5,8 40,8 35.8,18.2" fill="#89E810" />
      </svg>
      <div>
        <div class="brand-name">版本查 VersionCheck</div>
        <div class="brand-domain">banbencha.com</div>
      </div>
    </div>
    <div class="pill-badge">${spec.badge}</div>
  </div>
  <div class="hero">
    <h1>${spec.title}</h1>
    <p class="sub">${spec.subtitle}</p>
  </div>
  <div class="footer">
    <div class="chips">
      ${spec.chips.map((c) => `<span class="chip">${c}</span>`).join('')}
    </div>
    <div class="accent-line">▸ ${spec.accentNote}</div>
  </div>
</body>
</html>`;
}

async function main() {
  fs.mkdirSync(OG_DIR, { recursive: true });
  const browser = await chromium.launch({
    channel: fs.existsSync('/Applications/Google Chrome.app') ? 'chrome' : undefined,
    headless: true,
  });
  try {
    const context = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    for (const spec of SPECS) {
      await page.setContent(buildHtml(spec), { waitUntil: 'load' });
      const outPath = path.join(OG_DIR, spec.filename);
      await page.screenshot({ path: outPath, type: 'png' });
      const sizeKb = (fs.statSync(outPath).size / 1024).toFixed(1);
      console.log(`[og:generate] Generated public/og/${spec.filename} (${sizeKb} KB)`);
    }
    await context.close();
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('[og:generate] FAIL:', err);
  process.exit(1);
});
