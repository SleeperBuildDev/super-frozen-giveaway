import type { SquadMember, SquadTier } from '../types/giveaway.ts';
import { deterministicOrbitSeed } from '../lib/fairness.ts';

export const SQUAD_BRAND_NAME = 'Super FROZEN TEAM';
export const SQUAD_STYLIZED_NAME = '𝙎𝙪𝙥𝙚𝙧 𝙁𝙍𝙊𝙕𝙀𝙉 ᵀᴱᴬᴹ';
export const SQUAD_MOTTO_MY = 'Frozen ဟူသည် ညှာတာမှုမရှိ ရှုပ်ရင်ရှင်းတယ် · မဟုတ်ရင် အေးခဲသွားမယ်';

interface RawMemberDef {
  slug: string;
  peerId: string;
  displayName: string;
  shortLabel: string;
  username: string | null;
  role: string | null;
  tier: SquadTier;
}

const RAW_ROSTER: RawMemberDef[] = [
  {
    slug: 'fdr_k',
    peerId: '8974987745',
    displayName: '𝙆̷',
    shortLabel: 'Fdr K',
    username: '@Introvert_ly_khant',
    role: 'Fdr K',
    tier: 'owner',
  },
  {
    slug: 'hobo',
    peerId: '7023924038',
    displayName: '𝙌𝙪𝙖𝙡𝙞𝙩𝙮 𝐇𝐎𝐁𝐎°',
    shortLabel: 'Quality HOBO',
    username: '@YOU_ARE_CALL_ME_HOBO',
    role: 'Founder',
    tier: 'founder',
  },
  {
    slug: 'zargyi',
    peerId: '5996883262',
    displayName: 'Zargyi',
    shortLabel: 'Zargyi',
    username: '@zargyi_Y',
    role: 'Founder',
    tier: 'founder',
  },
  {
    slug: 'inferno',
    peerId: '8291276389',
    displayName: 'Infern:o',
    shortLabel: 'Infern:o',
    username: '@Snoopy_Guitar',
    role: 'Founder 2',
    tier: 'founder',
  },
  {
    slug: 'lord',
    peerId: '8711510971',
    displayName: 'международный лорд',
    shortLabel: 'Founder Lord',
    username: '@look_here_now',
    role: 'Founder Lord',
    tier: 'founder',
  },
  {
    slug: 'shinkhant',
    peerId: '8712240713',
    displayName: 'ရှင်းခန့်',
    shortLabel: 'ရှင်းခန့်',
    username: '@SXINN_Fva_Banbi98',
    role: 'Ldr',
    tier: 'admin',
  },
  {
    slug: 'moki',
    peerId: '8616178546',
    displayName: 'Mᴏᴋɪ',
    shortLabel: 'Moki',
    username: '@Moki_2003',
    role: 'မာမူမိန်းမ',
    tier: 'admin',
  },
  {
    slug: 'myabandora',
    peerId: '8765808712',
    displayName: 'Myabandora',
    shortLabel: 'Myabandora',
    username: '@Myabandora22',
    role: 'All မိခင်',
    tier: 'admin',
  },
  {
    slug: 'kii',
    peerId: '5777993421',
    displayName: '𝐊𝐢𝐢',
    shortLabel: 'Kii',
    username: '@Kiruko_T',
    role: 'FDr Z Girl',
    tier: 'admin',
  },
  {
    slug: 'may_mudra',
    peerId: '9043971745',
    displayName: '𝙼𝙰𝚈 𝙼𝚄𝙳𝚁𝙰',
    shortLabel: 'May Mudra',
    username: '@Innocent_Ly_mudra',
    role: 'K girl',
    tier: 'admin',
  },
  {
    slug: 'cat',
    peerId: '8810321789',
    displayName: 'Cat_',
    shortLabel: 'Cat_',
    username: null,
    role: 'Cat_',
    tier: 'admin',
  },
  {
    slug: 'jue',
    peerId: '6984230569',
    displayName: 'Jue ကလုန်း',
    shortLabel: 'Jue ကလုန်း',
    username: '@moblue290',
    role: 'admin',
    tier: 'admin',
  },
  {
    slug: 'misai',
    peerId: '8972093111',
    displayName: '𝗠𝗜𝗦𝗔𝗜',
    shortLabel: 'MISAI',
    username: '@Misai2007',
    role: 'MS',
    tier: 'admin',
  },
  {
    slug: 'alibaba',
    peerId: '8934016211',
    displayName: 'Алибаба Мамут',
    shortLabel: 'Алибаба',
    username: '@F_Mar_Mu',
    role: 'အဘိုင်',
    tier: 'admin',
  },
  {
    slug: 'premium',
    peerId: '7078555128',
    displayName: 'Premium',
    shortLabel: 'Premium',
    username: '@MikeyWay2000',
    role: 'အငယ်ကောင်',
    tier: 'admin',
  },
  {
    slug: 'saung_lay',
    peerId: '8768879515',
    displayName: '𝐒𝐀𝐔𝐍𝐆 𝐋𝐀𝐘',
    shortLabel: 'Saung Lay',
    username: null,
    role: null,
    tier: 'member',
  },
  {
    slug: 'jake',
    peerId: '8770075322',
    displayName: 'jake',
    shortLabel: 'jake',
    username: '@cll_me_Sai27',
    role: null,
    tier: 'member',
  },
  {
    slug: 'lokai',
    peerId: '7120339271',
    displayName: 'ЛОКАЙ',
    shortLabel: 'LOKAI',
    username: '@boss_lokai',
    role: null,
    tier: 'member',
  },
  {
    slug: 'dearr',
    peerId: '8354272779',
    displayName: 'Dearr',
    shortLabel: 'Dearr',
    username: null,
    role: null,
    tier: 'member',
  },
  {
    slug: 'sai',
    peerId: '9199136434',
    displayName: 'Sai ကလုန်း',
    shortLabel: 'Sai ကလုန်း',
    username: '@Sai_akt0',
    role: null,
    tier: 'member',
  },
  {
    slug: 'bane_sanji',
    peerId: '8625195772',
    displayName: '𝘽𝙖𝙣𝙚 𝙎𝙢𝙤𝙠𝙚 𝙎𝙖𝙣𝙅𝙞',
    shortLabel: 'Bane SanJi',
    username: null,
    role: null,
    tier: 'member',
  },
  {
    slug: 'asui',
    peerId: '8979015975',
    displayName: 'Asui',
    shortLabel: 'Asui',
    username: null,
    role: null,
    tier: 'member',
  },
  {
    slug: 'kenzou',
    peerId: '8255965035',
    displayName: '𝙆𝙚𝙣𝙯𝙤𝙪',
    shortLabel: 'Kenzou',
    username: '@Official_Ken_zou',
    role: null,
    tier: 'member',
  },
  {
    slug: 'mya_phoo_may',
    peerId: '9024393752',
    displayName: 'Mya Phoo May',
    shortLabel: 'Mya Phoo May',
    username: '@Myaphoomay',
    role: null,
    tier: 'member',
  },
  {
    slug: 'karzeetee',
    peerId: '8886402388',
    displayName: 'Karzeetee',
    shortLabel: 'Karzeetee',
    username: '@Karzeetee18',
    role: null,
    tier: 'member',
  },
];

/**
 * All 25 pre-loaded Super FROZEN TEAM operatives (host excluded).
 */
export const SQUAD_ROSTER: SquadMember[] = RAW_ROSTER.map((m) => {
  const handleClean = m.username ? m.username.replace(/^@/, '') : null;
  return {
    id: m.slug,
    peerId: m.peerId,
    slug: m.slug,
    displayName: m.displayName,
    shortLabel: m.shortLabel,
    username: m.username,
    telegramUrl: handleClean ? `https://t.me/${handleClean}` : null,
    role: m.role,
    tier: m.tier,
    avatarPath: `avatars/${m.slug}.webp`,
    orbitSeed: deterministicOrbitSeed(`${m.peerId}:${m.slug}`),
  };
});

export function getMemberById(id: string): SquadMember | undefined {
  return SQUAD_ROSTER.find((m) => m.id === id);
}
