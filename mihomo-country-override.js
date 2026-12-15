/**
 * Mihomo-Country-Override (纯手动国家节点库 · 极简分流 · 零正则版)
 * 仓库地址：https://github.com/tckeshuichong/Mihomo-Country-Override
 * 适用客户端：FlClash / Clash Verge Rev / Clash Party (Mihomo Party) / Clash Nyanpasu 等所有支持 main(config) 的 Mihomo 客户端
 *
 * 特性：
 *   1. 开箱即用：支持远程链接或本地文件直接导入，不修改订阅链接，保留原有剩余流量/到期信息；
 *   2. 极简分流：局域网 + 国内网站/IP 走直连，其余国外流量全部走「🚀 节点选择」；
 *   3. 国家节点库：「🚀 节点选择」仅展示按国家归类的节点库，自动按订阅实际拥有的国家生成，无空组、无「其他国家」；
 *   4. 纯手动控制：全部采用 select 手动选择，绝不自动测速乱切节点；
 *   5. 零正则实现：全篇不使用正则表达式，兼容 QuickJS / V8 等各类客户端脚本引擎。
 */

const OPTIONS = {
  // 是否过滤「剩余流量/到期/官网」等明显不是节点的公告行（设为 false 可 100% 保留全部条目）
  enableJunkFilter: true,
  // 是否附加 Aethersailor/Custom_OpenClash_Rules 的国内补充直连库（减少冷门国内网站误走代理）
  useCustomDirectRules: true,
  // 是否启用防 DNS 泄漏配置（如已在客户端界面手动开启 DNS 覆写，可改为 false）
  enableDns: true,
  // 补充直连库前缀（默认 jsDelivr CDN；若拉取慢可改为 https://raw.githubusercontent.com/Aethersailor/Custom_OpenClash_Rules/main/rule）
  ruleBaseUrl: 'https://cdn.jsdelivr.net/gh/Aethersailor/Custom_OpenClash_Rules@main/rule',

  // 可选：个人置顶直连配置（默认留空即可直接导入；如有私有 API / 内网域名或 IP 可按需填入）
  // 域名后缀直连（同时跳过 Fake-IP 并走国内 DNS），例如：['example.com']
  customDirectDomains: [],
  // 精确域名直连（同时跳过 Fake-IP 并走国内 DNS），例如：['api.example.com']
  customDirectExactDomains: [],
  // 指定 IP / CIDR 直连（自动补全 /32 或 /128），例如：['1.2.3.4/32']
  customDirectIps: [],
};

// 只过滤明确的机场信息/公告行，不误删正常节点
const JUNK_KEYWORDS = [
  '剩余流量', '套餐到期', '到期时间', '过期时间', '下次重置', '流量重置',
  '已用流量', '总流量', '官网地址', '最新官网', '最新网址', '防失联',
  '永久网址', '备用网址', '备用域名', '订阅地址', '获取订阅', '更新订阅',
  '购买订阅', '续费', '工单', '客服', '售后', '邀请返利', '通知频道',
  '电报群', 'tg群', '交流群', '用户群', '官方群', '群组', '禁止用于',
  '使用说明', '使用教程', '公告', 'traffic:', 'expire:', 'expired:',
  'remaining:', 'reset:', 'website:', 'official site',
];

// ISO 国家码 -> 中文名称（支持直接从国旗 Emoji 解码，覆盖全球常见国家/地区）
const ISO_COUNTRY_NAME = {
  HK: '香港', TW: '台湾', WS: '台湾', MO: '澳门', SG: '新加坡', JP: '日本', US: '美国', KR: '韩国',
  GB: '英国', UK: '英国', DE: '德国', FR: '法国', NL: '荷兰', IT: '意大利', ES: '西班牙', PT: '葡萄牙',
  CH: '瑞士', AT: '奥地利', BE: '比利时', LU: '卢森堡', IE: '爱尔兰', SE: '瑞典', NO: '挪威', DK: '丹麦',
  FI: '芬兰', IS: '冰岛', PL: '波兰', CZ: '捷克', HU: '匈牙利', RO: '罗马尼亚', BG: '保加利亚', GR: '希腊',
  UA: '乌克兰', BY: '白俄罗斯', RU: '俄罗斯', SK: '斯洛伐克', SI: '斯洛文尼亚', HR: '克罗地亚', RS: '塞尔维亚',
  EE: '爱沙尼亚', LV: '拉脱维亚', LT: '立陶宛', MD: '摩尔多瓦', CY: '塞浦路斯', MT: '马耳他', AL: '阿尔巴尼亚',
  GE: '格鲁吉亚', AM: '亚美尼亚', AZ: '阿塞拜疆', BA: '波黑', ME: '黑山', MK: '北马其顿', MC: '摩纳哥',
  LI: '列支敦士登', AD: '安道尔', SM: '圣马力诺', VA: '梵蒂冈',
  CA: '加拿大', MX: '墨西哥', BR: '巴西', AR: '阿根廷', CL: '智利', CO: '哥伦比亚', PE: '秘鲁', PA: '巴拿马',
  UY: '乌拉圭', CR: '哥斯达黎加', EC: '厄瓜多尔', VE: '委内瑞拉', BO: '玻利维亚', PY: '巴拉圭', DO: '多米尼加',
  PR: '波多黎各', AU: '澳大利亚', NZ: '新西兰', GU: '关岛',
  ID: '印尼', IN: '印度', MY: '马来西亚', TH: '泰国', PH: '菲律宾', VN: '越南', KH: '柬埔寨', LA: '老挝',
  MM: '缅甸', BN: '文莱', PK: '巴基斯坦', BD: '孟加拉国', LK: '斯里兰卡', NP: '尼泊尔', KZ: '哈萨克斯坦',
  UZ: '乌兹别克斯坦', KG: '吉尔吉斯斯坦', MN: '蒙古',
  TR: '土耳其', AE: '阿联酋', IL: '以色列', SA: '沙特阿拉伯', QA: '卡塔尔', KW: '科威特', BH: '巴林',
  OM: '阿曼', JO: '约旦', EG: '埃及', ZA: '南非', NG: '尼日利亚', KE: '肯尼亚', MA: '摩洛哥', DZ: '阿尔及利亚',
  TN: '突尼斯', GH: '加纳', AQ: '南极洲',
};

// 热门国家优先展示顺序（其余国家按出现顺序排在后面）
const COUNTRY_ORDER = [
  'HK', 'TW', 'MO', 'SG', 'JP', 'US', 'KR', 'GB', 'DE', 'FR', 'NL', 'CA', 'AU',
];

// 无国旗节点兜底识别规则（纯字符串数组，零正则）
const TEXT_RULES = [
  { iso: 'HK', keywords: ['香港', '九龙', '新界', '沙田', '荃湾', '葵涌', '深港', '港', 'hong kong', 'hongkong', 'kowloon'], codes: ['HK', 'HKG'] },
  { iso: 'TW', keywords: ['台湾', '台北', '高雄', '台中', '新北', '彰化', 'taiwan', 'taipei'], codes: ['TW', 'TWN', 'TPE', 'ROC'] },
  { iso: 'MO', keywords: ['澳门', '澳門', 'macau', 'macao'], codes: ['MO', 'MFM'] },
  { iso: 'SG', keywords: ['新加坡', '狮城', '坡', 'singapore'], codes: ['SG', 'SIN', 'SGP'] },
  { iso: 'US', keywords: ['美国', '美西', '美东', '北美', '洛杉矶', '圣何塞', '圣克拉拉', '硅谷', '西雅图', '芝加哥', '纽约', '亚特兰大', '迈阿密', '华盛顿', '波特兰', '达拉斯', '俄勒冈', '凤凰城', '费利蒙', '拉斯维加斯', '旧金山', '加州', '弗吉尼亚', '阿什本', '德州', '德克萨斯', '休斯顿', '丹佛', '波士顿', '费城', '水牛城', '夏威夷', '俄亥俄', '盐湖城', '纽瓦克', '底特律', 'united states', 'unitedstates', 'america', 'los angeles', 'san jose', 'san francisco', 'silicon valley', 'seattle', 'new york', 'chicago', 'dallas', 'miami', 'atlanta', 'phoenix', 'denver', 'portland', 'fremont', 'santa clara', 'ashburn', 'buffalo', 'boston', 'houston', 'oregon', 'virginia', 'california', 'texas', 'las vegas'], codes: ['US', 'USA', 'JFK', 'EWR', 'IAD', 'ATL', 'ORD', 'MIA', 'NYC', 'LAX', 'SFO', 'SEA', 'DFW', 'SJC', 'LAS', 'PHX', 'DEN', 'BOS'] },
  { iso: 'JP', keywords: ['日本', '东京', '大阪', '埼玉', '关西', '川日', '泉日', '沪日', '深日', 'japan', 'tokyo', 'osaka', 'kansai'], codes: ['JP', 'JPN', 'NRT', 'HND', 'KIX', 'TYO', 'OSA'] },
  { iso: 'KR', keywords: ['韩国', '首尔', '春川', '韩', '韓', 'korea', 'seoul', 'chuncheon'], codes: ['KR', 'KOR', 'ICN'] },
  { iso: 'GB', keywords: ['英国', '伦敦', '曼彻斯特', 'united kingdom', 'britain', 'england', 'london', 'manchester'], codes: ['UK', 'GB', 'GBR', 'LHR'] },
  { iso: 'DE', keywords: ['德国', '法兰克福', '柏林', '慕尼黑', 'germany', 'frankfurt', 'berlin', 'munich'], codes: ['DE', 'DEU', 'FRA'] },
  { iso: 'FR', keywords: ['法国', '巴黎', '马赛', 'france', 'paris', 'marseille'], codes: ['FR', 'CDG'] },
  { iso: 'NL', keywords: ['荷兰', '阿姆斯特丹', 'netherlands', 'holland', 'amsterdam'], codes: ['NL', 'NLD', 'AMS'] },
  { iso: 'CA', keywords: ['加拿大', '多伦多', '温哥华', '蒙特利尔', 'canada', 'toronto', 'vancouver', 'montreal'], codes: ['CA', 'CAN', 'YYZ', 'YVR'] },
  { iso: 'AU', keywords: ['澳大利亚', '澳洲', '悉尼', '墨尔本', 'australia', 'sydney', 'melbourne'], codes: ['AU', 'AUS', 'SYD', 'MEL'] },
  { iso: 'NZ', keywords: ['新西兰', '奥克兰', 'new zealand', 'auckland'], codes: ['NZ', 'NZL', 'AKL'] },
  { iso: 'CH', keywords: ['瑞士', '苏黎世', '日内瓦', 'switzerland', 'zurich', 'geneva'], codes: ['CHE', 'ZRH'], digitCodes: ['CH'] },
  { iso: 'IT', keywords: ['意大利', '米兰', '罗马', 'italy', 'milan', 'rome'], codes: ['ITA', 'MXP'], digitCodes: ['IT'] },
  { iso: 'ES', keywords: ['西班牙', '马德里', '巴塞罗那', 'spain', 'madrid', 'barcelona'], codes: ['ESP', 'MAD'], digitCodes: ['ES'] },
  { iso: 'PT', keywords: ['葡萄牙', '里斯本', 'portugal', 'lisbon'], codes: ['PT', 'PRT', 'LIS'] },
  { iso: 'AT', keywords: ['奥地利', '维也纳', 'austria', 'vienna'], codes: ['AUT', 'VIE'], digitCodes: ['AT'] },
  { iso: 'BE', keywords: ['比利时', '布鲁塞尔', 'belgium', 'brussels'], codes: ['BEL', 'BRU'], digitCodes: ['BE'] },
  { iso: 'LU', keywords: ['卢森堡', 'luxembourg'], codes: ['LU', 'LUX'] },
  { iso: 'IE', keywords: ['爱尔兰', '都柏林', 'ireland', 'dublin'], codes: ['IRL', 'DUB'], digitCodes: ['IE'] },
  { iso: 'SE', keywords: ['瑞典', '斯德哥尔摩', 'sweden', 'stockholm'], codes: ['SWE', 'ARN'], digitCodes: ['SE'] },
  { iso: 'NO', keywords: ['挪威', '奥斯陆', 'norway', 'oslo'], codes: ['NOR', 'OSL'], digitCodes: ['NO'] },
  { iso: 'DK', keywords: ['丹麦', '哥本哈根', 'denmark', 'copenhagen'], codes: ['DK', 'DNK', 'CPH'] },
  { iso: 'FI', keywords: ['芬兰', '赫尔辛基', 'finland', 'helsinki'], codes: ['FI', 'FIN', 'HEL'] },
  { iso: 'IS', keywords: ['冰岛', '雷克雅未克', 'iceland', 'reykjavik'], codes: ['ISL', 'KEF'], digitCodes: ['IS'] },
  { iso: 'PL', keywords: ['波兰', '华沙', 'poland', 'warsaw'], codes: ['PL', 'POL', 'WAW'] },
  { iso: 'CZ', keywords: ['捷克', '布拉格', 'czech', 'prague'], codes: ['CZ', 'CZE', 'PRG'] },
  { iso: 'HU', keywords: ['匈牙利', '布达佩斯', 'hungary', 'budapest'], codes: ['HU', 'HUN', 'BUD'] },
  { iso: 'RO', keywords: ['罗马尼亚', '布加勒斯特', 'romania', 'bucharest'], codes: ['RO', 'ROU', 'OTP'] },
  { iso: 'BG', keywords: ['保加利亚', '索非亚', 'bulgaria', 'sofia'], codes: ['BG', 'BGR', 'SOF'] },
  { iso: 'GR', keywords: ['希腊', '雅典', 'greece', 'athens'], codes: ['GR', 'GRC', 'ATH'] },
  { iso: 'UA', keywords: ['乌克兰', '基辅', 'ukraine', 'kyiv', 'kiev'], codes: ['UA', 'UKR', 'KBP'] },
  { iso: 'BY', keywords: ['白俄罗斯', '明斯克', 'belarus', 'minsk'], codes: ['BY', 'BLR', 'MSQ'] },
  { iso: 'RU', keywords: ['俄罗斯', '莫斯科', '圣彼得堡', '伯力', '新西伯利亚', 'russia', 'moscow'], codes: ['RU', 'RUS', 'SVO'] },
  { iso: 'SK', keywords: ['斯洛伐克', '布拉迪斯拉发', 'slovakia', 'bratislava'], codes: ['SK', 'SVK'] },
  { iso: 'SI', keywords: ['斯洛文尼亚', '卢布尔雅那', 'slovenia', 'ljubljana'], codes: ['SI', 'SVN'] },
  { iso: 'HR', keywords: ['克罗地亚', '萨格勒布', 'croatia', 'zagreb'], codes: ['HR', 'HRV'] },
  { iso: 'RS', keywords: ['塞尔维亚', '贝尔格莱德', 'serbia', 'belgrade'], codes: ['RS', 'SRB'] },
  { iso: 'EE', keywords: ['爱沙尼亚', '塔林', 'estonia', 'tallinn'], codes: ['EE', 'EST'] },
  { iso: 'LV', keywords: ['拉脱维亚', '里加', 'latvia', 'riga'], codes: ['LV', 'LVA'] },
  { iso: 'LT', keywords: ['立陶宛', '维尔纽斯', 'lithuania', 'vilnius'], codes: ['LT', 'LTU'] },
  { iso: 'MD', keywords: ['摩尔多瓦', 'moldova'], codes: ['MD', 'MDA'] },
  { iso: 'CY', keywords: ['塞浦路斯', 'cyprus'], codes: ['CY', 'CYP'] },
  { iso: 'MT', keywords: ['马耳他', 'malta'], codes: ['MT', 'MLT'] },
  { iso: 'AL', keywords: ['阿尔巴尼亚', 'albania'], codes: ['ALB'], digitCodes: ['AL'] },
  { iso: 'GE', keywords: ['格鲁吉亚', '第比利斯', 'georgia', 'tbilisi'], codes: ['GE', 'GEO'] },
  { iso: 'AM', keywords: ['亚美尼亚', 'armenia'], codes: ['ARM'], digitCodes: ['AM'] },
  { iso: 'AZ', keywords: ['阿塞拜疆', 'azerbaijan'], codes: ['AZ', 'AZE'] },
  { iso: 'ID', keywords: ['印度尼西亚', '印尼', '雅加达', 'indonesia', 'jakarta'], codes: ['IDN', 'CGK'], digitCodes: ['ID'] },
  { iso: 'IN', keywords: ['印度', '孟买', '德里', '班加罗尔', 'india', 'mumbai', 'delhi', 'bangalore'], codes: ['IND', 'BOM'], digitCodes: ['IN'] },
  { iso: 'MY', keywords: ['马来西亚', '马来', '吉隆坡', 'malaysia', 'kuala lumpur'], codes: ['MY', 'MYS', 'KUL'] },
  { iso: 'TH', keywords: ['泰国', '曼谷', 'thailand', 'bangkok'], codes: ['TH', 'THA', 'BKK'] },
  { iso: 'PH', keywords: ['菲律宾', '马尼拉', 'philippines', 'manila'], codes: ['PH', 'PHL', 'MNL'] },
  { iso: 'VN', keywords: ['越南', '胡志明', '河内', 'vietnam'], codes: ['VN', 'VNM', 'SGN', 'HAN'] },
  { iso: 'KH', keywords: ['柬埔寨', '金边', 'cambodia'], codes: ['KH', 'KHM'] },
  { iso: 'PK', keywords: ['巴基斯坦', 'pakistan'], codes: ['PK', 'PAK'] },
  { iso: 'BD', keywords: ['孟加拉', 'bangladesh'], codes: ['BD', 'BGD'] },
  { iso: 'KZ', keywords: ['哈萨克斯坦', '阿拉木图', 'kazakhstan', 'almaty'], codes: ['KZ', 'KAZ'] },
  { iso: 'UZ', keywords: ['乌兹别克斯坦', 'uzbekistan'], codes: ['UZ', 'UZB'] },
  { iso: 'MN', keywords: ['蒙古', 'mongolia'], codes: ['MN', 'MNG'] },
  { iso: 'TR', keywords: ['土耳其', '伊斯坦布尔', 'turkey', 'istanbul'], codes: ['TR', 'TUR', 'IST'] },
  { iso: 'AE', keywords: ['阿联酋', '迪拜', 'dubai', 'uae'], codes: ['ARE', 'DXB'], digitCodes: ['AE'] },
  { iso: 'IL', keywords: ['以色列', '特拉维夫', 'israel', 'tel aviv'], codes: ['ISR', 'TLV'], digitCodes: ['IL'] },
  { iso: 'SA', keywords: ['沙特', '利雅得', 'saudi', 'riyadh'], codes: ['SA', 'SAU'] },
  { iso: 'QA', keywords: ['卡塔尔', '多哈', 'qatar', 'doha'], codes: ['QA', 'QAT'] },
  { iso: 'EG', keywords: ['埃及', '开罗', 'egypt', 'cairo'], codes: ['EG', 'EGY'] },
  { iso: 'ZA', keywords: ['南非', '约翰内斯堡', 'south africa', 'johannesburg'], codes: ['ZA', 'ZAF'] },
  { iso: 'NG', keywords: ['尼日利亚', '拉各斯', 'nigeria', 'lagos'], codes: ['NG', 'NGA'] },
  { iso: 'KE', keywords: ['肯尼亚', '内罗毕', 'kenya', 'nairobi'], codes: ['KE', 'KEN'] },
  { iso: 'MA', keywords: ['摩洛哥', 'morocco'], codes: ['MA', 'MAR'] },
  { iso: 'MX', keywords: ['墨西哥', 'mexico'], codes: ['MX', 'MEX'] },
  { iso: 'BR', keywords: ['巴西', '圣保罗', 'brazil', 'sao paulo'], codes: ['BR', 'BRA', 'GRU'] },
  { iso: 'AR', keywords: ['阿根廷', '布宜诺斯艾利斯', 'argentina'], codes: ['AR', 'ARG', 'EZE'] },
  { iso: 'CL', keywords: ['智利', '圣地亚哥', 'chile', 'santiago'], codes: ['CL', 'CHL', 'SCL'] },
  { iso: 'CO', keywords: ['哥伦比亚', '波哥大', 'colombia', 'bogota'], codes: ['CO', 'COL', 'BOG'] },
  { iso: 'PE', keywords: ['秘鲁', '利马', 'peru', 'lima'], codes: ['PE', 'PER'] },
  { iso: 'PA', keywords: ['巴拿马', 'panama'], codes: ['PA', 'PAN'] },
  { iso: 'UY', keywords: ['乌拉圭', 'uruguay'], codes: ['UY', 'URY'] },
];

function isAsciiLetter(ch) {
  if (!ch) return false;
  const c = ch.charCodeAt(0);
  return (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
}

function isAsciiDigit(ch) {
  if (!ch) return false;
  const c = ch.charCodeAt(0);
  return c >= 48 && c <= 57;
}

function hasStandaloneCode(upper, code) {
  let idx = upper.indexOf(code);
  while (idx !== -1) {
    const prev = idx > 0 ? upper[idx - 1] : '';
    const next = idx + code.length < upper.length ? upper[idx + code.length] : '';
    if (!isAsciiLetter(prev) && !isAsciiLetter(next)) return true;
    idx = upper.indexOf(code, idx + 1);
  }
  return false;
}

function hasCodeFollowedByDigit(upper, code) {
  let idx = upper.indexOf(code);
  while (idx !== -1) {
    const prev = idx > 0 ? upper[idx - 1] : '';
    if (!isAsciiLetter(prev)) {
      let pos = idx + code.length;
      if (pos < upper.length && (upper[pos] === '-' || upper[pos] === '_' || upper[pos] === ' ')) {
        pos += 1;
      }
      if (pos < upper.length && isAsciiDigit(upper[pos])) return true;
    }
    idx = upper.indexOf(code, idx + 1);
  }
  return false;
}

function isJunkNode(name) {
  const lower = name.toLowerCase();
  return JUNK_KEYWORDS.some((kw) => lower.includes(kw));
}

function isoToFlag(iso) {
  const code = iso === 'UK' ? 'GB' : iso === 'WS' ? 'TW' : iso;
  if (code.length !== 2) return '🏳️';
  return String.fromCodePoint(
    0x1f1e6 + code.charCodeAt(0) - 65,
    0x1f1e6 + code.charCodeAt(1) - 65,
  );
}

// 用纯 Unicode 码点提取国旗 Emoji（忽略中国入口旗 CN，若含中转双国旗则取最后一个落地国旗）
function extractFlagIso(name) {
  const cps = [];
  for (const ch of name) {
    cps.push(ch.codePointAt(0));
  }
  const flags = [];
  for (let i = 0; i < cps.length - 1; i += 1) {
    const a = cps[i];
    const b = cps[i + 1];
    if (a >= 0x1f1e6 && a <= 0x1f1ff && b >= 0x1f1e6 && b <= 0x1f1ff) {
      flags.push(String.fromCharCode(a - 0x1f1e6 + 65, b - 0x1f1e6 + 65));
      i += 1;
    }
  }
  const nonCn = flags.filter((f) => f !== 'CN');
  if (nonCn.length > 0) return nonCn[nonCn.length - 1];
  return flags.length > 0 ? flags[flags.length - 1] : null;
}

function detectCountryIso(name) {
  // 1. 优先识别国旗 Emoji（最准确，全球任意国家自动识别）
  const flagIso = extractFlagIso(name);
  if (flagIso) {
    return flagIso === 'WS' ? 'TW' : flagIso === 'UK' ? 'GB' : flagIso;
  }

  // 2. 无国旗节点：按中英文地名 / 国家码匹配
  const lower = name.toLowerCase();
  const upper = name.toUpperCase();

  for (const rule of TEXT_RULES) {
    if (rule.keywords && rule.keywords.some((kw) => lower.includes(kw))) {
      return rule.iso;
    }
    if (rule.codes && rule.codes.some((code) => hasStandaloneCode(upper, code))) {
      return rule.iso;
    }
    if (rule.digitCodes && rule.digitCodes.some((code) => hasCodeFollowedByDigit(upper, code))) {
      return rule.iso;
    }
  }

  // 3. 单字简称兜底（避开常见误判）
  if (name.includes('美') && !name.includes('南美')) return 'US';
  if (
    name.includes('台') &&
    !name.includes('平台') &&
    !name.includes('后台') &&
    !name.includes('前台') &&
    !name.includes('站台')
  ) {
    return 'TW';
  }
  if (
    name.includes('日') &&
    !name.includes('尼日') &&
    !name.includes('日内瓦') &&
    !name.includes('每日') &&
    !name.includes('到期日')
  ) {
    return 'JP';
  }

  return null;
}

function formatCountryGroupName(iso) {
  const norm = iso === 'WS' ? 'TW' : iso === 'UK' ? 'GB' : iso;
  const label = ISO_COUNTRY_NAME[norm] || norm;
  return `${isoToFlag(norm)} ${label}节点`;
}

function normalizeCidr(ip) {
  const trimmed = String(ip || '').trim();
  if (!trimmed) return '';
  if (trimmed.includes('/')) return trimmed;
  return trimmed.includes(':') ? `${trimmed}/128` : `${trimmed}/32`;
}

function main(config) {
  const rawProxies = Array.isArray(config.proxies) ? config.proxies : [];
  const providerNames = Object.keys(config['proxy-providers'] || {});

  if (rawProxies.length === 0 && providerNames.length === 0) {
    return config;
  }

  // 1. 保留全部有效节点（仅做保守的公告行过滤）
  let proxies = rawProxies.filter((p) => {
    if (!p || typeof p.name !== 'string') return false;
    return OPTIONS.enableJunkFilter ? !isJunkNode(p.name) : true;
  });
  if (proxies.length === 0 && rawProxies.length > 0) {
    proxies = rawProxies.filter((p) => p && typeof p.name === 'string');
  }

  const validNameSet = new Set(proxies.map((p) => p.name));
  proxies = proxies.map((p) => {
    const next = { ...p };
    if (next['dialer-proxy'] && !validNameSet.has(next['dialer-proxy'])) {
      delete next['dialer-proxy'];
    }
    return next;
  });

  const allNodeNames = proxies.map((p) => p.name);
  const useProviders = providerNames.length > 0 ? { use: providerNames } : {};

  // 2. 按国家精确归类（全部纯手动 select；无「其他国家」杂烩组）
  const groupedByIso = new Map();
  const directFallbackNodes = [];

  for (const name of allNodeNames) {
    const iso = detectCountryIso(name);
    if (iso) {
      if (!groupedByIso.has(iso)) groupedByIso.set(iso, []);
      groupedByIso.get(iso).push(name);
    } else {
      directFallbackNodes.push(name);
    }
  }

  // 热门国家排前面，其余国家按原有出现顺序排后面
  const sortedIsos = [...groupedByIso.keys()].sort((a, b) => {
    const ia = COUNTRY_ORDER.indexOf(a);
    const ib = COUNTRY_ORDER.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return 0;
  });

  const countryGroups = sortedIsos.map((iso) => ({
    name: formatCountryGroupName(iso),
    type: 'select',
    proxies: groupedByIso.get(iso),
  }));

  const countryGroupNames = countryGroups.map((g) => g.name);

  // 3. 主策略组「🚀 节点选择」：只展示各个国家节点库
  const mainSelectGroup = {
    name: '🚀 节点选择',
    type: 'select',
    proxies: [...countryGroupNames, ...directFallbackNodes],
    ...(countryGroupNames.length === 0 && directFallbackNodes.length === 0 ? useProviders : {}),
  };

  // 4. 极简规则：自定义直连 + 局域网 + 国内直连，其余全部走「🚀 节点选择」
  const ruleProviders = { ...(config['rule-providers'] || {}) };
  const rules = [];
  const extraFakeIpFilters = [];
  const extraDnsPolicies = {};
  const domesticDns = [
    'https://dns.alidns.com/dns-query',
    'https://doh.pub/dns-query',
  ];

  for (const item of OPTIONS.customDirectDomains || []) {
    const domain = String(item || '').trim();
    if (!domain) continue;
    rules.push(`DOMAIN-SUFFIX,${domain},DIRECT`);
    extraFakeIpFilters.push(`+.${domain}`);
    extraDnsPolicies[`+.${domain}`] = domesticDns;
  }

  for (const item of OPTIONS.customDirectExactDomains || []) {
    const domain = String(item || '').trim();
    if (!domain) continue;
    rules.push(`DOMAIN,${domain},DIRECT`);
    extraFakeIpFilters.push(domain);
    extraDnsPolicies[domain] = domesticDns;
  }

  for (const item of OPTIONS.customDirectIps || []) {
    const cidr = normalizeCidr(item);
    if (!cidr) continue;
    const ruleType = cidr.includes(':') ? 'IP-CIDR6' : 'IP-CIDR';
    rules.push(`${ruleType},${cidr},DIRECT,no-resolve`);
  }

  rules.push(
    'GEOSITE,private,DIRECT',
    'GEOIP,private,DIRECT,no-resolve',
  );

  if (OPTIONS.useCustomDirectRules) {
    ruleProviders.Custom_Direct_Domain = {
      type: 'http',
      behavior: 'domain',
      format: 'mrs',
      interval: 1800,
      url: `${OPTIONS.ruleBaseUrl}/Custom_Direct_Domain.mrs`,
    };
    ruleProviders.Custom_Direct_IP = {
      type: 'http',
      behavior: 'ipcidr',
      format: 'mrs',
      interval: 28800,
      url: `${OPTIONS.ruleBaseUrl}/Custom_Direct_IP.mrs`,
    };
    rules.push(
      'RULE-SET,Custom_Direct_Domain,DIRECT',
      'RULE-SET,Custom_Direct_IP,DIRECT,no-resolve',
    );
  }

  rules.push(
    'GEOSITE,cn,DIRECT',
    'GEOIP,cn,DIRECT,no-resolve',
    'MATCH,🚀 节点选择',
  );

  // 5. 组装最终配置（不覆写 tun / mixed-port 等客户端托管项）
  const nextConfig = {
    ...config,
    proxies,
    'proxy-groups': [mainSelectGroup, ...countryGroups],
    'rule-providers': ruleProviders,
    rules,
  };

  if (OPTIONS.enableDns) {
    nextConfig.dns = {
      enable: true,
      ipv6: false,
      'enhanced-mode': 'fake-ip',
      'fake-ip-range': '198.18.0.1/16',
      'fake-ip-filter-mode': 'blacklist',
      'fake-ip-filter': [
        '*.lan',
        '*.local',
        'geosite:private',
        'geosite:cn',
        ...extraFakeIpFilters,
        'localhost.ptlogin2.qq.com',
        'localhost.sec.qq.com',
        '+.msftconnecttest.com',
        '+.msftncsi.com',
        'time.*.com',
        'ntp.*.com',
      ],
      'respect-rules': true,
      'prefer-h3': false,
      'default-nameserver': ['223.5.5.5', '119.29.29.29'],
      'proxy-server-nameserver': domesticDns,
      'direct-nameserver': domesticDns,
      nameserver: [
        'https://1.1.1.1/dns-query',
        'https://8.8.8.8/dns-query',
      ],
      'nameserver-policy': {
        'geosite:private,cn': domesticDns,
        ...extraDnsPolicies,
      },
    };
  }

  return nextConfig;
}
