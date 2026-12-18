import { NewsCategory } from '../types/news';

export type SupportedLanguage =
  | 'ko'
  | 'en'
  | 'ja'
  | 'zh'
  | 'es'
  | 'fr'
  | 'de'
  | 'vi';

export interface LanguageOption {
  code: SupportedLanguage;
  label: string;
  shortLabel: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'ko', label: '한국어 (원문)', shortLabel: '한국어' },
  { code: 'en', label: 'English', shortLabel: 'EN' },
  { code: 'ja', label: '日本語', shortLabel: '日本語' },
  { code: 'zh', label: '中文', shortLabel: '中文' },
  { code: 'es', label: 'Español', shortLabel: 'ES' },
  { code: 'fr', label: 'Français', shortLabel: 'FR' },
  { code: 'de', label: 'Deutsch', shortLabel: 'DE' },
  { code: 'vi', label: 'Tiếng Việt', shortLabel: 'VI' },
];

export interface UIMessages {
  brandSuffix: string;
  sinceLabel: string;
  translatingLabel: string;
  languageAriaLabel: string;
  myAccountLabel: string;
  closeButton: string;
  closeArticleAria: string;
  fontSizeAria: string;
  viewModeAria: string;
  categoryNavAria: string;
  categoryTablistAria: string;
  searchPlaceholder: string;
  searchLabel: string;
  clearSearchLabel: string;
  savedButton: string;
  membershipButton: string;
  proActiveButton: string;
  adminButton: string;
  adminAria: string;
  loginButton: string;
  loggingInButton: string;
  logoutButton: string;
  savedTitle: string;
  liveNewsSuffix: string;
  totalUnit: string;
  countUnit: string;
  refreshButton: string;
  resetButton: string;
  magazineView: string;
  chartView: string;
  pressLabel: string;
  allPress: string;
  latestBriefingHeading: string;
  realtimeChartTitle: string;
  topLabel: string;
  headlineTag: string;
  readMinutesUnit: string;
  readFullArticle: string;
  openOriginalSource: string;
  sourcePrefix: string;
  publishedPrefix: string;
  saveAction: string;
  savedAction: string;
  fontSizes: { small: string; medium: string; large: string };
  showOriginalToggle: string;
  showTranslatedToggle: string;
  translatingArticleHint: string;
  translatingFeedNotice: string;
  articleTranslateLabel: string;
  emptySaved: string;
  emptySearch: string;
  emptyHint: string;
  viewAllNews: string;
  loadingNewsAria: string;
  loadErrorHeading: string;
  reloadNewsButton: string;
  exportBriefingButton: string;
  quotaExceededNotice: string;
  cloudBookmarkErrorNotice: string;
  watchlistLockedTitle: string;
  watchlistLockedDesc: string;
  watchlistViewMembership: string;
  watchlistActiveTitle: string;
  watchlistPlaceholder: string;
  watchlistAddButton: string;
  watchlistEmptyHint: string;
  watchlistMaxError: string;
  watchlistQuotaError: string;
  watchlistSaveError: string;
  watchlistDeleteError: string;
  watchlistDeleteAriaSuffix: string;
  briefingTag: string;
  briefingHeadingAll: string;
  briefingHeadingCategorySuffix: string;
  briefingFocus: Record<NewsCategory, string>;
  briefingMetaPrefix: string;
  briefingMetaOutletsSuffix: string;
  briefingMetaArticlesSuffix: string;
  trendingKeywordsTitle: string;
  trendingKeywordsHint: string;
  adAriaLabel: string;
  adSlotBadge: string;
  adSlotSub: string;
  adSlotDesc: string;
  adSlotCta: string;
  adUploadCta: string;
  adEditCta: string;
  adSponsoredLabel: string;
  adOpenLinkCta: string;
  adVideoLabel: string;
  adYoutubeLabel: string;
  aiBriefButton: string;
  aiBriefLoading: string;
  aiBriefTitle: string;
  kakaoShareButton: string;
  kakaoShareAria: string;
  newsletterAriaLabel: string;
  newsletterTag: string;
  newsletterProBadge: string;
  newsletterBasicBadge: string;
  newsletterDbSubscribedPrefix: string;
  newsletterDbPaused: string;
  newsletterDbConnected: string;
  newsletterHeading: string;
  newsletterDesc: string;
  newsletterGoogleSave: string;
  newsletterGoogleConnecting: string;
  newsletterProManage: string;
  newsletterProPromo: string;
  newsletterAllCategories: string;
  newsletterSubmitIdle: string;
  newsletterSubmitUpdate: string;
  newsletterSubmitSubscribe: string;
  newsletterSubmitting: string;
  newsletterPause: string;
  newsletterInvalidEmail: string;
  newsletterSuccessFallback: string;
  newsletterErrorFallback: string;
  newsletterPausedSuccess: string;
  newsletterPausedError: string;
  footerTagline: string;
  footerCopyrightNotice: string;
  footerMembershipFeeNotice: string;
  footerAbout: string;
  footerTerms: string;
  footerPrivacy: string;
  footerPartner: string;
  bizCompanyLabel: string;
  bizCeoLabel: string;
  bizRegNoLabel: string;
  bizEcomNoLabel: string;
  bizAddressLabel: string;
  bizEmailLabel: string;
  bizPhoneLabel: string;
  bizDomainLabel: string;
  bizPendingCeo: string;
  bizPendingRegNo: string;
  bizPendingEcomNo: string;
  bizPendingAddress: string;
  marketBarTitle: string;
  marketBarAria: string;
  marketRefreshAria: string;
  marketOpenLabel: string;
  marketClosedLabel: string;
  marketPrevCloseLabel: string;
  marketRangeLabel: string;
  marketTrendLabel: string;
  marketEconomyNewsBtn: string;
  marketSearchNewsBtn: string;
  marketErrorLabel: string;
  marketRetryLabel: string;
  marketNames: Record<
    'kospi' | 'kosdaq' | 'nasdaq' | 'sp500' | 'dow' | 'usdkrw',
    string
  >;
  categories: Record<NewsCategory, string>;
}

export const UI_MESSAGES: Record<SupportedLanguage, UIMessages> = {
  ko: {
    brandSuffix: '뉴스차트',
    sinceLabel: '2026년12월3일목요일 SINCE',
    translatingLabel: '번역 중...',
    languageAriaLabel: '언어 선택',
    myAccountLabel: '내 계정',
    closeButton: '닫기',
    closeArticleAria: '기사 닫기',
    fontSizeAria: '글자 크기 조절',
    viewModeAria: '보기 방식 선택',
    categoryNavAria: '뉴스 카테고리',
    categoryTablistAria: '뉴스 분야 선택',
    searchPlaceholder: '기사 제목, 요약, 언론사 키워드를 입력하세요',
    searchLabel: '검색',
    clearSearchLabel: '검색어 지우기',
    savedButton: '스크랩',
    membershipButton: '유료 멤버십',
    proActiveButton: 'Pro 이용중',
    adminButton: '관리',
    adminAria: '구독자 및 멤버십 관리',
    loginButton: '로그인',
    loggingInButton: '로그인 중...',
    logoutButton: '로그아웃',
    savedTitle: '스크랩한 기사',
    liveNewsSuffix: '실시간 뉴스',
    totalUnit: '총',
    countUnit: '건',
    refreshButton: '새로고침',
    resetButton: '초기화',
    magazineView: '매거진',
    chartView: '차트',
    pressLabel: '언론사',
    allPress: '전체 언론사',
    latestBriefingHeading: '분야별 최신 브리핑',
    realtimeChartTitle: '실시간 뉴스 차트',
    topLabel: '주요 TOP',
    headlineTag: '헤드라인',
    readMinutesUnit: '분 읽기',
    readFullArticle: '기사 전문 보기',
    openOriginalSource: '언론사 원문 전체 보기',
    sourcePrefix: '제공',
    publishedPrefix: '입력',
    saveAction: '스크랩',
    savedAction: '저장됨',
    fontSizes: { small: '작게', medium: '보통', large: '크게' },
    showOriginalToggle: '한국어 원문',
    showTranslatedToggle: '번역 보기',
    translatingArticleHint: '기사 본문을 번역하고 있습니다...',
    translatingFeedNotice: '뉴스 기사를 번역하고 있습니다...',
    articleTranslateLabel: '기사 언어',
    emptySaved: '스크랩한 기사가 없거나 검색 조건과 일치하지 않습니다.',
    emptySearch: '검색 조건에 일치하는 기사가 없습니다.',
    emptyHint: '다른 키워드를 입력하거나 전체 카테고리로 돌아가 보세요.',
    viewAllNews: '전체 뉴스 보기',
    loadingNewsAria: '실시간 뉴스를 불러오는 중',
    loadErrorHeading: '실시간 뉴스를 가져오지 못했습니다',
    reloadNewsButton: '다시 불러오기',
    exportBriefingButton: '브리핑(.txt) 내보내기',
    quotaExceededNotice:
      '일일 무료 데이터베이스 할당량을 초과해 스크랩을 변경하지 못했습니다.',
    cloudBookmarkErrorNotice:
      '클라우드 스크랩 저장 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.',
    watchlistLockedTitle: '맞춤 키워드 워치리스트',
    watchlistLockedDesc:
      '관심 키워드 실시간 기사 모아보기 및 광고 제거는 Pro 멤버십 전용 기능입니다.',
    watchlistViewMembership: 'Pro 멤버십 보기',
    watchlistActiveTitle: 'Pro 관심 키워드 워치리스트',
    watchlistPlaceholder: '예: AI, 금리, 반도체',
    watchlistAddButton: '추가',
    watchlistEmptyHint:
      '자주 추적할 키워드를 추가하면 실시간 뉴스에서 일치하는 기사 건수를 바로 확인하고 필터링할 수 있습니다.',
    watchlistMaxError: '관심 키워드는 최대 10개까지 등록할 수 있습니다.',
    watchlistQuotaError: '일일 무료 데이터베이스 할당량을 초과했습니다.',
    watchlistSaveError: '키워드를 저장하지 못했습니다. 다시 시도해 주세요.',
    watchlistDeleteError: '키워드를 삭제하지 못했습니다.',
    watchlistDeleteAriaSuffix: '삭제',
    briefingTag: 'H뉴스차트 에디터 데일리 브리핑',
    briefingHeadingAll: '오늘의 주요 뉴스 흐름 요약',
    briefingHeadingCategorySuffix: ' 분야 핵심 이슈 브리핑',
    briefingFocus: {
      전체: '정치·경제·IT/과학·사회 전 분야의 주요 속보와 핵심 이슈를 언론사별 시각과 함께 입체적으로 큐레이션했습니다.',
      정치: '국회 입법 동향과 외교·안보, 행정부 정책 변화를 중심으로 오늘 꼭 확인해야 할 핵심 의제를 정리했습니다.',
      경제: '증시·환율 흐름과 거시경제 지표, 주요 산업계 실적 및 통상 이슈를 한눈에 파악할 수 있도록 묶었습니다.',
      'IT/과학':
        '반도체·AI 인프라 경쟁과 첨단 과학기술 연구, 플랫폼 산업의 최신 변화를 중심으로 핵심 뉴스를 선별했습니다.',
      사회: '교통·주거·기후·교육 등 일상과 직결되는 생활 밀착형 정책과 주요 사회 현안을 집중적으로 다룹니다.',
    },
    briefingMetaPrefix: '현재 ',
    briefingMetaOutletsSuffix: '개 주요 언론사에서 전달된 ',
    briefingMetaArticlesSuffix:
      '건의 최신 보도를 기준으로 핵심 키워드와 주요 논점을 한곳에서 비교해 보세요.',
    trendingKeywordsTitle: '실시간 이슈 키워드',
    trendingKeywordsHint: '클릭 시 바로 검색',
    adAriaLabel: '스폰서 및 광고 안내',
    adSlotBadge: 'AD · 스폰서 슬롯',
    adSlotSub: 'Google AdSense 및 제휴 배너 연동 영역',
    adSlotDesc:
      '독자 맞춤형 비즈니스·경제·테크 브랜드 스폰서십 및 디스플레이 광고가 게재되는 영역입니다.',
    adSlotCta: '광고·제휴 안내',
    adUploadCta: '광고 업로드',
    adEditCta: '광고 관리',
    adSponsoredLabel: 'AD · 스폰서 배너',
    adOpenLinkCta: '자세히 보기',
    adVideoLabel: 'AD · 스폰서 영상',
    adYoutubeLabel: 'AD · 유튜브 스폰서',
    aiBriefButton: 'AI 헤드라인 주제 안내',
    aiBriefLoading: '헤드라인 기반 AI 주제 안내를 생성하고 있습니다...',
    aiBriefTitle: 'AI 주제 안내',
    kakaoShareButton: '카톡 공유',
    kakaoShareAria: '카카오톡으로 공유하기',
    newsletterAriaLabel: '데일리 뉴스 브리핑 구독',
    newsletterTag: 'H뉴스차트 데일리 브리핑 레터',
    newsletterProBadge: 'Pro 우선 브리핑 적용중',
    newsletterBasicBadge: 'Basic 플랜',
    newsletterDbSubscribedPrefix: 'DB 구독중',
    newsletterDbPaused: 'DB 수신 중지됨',
    newsletterDbConnected: '계정 연결됨',
    newsletterHeading: '오늘의 핵심 뉴스 TOP 5 브리핑을 매일 이메일로 받아보세요',
    newsletterDesc:
      '기본 브리핑은 무료로 제공되며, Pro 유료 멤버십 가입 시 광고 제거 · 맞춤 키워드 워치리스트 · 스크랩 브리핑 내보내기 혜택을 함께 이용하실 수 있습니다.',
    newsletterGoogleSave: '이메일 · Google 로그인으로 내 구독·스크랩 영구 저장',
    newsletterGoogleConnecting: '계정 연결 중...',
    newsletterProManage: 'Pro 멤버십 관리',
    newsletterProPromo: '월 $10 Pro 멤버십(광고 제거·키워드 알림) 보기',
    newsletterAllCategories: '전체 분야',
    newsletterSubmitIdle: '브리핑 신청',
    newsletterSubmitUpdate: '설정 저장 · 발송',
    newsletterSubmitSubscribe: 'DB 구독 · 발송',
    newsletterSubmitting: '처리 중...',
    newsletterPause: '수신 중지',
    newsletterInvalidEmail: '올바른 이메일 주소를 입력해 주세요.',
    newsletterSuccessFallback: '데일리 뉴스 브리핑 구독 신청이 완료되었습니다.',
    newsletterErrorFallback:
      '구독 신청을 완료하지 못했습니다. 잠시 후 다시 시도해 주세요.',
    newsletterPausedSuccess:
      '구독 상태가 수신 중지로 변경되었습니다. 언제든 다시 활성화할 수 있습니다.',
    newsletterPausedError:
      '구독 설정을 변경하지 못했습니다. 잠시 후 다시 시도해 주세요.',
    footerTagline: 'H뉴스차트 · 국내외 공식 언론사 도메인 & AI 브리핑 포털',
    footerCopyrightNotice:
      '모든 기사의 저작권은 각 원문 언론사에 있으며, 본 서비스는 타 언론사 기사 본문·사진을 게시하지 않고 공식 도메인 연결 및 100자 이내 AI 자체 브리핑만 제공합니다.',
    footerMembershipFeeNotice:
      '유료 멤버십(30일 $10 · 원화 결제 시 환율 기준 정산)의 대가는 타 언론사 콘텐츠 판매가 아니라 광고 제거 · 스크랩 링크 내보내기 · 증시 연동 소프트웨어 편의 기능 이용료입니다.',
    footerAbout: '서비스 소개',
    footerTerms: '이용약관',
    footerPrivacy: '개인정보처리방침',
    footerPartner: '광고·제휴 안내',
    bizCompanyLabel: '상호',
    bizCeoLabel: '대표자',
    bizRegNoLabel: '사업자등록번호',
    bizEcomNoLabel: '통신판매업신고',
    bizAddressLabel: '주소',
    bizEmailLabel: '이메일',
    bizPhoneLabel: '고객센터',
    bizDomainLabel: '도메인',
    bizPendingCeo: '사업자 등록 후 입력',
    bizPendingRegNo: '사업자등록번호 발급 후 입력',
    bizPendingEcomNo: '통신판매업 신고 후 입력',
    bizPendingAddress: '사업장 주소 입력 예정',
    marketBarTitle: '실시간 증시 · 환율',
    marketBarAria: '주요 주가지수 및 환율 지표',
    marketRefreshAria: '증시 지수 새로고침',
    marketOpenLabel: '장중',
    marketClosedLabel: '장마감',
    marketPrevCloseLabel: '전일 종가',
    marketRangeLabel: '당일 변동폭',
    marketTrendLabel: '최근 거래일 추이',
    marketEconomyNewsBtn: '경제 뉴스 보기',
    marketSearchNewsBtn: '관련 뉴스 검색',
    marketErrorLabel: '증시 지수를 불러오지 못했습니다.',
    marketRetryLabel: '다시 시도',
    marketNames: {
      kospi: '코스피',
      kosdaq: '코스닥',
      nasdaq: '나스닥',
      sp500: 'S&P 500',
      dow: '다우존스',
      usdkrw: '원/달러',
    },
    categories: {
      전체: '전체',
      정치: '정치',
      경제: '경제',
      'IT/과학': 'IT/과학',
      사회: '사회',
    },
  },
  en: {
    brandSuffix: 'NewsChart',
    sinceLabel: 'Thu, Dec 3, 2026 SINCE',
    translatingLabel: 'Translating...',
    languageAriaLabel: 'Select language',
    myAccountLabel: 'Account',
    closeButton: 'Close',
    closeArticleAria: 'Close article',
    fontSizeAria: 'Adjust text size',
    viewModeAria: 'Select view mode',
    categoryNavAria: 'News categories',
    categoryTablistAria: 'Choose news section',
    searchPlaceholder: 'Search headlines, summaries, or outlets',
    searchLabel: 'Search',
    clearSearchLabel: 'Clear search',
    savedButton: 'Saved',
    membershipButton: 'Pro Plan',
    proActiveButton: 'Pro Active',
    adminButton: 'Admin',
    adminAria: 'Manage subscribers & memberships',
    loginButton: 'Sign In',
    loggingInButton: 'Signing in...',
    logoutButton: 'Sign Out',
    savedTitle: 'Saved Articles',
    liveNewsSuffix: 'Live News',
    totalUnit: 'Total',
    countUnit: '',
    refreshButton: 'Refresh',
    resetButton: 'Reset',
    magazineView: 'Magazine',
    chartView: 'Chart',
    pressLabel: 'Outlet',
    allPress: 'All Outlets',
    latestBriefingHeading: 'Latest Section Briefings',
    realtimeChartTitle: 'Live News Chart',
    topLabel: 'TOP',
    headlineTag: 'Top Story',
    readMinutesUnit: 'min read',
    readFullArticle: 'Read summary',
    openOriginalSource: 'Read full original article',
    sourcePrefix: 'Source',
    publishedPrefix: 'Published',
    saveAction: 'Save',
    savedAction: 'Saved',
    fontSizes: { small: 'Small', medium: 'Normal', large: 'Large' },
    showOriginalToggle: 'Original (KO)',
    showTranslatedToggle: 'Translated',
    translatingArticleHint: 'Translating article...',
    translatingFeedNotice: 'Translating news articles into English...',
    articleTranslateLabel: 'Article Language',
    emptySaved: 'No saved articles match your current filter.',
    emptySearch: 'No articles match your search.',
    emptyHint: 'Try a different keyword or return to All categories.',
    viewAllNews: 'View All News',
    loadingNewsAria: 'Loading live news',
    loadErrorHeading: 'Unable to load live news',
    reloadNewsButton: 'Try Again',
    exportBriefingButton: 'Export Briefing (.txt)',
    quotaExceededNotice:
      'Daily free database quota exceeded; saved items could not be updated.',
    cloudBookmarkErrorNotice:
      'Error updating cloud bookmarks. Please try again shortly.',
    watchlistLockedTitle: 'Custom Keyword Watchlist',
    watchlistLockedDesc:
      'Track real-time news by custom keywords and browse ad-free with Pro membership.',
    watchlistViewMembership: 'View Pro Plan',
    watchlistActiveTitle: 'Pro Keyword Watchlist',
    watchlistPlaceholder: 'e.g. AI, rates, chips',
    watchlistAddButton: 'Add',
    watchlistEmptyHint:
      'Add keywords to monitor live match counts and filter breaking stories instantly.',
    watchlistMaxError: 'You can save up to 10 watchlist keywords.',
    watchlistQuotaError: 'Daily free database quota exceeded.',
    watchlistSaveError: 'Could not save keyword. Please try again.',
    watchlistDeleteError: 'Could not remove keyword.',
    watchlistDeleteAriaSuffix: 'Remove',
    briefingTag: 'HNewsChart Editorial Daily Briefing',
    briefingHeadingAll: "Today's Key News Flow Summary",
    briefingHeadingCategorySuffix: ' Key Issue Briefing',
    briefingFocus: {
      전체: 'Curated breaking developments across politics, economy, tech/science, and society from major Korean outlets.',
      정치: 'Key legislative moves, foreign affairs, security, and national policy updates to watch today.',
      경제: 'Market trends, exchange rates, macro indicators, corporate earnings, and global trade highlights at a glance.',
      'IT/과학':
        'Semiconductor and AI infrastructure race, frontier science research, and platform industry shifts.',
      사회: 'Everyday policies and major public issues covering transit, housing, climate, and education.',
    },
    briefingMetaPrefix: 'Compare key keywords and angles across ',
    briefingMetaOutletsSuffix: ' major outlets and ',
    briefingMetaArticlesSuffix: ' live reports right here.',
    trendingKeywordsTitle: 'Trending Keywords',
    trendingKeywordsHint: 'Click to search',
    adAriaLabel: 'Sponsor and ad placement',
    adSlotBadge: 'AD · Sponsor Slot',
    adSlotSub: 'Google AdSense & partner banner zone',
    adSlotDesc:
      'Tailored business, finance, and tech sponsorships and display ads appear in this slot.',
    adSlotCta: 'Advertising Info',
    adUploadCta: 'Upload Ad',
    adEditCta: 'Manage Ad',
    adSponsoredLabel: 'AD · Sponsored',
    adOpenLinkCta: 'Learn More',
    adVideoLabel: 'AD · Sponsored Video',
    adYoutubeLabel: 'AD · YouTube Sponsor',
    aiBriefButton: 'AI Topic Guide',
    aiBriefLoading: 'Generating headline topic guide...',
    aiBriefTitle: 'AI Topic Guide',
    kakaoShareButton: 'KakaoTalk',
    kakaoShareAria: 'Share via KakaoTalk',
    newsletterAriaLabel: 'Daily news briefing subscription',
    newsletterTag: 'HNewsChart Daily Briefing Letter',
    newsletterProBadge: 'Pro Priority Briefing Active',
    newsletterBasicBadge: 'Basic Plan',
    newsletterDbSubscribedPrefix: 'Subscribed',
    newsletterDbPaused: 'Delivery paused',
    newsletterDbConnected: 'Account linked',
    newsletterHeading: "Get today's TOP 5 news briefing by email every morning",
    newsletterDesc:
      'Basic briefings are free. Upgrade to Pro for ad-free reading, custom keyword watchlists, and saved briefing exports.',
    newsletterGoogleSave: 'Sign in with Google to sync bookmarks & subscriptions',
    newsletterGoogleConnecting: 'Connecting Google...',
    newsletterProManage: 'Manage Pro Membership',
    newsletterProPromo: 'View Pro Plan ($10/30d · Ad-free & Watchlist)',
    newsletterAllCategories: 'All Categories',
    newsletterSubmitIdle: 'Subscribe',
    newsletterSubmitUpdate: 'Save & Send',
    newsletterSubmitSubscribe: 'Subscribe & Send',
    newsletterSubmitting: 'Sending...',
    newsletterPause: 'Pause',
    newsletterInvalidEmail: 'Please enter a valid email address.',
    newsletterSuccessFallback: 'Daily news briefing subscription confirmed.',
    newsletterErrorFallback:
      'Could not complete subscription. Please try again later.',
    newsletterPausedSuccess:
      'Delivery paused. You can reactivate anytime.',
    newsletterPausedError: 'Could not update subscription settings.',
    footerTagline: 'HNewsChart · Korea & Global Official Press Domains & AI Briefing',
    footerCopyrightNotice:
      'All article copyrights belong to their respective publishers. HNewsChart provides official publisher links and original <=100-char AI trend briefings only—never third-party article text or photos.',
    footerMembershipFeeNotice:
      'The Pro membership fee ($10/30d) is a software utility fee for ad-free reading, link-only bookmark export, and market index tools—not the sale of third-party news content.',
    footerAbout: 'About',
    footerTerms: 'Terms',
    footerPrivacy: 'Privacy',
    footerPartner: 'Advertising',
    bizCompanyLabel: 'Company',
    bizCeoLabel: 'Representative',
    bizRegNoLabel: 'Business Reg. No.',
    bizEcomNoLabel: 'E-Commerce Reg.',
    bizAddressLabel: 'Address',
    bizEmailLabel: 'Email',
    bizPhoneLabel: 'Support',
    bizDomainLabel: 'Domain',
    bizPendingCeo: 'Pending registration',
    bizPendingRegNo: 'Pending issuance',
    bizPendingEcomNo: 'Registration guide',
    bizPendingAddress: 'Address pending',
    marketBarTitle: 'Markets & FX',
    marketBarAria: 'Major stock indices and FX rates',
    marketRefreshAria: 'Refresh market indices',
    marketOpenLabel: 'Open',
    marketClosedLabel: 'Closed',
    marketPrevCloseLabel: 'Prev. Close',
    marketRangeLabel: 'Day Range',
    marketTrendLabel: 'Recent Trend',
    marketEconomyNewsBtn: 'Economy News',
    marketSearchNewsBtn: 'Search Related News',
    marketErrorLabel: 'Unable to load market indices.',
    marketRetryLabel: 'Retry',
    marketNames: {
      kospi: 'KOSPI',
      kosdaq: 'KOSDAQ',
      nasdaq: 'NASDAQ',
      sp500: 'S&P 500',
      dow: 'Dow Jones',
      usdkrw: 'USD/KRW',
    },
    categories: {
      전체: 'All',
      정치: 'Politics',
      경제: 'Economy',
      'IT/과학': 'Tech & Science',
      사회: 'Society',
    },
  },
  ja: {
    brandSuffix: 'ニュースチャート',
    sinceLabel: '2026年12月3日(木) SINCE',
    translatingLabel: '翻訳中...',
    languageAriaLabel: '言語を選択',
    myAccountLabel: 'アカウント',
    closeButton: '閉じる',
    closeArticleAria: '記事を閉じる',
    fontSizeAria: '文字サイズ調整',
    viewModeAria: '表示形式を選択',
    categoryNavAria: 'ニュースカテゴリ',
    categoryTablistAria: 'ニュース分野を選択',
    searchPlaceholder: '記事タイトル・要約・メディア名で検索',
    searchLabel: '検索',
    clearSearchLabel: '検索をクリア',
    savedButton: '保存',
    membershipButton: 'Pro会員',
    proActiveButton: 'Pro利用中',
    adminButton: '管理',
    adminAria: '購読者・メンバーシップ管理',
    loginButton: 'ログイン',
    loggingInButton: '接続中...',
    logoutButton: 'ログアウト',
    savedTitle: '保存した記事',
    liveNewsSuffix: 'リアルタイムニュース',
    totalUnit: '計',
    countUnit: '件',
    refreshButton: '更新',
    resetButton: 'リセット',
    magazineView: 'マガジン',
    chartView: 'チャート',
    pressLabel: 'メディア',
    allPress: 'すべてのメディア',
    latestBriefingHeading: '分野別最新ブリーフィング',
    realtimeChartTitle: 'リアルタイムチャート',
    topLabel: '主要 TOP',
    headlineTag: 'ヘッドライン',
    readMinutesUnit: '分で読める',
    readFullArticle: '記事を読む',
    openOriginalSource: '元記事全文を見る',
    sourcePrefix: '提供',
    publishedPrefix: '配信',
    saveAction: '保存',
    savedAction: '保存済み',
    fontSizes: { small: '小', medium: '標準', large: '大' },
    showOriginalToggle: '韓国語原文',
    showTranslatedToggle: '翻訳表示',
    translatingArticleHint: '記事を翻訳しています...',
    translatingFeedNotice: 'ニュース記事を日本語に翻訳しています...',
    articleTranslateLabel: '記事言語',
    emptySaved: '保存した記事がないか、検索条件に一致しません。',
    emptySearch: '検索条件に一致する記事がありません。',
    emptyHint: '別のキーワードを入力するか、全体カテゴリに戻ってください。',
    viewAllNews: 'すべてのニュースを見る',
    loadingNewsAria: 'リアルタイムニュースを読み込み中',
    loadErrorHeading: 'リアルタイムニュースを取得できませんでした',
    reloadNewsButton: '再読み込み',
    exportBriefingButton: 'ブリーフィング(.txt)出力',
    quotaExceededNotice:
      '1日の無料データベース割り当てを超えたため更新できませんでした。',
    cloudBookmarkErrorNotice:
      'クラウド保存中にエラーが発生しました。しばらくしてからお試しください。',
    watchlistLockedTitle: 'カスタムキーワード・ウォッチリスト',
    watchlistLockedDesc:
      '関心キーワードのリアルタイム収集と広告非表示はPro会員専用機能です。',
    watchlistViewMembership: 'Pro会員を見る',
    watchlistActiveTitle: 'Pro キーワード・ウォッチリスト',
    watchlistPlaceholder: '例: AI, 金利, 半導体',
    watchlistAddButton: '追加',
    watchlistEmptyHint:
      'キーワードを追加すると、一致する最新記事の件数をすぐに確認・絞り込みできます。',
    watchlistMaxError: 'キーワードは最大10件まで登録できます。',
    watchlistQuotaError: '1日の無料データベース割り当てを超過しました。',
    watchlistSaveError: 'キーワードを保存できませんでした。',
    watchlistDeleteError: 'キーワードを削除できませんでした。',
    watchlistDeleteAriaSuffix: '削除',
    briefingTag: 'Hニュースチャート エディター・デイリーブリーフィング',
    briefingHeadingAll: '本日の主要ニュース動向まとめ',
    briefingHeadingCategorySuffix: ' 分野 重要イシューブリーフィング',
    briefingFocus: {
      전체: '政治・経済・IT/科学・社会の主要速報と注目トピックを各メディアの視点とともに整理しました。',
      정치: '国会動向や外交・安全保障、行政政策の変化を中心に本日押さえるべき議題をまとめました。',
      경제: '株式・為替動向やマクロ経済指標、主要企業の業績および通商ニュースを一望できます。',
      'IT/과학':
        '半導体・AIインフラ競争、先端科学研究、プラットフォーム産業の最新変化を厳選しました。',
      사회: '交通・住宅・気候・教育など暮らしに直結する生活政策や主要社会課題を扱います。',
    },
    briefingMetaPrefix: '現在、主要メディア ',
    briefingMetaOutletsSuffix: '社から配信された ',
    briefingMetaArticlesSuffix:
      '件の最新記事をもとに注目キーワードと論点を比較できます。',
    trendingKeywordsTitle: 'リアルタイム注目キーワード',
    trendingKeywordsHint: 'クリックで即検索',
    adAriaLabel: 'スポンサー・広告案内',
    adSlotBadge: 'AD · スポンサー枠',
    adSlotSub: 'Google AdSense・提携バナー連動エリア',
    adSlotDesc:
      'ビジネス・経済・テック領域のスポンサーシップおよびディスプレイ広告が掲載されます。',
    adSlotCta: '広告・提携案内',
    adUploadCta: '広告アップロード',
    adEditCta: '広告管理',
    adSponsoredLabel: 'AD · スポンサーバナー',
    adOpenLinkCta: '詳しく見る',
    adVideoLabel: 'AD · スポンサー動画',
    adYoutubeLabel: 'AD · YouTubeスポンサー',
    aiBriefButton: 'AI 3行要約',
    aiBriefLoading: 'AIが記事を要約しています...',
    aiBriefTitle: 'AI 要点ブリーフィング',
    kakaoShareButton: 'カカオ共有',
    kakaoShareAria: 'カカオトークで共有',
    newsletterAriaLabel: 'デイリーニュース配信購読',
    newsletterTag: 'Hニュースチャート デイリーブリーフィング',
    newsletterProBadge: 'Pro優先配信 適用中',
    newsletterBasicBadge: 'Basicプラン',
    newsletterDbSubscribedPrefix: '購読中',
    newsletterDbPaused: '配信停止中',
    newsletterDbConnected: '連携済み',
    newsletterHeading: '本日の厳選ニュースTOP 5を毎日メールでお届けします',
    newsletterDesc:
      '基本ブリーフィングは無料です。Pro会員になると広告非表示・キーワード登録・保存記事のエクスポートが利用できます。',
    newsletterGoogleSave: 'Googleログインで購読・保存記事を永久保存',
    newsletterGoogleConnecting: 'Googleアカウント接続中...',
    newsletterProManage: 'Proメンバーシップ管理',
    newsletterProPromo: '月額$10 Pro会員(広告非表示・通知)を見る',
    newsletterAllCategories: 'すべての分野',
    newsletterSubmitIdle: '購読を申し込む',
    newsletterSubmitUpdate: '設定保存・送信',
    newsletterSubmitSubscribe: '購読登録・送信',
    newsletterSubmitting: '処理中...',
    newsletterPause: '配信停止',
    newsletterInvalidEmail: '正しいメールアドレスを入力してください。',
    newsletterSuccessFallback: 'デイリーブリーフィングの購読登録が完了しました。',
    newsletterErrorFallback:
      '登録を完了できませんでした。しばらくしてからお試しください。',
    newsletterPausedSuccess:
      '配信を停止しました。いつでも再開できます。',
    newsletterPausedError: '購読設定を変更できませんでした。',
    footerTagline: 'Hニュースチャート · 韓国主要メディア速報キュレーション',
    footerCopyrightNotice:
      'すべての記事の著作権は各配信メディアに帰属します。本サービスは要約と原文リンクを提供します。',
    footerMembershipFeeNotice:
      '有料メンバーシップ（30日 $10）の対価は他社ニュース記事自体の販売ではなく、AI要約・キーワード絞り込み・広告非表示・株価連携機能のサービス利用料です。',
    footerAbout: 'サービス紹介',
    footerTerms: '利用規約',
    footerPrivacy: 'プライバシー',
    footerPartner: '広告・提携',
    bizCompanyLabel: '屋号',
    bizCeoLabel: '代表者',
    bizRegNoLabel: '事業者登録番号',
    bizEcomNoLabel: '通信販売業届出',
    bizAddressLabel: '所在地',
    bizEmailLabel: 'メール',
    bizPhoneLabel: '窓口',
    bizDomainLabel: 'ドメイン',
    bizPendingCeo: '登録後に入力',
    bizPendingRegNo: '発行後に入力',
    bizPendingEcomNo: '届出ガイドを見る',
    bizPendingAddress: '所在地入力予定',
    marketBarTitle: '株式指数・為替',
    marketBarAria: '主要株価指数および為替レート',
    marketRefreshAria: '株価指数を更新',
    marketOpenLabel: '取引中',
    marketClosedLabel: '取引終了',
    marketPrevCloseLabel: '前日終値',
    marketRangeLabel: '当日レンジ',
    marketTrendLabel: '直近推移',
    marketEconomyNewsBtn: '経済ニュースを見る',
    marketSearchNewsBtn: '関連ニュースを検索',
    marketErrorLabel: '株価指数を読み込めませんでした。',
    marketRetryLabel: '再試行',
    marketNames: {
      kospi: 'KOSPI',
      kosdaq: 'KOSDAQ',
      nasdaq: 'NASDAQ',
      sp500: 'S&P 500',
      dow: 'NYダウ',
      usdkrw: 'USD/KRW',
    },
    categories: {
      전체: 'すべて',
      정치: '政治',
      경제: '経済',
      'IT/과학': 'IT・科学',
      사회: '社会',
    },
  },
  zh: {
    brandSuffix: '新闻榜',
    sinceLabel: '2026年12月3日星期四 SINCE',
    translatingLabel: '翻译中...',
    languageAriaLabel: '选择语言',
    myAccountLabel: '我的账户',
    closeButton: '关闭',
    closeArticleAria: '关闭文章',
    fontSizeAria: '调整字号',
    viewModeAria: '选择视图模式',
    categoryNavAria: '新闻分类',
    categoryTablistAria: '选择新闻频道',
    searchPlaceholder: '搜索新闻标题、摘要或媒体',
    searchLabel: '搜索',
    clearSearchLabel: '清除搜索',
    savedButton: '收藏',
    membershipButton: 'Pro会员',
    proActiveButton: 'Pro生效中',
    adminButton: '管理',
    adminAria: '订阅者与会员管理',
    loginButton: '登录',
    loggingInButton: '登录中...',
    logoutButton: '退出',
    savedTitle: '已收藏新闻',
    liveNewsSuffix: '实时新闻',
    totalUnit: '共',
    countUnit: '条',
    refreshButton: '刷新',
    resetButton: '重置',
    magazineView: '杂志视图',
    chartView: '榜单视图',
    pressLabel: '媒体',
    allPress: '全部媒体',
    latestBriefingHeading: '分类最新简报',
    realtimeChartTitle: '实时新闻榜',
    topLabel: '热门 TOP',
    headlineTag: '头条',
    readMinutesUnit: '分钟阅读',
    readFullArticle: '查看详情',
    openOriginalSource: '阅读原文报道',
    sourcePrefix: '来源',
    publishedPrefix: '发布',
    saveAction: '收藏',
    savedAction: '已收藏',
    fontSizes: { small: '小', medium: '标准', large: '大' },
    showOriginalToggle: '韩语原文',
    showTranslatedToggle: '显示译文',
    translatingArticleHint: '正在翻译新闻内容...',
    translatingFeedNotice: '正在将新闻报道翻译为中文...',
    articleTranslateLabel: '文章语言',
    emptySaved: '暂无符合条件的收藏文章。',
    emptySearch: '没有符合搜索条件的新闻。',
    emptyHint: '请尝试其他关键词或返回全部频道。',
    viewAllNews: '查看全部新闻',
    loadingNewsAria: '正在加载实时新闻',
    loadErrorHeading: '无法获取实时新闻',
    reloadNewsButton: '重新加载',
    exportBriefingButton: '导出简报(.txt)',
    quotaExceededNotice: '已超出每日免费数据库配额，无法更新收藏。',
    cloudBookmarkErrorNotice: '云端收藏保存出错，请稍后再试。',
    watchlistLockedTitle: '自定义关键词关注列表',
    watchlistLockedDesc: '实时追踪关注关键词与无广告阅读为 Pro 会员专属功能。',
    watchlistViewMembership: '查看 Pro 会员',
    watchlistActiveTitle: 'Pro 关键词关注列表',
    watchlistPlaceholder: '例如：AI、利率、芯片',
    watchlistAddButton: '添加',
    watchlistEmptyHint:
      '添加常关注的关键词后，可立即查看匹配新闻数量并快速筛选。',
    watchlistMaxError: '最多可注册 10 个关键词。',
    watchlistQuotaError: '已超出每日免费数据库配额。',
    watchlistSaveError: '未能保存关键词，请重试。',
    watchlistDeleteError: '未能删除关键词。',
    watchlistDeleteAriaSuffix: '删除',
    briefingTag: 'H新闻榜 编辑每日简报',
    briefingHeadingAll: '今日重要新闻趋势摘要',
    briefingHeadingCategorySuffix: ' 频道焦点简报',
    briefingFocus: {
      전체: '立体聚合韩国主流媒体在政治、经济、科技与社会各领域的实时快讯与核心议题。',
      정치: '聚焦国会立法动向、外交安保及政府政策调整，梳理今日必读政治要闻。',
      경제: '一键掌握股市汇率走势、宏观经济指标、重点企业财报与全球贸易动态。',
      'IT/과학': '精选半导体与 AI 算力竞争、前沿科研突破及平台产业最新变革。',
      사회: '重点关注交通、住房、气候与教育等贴近日常生活的政策及社会热点。',
    },
    briefingMetaPrefix: '基于当前 ',
    briefingMetaOutletsSuffix: '家主流媒体发布的 ',
    briefingMetaArticlesSuffix: '条最新报道，在一处对比核心关键词与观点。',
    trendingKeywordsTitle: '实时热搜关键词',
    trendingKeywordsHint: '点击立即搜索',
    adAriaLabel: '赞助商与广告说明',
    adSlotBadge: 'AD · 赞助广告位',
    adSlotSub: 'Google AdSense 与合作横幅展示区',
    adSlotDesc: '此处展示面向商业、财经与科技读者的定制品牌赞助及展示广告。',
    adSlotCta: '广告与合作',
    adUploadCta: '上传广告',
    adEditCta: '管理广告',
    adSponsoredLabel: 'AD · 赞助横幅',
    adOpenLinkCta: '了解详情',
    adVideoLabel: 'AD · 赞助视频',
    adYoutubeLabel: 'AD · YouTube 赞助',
    aiBriefButton: 'AI 核心3条摘要',
    aiBriefLoading: 'AI 正在提炼新闻要点...',
    aiBriefTitle: 'AI 核心简报',
    kakaoShareButton: 'Kakao分享',
    kakaoShareAria: '通过 KakaoTalk 分享',
    newsletterAriaLabel: '每日新闻简报订阅',
    newsletterTag: 'H新闻榜 每日新闻简报',
    newsletterProBadge: 'Pro 优先推送生效中',
    newsletterBasicBadge: '基础版',
    newsletterDbSubscribedPrefix: '已订阅',
    newsletterDbPaused: '已暂停接收',
    newsletterDbConnected: '账户已关联',
    newsletterHeading: '每天通过邮件接收今日 TOP 5 核心新闻简报',
    newsletterDesc:
      '基础简报免费提供；开通 Pro 会员还可享免广告阅读、关键词关注列表与收藏简报导出。',
    newsletterGoogleSave: '使用 Google 登录以永久保存订阅与收藏',
    newsletterGoogleConnecting: '正在连接 Google...',
    newsletterProManage: '管理 Pro 会员',
    newsletterProPromo: '查看 30天 $10 Pro 会员（免广告·关键词）',
    newsletterAllCategories: '全部频道',
    newsletterSubmitIdle: '申请订阅',
    newsletterSubmitUpdate: '保存并发送',
    newsletterSubmitSubscribe: '订阅并发送',
    newsletterSubmitting: '处理中...',
    newsletterPause: '暂停接收',
    newsletterInvalidEmail: '请输入有效的电子邮箱地址。',
    newsletterSuccessFallback: '每日新闻简报订阅已完成。',
    newsletterErrorFallback: '未能完成订阅，请稍后重试。',
    newsletterPausedSuccess: '已暂停接收简报，您可随时重新启用。',
    newsletterPausedError: '未能更新订阅设置。',
    footerTagline: 'H新闻榜 · 韩国主流媒体实时资讯聚合',
    footerCopyrightNotice:
      '所有文章版权归原新闻媒体所有，本服务仅提供摘要与原文链接。',
    footerMembershipFeeNotice:
      '付费会员（30天 $10）的费用并非出售第三方新闻文章本身，而是用于 AI 摘要、关键词过滤、免广告及行情联动等便捷功能的服务使用费。',
    footerAbout: '服务介绍',
    footerTerms: '使用条款',
    footerPrivacy: '隐私政策',
    footerPartner: '广告合作',
    bizCompanyLabel: '企业名称',
    bizCeoLabel: '代表人',
    bizRegNoLabel: '营业执照号',
    bizEcomNoLabel: '网购备案申报',
    bizAddressLabel: '地址',
    bizEmailLabel: '邮箱',
    bizPhoneLabel: '客服电话',
    bizDomainLabel: '域名',
    bizPendingCeo: '注册后填写',
    bizPendingRegNo: '签发后填写',
    bizPendingEcomNo: '查看申报指南',
    bizPendingAddress: '待填写地址',
    marketBarTitle: '股市指数 · 汇率',
    marketBarAria: '主要股票指数与汇率行情',
    marketRefreshAria: '刷新股市指数',
    marketOpenLabel: '交易中',
    marketClosedLabel: '已收盘',
    marketPrevCloseLabel: '昨收',
    marketRangeLabel: '当日波幅',
    marketTrendLabel: '近期走势',
    marketEconomyNewsBtn: '查看财经新闻',
    marketSearchNewsBtn: '搜索相关新闻',
    marketErrorLabel: '未能加载股市指数。',
    marketRetryLabel: '重试',
    marketNames: {
      kospi: '韩国KOSPI',
      kosdaq: '科斯达克',
      nasdaq: '纳斯达克',
      sp500: '标普500',
      dow: '道琼斯',
      usdkrw: '美元/韩元',
    },
    categories: {
      전체: '全部',
      정치: '政治',
      경제: '经济',
      'IT/과학': '科技',
      사회: '社会',
    },
  },
  es: {
    brandSuffix: 'NewsChart',
    sinceLabel: '3 dic 2026 SINCE',
    translatingLabel: 'Traduciendo...',
    languageAriaLabel: 'Seleccionar idioma',
    myAccountLabel: 'Mi cuenta',
    closeButton: 'Cerrar',
    closeArticleAria: 'Cerrar artículo',
    fontSizeAria: 'Tamaño de texto',
    viewModeAria: 'Modo de vista',
    categoryNavAria: 'Categorías de noticias',
    categoryTablistAria: 'Elegir sección',
    searchPlaceholder: 'Buscar titulares, resúmenes o medios',
    searchLabel: 'Buscar',
    clearSearchLabel: 'Borrar búsqueda',
    savedButton: 'Guardados',
    membershipButton: 'Membresía Pro',
    proActiveButton: 'Pro Activo',
    adminButton: 'Admin',
    adminAria: 'Gestionar suscriptores',
    loginButton: 'Iniciar sesión',
    loggingInButton: 'Conectando...',
    logoutButton: 'Salir',
    savedTitle: 'Artículos guardados',
    liveNewsSuffix: 'Noticias en vivo',
    totalUnit: 'Total',
    countUnit: '',
    refreshButton: 'Actualizar',
    resetButton: 'Restablecer',
    magazineView: 'Revista',
    chartView: 'Ranking',
    pressLabel: 'Medio',
    allPress: 'Todos los medios',
    latestBriefingHeading: 'Últimos resúmenes',
    realtimeChartTitle: 'Ranking en vivo',
    topLabel: 'TOP',
    headlineTag: 'Portada',
    readMinutesUnit: 'min',
    readFullArticle: 'Leer resumen',
    openOriginalSource: 'Ver artículo original',
    sourcePrefix: 'Fuente',
    publishedPrefix: 'Publicado',
    saveAction: 'Guardar',
    savedAction: 'Guardado',
    fontSizes: { small: 'Pequeño', medium: 'Normal', large: 'Grande' },
    showOriginalToggle: 'Original (KO)',
    showTranslatedToggle: 'Traducido',
    translatingArticleHint: 'Traduciendo artículo...',
    translatingFeedNotice: 'Traduciendo noticias al español...',
    articleTranslateLabel: 'Idioma',
    emptySaved: 'No hay artículos guardados para este filtro.',
    emptySearch: 'No se encontraron artículos.',
    emptyHint: 'Prueba otra palabra clave o vuelve a Todas las categorías.',
    viewAllNews: 'Ver todas las noticias',
    loadingNewsAria: 'Cargando noticias en vivo',
    loadErrorHeading: 'No se pudieron cargar las noticias',
    reloadNewsButton: 'Reintentar',
    exportBriefingButton: 'Exportar resumen (.txt)',
    quotaExceededNotice: 'Cuota diaria gratuita superada; no se pudo actualizar.',
    cloudBookmarkErrorNotice: 'Error al guardar en la nube. Inténtalo de nuevo.',
    watchlistLockedTitle: 'Lista de palabras clave',
    watchlistLockedDesc:
      'Sigue palabras clave en tiempo real y lee sin anuncios con Pro.',
    watchlistViewMembership: 'Ver plan Pro',
    watchlistActiveTitle: 'Lista de seguimiento Pro',
    watchlistPlaceholder: 'Ej: IA, tasas, chips',
    watchlistAddButton: 'Añadir',
    watchlistEmptyHint:
      'Añade palabras clave para ver coincidencias al instante y filtrar noticias.',
    watchlistMaxError: 'Máximo 10 palabras clave permitidas.',
    watchlistQuotaError: 'Cuota diaria gratuita superada.',
    watchlistSaveError: 'No se pudo guardar la palabra clave.',
    watchlistDeleteError: 'No se pudo eliminar la palabra clave.',
    watchlistDeleteAriaSuffix: 'Eliminar',
    briefingTag: 'Resumen diario editorial de HNewsChart',
    briefingHeadingAll: 'Resumen de las noticias clave de hoy',
    briefingHeadingCategorySuffix: ' · Resumen clave',
    briefingFocus: {
      전체: 'Últimas noticias seleccionadas de política, economía, tecnología y sociedad de los principales medios coreanos.',
      정치: 'Movimientos legislativos, diplomacia, seguridad y cambios de política pública para seguir hoy.',
      경제: 'Mercados, divisas, indicadores macro, resultados corporativos y comercio global de un vistazo.',
      'IT/과학':
        'Semiconductores, infraestructura de IA, investigación científica e industria digital.',
      사회: 'Transporte, vivienda, clima, educación y los principales temas cotidianos.',
    },
    briefingMetaPrefix: 'Compara temas y enfoques entre ',
    briefingMetaOutletsSuffix: ' medios y ',
    briefingMetaArticlesSuffix: ' noticias recientes en un solo lugar.',
    trendingKeywordsTitle: 'Palabras clave del momento',
    trendingKeywordsHint: 'Clic para buscar',
    adAriaLabel: 'Espacio publicitario',
    adSlotBadge: 'AD · Espacio patrocinado',
    adSlotSub: 'Área integrada con Google AdSense y socios',
    adSlotDesc:
      'Patrocinios y anuncios orientados a lectores de negocios, finanzas y tecnología.',
    adSlotCta: 'Publicidad',
    adUploadCta: 'Subir anuncio',
    adEditCta: 'Gestionar anuncio',
    adSponsoredLabel: 'AD · Patrocinado',
    adOpenLinkCta: 'Ver más',
    adVideoLabel: 'AD · Video patrocinado',
    adYoutubeLabel: 'AD · Patrocinio YouTube',
    aiBriefButton: 'Resumen clave con IA',
    aiBriefLoading: 'Generando resumen con IA...',
    aiBriefTitle: 'Resumen IA',
    kakaoShareButton: 'KakaoTalk',
    kakaoShareAria: 'Compartir por KakaoTalk',
    newsletterAriaLabel: 'Suscripción al resumen diario',
    newsletterTag: 'Boletín diario de HNewsChart',
    newsletterProBadge: 'Prioridad Pro activa',
    newsletterBasicBadge: 'Plan Básico',
    newsletterDbSubscribedPrefix: 'Suscrito',
    newsletterDbPaused: 'En pausa',
    newsletterDbConnected: 'Cuenta vinculada',
    newsletterHeading: 'Recibe cada día el TOP 5 de noticias por correo',
    newsletterDesc:
      'El resumen básico es gratis. Con Pro obtienes lectura sin anuncios, alertas de palabras clave y exportación.',
    newsletterGoogleSave: 'Inicia sesión con Google para guardar tus suscripciones',
    newsletterGoogleConnecting: 'Conectando con Google...',
    newsletterProManage: 'Gestionar plan Pro',
    newsletterProPromo: 'Ver plan Pro ($10/30d · Sin anuncios)',
    newsletterAllCategories: 'Todas',
    newsletterSubmitIdle: 'Suscribirse',
    newsletterSubmitUpdate: 'Guardar y enviar',
    newsletterSubmitSubscribe: 'Suscribir y enviar',
    newsletterSubmitting: 'Enviando...',
    newsletterPause: 'Pausar',
    newsletterInvalidEmail: 'Introduce un correo electrónico válido.',
    newsletterSuccessFallback: 'Suscripción completada.',
    newsletterErrorFallback: 'No se pudo completar la suscripción.',
    newsletterPausedSuccess: 'Envío pausado. Puedes reactivarlo cuando quieras.',
    newsletterPausedError: 'No se pudo actualizar la suscripción.',
    footerTagline: 'HNewsChart · Curación de noticias en tiempo real',
    footerCopyrightNotice:
      'Los derechos de autor pertenecen a cada medio original.',
    footerMembershipFeeNotice:
      'La tarifa Pro ($10/30d) cubre funciones de IA, filtros, lectura sin anuncios y mercado, no la venta de artículos externos.',
    footerAbout: 'Acerca de',
    footerTerms: 'Términos',
    footerPrivacy: 'Privacidad',
    footerPartner: 'Publicidad',
    bizCompanyLabel: 'Empresa',
    bizCeoLabel: 'Representante',
    bizRegNoLabel: 'Reg. mercantil',
    bizEcomNoLabel: 'Reg. comercio electrónico',
    bizAddressLabel: 'Dirección',
    bizEmailLabel: 'Correo',
    bizPhoneLabel: 'Atención',
    bizDomainLabel: 'Dominio',
    bizPendingCeo: 'Pendiente de registro',
    bizPendingRegNo: 'Pendiente de emisión',
    bizPendingEcomNo: 'Ver guía de registro',
    bizPendingAddress: 'Dirección pendiente',
    marketBarTitle: 'Bolsas y Divisas',
    marketBarAria: 'Principales índices bursátiles y divisas',
    marketRefreshAria: 'Actualizar índices',
    marketOpenLabel: 'Abierto',
    marketClosedLabel: 'Cerrado',
    marketPrevCloseLabel: 'Cierre ant.',
    marketRangeLabel: 'Rango diario',
    marketTrendLabel: 'Tendencia reciente',
    marketEconomyNewsBtn: 'Noticias de Economía',
    marketSearchNewsBtn: 'Buscar noticias',
    marketErrorLabel: 'No se pudieron cargar los índices.',
    marketRetryLabel: 'Reintentar',
    marketNames: {
      kospi: 'KOSPI',
      kosdaq: 'KOSDAQ',
      nasdaq: 'NASDAQ',
      sp500: 'S&P 500',
      dow: 'Dow Jones',
      usdkrw: 'USD/KRW',
    },
    categories: {
      전체: 'Todo',
      정치: 'Política',
      경제: 'Economía',
      'IT/과학': 'Tecnología',
      사회: 'Sociedad',
    },
  },
  fr: {
    brandSuffix: 'NewsChart',
    sinceLabel: '3 déc. 2026 SINCE',
    translatingLabel: 'Traduction...',
    languageAriaLabel: 'Choisir la langue',
    myAccountLabel: 'Mon compte',
    closeButton: 'Fermer',
    closeArticleAria: "Fermer l'article",
    fontSizeAria: 'Taille du texte',
    viewModeAria: "Mode d'affichage",
    categoryNavAria: 'Catégories',
    categoryTablistAria: 'Choisir une rubrique',
    searchPlaceholder: 'Rechercher titres, résumés ou médias',
    searchLabel: 'Rechercher',
    clearSearchLabel: 'Effacer',
    savedButton: 'Enregistrés',
    membershipButton: 'Offre Pro',
    proActiveButton: 'Pro Actif',
    adminButton: 'Admin',
    adminAria: 'Gérer les abonnés',
    loginButton: 'Connexion',
    loggingInButton: 'Connexion...',
    logoutButton: 'Déconnexion',
    savedTitle: 'Articles enregistrés',
    liveNewsSuffix: 'Actualités en direct',
    totalUnit: 'Total',
    countUnit: '',
    refreshButton: 'Actualiser',
    resetButton: 'Réinitialiser',
    magazineView: 'Magazine',
    chartView: 'Classement',
    pressLabel: 'Média',
    allPress: 'Tous les médias',
    latestBriefingHeading: 'Derniers briefings',
    realtimeChartTitle: 'Classement en direct',
    topLabel: 'TOP',
    headlineTag: 'À la une',
    readMinutesUnit: 'min',
    readFullArticle: 'Lire le résumé',
    openOriginalSource: 'Lire la source originale',
    sourcePrefix: 'Source',
    publishedPrefix: 'Publié',
    saveAction: 'Enregistrer',
    savedAction: 'Enregistré',
    fontSizes: { small: 'Petit', medium: 'Normal', large: 'Grand' },
    showOriginalToggle: 'Original (KO)',
    showTranslatedToggle: 'Traduit',
    translatingArticleHint: 'Traduction en cours...',
    translatingFeedNotice: 'Traduction des articles en français...',
    articleTranslateLabel: 'Langue',
    emptySaved: 'Aucun article enregistré ne correspond.',
    emptySearch: 'Aucun article trouvé.',
    emptyHint: 'Essayez un autre mot-clé ou revenez à Tout.',
    viewAllNews: 'Voir toutes les actualités',
    loadingNewsAria: 'Chargement des actualités',
    loadErrorHeading: 'Impossible de charger les actualités',
    reloadNewsButton: 'Réessayer',
    exportBriefingButton: 'Exporter (.txt)',
    quotaExceededNotice: 'Quota quotidien dépassé ; mise à jour impossible.',
    cloudBookmarkErrorNotice: 'Erreur de sauvegarde cloud. Réessayez.',
    watchlistLockedTitle: 'Suivi de mots-clés',
    watchlistLockedDesc:
      "Suivez des mots-clés en direct et lisez sans publicité avec l'offre Pro.",
    watchlistViewMembership: "Voir l'offre Pro",
    watchlistActiveTitle: 'Suivi de mots-clés Pro',
    watchlistPlaceholder: 'Ex : IA, taux, puces',
    watchlistAddButton: 'Ajouter',
    watchlistEmptyHint:
      'Ajoutez des mots-clés pour suivre les articles correspondants en temps réel.',
    watchlistMaxError: 'Maximum 10 mots-clés autorisés.',
    watchlistQuotaError: 'Quota quotidien gratuit dépassé.',
    watchlistSaveError: "Impossible d'enregistrer le mot-clé.",
    watchlistDeleteError: 'Impossible de supprimer le mot-clé.',
    watchlistDeleteAriaSuffix: 'Supprimer',
    briefingTag: 'Briefing quotidien éditorial HNewsChart',
    briefingHeadingAll: "Synthèse de l'actualité du jour",
    briefingHeadingCategorySuffix: ' · Briefing essentiel',
    briefingFocus: {
      전체: 'Sélection en direct de la politique, économie, tech/science et société des grands médias coréens.',
      정치: 'Activité parlementaire, diplomatie, sécurité et politiques publiques du jour.',
      경제: 'Marchés, devises, indicateurs macro, résultats et échanges commerciaux.',
      'IT/과학':
        "Semi-conducteurs, infrastructures d'IA, recherche scientifique et plateformes numériques.",
      사회: 'Transports, logement, climat, éducation et enjeux de société.',
    },
    briefingMetaPrefix: 'Comparez les sujets clés parmi ',
    briefingMetaOutletsSuffix: ' médias et ',
    briefingMetaArticlesSuffix: ' dépêches récentes.',
    trendingKeywordsTitle: 'Mots-clés tendance',
    trendingKeywordsHint: 'Cliquer pour rechercher',
    adAriaLabel: 'Espace publicitaire',
    adSlotBadge: 'AD · Emplacement sponsorisé',
    adSlotSub: 'Zone Google AdSense et bannières partenaires',
    adSlotDesc:
      'Annonces et partenariats ciblés affaires, finance et technologie.',
    adSlotCta: 'Partenariats',
    adUploadCta: 'Importer une pub',
    adEditCta: 'Gérer la pub',
    adSponsoredLabel: 'AD · Sponsorisé',
    adOpenLinkCta: 'En savoir plus',
    adVideoLabel: 'AD · Vidéo sponsorisée',
    adYoutubeLabel: 'AD · Sponsor YouTube',
    aiBriefButton: 'Résumé IA en 3 points',
    aiBriefLoading: 'Synthèse IA en cours...',
    aiBriefTitle: 'Synthèse IA',
    kakaoShareButton: 'KakaoTalk',
    kakaoShareAria: 'Partager sur KakaoTalk',
    newsletterAriaLabel: 'Abonnement au briefing quotidien',
    newsletterTag: 'Lettre quotidienne HNewsChart',
    newsletterProBadge: 'Priorité Pro active',
    newsletterBasicBadge: 'Offre Basic',
    newsletterDbSubscribedPrefix: 'Abonné',
    newsletterDbPaused: 'En pause',
    newsletterDbConnected: 'Compte lié',
    newsletterHeading: 'Recevez chaque jour le TOP 5 par e-mail',
    newsletterDesc:
      "Le briefing de base est gratuit. L'offre Pro inclut la lecture sans pub, la veille par mots-clés et l'export.",
    newsletterGoogleSave: 'Connexion Google pour sauvegarder vos abonnements',
    newsletterGoogleConnecting: 'Connexion Google...',
    newsletterProManage: "Gérer l'offre Pro",
    newsletterProPromo: "Voir l'offre Pro (10 $/30j · Sans pub)",
    newsletterAllCategories: 'Toutes rubriques',
    newsletterSubmitIdle: "S'abonner",
    newsletterSubmitUpdate: 'Enregistrer et envoyer',
    newsletterSubmitSubscribe: "S'abonner et envoyer",
    newsletterSubmitting: 'Envoi...',
    newsletterPause: 'Suspendre',
    newsletterInvalidEmail: 'Veuillez saisir une adresse e-mail valide.',
    newsletterSuccessFallback: 'Abonnement confirmé.',
    newsletterErrorFallback: "Impossible de finaliser l'abonnement.",
    newsletterPausedSuccess: 'Envoi suspendu. Réactivable à tout moment.',
    newsletterPausedError: "Impossible de modifier l'abonnement.",
    footerTagline: 'HNewsChart · Curation de presse en temps réel',
    footerCopyrightNotice:
      'Les droits d’auteur appartiennent à chaque média source.',
    footerMembershipFeeNotice:
      'L’abonnement Pro (10 $/30j) couvre les fonctions IA, filtres, lecture sans pub et marchés, et non la vente d’articles tiers.',
    footerAbout: 'À propos',
    footerTerms: 'Conditions',
    footerPrivacy: 'Confidentialité',
    footerPartner: 'Partenariats',
    bizCompanyLabel: 'Société',
    bizCeoLabel: 'Dirigeant',
    bizRegNoLabel: 'N° immatriculation',
    bizEcomNoLabel: 'Déclaration e-commerce',
    bizAddressLabel: 'Adresse',
    bizEmailLabel: 'E-mail',
    bizPhoneLabel: 'Support',
    bizDomainLabel: 'Domaine',
    bizPendingCeo: 'En attente d’enregistrement',
    bizPendingRegNo: 'En attente de délivrance',
    bizPendingEcomNo: 'Guide de déclaration',
    bizPendingAddress: 'Adresse à compléter',
    marketBarTitle: 'Marchés & Devises',
    marketBarAria: 'Principaux indices boursiers et devises',
    marketRefreshAria: 'Actualiser les indices',
    marketOpenLabel: 'Ouvert',
    marketClosedLabel: 'Fermé',
    marketPrevCloseLabel: 'Clôture préc.',
    marketRangeLabel: 'Plage du jour',
    marketTrendLabel: 'Tendance récente',
    marketEconomyNewsBtn: 'Actualités Économie',
    marketSearchNewsBtn: 'Rechercher',
    marketErrorLabel: 'Impossible de charger les indices.',
    marketRetryLabel: 'Réessayer',
    marketNames: {
      kospi: 'KOSPI',
      kosdaq: 'KOSDAQ',
      nasdaq: 'NASDAQ',
      sp500: 'S&P 500',
      dow: 'Dow Jones',
      usdkrw: 'USD/KRW',
    },
    categories: {
      전체: 'Tout',
      정치: 'Politique',
      경제: 'Économie',
      'IT/과학': 'Tech & Science',
      사회: 'Société',
    },
  },
  de: {
    brandSuffix: 'NewsChart',
    sinceLabel: '3. Dez. 2026 SINCE',
    translatingLabel: 'Übersetzen...',
    languageAriaLabel: 'Sprache wählen',
    myAccountLabel: 'Konto',
    closeButton: 'Schließen',
    closeArticleAria: 'Artikel schließen',
    fontSizeAria: 'Textgröße',
    viewModeAria: 'Ansicht wählen',
    categoryNavAria: 'Nachrichtenkategorien',
    categoryTablistAria: 'Ressort wählen',
    searchPlaceholder: 'Schlagzeilen, Themen oder Medien suchen',
    searchLabel: 'Suchen',
    clearSearchLabel: 'Löschen',
    savedButton: 'Gespeichert',
    membershipButton: 'Pro-Abo',
    proActiveButton: 'Pro Aktiv',
    adminButton: 'Admin',
    adminAria: 'Abonnenten verwalten',
    loginButton: 'Anmelden',
    loggingInButton: 'Anmelden...',
    logoutButton: 'Abmelden',
    savedTitle: 'Gespeicherte Artikel',
    liveNewsSuffix: 'Live-Nachrichten',
    totalUnit: 'Gesamt',
    countUnit: '',
    refreshButton: 'Aktualisieren',
    resetButton: 'Zurücksetzen',
    magazineView: 'Magazin',
    chartView: 'Charts',
    pressLabel: 'Medium',
    allPress: 'Alle Medien',
    latestBriefingHeading: 'Aktuelle Briefings',
    realtimeChartTitle: 'Live-Nachrichten-Chart',
    topLabel: 'TOP',
    headlineTag: 'Schlagzeile',
    readMinutesUnit: 'Min.',
    readFullArticle: 'Artikel lesen',
    openOriginalSource: 'Originalartikel öffnen',
    sourcePrefix: 'Quelle',
    publishedPrefix: 'Stand',
    saveAction: 'Merken',
    savedAction: 'Gemerkt',
    fontSizes: { small: 'Klein', medium: 'Normal', large: 'Groß' },
    showOriginalToggle: 'Original (KO)',
    showTranslatedToggle: 'Übersetzt',
    translatingArticleHint: 'Artikel wird übersetzt...',
    translatingFeedNotice: 'Nachrichtenartikel werden ins Deutsche übersetzt...',
    articleTranslateLabel: 'Sprache',
    emptySaved: 'Keine gespeicherten Artikel gefunden.',
    emptySearch: 'Keine passenden Artikel gefunden.',
    emptyHint: 'Anderes Stichwort eingeben oder alle Kategorien anzeigen.',
    viewAllNews: 'Alle Nachrichten',
    loadingNewsAria: 'Live-Nachrichten werden geladen',
    loadErrorHeading: 'Nachrichten konnten nicht geladen werden',
    reloadNewsButton: 'Erneut laden',
    exportBriefingButton: 'Briefing exportieren (.txt)',
    quotaExceededNotice: 'Tageskontingent überschritten; Speichern fehlgeschlagen.',
    cloudBookmarkErrorNotice: 'Cloud-Fehler. Bitte erneut versuchen.',
    watchlistLockedTitle: 'Stichwort-Watchlist',
    watchlistLockedDesc:
      'Echtzeit-Stichwortsuche und werbefreies Lesen sind im Pro-Abo enthalten.',
    watchlistViewMembership: 'Pro-Abo ansehen',
    watchlistActiveTitle: 'Pro Stichwort-Watchlist',
    watchlistPlaceholder: 'z. B. KI, Zinsen, Chips',
    watchlistAddButton: 'Hinzufügen',
    watchlistEmptyHint:
      'Fügen Sie Stichwörter hinzu, um passende Eilmeldungen sofort zu filtern.',
    watchlistMaxError: 'Maximal 10 Stichwörter möglich.',
    watchlistQuotaError: 'Tageskontingent überschritten.',
    watchlistSaveError: 'Stichwort konnte nicht gespeichert werden.',
    watchlistDeleteError: 'Stichwort konnte nicht gelöscht werden.',
    watchlistDeleteAriaSuffix: 'Entfernen',
    briefingTag: 'HNewsChart Redaktions-Briefing',
    briefingHeadingAll: 'Tagesübersicht der wichtigsten Themen',
    briefingHeadingCategorySuffix: ' · Themen-Briefing',
    briefingFocus: {
      전체: 'Kuratierte Eilmeldungen aus Politik, Wirtschaft, Tech & Wissenschaft sowie Gesellschaft.',
      정치: 'Parlament, Außenpolitik, Sicherheit und Regierungsentscheidungen im Überblick.',
      경제: 'Börse, Wechselkurse, Konjunkturdaten, Unternehmenszahlen und Handel.',
      'IT/과학':
        'Halbleiter- und KI-Infrastruktur, Spitzenforschung und Plattform-Ökonomie.',
      사회: 'Verkehr, Wohnen, Klima, Bildung und gesellschaftliche Debatten.',
    },
    briefingMetaPrefix: 'Vergleichen Sie Themen über ',
    briefingMetaOutletsSuffix: ' Medien und ',
    briefingMetaArticlesSuffix: ' aktuelle Berichte.',
    trendingKeywordsTitle: 'Aktuelle Trend-Stichwörter',
    trendingKeywordsHint: 'Klicken zum Suchen',
    adAriaLabel: 'Werbung und Sponsoring',
    adSlotBadge: 'AD · Sponsor-Platzierung',
    adSlotSub: 'Google AdSense & Partnerbanner-Bereich',
    adSlotDesc:
      'Zielgerichtete Sponsorings und Display-Anzeigen für Wirtschaft und Tech.',
    adSlotCta: 'Werbeinfos',
    adUploadCta: 'Anzeige hochladen',
    adEditCta: 'Anzeige verwalten',
    adSponsoredLabel: 'AD · Gesponsert',
    adOpenLinkCta: 'Mehr erfahren',
    adVideoLabel: 'AD · Gesponsertes Video',
    adYoutubeLabel: 'AD · YouTube-Sponsor',
    aiBriefButton: 'KI-3-Punkte-Zusammenfassung',
    aiBriefLoading: 'KI erstellt Zusammenfassung...',
    aiBriefTitle: 'KI-Briefing',
    kakaoShareButton: 'KakaoTalk',
    kakaoShareAria: 'Über KakaoTalk teilen',
    newsletterAriaLabel: 'Newsletter-Abonnement',
    newsletterTag: 'HNewsChart Tages-Briefing',
    newsletterProBadge: 'Pro-Priorität aktiv',
    newsletterBasicBadge: 'Basic-Tarif',
    newsletterDbSubscribedPrefix: 'Abonniert',
    newsletterDbPaused: 'Pausiert',
    newsletterDbConnected: 'Konto verknüpft',
    newsletterHeading: 'Die TOP 5 Nachrichten täglich per E-Mail erhalten',
    newsletterDesc:
      'Basis-Briefing kostenlos. Mit Pro erhalten Sie werbefreies Lesen, Watchlist und Export.',
    newsletterGoogleSave: 'Mit Google anmelden und Abos dauerhaft speichern',
    newsletterGoogleConnecting: 'Google wird verbunden...',
    newsletterProManage: 'Pro-Abo verwalten',
    newsletterProPromo: 'Pro-Abo ansehen (10 $/30T · Werbefrei)',
    newsletterAllCategories: 'Alle Ressorts',
    newsletterSubmitIdle: 'Abonnieren',
    newsletterSubmitUpdate: 'Speichern & Senden',
    newsletterSubmitSubscribe: 'Abonnieren & Senden',
    newsletterSubmitting: 'Wird gesendet...',
    newsletterPause: 'Pausieren',
    newsletterInvalidEmail: 'Bitte gültige E-Mail-Adresse eingeben.',
    newsletterSuccessFallback: 'Abonnement bestätigt.',
    newsletterErrorFallback: 'Abonnement fehlgeschlagen.',
    newsletterPausedSuccess: 'Zustellung pausiert. Jederzeit reaktivierbar.',
    newsletterPausedError: 'Einstellung konnte nicht geändert werden.',
    footerTagline: 'HNewsChart · Echtzeit-Nachrichten-Kuration',
    footerCopyrightNotice:
      'Alle Urheberrechte liegen bei den jeweiligen Originalverlagen.',
    footerMembershipFeeNotice:
      'Der Pro-Beitrag (10 $/30T) gilt für KI-Zusammenfassungen, Filter, werbefreies Lesen und Börsentools — nicht für externe Artikel.',
    footerAbout: 'Über uns',
    footerTerms: 'AGB',
    footerPrivacy: 'Datenschutz',
    footerPartner: 'Werbung',
    bizCompanyLabel: 'Firma',
    bizCeoLabel: 'Vertretung',
    bizRegNoLabel: 'Registernummer',
    bizEcomNoLabel: 'E-Commerce-Meldung',
    bizAddressLabel: 'Adresse',
    bizEmailLabel: 'E-Mail',
    bizPhoneLabel: 'Kontakt',
    bizDomainLabel: 'Domain',
    bizPendingCeo: 'Nach Registrierung',
    bizPendingRegNo: 'Nach Ausstellung',
    bizPendingEcomNo: 'Anmelde-Leitfaden',
    bizPendingAddress: 'Adresse folgt',
    marketBarTitle: 'Börsen & Devisen',
    marketBarAria: 'Wichtige Aktienindizes und Wechselkurse',
    marketRefreshAria: 'Kurse aktualisieren',
    marketOpenLabel: 'Geöffnet',
    marketClosedLabel: 'Geschlossen',
    marketPrevCloseLabel: 'Vortag',
    marketRangeLabel: 'Tagesspanne',
    marketTrendLabel: 'Verlauf',
    marketEconomyNewsBtn: 'Wirtschaftsnews',
    marketSearchNewsBtn: 'Artikel suchen',
    marketErrorLabel: 'Börsendaten konnten nicht geladen werden.',
    marketRetryLabel: 'Erneut laden',
    marketNames: {
      kospi: 'KOSPI',
      kosdaq: 'KOSDAQ',
      nasdaq: 'NASDAQ',
      sp500: 'S&P 500',
      dow: 'Dow Jones',
      usdkrw: 'USD/KRW',
    },
    categories: {
      전체: 'Alle',
      정치: 'Politik',
      경제: 'Wirtschaft',
      'IT/과학': 'IT & Wissen',
      사회: 'Gesellschaft',
    },
  },
  vi: {
    brandSuffix: 'NewsChart',
    sinceLabel: '03/12/2026 SINCE',
    translatingLabel: 'Đang dịch...',
    languageAriaLabel: 'Chọn ngôn ngữ',
    myAccountLabel: 'Tài khoản',
    closeButton: 'Đóng',
    closeArticleAria: 'Đóng bài viết',
    fontSizeAria: 'Cỡ chữ',
    viewModeAria: 'Chế độ xem',
    categoryNavAria: 'Danh mục tin tức',
    categoryTablistAria: 'Chọn chuyên mục',
    searchPlaceholder: 'Tìm tiêu đề, tóm tắt hoặc tòa soạn',
    searchLabel: 'Tìm kiếm',
    clearSearchLabel: 'Xóa',
    savedButton: 'Đã lưu',
    membershipButton: 'Gói Pro',
    proActiveButton: 'Đang dùng Pro',
    adminButton: 'Quản trị',
    adminAria: 'Quản lý người đăng ký',
    loginButton: 'Đăng nhập',
    loggingInButton: 'Đang kết nối...',
    logoutButton: 'Đăng xuất',
    savedTitle: 'Bài viết đã lưu',
    liveNewsSuffix: 'Tin tức trực tiếp',
    totalUnit: 'Tổng',
    countUnit: 'tin',
    refreshButton: 'Làm mới',
    resetButton: 'Đặt lại',
    magazineView: 'Tạp chí',
    chartView: 'Bảng xếp hạng',
    pressLabel: 'Tòa soạn',
    allPress: 'Tất cả tòa soạn',
    latestBriefingHeading: 'Tóm tắt mới nhất theo chuyên mục',
    realtimeChartTitle: 'Bảng xếp hạng tin nóng',
    topLabel: 'TOP',
    headlineTag: 'Tiêu điểm',
    readMinutesUnit: 'phút đọc',
    readFullArticle: 'Xem chi tiết',
    openOriginalSource: 'Đọc bài gốc',
    sourcePrefix: 'Nguồn',
    publishedPrefix: 'Đăng',
    saveAction: 'Lưu tin',
    savedAction: 'Đã lưu',
    fontSizes: { small: 'Nhỏ', medium: 'Vừa', large: 'Lớn' },
    showOriginalToggle: 'Bản gốc (KO)',
    showTranslatedToggle: 'Bản dịch',
    translatingArticleHint: 'Đang dịch bài viết...',
    translatingFeedNotice: 'Đang dịch các bài báo sang tiếng Việt...',
    articleTranslateLabel: 'Ngôn ngữ',
    emptySaved: 'Không có bài đã lưu phù hợp.',
    emptySearch: 'Không tìm thấy bài viết phù hợp.',
    emptyHint: 'Hãy thử từ khóa khác hoặc quay lại mục Tất cả.',
    viewAllNews: 'Xem tất cả tin tức',
    loadingNewsAria: 'Đang tải tin tức trực tiếp',
    loadErrorHeading: 'Không thể tải tin tức trực tiếp',
    reloadNewsButton: 'Tải lại',
    exportBriefingButton: 'Xuất tóm tắt (.txt)',
    quotaExceededNotice: 'Đã vượt hạn mức miễn phí hàng ngày.',
    cloudBookmarkErrorNotice: 'Lỗi lưu trữ đám mây. Vui lòng thử lại.',
    watchlistLockedTitle: 'Danh sách từ khóa theo dõi',
    watchlistLockedDesc:
      'Theo dõi từ khóa theo thời gian thực và đọc không quảng cáo với gói Pro.',
    watchlistViewMembership: 'Xem gói Pro',
    watchlistActiveTitle: 'Từ khóa theo dõi Pro',
    watchlistPlaceholder: 'VD: AI, lãi suất, chip',
    watchlistAddButton: 'Thêm',
    watchlistEmptyHint:
      'Thêm từ khóa để xem số lượng tin khớp và lọc tin nóng ngay lập tức.',
    watchlistMaxError: 'Chỉ được lưu tối đa 10 từ khóa.',
    watchlistQuotaError: 'Đã vượt hạn mức miễn phí hàng ngày.',
    watchlistSaveError: 'Không thể lưu từ khóa.',
    watchlistDeleteError: 'Không thể xóa từ khóa.',
    watchlistDeleteAriaSuffix: 'Xóa',
    briefingTag: 'Điểm tin biên tập hàng ngày HNewsChart',
    briefingHeadingAll: 'Tóm tắt dòng chảy tin tức hôm nay',
    briefingHeadingCategorySuffix: ' · Điểm tin trọng tâm',
    briefingFocus: {
      전체: 'Tổng hợp tin nóng mới nhất về chính trị, kinh tế, công nghệ và xã hội từ các báo lớn Hàn Quốc.',
      정치: 'Diễn biến nghị trường, ngoại giao, an ninh và chính sách công nổi bật hôm nay.',
      경제: 'Thị trường chứng khoán, tỷ giá, chỉ số vĩ mô, kết quả kinh doanh và thương mại.',
      'IT/과학': 'Bán dẫn, hạ tầng AI, nghiên cứu khoa học và chuyển dịch ngành nền tảng.',
      사회: 'Giao thông, nhà ở, khí hậu, giáo dục và các vấn đề dân sinh trọng tâm.',
    },
    briefingMetaPrefix: 'So sánh từ khóa và góc nhìn từ ',
    briefingMetaOutletsSuffix: ' cơ quan báo chí với ',
    briefingMetaArticlesSuffix: ' bản tin mới nhất.',
    trendingKeywordsTitle: 'Từ khóa nổi bật',
    trendingKeywordsHint: 'Nhấn để tìm',
    adAriaLabel: 'Thông tin tài trợ và quảng cáo',
    adSlotBadge: 'AD · Vị trí tài trợ',
    adSlotSub: 'Khu vực Google AdSense và đối tác',
    adSlotDesc:
      'Hiển thị quảng cáo và tài trợ thương hiệu kinh doanh, tài chính, công nghệ.',
    adSlotCta: 'Quảng cáo',
    adUploadCta: 'Tải lên quảng cáo',
    adEditCta: 'Quản lý quảng cáo',
    adSponsoredLabel: 'AD · Tài trợ',
    adOpenLinkCta: 'Xem thêm',
    adVideoLabel: 'AD · Video tài trợ',
    adYoutubeLabel: 'AD · Tài trợ YouTube',
    aiBriefButton: 'Tóm tắt AI 3 ý chính',
    aiBriefLoading: 'AI đang phân tích bài viết...',
    aiBriefTitle: 'Tóm tắt AI',
    kakaoShareButton: 'KakaoTalk',
    kakaoShareAria: 'Chia sẻ qua KakaoTalk',
    newsletterAriaLabel: 'Đăng ký bản tin hàng ngày',
    newsletterTag: 'Bản tin hàng ngày HNewsChart',
    newsletterProBadge: 'Ưu tiên Pro đang bật',
    newsletterBasicBadge: 'Gói Cơ bản',
    newsletterDbSubscribedPrefix: 'Đang đăng ký',
    newsletterDbPaused: 'Đã tạm dừng',
    newsletterDbConnected: 'Đã liên kết',
    newsletterHeading: 'Nhận điểm tin TOP 5 mỗi ngày qua email',
    newsletterDesc:
      'Bản tin cơ bản miễn phí. Gói Pro hỗ trợ đọc không quảng cáo, theo dõi từ khóa và xuất bản tin.',
    newsletterGoogleSave: 'Đăng nhập Google để lưu đồng bộ đăng ký',
    newsletterGoogleConnecting: 'Đang kết nối Google...',
    newsletterProManage: 'Quản lý gói Pro',
    newsletterProPromo: 'Xem gói Pro ($10/30 ngày · Không quảng cáo)',
    newsletterAllCategories: 'Tất cả chuyên mục',
    newsletterSubmitIdle: 'Đăng ký',
    newsletterSubmitUpdate: 'Lưu & Gửi',
    newsletterSubmitSubscribe: 'Đăng ký & Gửi',
    newsletterSubmitting: 'Đang gửi...',
    newsletterPause: 'Tạm dừng',
    newsletterInvalidEmail: 'Vui lòng nhập địa chỉ email hợp lệ.',
    newsletterSuccessFallback: 'Đăng ký nhận bản tin thành công.',
    newsletterErrorFallback: 'Không thể hoàn tất đăng ký.',
    newsletterPausedSuccess: 'Đã tạm dừng nhận tin. Bạn có thể bật lại bất cứ lúc nào.',
    newsletterPausedError: 'Không thể cập nhật cài đặt.',
    footerTagline: 'HNewsChart · Tổng hợp tin tức Hàn Quốc thời gian thực',
    footerCopyrightNotice:
      'Bản quyền bài viết thuộc về các cơ quan báo chí gốc.',
    footerMembershipFeeNotice:
      'Phí gói Pro ($10/30 ngày) là phí dịch vụ cho tóm tắt AI, lọc từ khóa, không quảng cáo và chứng khoán, không phải bán bài báo gốc.',
    footerAbout: 'Giới thiệu',
    footerTerms: 'Điều khoản',
    footerPrivacy: 'Bảo mật',
    footerPartner: 'Quảng cáo',
    bizCompanyLabel: 'Đơn vị',
    bizCeoLabel: 'Đại diện',
    bizRegNoLabel: 'Mã số ĐKKD',
    bizEcomNoLabel: 'Đăng ký TMĐT',
    bizAddressLabel: 'Địa chỉ',
    bizEmailLabel: 'Email',
    bizPhoneLabel: 'Hỗ trợ',
    bizDomainLabel: 'Tên miền',
    bizPendingCeo: 'Đang cập nhật',
    bizPendingRegNo: 'Đang chờ cấp',
    bizPendingEcomNo: 'Xem hướng dẫn ĐK',
    bizPendingAddress: 'Đang cập nhật địa chỉ',
    marketBarTitle: 'Chứng khoán & Tỷ giá',
    marketBarAria: 'Các chỉ số chứng khoán và tỷ giá chính',
    marketRefreshAria: 'Làm mới chỉ số thị trường',
    marketOpenLabel: 'Đang mở',
    marketClosedLabel: 'Đóng cửa',
    marketPrevCloseLabel: 'Đóng cửa trước',
    marketRangeLabel: 'Biên độ ngày',
    marketTrendLabel: 'Xu hướng gần đây',
    marketEconomyNewsBtn: 'Xem tin Kinh tế',
    marketSearchNewsBtn: 'Tìm tin liên quan',
    marketErrorLabel: 'Không thể tải dữ liệu chứng khoán.',
    marketRetryLabel: 'Thử lại',
    marketNames: {
      kospi: 'KOSPI',
      kosdaq: 'KOSDAQ',
      nasdaq: 'NASDAQ',
      sp500: 'S&P 500',
      dow: 'Dow Jones',
      usdkrw: 'USD/KRW',
    },
    categories: {
      전체: 'Tất cả',
      정치: 'Chính trị',
      경제: 'Kinh tế',
      'IT/과학': 'Công nghệ',
      사회: 'Xã hội',
    },
  },
};

export function formatPublishedAtLocalized(
  minutesAgo: number,
  fallbackLabel: string,
  lang: SupportedLanguage
): string {
  if (lang === 'ko') return fallbackLabel;
  if (!Number.isFinite(minutesAgo) || minutesAgo <= 0) return fallbackLabel;

  if (minutesAgo < 60) {
    const m = Math.max(1, Math.floor(minutesAgo));
    switch (lang) {
      case 'en':
        return `${m}m ago`;
      case 'ja':
        return `${m}分前`;
      case 'zh':
        return `${m}分钟前`;
      case 'es':
        return `hace ${m} min`;
      case 'fr':
        return `il y a ${m} min`;
      case 'de':
        return `vor ${m} Min.`;
      case 'vi':
        return `${m} phút trước`;
    }
  }

  const hours = Math.floor(minutesAgo / 60);
  if (hours < 24) {
    switch (lang) {
      case 'en':
        return `${hours}h ago`;
      case 'ja':
        return `${hours}時間前`;
      case 'zh':
        return `${hours}小时前`;
      case 'es':
        return `hace ${hours} h`;
      case 'fr':
        return `il y a ${hours} h`;
      case 'de':
        return `vor ${hours} Std.`;
      case 'vi':
        return `${hours} giờ trước`;
    }
  }

  const days = Math.floor(hours / 24);
  if (days < 7) {
    switch (lang) {
      case 'en':
        return `${days}d ago`;
      case 'ja':
        return `${days}日前`;
      case 'zh':
        return `${days}天前`;
      case 'es':
        return `hace ${days} d`;
      case 'fr':
        return `il y a ${days} j`;
      case 'de':
        return `vor ${days} T.`;
      case 'vi':
        return `${days} ngày trước`;
    }
  }

  return fallbackLabel;
}

export function formatUpdatedTimeLocalized(
  hhmm: string,
  lang: SupportedLanguage
): string {
  if (!hhmm) return '';
  switch (lang) {
    case 'ko':
      return `${hhmm} 기준`;
    case 'en':
      return `As of ${hhmm}`;
    case 'ja':
      return `${hhmm}現在`;
    case 'zh':
      return `更新于 ${hhmm}`;
    case 'es':
      return `Actualizado ${hhmm}`;
    case 'fr':
      return `À ${hhmm}`;
    case 'de':
      return `Stand ${hhmm}`;
    case 'vi':
      return `Cập nhật ${hhmm}`;
  }
}

export function localizeBusinessField(
  value: string,
  kind: 'ceo' | 'regNo' | 'ecomNo' | 'address',
  t: UIMessages
): string {
  if (kind === 'ceo' && value === '사업자 등록 후 입력') {
    return t.bizPendingCeo;
  }
  if (kind === 'regNo' && value === '사업자등록번호 발급 후 입력') {
    return t.bizPendingRegNo;
  }
  if (kind === 'ecomNo' && value === '통신판매업 신고 후 입력') {
    return t.bizPendingEcomNo;
  }
  if (kind === 'address' && value === '사업장 주소 입력 예정') {
    return t.bizPendingAddress;
  }
  return value;
}
