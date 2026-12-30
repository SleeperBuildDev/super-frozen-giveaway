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
    fairnessLabel: string;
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
    survivorsLeft: string;
    eliminated: string;
    advances: string;
    lastStandingFlash: string;
    lastSurvivorBadge: string;
    survivedTemplate: string;
    survivedSingle: string;
    soleSurvivor: string;
    officialWinner: string;
    privateMemberNote: string;
    prizeHeading: string;
    prizePremiumTitle: string;
    prizePremiumSub: string;
    prizeNftTitle: string;
    prizeNftSub: string;
    selectedTag: string;
    openTelegram: string;
    copyProof: string;
    proofCopied: string;
    replayBattle: string;
    explore3d: string;
    totalOperatives: string;
    drawTime: string;
    drawHash: string;
    simulationNotice: string;
    returnToLive: string;
  };
  fairness: {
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
    formulaHeading: string;
    formulaDesc: string;
    liveProofHeading: string;
    pendingDraw: string;
    copyHash: string;
    copied: string;
    operativesCount: string;
    winnerIndex: string;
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

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    brand: {
      name: 'Super FROZEN TEAM',
      prizeShort: '12M PREMIUM OR NFT',
      prizeFull: "WINNER'S CHOICE · 12M PREMIUM OR NFT",
      simulationTag: 'SIMULATION',
      officialTag: 'MIDNIGHT LIVE',
    },
    header: {
      squadLabel: 'Squad',
      soundOn: 'Audio On',
      soundOff: 'Audio Muted',
      soundHint: 'Tap for audio FX',
      fairnessLabel: 'Squad & Fair Draw',
      switchLangAria: 'Switch language to Burmese',
    },
    countdown: {
      liveDrawPrefix: 'CRYO DRAW',
      targetLabel: 'DEC 31 · 12:00 AM MMT',
      lockedStrip: "25 OPERATIVES LOCKED · WINNER'S CHOICE: 12M PREMIUM OR NFT",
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
      footerHint: 'Tap any photo to locate in 3D · Prize: 12M Telegram Premium or NFT',
      drawCompleteTitle: 'Last Survivor Crowned',
      viewWinnerCard: 'Winner Card',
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
      alignSub: 'Aligning all 25 operatives for 1v1 cryo elimination...',
      roundPrefix: 'CLASH',
      finalClashBadge: 'FINAL 1V1 CRYO CLASH',
      survivorsLeft: 'SURVIVORS LEFT',
      eliminated: 'SHATTERED',
      advances: 'SURVIVES!',
      lastStandingFlash: 'LAST SURVIVOR!',
      lastSurvivorBadge: 'LAST SURVIVOR',
      survivedTemplate: 'SURVIVED {n} CLASHES',
      survivedSingle: 'SURVIVED 1 CLASH',
      soleSurvivor: 'SOLE OPERATIVE CROWNED',
      officialWinner: 'OFFICIAL MIDNIGHT WINNER',
      privateMemberNote: 'Private Account — Verified in Super FROZEN TEAM',
      prizeHeading: "WINNER'S CHOICE — TAP TO SELECT PRIZE",
      prizePremiumTitle: '12 Months Telegram Premium',
      prizePremiumSub: 'Full 1-Year Subscription',
      prizeNftTitle: 'Telegram Collectible NFT',
      prizeNftSub: 'Rare On-Chain Gift',
      selectedTag: 'SELECTED',
      openTelegram: 'Open',
      copyProof: 'Copy Proof',
      proofCopied: 'Copied!',
      replayBattle: 'Replay 1v1 Battle',
      explore3d: 'Explore 3D Arena',
      totalOperatives: 'Squad Pool',
      drawTime: 'Draw Time (MMT)',
      drawHash: 'Verifiable SHA-256 Hash',
      simulationNotice: 'Random local simulation — official Dec 31 midnight draw untouched.',
      returnToLive: 'Back to Live Countdown',
    },
    fairness: {
      title: 'Super FROZEN · Fair Draw',
      subtitle: 'Deterministic SHA-256 1v1 Cryo-Clash identical on every squad phone.',
      mottoLabel: 'OFFICIAL SQUAD MOTTO',
      factsHeading: 'Verified Rules & Roster',
      factRosterTitle: '25 Locked Operatives (Host Excluded)',
      factRosterDesc:
        'All 25 real Super FROZEN TEAM members are pre-loaded with their Telegram Peer IDs and profile photos — zero duplicate entries or outsiders.',
      factPrizeTitle: "Winner's Choice: 12M Premium OR NFT",
      factPrizeDesc:
        'The Last Survivor chooses between a 12-Month Telegram Premium subscription or a Telegram Collectible NFT.',
      factClockTitle: 'Server-Synced Dec 31 · 00:00:00 MMT',
      factClockDesc:
        'Countdown syncs directly to authoritative UTC server headers (converted to MMT UTC+6:30) so every phone clashes simultaneously.',
      formulaHeading: 'Deterministic SHA-256 Protocol',
      formulaDesc:
        'Members are sorted by numeric Telegram Peer ID ASC, combined with the exact ISO draw timestamp, hashed via SHA-256, and used to pick the uniform 1/25 winner and sticky-side 1v1 battle bracket.',
      liveProofHeading: 'Draw Verification Hash',
      pendingDraw:
        'The official SHA-256 Draw Hash publishes automatically at Dec 31 · 00:00:00 MMT once the Cryo-Clash Gauntlet finishes.',
      copyHash: 'Copy Hash',
      copied: 'Copied',
      operativesCount: 'Operatives',
      winnerIndex: 'Index',
      close: 'Close',
    },
    admin: {
      title: 'Cryo Command Deck',
      subtitle: 'Super FROZEN TEAM Organizer Preview',
      pinTitle: 'Organizer PIN Required',
      pinDesc: 'Enter the organizer PIN to test the 15s Cryo-Clash rehearsal locally.',
      pinPlaceholder: 'Enter PIN',
      unlockBtn: 'Unlock Deck',
      invalidPin: 'Invalid PIN. Try again.',
      lockBtn: 'Lock',
      simHeading: '1v1 Cryo-Clash Rehearsal (Local)',
      simDesc:
        'Preview 15s → 10..1 → Real-Avatar 1v1 Cryo Clash → Winner Coronation locally without affecting midnight.',
      simRunRandom: 'Simulate Final 15s (Random Test Winner)',
      simRunOfficial: 'Preview Official Midnight Draw (15s)',
      simResetLive: 'Return to Live Dec 31 Countdown',
      simActiveNotice: 'Simulation preview is active on this device only.',
      rosterHeading: 'Locked 25-Member Roster',
      rosterSearchPlaceholder: 'Filter operatives...',
      locateBtn: 'Focus',
      close: 'Close',
    },
  },
  my: {
    brand: {
      name: 'Super FROZEN TEAM',
      prizeShort: '12M PREMIUM သို့မဟုတ် NFT',
      prizeFull: 'ကံထူးရှင်စိတ်ကြိုက် · 12M PREMIUM သို့မဟုတ် NFT',
      simulationTag: 'အစမ်းကြည့်',
      officialTag: 'ညသန်းခေါင် တိုက်ရိုက်',
    },
    header: {
      squadLabel: 'အဖွဲ့ဝင်',
      soundOn: 'အသံဖွင့်ထားသည်',
      soundOff: 'အသံပိတ်ထားသည်',
      soundHint: 'အသံဖွင့်ရန် နှိပ်ပါ',
      fairnessLabel: 'အဖွဲ့နှင့် တရားမျှတမှု',
      switchLangAria: 'Switch language to English',
    },
    countdown: {
      liveDrawPrefix: 'တိုက်ရိုက်မဲဖောက်ချိန်',
      targetLabel: 'ဒီဇင်ဘာ ၃၁ · ည ၁၂:၀၀ MMT',
      lockedStrip: 'အဖွဲ့ဝင် ၂၅ ဦး စာရင်းသွင်းပြီး · 12M PREMIUM သို့မဟုတ် NFT',
      ignitionLabel: 'နောက်ဆုံး ၁၀ မိနစ် အရှိန်မြှင့်နေသည်',
      hyperdriveLabel: 'နောက်ဆုံး ၆၀ စက္ကန့် အထူးစတင်နေသည်',
      finalSecondsLabel: 'မဲဖောက်တော့မည်',
      hours: 'နာရီ',
      minutes: 'မိနစ်',
      seconds: 'စက္ကန့်',
      previewModeBadge: 'အစမ်းမဲဖောက်ပြသမှု',
      exitPreview: 'ပြန်ထွက်ရန်',
    },
    dock: {
      squadLockedBadge: 'အဖွဲ့ဝင်စုံလင်ပြီး',
      searchPlaceholder: 'အဖွဲ့ဝင်ရှာရန်...',
      noMatches: 'ရှာဖွေမှုနှင့် ကိုက်ညီသော အဖွဲ့ဝင်မရှိပါ',
      clearSearch: 'ရှင်းရန်',
      footerHint: '3D တွင်ရှာရန် ပုံကိုနှိပ်ပါ · ဆု: 12M Telegram Premium သို့မဟုတ် NFT',
      drawCompleteTitle: 'နောက်ဆုံးကျန်ရှိသူ ကံထူးရှင် ထွက်ပေါ်ပြီး',
      viewWinnerCard: 'ကံထူးရှင်ကတ်ကြည့်ရန်',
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
      alignEyebrow: 'တိုက်ပွဲဝင် ၂၅ ဦး စီတန်းနေပါသည်',
      alignSub: '၁ ဦးချင်း ရေခဲတိုက်ပွဲအတွက် အဖွဲ့ဝင်အားလုံး ပြင်ဆင်နေသည်...',
      roundPrefix: 'ပွဲစဉ်',
      finalClashBadge: 'နောက်ဆုံး ဗိုလ်လုပွဲ 1v1',
      survivorsLeft: 'ဦး ကျန်ရှိသည်',
      eliminated: 'ကြေမွထွက်ခွာ',
      advances: 'အနိုင်ရ!',
      lastStandingFlash: 'နောက်ဆုံးကျန်ရှိသူ!',
      lastSurvivorBadge: 'နောက်ဆုံးကျန်ရှိသူ',
      survivedTemplate: 'ပွဲစဉ် {n} ပွဲ အနိုင်ရ',
      survivedSingle: 'ပွဲစဉ် ၁ ပွဲ အနိုင်ရ',
      soleSurvivor: 'တစ်ဦးတည်းသော ကံထူးရှင်',
      officialWinner: 'တရားဝင် ညသန်းခေါင် ကံထူးရှင်',
      privateMemberNote: 'သီးသန့်အကောင့် — Super FROZEN TEAM အဖွဲ့ဝင်အစစ်',
      prizeHeading: 'ကံထူးရှင်စိတ်ကြိုက် — ဆုရွေးချယ်ရန် နှိပ်ပါ',
      prizePremiumTitle: '၁၂ လစာ Telegram Premium',
      prizePremiumSub: 'တစ်နှစ်အပြည့် Subscription',
      prizeNftTitle: 'Telegram Collectible NFT',
      prizeNftSub: 'ရှားပါး On-Chain လက်ဆောင်',
      selectedTag: 'ရွေးချယ်ပြီး',
      openTelegram: 'ဖွင့်ရန်',
      copyProof: 'သက်သေကူးရန်',
      proofCopied: 'ကူးယူပြီး!',
      replayBattle: '1v1 တိုက်ပွဲ ပြန်ကြည့်ရန်',
      explore3d: '3D မြင်ကွင်းကြည့်ရန်',
      totalOperatives: 'အဖွဲ့ဝင်စုစုပေါင်း',
      drawTime: 'မဲဖောက်ချိန် (MMT)',
      drawHash: 'SHA-256 စစ်ဆေးနိုင်သော ကုဒ်',
      simulationNotice: 'အစမ်းကြည့်ရှုမှုသာ — ဒီဇင်ဘာ ၃၁ တကယ့်မဲဖောက်မှုကို မထိခိုက်ပါ။',
      returnToLive: 'တိုက်ရိုက်အချိန်သို့ ပြန်သွားရန်',
    },
    fairness: {
      title: 'Super FROZEN · တရားမျှတမှု',
      subtitle: 'ဖုန်းတိုင်းတွင် တူညီစွာ တွက်ချက်ပြသသော SHA-256 1v1 တိုက်ပွဲစနစ်။',
      mottoLabel: 'တရားဝင် အဖွဲ့ဆောင်ပုဒ်',
      factsHeading: 'စည်းမျဉ်းနှင့် အဖွဲ့ဝင်စာရင်း',
      factRosterTitle: 'အဖွဲ့ဝင် ၂၅ ဦး အပြည့် (Host မပါဝင်ပါ)',
      factRosterDesc:
        'Super FROZEN TEAM အဖွဲ့ဝင် ၂၅ ဦးလုံးကို Telegram Peer ID နှင့် ပရိုဖိုင်ပုံအစစ်များဖြင့် ကြိုတင်ထည့်သွင်းထားပါသည်။',
      factPrizeTitle: 'ကံထူးရှင်စိတ်ကြိုက် · 12M Premium သို့မဟုတ် NFT',
      factPrizeDesc:
        'နောက်ဆုံးကျန်ရှိသော ကံထူးရှင်သည် ၁၂ လစာ Telegram Premium သို့မဟုတ် Telegram Collectible NFT ကို စိတ်ကြိုက်ရွေးချယ်နိုင်ပါသည်။',
      factClockTitle: 'ဆာဗာအချိန် ဒီဇင်ဘာ ၃၁ · ၀၀:၀၀:၀၀ MMT',
      factClockDesc:
        'ဆာဗာစံတော်ချိန်နှင့် ချိတ်ဆက်ထား၍ အဖွဲ့ဝင်အားလုံး၏ ဖုန်းတွင် တစ်ပြိုင်နက်တည်း မဲဖောက်ပြသပါမည်။',
      formulaHeading: 'SHA-256 တွက်ချက်ပုံ',
      formulaDesc:
        'အဖွဲ့ဝင် ၂၅ ဦးကို Telegram Peer ID အစဉ်လိုက်စီပြီး မဲဖောက်ချိန်နှင့်ပေါင်းကာ SHA-256 ဖြင့် ၁/၂၅ တရားမျှတသော ကံထူးရှင်နှင့် 1v1 တိုက်ပွဲအစီအစဉ်ကို တွက်ချက်ပါသည်။',
      liveProofHeading: 'မဲဖောက်မှု သက်သေကုဒ်',
      pendingDraw:
        'ဒီဇင်ဘာ ၃၁ ည ၁၂:၀၀ MMT တိုက်ပွဲပြီးဆုံးသည်နှင့် စစ်ဆေးနိုင်သော SHA-256 ကုဒ်ကို ဤနေရာတွင် အလိုအလျောက် ဖော်ပြပါမည်။',
      copyHash: 'ကုဒ်ကူးယူရန်',
      copied: 'ကူးယူပြီး',
      operativesCount: 'အဖွဲ့ဝင်',
      winnerIndex: 'နံပါတ်',
      close: 'ပိတ်ရန်',
    },
    admin: {
      title: 'Cryo ထိန်းချုပ်ခန်း',
      subtitle: 'Super FROZEN TEAM အစမ်းကြည့်ရှုခန်း',
      pinTitle: 'စီစဉ်သူ PIN ထည့်သွင်းပါ',
      pinDesc: '၁၅ စက္ကန့် အစမ်း Cryo-Clash တိုက်ပွဲကို ကြည့်ရှုရန် PIN ထည့်ပါ။',
      pinPlaceholder: 'PIN ထည့်သွင်းပါ',
      unlockBtn: 'ဖွင့်မည်',
      invalidPin: 'PIN မှားယွင်းနေပါသည်။ ထပ်မံကြိုးစားပါ။',
      lockBtn: 'ပိတ်မည်',
      simHeading: '1v1 Cryo-Clash အစမ်းကြည့်ရန်',
      simDesc:
        'တကယ့်ညသန်းခေါင်ရလဒ်ကို မထိခိုက်ဘဲ ၁၅ စက္ကန့် → ၁၀..၁ → ပရိုဖိုင်ပုံ 1v1 တိုက်ပွဲ → ကံထူးရှင်ကြေညာမှုကို အစမ်းကြည့်နိုင်သည်။',
      simRunRandom: '၁၅ စက္ကန့် အစမ်း (ကျပန်း ကံထူးရှင်)',
      simRunOfficial: 'တရားဝင် ညသန်းခေါင်ပွဲ အစမ်း (၁၅ စက္ကန့်)',
      simResetLive: 'ဒီဇင်ဘာ ၃၁ တိုက်ရိုက်အချိန်သို့ ပြန်သွားမည်',
      simActiveNotice: 'လက်ရှိတွင် သင့်ဖုန်းပေါ်၌သာ အစမ်းပြသနေပါသည်။',
      rosterHeading: 'စာရင်းဝင် အဖွဲ့ဝင် ၂၅ ဦး',
      rosterSearchPlaceholder: 'အဖွဲ့ဝင်ရှာရန်...',
      locateBtn: 'ရှာရန်',
      close: 'ပိတ်ရန်',
    },
  },
};
