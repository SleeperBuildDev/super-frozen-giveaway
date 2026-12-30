import type { Language } from '../types/giveaway';

export interface Translations {
  brand: {
    name: string;
    prizeShort: string;
    prizeFull: string;
    simulationTag: string;
    officialTag: string;
  };
  header: {
    squadLabel: string;
    soundOn: string;
    soundOff: string;
    soundHint: string;
    squadInfoLabel: string;
    switchLangAria: string;
  };
  countdown: {
    liveDrawPrefix: string;
    targetLabel: string;
    lockedStrip: string;
    ignitionLabel: string;
    hyperdriveLabel: string;
    finalSecondsLabel: string;
    hours: string;
    minutes: string;
    seconds: string;
    previewModeBadge: string;
    exitPreview: string;
  };
  dock: {
    squadLockedBadge: string;
    searchPlaceholder: string;
    noMatches: string;
    clearSearch: string;
    footerHint: string;
    drawCompleteTitle: string;
    viewWinnerCard: string;
    tierOwner: string;
    tierFounder: string;
    tierAdmin: string;
    tierMember: string;
  };
  memberCard: {
    operativeTag: string;
    privateAccount: string;
    openTelegram: string;
    locateIn3d: string;
    close: string;
  };
  winner: {
    alignEyebrow: string;
    alignSub: string;
    roundPrefix: string;
    finalClashBadge: string;
    survivorsLeftPrefix: string;
    topWinSuffix: string;
    eliminated: string;
    advances: string;
    lastStandingFlash: string;
    top4CrownedBadge: string;
    officialWinner: string;
    privateShort: string;
    prizeHeading: string;
    prizePremiumTitle: string;
    prizePremiumSub: string;
    prizeNftTitle: string;
    prizeNftSub: string;
    selectedTag: string;
    copyWinners: string;
    winnersCopied: string;
    replayBattle: string;
    explore3d: string;
    squadPoolLabel: string;
    simulationNotice: string;
    returnToLive: string;
  };
  squadInfo: {
    title: string;
    subtitle: string;
    mottoLabel: string;
    factsHeading: string;
    factRosterTitle: string;
    factRosterDesc: string;
    factPrizeTitle: string;
    factPrizeDesc: string;
    factClockTitle: string;
    factClockDesc: string;
    howHeading: string;
    howDesc: string;
    close: string;
  };
  admin: {
    title: string;
    subtitle: string;
    pinTitle: string;
    pinDesc: string;
    pinPlaceholder: string;
    unlockBtn: string;
    invalidPin: string;
    lockBtn: string;
    simHeading: string;
    simDesc: string;
    simRunRandom: string;
    simRunOfficial: string;
    simResetLive: string;
    simActiveNotice: string;
    rosterHeading: string;
    rosterSearchPlaceholder: string;
    locateBtn: string;
    close: string;
  };
}

const MY_DIGITS = ['၀', '၁', '၂', '၃', '၄', '၅', '၆', '၇', '၈', '၉'];

export function toLocaleDigits(value: number | string, lang: Language): string {
  const str = String(value);
  if (lang !== 'my') return str;
  return str.replace(/\d/g, (d) => MY_DIGITS[Number(d)] ?? d);
}

/**
 * Replaces `{total}`, `{clashes}`, and `{winners}` placeholders dynamically
 * from the active SQUAD_ROSTER length so zero hardcoded roster counts ever drift.
 */
export function formatSquadCopy(
  template: string,
  lang: Language,
  total: number,
  winners = 4,
): string {
  const safeTotal = Math.max(0, total);
  const safeWinners = Math.min(winners, safeTotal);
  const clashes = Math.max(0, safeTotal - safeWinners);
  return template
    .replace(/\{total\}/g, toLocaleDigits(safeTotal, lang))
    .replace(/\{clashes\}/g, toLocaleDigits(clashes, lang))
    .replace(/\{winners\}/g, toLocaleDigits(safeWinners, lang));
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    brand: {
      name: 'Super FROZEN TEAM',
      prizeShort: '4 WINNERS · 3M OR NFT',
      prizeFull: '4 WINNERS · 3M PREMIUM OR NFT EACH',
      simulationTag: 'SIMULATION',
      officialTag: 'MIDNIGHT LIVE',
    },
    header: {
      squadLabel: 'Squad',
      soundOn: 'Audio On',
      soundOff: 'Audio Muted',
      soundHint: 'Tap for audio FX',
      squadInfoLabel: 'Squad Info',
      switchLangAria: 'Switch language to Burmese',
    },
    countdown: {
      liveDrawPrefix: 'MIDNIGHT GIFT',
      targetLabel: 'DEC 31 · 12:00 AM MMT',
      lockedStrip: '{total} OPERATIVES LOCKED · {winners} WINNERS · 3M PREMIUM OR NFT EACH',
      ignitionLabel: 'CRYO IGNITION · FINAL 10 MIN',
      hyperdriveLabel: 'BREACH ALERT · FINAL 60 SECONDS',
      finalSecondsLabel: 'BREACH IMMINENT',
      hours: 'HRS',
      minutes: 'MIN',
      seconds: 'SEC',
      previewModeBadge: 'LOCAL SIMULATION PREVIEW',
      exitPreview: 'Exit Preview',
    },
    dock: {
      squadLockedBadge: 'SQUAD LOCKED',
      searchPlaceholder: 'Search teammate...',
      noMatches: 'No teammate matches your search',
      clearSearch: 'Clear',
      footerHint: 'Tap any photo to locate in 3D · 4 Winners: 3M Premium or NFT each',
      drawCompleteTitle: 'Top 4 Survivors Crowned',
      viewWinnerCard: 'Top 4 Card',
      tierOwner: 'OWNER',
      tierFounder: 'FOUNDER',
      tierAdmin: 'ADMIN',
      tierMember: 'SQUAD',
    },
    memberCard: {
      operativeTag: 'LOCKED IN ARENA',
      privateAccount: 'Private Telegram Account',
      openTelegram: 'Open in Telegram',
      locateIn3d: 'Focus 3D',
      close: 'Close',
    },
    winner: {
      alignEyebrow: 'CRYO ARENA LINEUP FORMING',
      alignSub: 'Aligning {total} operatives — {clashes} clashes until Top {winners} survive...',
      roundPrefix: 'CLASH',
      finalClashBadge: 'FINAL CUT · 5 → 4 WINNERS',
      survivorsLeftPrefix: 'LEFT',
      topWinSuffix: 'TOP 4 WIN',
      eliminated: 'SHATTERED',
      advances: 'SURVIVES!',
      lastStandingFlash: 'TOP 4 LOCKED!',
      top4CrownedBadge: '4 SURVIVORS CROWNED · TOP 4 WINNERS',
      officialWinner: 'OFFICIAL MIDNIGHT TOP 4',
      privateShort: 'Private Account',
      prizeHeading: 'EACH WINNER CHOOSES — 3M PREMIUM OR NFT',
      prizePremiumTitle: '3 Months Telegram Premium',
      prizePremiumSub: '3-Month Subscription',
      prizeNftTitle: 'Telegram Collectible NFT',
      prizeNftSub: 'Rare On-Chain Gift',
      selectedTag: 'CHOICE',
      copyWinners: 'Copy All 4 Winners',
      winnersCopied: 'All 4 Winners Copied!',
      replayBattle: 'Replay 1v1 Battle',
      explore3d: 'Explore 3D Arena',
      squadPoolLabel: 'Squad Pool',
      simulationNotice: 'Random 4-winner simulation — official Dec 31 midnight event untouched.',
      returnToLive: 'Back to Live Countdown',
    },
    squadInfo: {
      title: 'Super FROZEN · Squad Info',
      subtitle: 'Midnight Gift Arena · {total} Teammates · Top {winners} Winners',
      mottoLabel: 'OFFICIAL SQUAD MOTTO',
      factsHeading: 'Squad & Prize Details',
      factRosterTitle: '{total} Locked Teammates · Top {winners} Winners',
      factRosterDesc:
        'All {total} Super FROZEN TEAM squad members are pre-loaded with their real Telegram profile photos for tonight’s 1v1 Cryo-Clash.',
      factPrizeTitle: 'Each Winner Chooses: 3M Premium OR NFT',
      factPrizeDesc:
        'Each of the {winners} surviving teammates chooses either 3 Months Telegram Premium or a Telegram Collectible NFT.',
      factClockTitle: 'Live Midnight Arena · Dec 31, 12:00 AM MMT',
      factClockDesc:
        'Synced to Myanmar Standard Time (UTC+6:30) so all {clashes} 1v1 Cryo-Clashes play live together across the squad.',
      howHeading: 'How Midnight Works',
      howDesc:
        'At 12:00 AM MMT, all {total} profile-photo balls sweep into the Cryo Arena for {clashes} live 1v1 clashes until the final {winners} teammates stand crowned.',
      close: 'Close',
    },
    admin: {
      title: 'Cryo Command Deck',
      subtitle: 'Super FROZEN TEAM Top 4 Organizer Preview',
      pinTitle: 'Organizer PIN Required',
      pinDesc: 'Enter the organizer PIN to rehearse the {total} → {winners} Cryo-Clash locally.',
      pinPlaceholder: 'Enter PIN',
      unlockBtn: 'Unlock Deck',
      invalidPin: 'Invalid PIN. Try again.',
      lockBtn: 'Lock',
      simHeading: 'Top 4 Cryo-Clash Rehearsal (Local)',
      simDesc:
        'Preview 15s → 10..1 → {clashes} Real-Avatar 1v1 Clashes ({total} → {winners}) → {winners}-Winner Coronation without affecting midnight.',
      simRunRandom: 'Simulate Final 15s (4 Random Winners)',
      simRunOfficial: 'Preview Official Midnight Draw (Top 4)',
      simResetLive: 'Return to Live Dec 31 Countdown',
      simActiveNotice: 'Simulation preview is active on this device only.',
      rosterHeading: 'Locked Squad Roster',
      rosterSearchPlaceholder: 'Filter operatives...',
      locateBtn: 'Focus',
      close: 'Close',
    },
  },
  my: {
    brand: {
      name: 'Super FROZEN TEAM',
      prizeShort: '၄ ဦး · 3M သို့မဟုတ် NFT',
      prizeFull: 'အနိုင်ရသူ ၄ ဦး · 3M PREMIUM သို့မဟုတ် NFT',
      simulationTag: 'အစမ်းကြည့်',
      officialTag: 'ညသန်းခေါင် တိုက်ရိုက်',
    },
    header: {
      squadLabel: 'အဖွဲ့ဝင်',
      soundOn: 'အသံဖွင့်ထားသည်',
      soundOff: 'အသံပိတ်ထားသည်',
      soundHint: 'အသံဖွင့်ရန် နှိပ်ပါ',
      squadInfoLabel: 'အဖွဲ့အချက်အလက်',
      switchLangAria: 'Switch language to English',
    },
    countdown: {
      liveDrawPrefix: 'ညသန်းခေါင် လက်ဆောင်ပွဲ',
      targetLabel: 'ဒီဇင်ဘာ ၃၁ · ည ၁၂:၀၀ MMT',
      lockedStrip: 'အဖွဲ့ဝင် {total} ဦး · အနိုင်ရသူ {winners} ဦး · 3M PREMIUM သို့မဟုတ် NFT',
      ignitionLabel: 'နောက်ဆုံး ၁၀ မိနစ် အရှိန်မြှင့်နေသည်',
      hyperdriveLabel: 'နောက်ဆုံး ၆၀ စက္ကန့် အထူးစတင်နေသည်',
      finalSecondsLabel: 'ပွဲစတင်တော့မည်',
      hours: 'နာရီ',
      minutes: 'မိနစ်',
      seconds: 'စက္ကန့်',
      previewModeBadge: 'အစမ်းပြသမှု',
      exitPreview: 'ပြန်ထွက်ရန်',
    },
    dock: {
      squadLockedBadge: 'အဖွဲ့ဝင်စုံလင်ပြီး',
      searchPlaceholder: 'အဖွဲ့ဝင်ရှာရန်...',
      noMatches: 'ရှာဖွေမှုနှင့် ကိုက်ညီသော အဖွဲ့ဝင်မရှိပါ',
      clearSearch: 'ရှင်းရန်',
      footerHint: '3D တွင်ရှာရန် ပုံကိုနှိပ်ပါ · အနိုင်ရသူ ၄ ဦး (3M Premium သို့မဟုတ် NFT)',
      drawCompleteTitle: 'ကံထူးရှင် ၄ ဦး ထွက်ပေါ်ပြီး',
      viewWinnerCard: 'ကံထူးရှင် ၄ ဦးကတ်',
      tierOwner: 'OWNER',
      tierFounder: 'FOUNDER',
      tierAdmin: 'ADMIN',
      tierMember: 'အဖွဲ့ဝင်',
    },
    memberCard: {
      operativeTag: 'မဲစာရင်းထဲ ပါဝင်ပြီး',
      privateAccount: 'သီးသန့် Telegram အကောင့်',
      openTelegram: 'Telegram တွင်ဖွင့်ရန်',
      locateIn3d: '3D တွင်ကြည့်ရန်',
      close: 'ပိတ်ရန်',
    },
    winner: {
      alignEyebrow: 'တိုက်ပွဲဝင် {total} ဦး စီတန်းနေပါသည်',
      alignSub: 'အဖွဲ့ဝင် {total} ဦး စီတန်းနေသည် — ထိပ်ဆုံး {winners} ဦးကျန်သည်အထိ ယှဉ်ပြိုင်မည်...',
      roundPrefix: 'ပွဲစဉ်',
      finalClashBadge: 'နောက်ဆုံးပွဲစဉ် · ၅ → ၄ ဦး',
      survivorsLeftPrefix: 'ဦးကျန်',
      topWinSuffix: 'ထိပ်ဆုံး ၄ ဦးနိုင်',
      eliminated: 'ကြေမွထွက်ခွာ',
      advances: 'အနိုင်ရ!',
      lastStandingFlash: 'ထိပ်ဆုံး ၄ ဦး အတည်ပြုပြီး!',
      top4CrownedBadge: 'နောက်ဆုံးကျန်ရှိသူ ၄ ဦး · ကံထူးရှင်များ',
      officialWinner: 'တရားဝင် ညသန်းခေါင် ကံထူးရှင် ၄ ဦး',
      privateShort: 'သီးသန့်အကောင့်',
      prizeHeading: 'ကံထူးရှင်တစ်ဦးချင်း စိတ်ကြိုက်ရွေးချယ်နိုင်သည်',
      prizePremiumTitle: '၃ လစာ Telegram Premium',
      prizePremiumSub: '၃ လအပြည့် Subscription',
      prizeNftTitle: 'Telegram Collectible NFT',
      prizeNftSub: 'ရှားပါး On-Chain လက်ဆောင်',
      selectedTag: 'ရွေးချယ်မှု',
      copyWinners: 'ကံထူးရှင် ၄ ဦးလုံး ကူးယူရန်',
      winnersCopied: '၄ ဦးလုံး ကူးယူပြီး!',
      replayBattle: '1v1 တိုက်ပွဲ ပြန်ကြည့်ရန်',
      explore3d: '3D မြင်ကွင်းကြည့်ရန်',
      squadPoolLabel: 'အဖွဲ့ဝင်',
      simulationNotice: 'အစမ်းကြည့်ရှုမှုသာ — ဒီဇင်ဘာ ၃၁ တကယ့်ညသန်းခေါင်ပွဲကို မထိခိုက်ပါ။',
      returnToLive: 'တိုက်ရိုက်အချိန်သို့ ပြန်သွားရန်',
    },
    squadInfo: {
      title: 'Super FROZEN · အဖွဲ့အချက်အလက်',
      subtitle: 'ညသန်းခေါင် လက်ဆောင်ပွဲ · အဖွဲ့ဝင် {total} ဦး · ကံထူးရှင် {winners} ဦး',
      mottoLabel: 'တရားဝင် အဖွဲ့ဆောင်ပုဒ်',
      factsHeading: 'ပွဲစဉ်နှင့် ဆုလက်ဆောင် အချက်အလက်',
      factRosterTitle: 'အဖွဲ့ဝင် {total} ဦး · ကံထူးရှင် {winners} ဦး',
      factRosterDesc:
        'Super FROZEN TEAM အဖွဲ့ဝင် {total} ဦးလုံးကို ပရိုဖိုင်ပုံအစစ်များဖြင့် ညသန်းခေါင် 1v1 ရေခဲတိုက်ပွဲအတွက် ကြိုတင်ထည့်သွင်းထားပါသည်။',
      factPrizeTitle: 'တစ်ဦးချင်း စိတ်ကြိုက် · 3M Premium သို့မဟုတ် NFT',
      factPrizeDesc:
        'နောက်ဆုံးကျန်ရှိသော ကံထူးရှင် {winners} ဦးလုံးသည် ၃ လစာ Telegram Premium သို့မဟုတ် Telegram Collectible NFT ကို စိတ်ကြိုက်ရွေးချယ်နိုင်ပါသည်။',
      factClockTitle: 'ညသန်းခေါင် တိုက်ရိုက်ပွဲ · ဒီဇင်ဘာ ၃၁၊ ည ၁၂:၀၀ MMT',
      factClockDesc:
        'မြန်မာစံတော်ချိန် (UTC+6:30) နှင့် ချိတ်ဆက်ထား၍ ပွဲစဉ် {clashes} ပွဲလုံးကို အဖွဲ့ဝင်အားလုံး အတူတကွ ကြည့်ရှုနိုင်ပါမည်။',
      howHeading: 'ညသန်းခေါင်ပွဲစဉ် ပုံစံ',
      howDesc:
        'ည ၁၂:၀၀ MMT တွင် ပရိုဖိုင်ဘောလုံး {total} လုံး စီတန်းပြီး ထိပ်ဆုံး {winners} ဦး ကျန်ရှိသည်အထိ 1v1 ပွဲစဉ် {clashes} ပွဲ ယှဉ်ပြိုင်ကြပါမည်။',
      close: 'ပိတ်ရန်',
    },
    admin: {
      title: 'Cryo ထိန်းချုပ်ခန်း',
      subtitle: 'Super FROZEN TEAM Top 4 အစမ်းကြည့်ရှုခန်း',
      pinTitle: 'စီစဉ်သူ PIN ထည့်သွင်းပါ',
      pinDesc: '{total} → {winners} ဦး Cryo-Clash အစမ်းတိုက်ပွဲကို ကြည့်ရှုရန် PIN ထည့်ပါ။',
      pinPlaceholder: 'PIN ထည့်သွင်းပါ',
      unlockBtn: 'ဖွင့်မည်',
      invalidPin: 'PIN မှားယွင်းနေပါသည်။ ထပ်မံကြိုးစားပါ။',
      lockBtn: 'ပိတ်မည်',
      simHeading: 'Top 4 Cryo-Clash အစမ်းကြည့်ရန်',
      simDesc:
        'တကယ့်ညသန်းခေါင်ပွဲကို မထိခိုက်ဘဲ ၁၅ စက္ကန့် → ၁၀..၁ → ပွဲစဉ် {clashes} ပွဲ ({total} → {winners} ဦး) → ကံထူးရှင် {winners} ဦးကြေညာမှုကို အစမ်းကြည့်နိုင်သည်။',
      simRunRandom: '၁၅ စက္ကန့် အစမ်း (ကျပန်း ကံထူးရှင် ၄ ဦး)',
      simRunOfficial: 'တရားဝင် ညသန်းခေါင်ပွဲ အစမ်း (၄ ဦး)',
      simResetLive: 'ဒီဇင်ဘာ ၃၁ တိုက်ရိုက်အချိန်သို့ ပြန်သွားမည်',
      simActiveNotice: 'လက်ရှိတွင် သင့်ဖုန်းပေါ်၌သာ အစမ်းပြသနေပါသည်။',
      rosterHeading: 'စာရင်းဝင် အဖွဲ့ဝင်များ',
      rosterSearchPlaceholder: 'အဖွဲ့ဝင်ရှာရန်...',
      locateBtn: 'ရှာရန်',
      close: 'ပိတ်ရန်',
    },
  },
};
