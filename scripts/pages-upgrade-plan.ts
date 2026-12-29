import fs from 'node:fs';
import path from 'node:path';

const REPORTS_DIR = path.resolve('reports');

function main() {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  const queue = [
    {
      queueId: 'UPG-01',
      canonicalUrl: 'https://banbencha.com/research/client-compatibility/',
      currentDepth: 'S++',
      targetDepth: 'S++ (含真实实验补充)',
      action: '待取得自有授权测速与多设备实验环境后追加实测数据集（当前保持 NOT_RUN 口径）',
      priority: 'P0',
      blockedBy: '缺少授权外部网络测试环境',
    },
    {
      queueId: 'UPG-02',
      canonicalUrl: 'https://banbencha.com/platform/router/',
      currentDepth: 'S',
      targetDepth: 'S+',
      action: '补充 OpenWrt 24.10 apk 包管理器实机安装日志截图',
      priority: 'P1',
      blockedBy: '待真机采集无敏感日志样本',
    },
    {
      queueId: 'UPG-03',
      canonicalUrl: 'https://banbencha.com/brands/',
      currentDepth: 'T',
      targetDepth: 'T + 历史价格时间轴',
      action: '当取得第二期可比核实快照时激活 G10 历史价格阶梯图（单期快照禁止伪造趋势）',
      priority: 'P1',
      blockedBy: '需至少两期可比日期快照',
    },
    {
      queueId: 'UPG-04',
      canonicalUrl: 'https://banbencha.com/reviews/',
      currentDepth: 'S',
      targetDepth: 'S+',
      action: '接入授权 GSC / Bing Webmaster CSV 导出后启动高曝光低点击优化实验',
      priority: 'P2',
      blockedBy: '待上线并取得站长数据导出授权',
    },
  ];

  const headers = ['queueId', 'canonicalUrl', 'currentDepth', 'targetDepth', 'action', 'priority', 'blockedBy'];
  const csv = [headers.join(','), ...queue.map((q) => headers.map((h) => `"${String((q as Record<string, string>)[h])}"`).join(','))].join('\n');
  fs.writeFileSync(path.join(REPORTS_DIR, 'PAGE-UPGRADE-QUEUE.csv'), csv);
  console.log(`[pages:upgrade-plan] PASS: Generated ${queue.length} concrete upgrade items.`);
}

main();
