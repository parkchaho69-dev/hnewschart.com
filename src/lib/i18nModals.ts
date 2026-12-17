import { SupportedLanguage } from './i18n';
import { PolicyDocType } from '../components/PolicyModal';

export interface PolicyModalMessages {
  closeAria: string;
  tabs: Record<PolicyDocType, string>;
  docs: Record<
    PolicyDocType,
    {
      title: string;
      subtitle: string;
      sections: Array<{ heading: string; body: string }>;
    }
  >;
}

export interface MembershipModalMessages {
  title: string;
  subtitle: string;
  closeAria: string;
  activeBannerTitle: string;
  activeAdminNote: string;
  activeDefaultNote: string;
  expiryLabelToss: string;
  expiryLabelStripe: string;
  manageBilling: string;
  openingPortal: string;
  refreshStatus: string;
  basicTag: string;
  basicPrice: string;
  basicUnit: string;
  basicDesc: string;
  basicFeatures: [string, string, string, string];
  basicFooterCurrent: string;
  basicFooterDefault: string;
  proTag: string;
  proPrice: string;
  proUnit: string;
  proDesc: string;
  proFeatures: [string, string, string, string];
  signInToStart: string;
  connectingGoogle: string;
  proAlreadyActive: string;
  payTossIdle: string;
  payTossBusy: string;
  payStripeIdle: string;
  payStripeBusy: string;
  checkoutReadyTitle: string;
  portalReadyTitle: string;
  externalReadyDesc: string;
  moveToCheckout: string;
  openPortal: string;
  openInNewTab: string;
  adminGrantHint: string;
  feeClarificationNote: string;
  invoicesSectionTitle: string;
  viewInvoiceButton: string;
  viewTossReceiptButton: string;
}

export interface EcommerceModalMessages {
  title: string;
  subtitle: string;
  closeAria: string;
  sec1Title: string;
  sec1Desc: string;
  bizNameCeoLabel: string;
  bizRegLabel: string;
  bizEcomLabel: string;
  bizContactLabel: string;
  sec2Title: string;
  readyCountLabel: string;
  sec3Title: string;
  sec4Title: string;
  sec4Desc: string;
  footerNotice: string;
  closeBtn: string;
  goGov24Btn: string;
  docs: Array<{ id: string; title: string; detail: string; badge: string }>;
  steps: Array<{ step: string; title: string; detail: string }>;
}

const EN_POLICY: PolicyModalMessages = {
  closeAria: 'Close modal',
  tabs: {
    about: 'About',
    terms: 'Terms',
    refund: 'Refund Policy',
    privacy: 'Privacy',
    ip: 'IP Protection',
    partner: 'Advertising',
  },
  docs: {
    about: {
      title: 'About HNewsChart',
      subtitle: 'Editorial Curation Standards · TOP 21 Live Chart',
      sections: [
        {
          heading: '1. Real-Time News Curation (TOP 21 Chart)',
          body: 'HNewsChart aggregates live stories across Politics, Economy, Tech & Science, and Society from major Korean media outlets in a clean TOP 21 chart so readers can compare headlines quickly.',
        },
        {
          heading: '2. Copyright & Direct Link-Only Principle',
          body: 'All article copyrights remain with their original publishers and reporters. HNewsChart never publishes or redistributes third-party press photos or article body excerpts—only original SVG illustrations, headlines, publisher attribution, and direct links to the original source.',
        },
        {
          heading: '3. Headline Topic Guide & Market Indices',
          body: 'Live headlines power keyword filtering, headline-only topic orientation, and real-time market index widgets to help readers explore daily news quickly.',
        },
      ],
    },
    terms: {
      title: 'Terms of Service',
      subtitle: 'Effective: Dec 12, 2026 · Copyright-Safe Link Curation Standard',
      sections: [
        {
          heading: 'Article 1 (Purpose)',
          body: 'These terms govern the use of HNewsChart (https://hnewschart.com), including live TOP 21 headline link curation, market indices, bookmarking, and the Pro Membership software service.',
        },
        {
          heading: 'Article 2 (Copyright Protection & Link-Only Principle)',
          body: 'HNewsChart provides headlines, publisher attribution, and direct links to external publisher pages without reproducing or distributing third-party press photos or article body text. All article copyrights belong solely to their original publishers. The Pro Membership fee ($10 / 30 days, VAT incl., settled in KRW at live FX rate for Toss Payments) is a software utility fee for ad-free reading, cloud keyword watchlist (up to 10), and link-only .txt bookmark export—not the sale of third-party news content.',
        },
        {
          heading: 'Article 3 (Pro Membership Payment)',
          body: 'Core news browsing is free. HNewsChart Pro Membership is offered as a 30-day pass ($10, VAT incl., KRW FX-adjusted at checkout) via Toss Payments (Korean cards & easy pay, one-time 30-day pass with no auto-renewal) and activates immediately upon payment approval.',
        },
        {
          heading: 'Article 4 (Withdrawal, Refunds & Service Outage)',
          body: 'Refunds follow the separate Refund Policy in accordance with Korea’s E-Commerce Consumer Protection Act. If paid service is unavailable for 24+ consecutive hours due to our fault, we extend access by 3x the downtime or refund the affected period.',
        },
        {
          heading: 'Article 5 (Copyright Infringement & Takedown Procedure)',
          body: 'If any rights holder believes a headline link, feed listing, or sponsored ad infringes their intellectual property, please email a01063521475@gmail.com or call 010-3298-5125. Upon verification under Article 103 of Korea’s Copyright Act, we will immediately disable or remove the item within 24 hours.',
        },
      ],
    },
    refund: {
      title: 'Refund & Cancellation Policy',
      subtitle: 'HNewsChart Pro Membership ($10 / 30 Days, VAT incl.)',
      sections: [
        {
          heading: '1. Product & Access Period',
          body: 'HNewsChart Pro Membership costs $10 (VAT included; settled in KRW at checkout FX rate via Toss Payments) for 30 days from payment approval. Domestic Toss Payments checkout is a one-time 30-day pass with no automatic renewal.',
        },
        {
          heading: '2. Full Refund (Within 7 Days, Unused)',
          body: 'You may request a 100% full refund within 7 days of payment if Pro features (ad-free reading, cloud watchlist saving, or .txt briefing export) have not been used, or in case of duplicate billing or system errors.',
        },
        {
          heading: '3. Partial Refund After Use',
          body: 'If you cancel after using Pro features, refunds are prorated for remaining days: Actual paid amount ($10 equivalent) minus (paid amount ÷ 30 × days elapsed, ~$0.33/day), rounded in the customer’s favor. Free promotional or admin-granted periods are excluded.',
        },
        {
          heading: '4. How to Request & Processing Time',
          body: 'Email a01063521475@gmail.com or call 010-3298-5125 (Mon–Fri 10:00–18:00 KST) with your account email and order date. Cancellations are processed within 3 business days; card issuers reflect refunds within 3–5 business days.',
        },
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      subtitle: 'Data Protection & Cookies',
      sections: [
        {
          heading: '1. Data Collected & Strict Non-Collection Scope',
          body: 'When browsing without signing in, no personal data is collected or stored on our servers (bookmarks remain solely in browser localStorage). When signing in via email or Google, only your verified email address, display name, saved watchlist keywords, and server-verified Pro membership status are stored; we never collect or store phone numbers, street addresses, birthdates, national IDs, or credit card numbers.',
        },
        {
          heading: '2. Third-Party Advertising & Cookies',
          body: 'Third-party ad networks such as Google AdSense may use cookies to serve relevant ads to free users. You can manage or disable cookies in your browser settings.',
        },
        {
          heading: '3. Retention & Deletion',
          body: 'You can clear local bookmarks anytime or request account deletion through customer support.',
        },
      ],
    },
    ip: {
      title: 'Intellectual Property Protection Policy',
      subtitle: 'Effective: Dec 12, 2026 · Copyright & Content Protection Standards',
      sections: [
        {
          heading: 'Article 1 (Core Principle & Scope)',
          body: 'HNewsChart strictly complies with the Copyright Act, the Unfair Competition Prevention Act, and applicable intellectual property laws. We prohibit the unauthorized reproduction, transmission, display, or redistribution of third-party creative works including news article text, press photographs, videos, graphics, and trademarks.',
        },
        {
          heading: 'Article 2 (Link-Only News Curation & Attribution)',
          body: 'HNewsChart does not publish, store, or distribute third-party press photographs or article body excerpts. Only original in-house SVG editorial artwork, headlines, publisher attribution, and direct links to the original publisher page are provided. All rights to individual news articles belong exclusively to their respective publishers and journalists.',
        },
        {
          heading: 'Article 3 (Bookmarks, Sharing, Exports & AI Topic Guide)',
          body: 'User bookmarks, KakaoTalk sharing, Pro Membership .txt bookmark exports, and AI headline topic guides strictly handle headline titles, publisher names, and original URLs without copying or generating derivative distributions of third-party article bodies or photos.',
        },
        {
          heading: 'Article 4 (Platform IP & Sponsored Ad Rights)',
          body: 'All original UI designs, editorial SVG illustrations, TOP 21 chart layouts, software code, and branding belong to NewsChart (Hnewschart.com). All sponsored banners and videos displayed on the platform must be original works or properly licensed assets with cleared copyright and publicity rights.',
        },
        {
          heading: 'Article 5 (Notice & Immediate Takedown — Copyright Act Art. 103)',
          body: 'Any publisher, copyright holder, or rights owner who believes a link, feed item, or advertisement infringes their rights may submit a takedown request. Upon verification, we immediately disable, remove, or exclude the item from feeds within 24 hours and send confirmation.',
        },
        {
          heading: 'Article 6 (IP Protection Officer & Contact)',
          body: 'Officer: Park Chaho (CEO, NewsChart) / Email: a01063521475@gmail.com / Phone: 010-3298-5125 (Mon–Fri 10:00–18:00 KST).',
        },
      ],
    },
    partner: {
      title: 'Advertising & Partnerships',
      subtitle: 'Display Ads & Brand Sponsorships',
      sections: [
        {
          heading: '1. Google AdSense Integration',
          body: 'Configuring approved AdSense publisher and slot IDs activates live responsive display ads across the main feed for free visitors.',
        },
        {
          heading: '2. Direct Banner & Video Sponsorships',
          body: 'Dedicated sponsorships are available for B2B SaaS, finance, and technology brands targeting Korean news readers.',
        },
        {
          heading: '3. Support & Inquiries',
          body: 'Contact customer support for outlet requests, membership billing/refund inquiries, or partnership proposals.',
        },
      ],
    },
  },
};

export const POLICY_MODAL_MESSAGES: Record<
  SupportedLanguage,
  PolicyModalMessages
> = {
  ko: {
    closeAria: '안내 창 닫기',
    tabs: {
      about: '서비스 소개',
      terms: '이용약관',
      refund: '환불 규정',
      privacy: '개인정보처리방침',
      ip: '지적재산권 보호정책',
      partner: '광고·제휴 안내',
    },
    docs: {
      about: {
        title: '서비스 소개',
        subtitle: 'H뉴스차트 에디토리얼 큐레이션 · TOP 21 차트 기준',
        sections: [
          {
            heading: '1. H뉴스차트 소개 (TOP 21 실시간 차트)',
            body: 'H뉴스차트는 국내 주요 언론사가 발행하는 정치, 경제, IT/과학, 사회 분야의 실시간 소식을 TOP 21 차트와 매거진 뷰로 빠르고 간결하게 비교·탐색할 수 있는 뉴스 큐레이션 웹 서비스입니다.',
          },
          {
            heading: '2. 저작권 보호 및 원문 직접 연결(단순 링크) 원칙',
            body: '모든 기사의 저작권은 해당 원문 언론사 및 작성 기자에게 귀속됩니다. 본 서비스는 타 언론사의 보도사진 및 기사 본문·발췌문을 게시·복제·배포하지 않으며, 자체 제작 SVG 일러스트와 기사 제목·언론사 출처·원문 직접 링크(단순 링크)만 제공합니다.',
          },
          {
            heading: '3. 헤드라인 이슈 키워드 및 실시간 증시 연동',
            body: '실시간 헤드라인 기반의 핵심 이슈 키워드, 주제 안내, 국내외 증시 지수 연동을 제공해 독자가 원하는 원문 기사로 빠르게 이동할 수 있도록 돕습니다.',
          },
        ],
      },
      terms: {
        title: '서비스 이용약관',
        subtitle: '시행일: 2026년 12월 12일 · (H)뉴스차트(Hnewschart.com) (업종코드 525101)',
        sections: [
          {
            heading: '제1조 (목적 및 사업자 성격)',
            body: '본 약관은 (H)뉴스차트(Hnewschart.com, 업태: 도매 및 소매업 / 종목: 전자상거래 소매업 · 업종코드 525101, 이하 "서비스")가 제공하는 TOP 21 실시간 뉴스 링크 큐레이션, 증시 지수 연동, 스크랩 및 Pro 유료 멤버십 소프트웨어의 이용 조건과 권리·의무를 규정합니다.',
          },
          {
            heading: '제2조 (지식재산권 보호 및 원문 연결 원칙)',
            body: '서비스는 외부 언론사의 공개 RSS 피드에서 기사 제목·언론사 출처·원문 URL(단순 링크)만 안내하며, 타인의 창작물(보도사진·기사 본문·발췌문 등)을 무단 복제·게시·배포하지 않습니다. 모든 기사의 저작권은 각 원문 언론사에 귀속됩니다. Pro 멤버십 이용료($10/30일 · 원화 결제 시 환율 기준 정산, VAT 포함)는 타 언론사 콘텐츠 판매 대가가 아니라 광고 제거, 맞춤 키워드 워치리스트(최대 10개 클라우드 저장), 제목·원문 링크 전용 .txt 목록 내보내기 등 소프트웨어 편의 기능 이용료입니다.',
          },
          {
            heading: '제3조 (유료 멤버십 결제 및 제공 시점)',
            body: '기본 TOP 21 뉴스 탐색은 무료입니다. H뉴스차트 Pro 멤버십(30일 이용권 · $10 · 원화 결제 시 결제 시점 환율 기준 정산, VAT 포함)은 국내 토스페이먼츠 카드·간편결제를 통한 30일 단건 결제 방식(만료 시 자동 연장 결제 없음)으로 제공되며, 결제 승인 완료 즉시 회원 계정에 Pro 권한이 활성화됩니다.',
          },
          {
            heading: '제4조 (청약철회·환불 및 서비스 장애 보상)',
            body: '유료 멤버십의 청약철회 및 환불은 「전자상거래 등에서의 소비자보호에 관한 법률」 제17조에 따라 별도 게시된 「환불 규정」을 따릅니다. 운영자의 귀책사유로 유료 서비스가 연속 24시간 이상 중단된 경우 중단 시간의 3배에 해당하는 이용기간을 연장하거나 해당 기간 금액을 환불합니다.',
          },
          {
            heading: '제5조 (저작권 침해 신고 및 즉시 게시중단 — 저작권법 제103조)',
            body: '언론사 또는 권리자가 본 서비스에 노출된 특정 링크·피드·광고 게시물과 관련해 저작권 등 권리침해 또는 노출 중단을 요청하는 경우, 고객센터 이메일(a01063521475@gmail.com) 또는 전화(010-3298-5125)로 신고할 수 있습니다. 운영자는 접수 확인 즉시(최대 24시간 이내) 해당 항목을 블라인드·삭제 또는 피드에서 제외하고 결과를 회신합니다.',
          },
        ],
      },
      refund: {
        title: '유료 멤버십 청약철회 및 환불 규정',
        subtitle: 'H뉴스차트 Pro 멤버십 (30일 이용권 · $10 · VAT 포함)',
        sections: [
          {
            heading: '제1조 (상품 정보 및 결제 방식)',
            body: '상품명: H뉴스차트 Pro 멤버십 (30일 이용권) / 판매가격: $10(원화 결제 시 결제 시점 환율 기준 원화 정산 · VAT 포함) / 이용기간: 결제 승인 즉시 30일간 제공. 국내 토스페이먼츠 결제는 30일 단건 결제 방식이며 만료 후 자동 재결제되지 않습니다.',
          },
          {
            heading: '제2조 (7일 이내 전액 환불 기준)',
            body: '결제일로부터 7일 이내에 유료 부가 기능(광고 제거 지속 이용, 맞춤 키워드 워치리스트 클라우드 저장, 스크랩 .txt 내보내기)을 전혀 사용하지 않은 경우 또는 시스템 오류·중복 결제가 발생한 경우 결제 금액 전액(100%)을 환불합니다.',
          },
          {
            heading: '제3조 (이용 개시 후 중도 해지 및 부분 환불)',
            body: '유료 기능 이용을 개시한 뒤 중도 해지 및 환불을 요청하는 경우, 실제 결제금액($10 상당 원화 결제액)에서 경과 일수 이용료(실제 결제금액 ÷ 30일 × 경과 일수, $0.33/일 상당 · 10원 미만 고객 유리 절사)를 공제한 잔여 금액을 환불합니다. 단, 프로모션 또는 관리자 무상 부여 기간은 환불 대상에서 제외됩니다.',
          },
          {
            heading: '제4조 (환불 신청 방법 및 처리 기한)',
            body: '고객센터 이메일(a01063521475@gmail.com) 또는 전화(010-3298-5125, 평일 10:00~18:00)로 가입 이메일·결제일시·주문번호를 접수해 주시면 영업일 3일 이내 승인 취소 처리합니다. 카드사·토스페이먼츠 정책에 따라 최종 환급 반영까지 영업일 3~5일이 소요될 수 있습니다.',
          },
        ],
      },
      privacy: {
        title: '개인정보처리방침',
        subtitle: '독자 데이터 보호 및 광고 쿠키 안내',
        sections: [
          {
            heading: '1. 수집하는 정보 및 미수집 원칙',
            body: '비로그인 상태에서는 서버에 어떠한 개인정보도 수집·저장하지 않으며, 기사 스크랩 목록은 사용자의 브라우저 로컬 저장소(localStorage)에만 보관됩니다. 이메일 또는 Google 계정으로 로그인하는 경우에도 확인된 이메일 주소·표시 이름(닉네임), 맞춤 키워드 워치리스트, 서버 검증 Pro 멤버십 상태만 저장되며, 그 외 전화번호·주소·생년월일·주민등록번호·결제 카드번호 등 추가 개인정보는 일체 수집·저장하지 않습니다.',
          },
          {
            heading: '2. 제3자 광고 및 쿠키 안내',
            body: '본 서비스는 무료 서비스 운영을 위해 Google AdSense 등 제3자 광고 네트워크를 연동할 수 있으며, 광고 사업자는 맞춤형 광고 제공을 위해 쿠키를 사용할 수 있습니다. Pro 멤버십 회원은 화면 내 광고가 표시되지 않으며, 사용자는 브라우저 설정에서 쿠키 저장을 거부할 수 있습니다.',
          },
          {
            heading: '3. 정보 보관 및 파기',
            body: '사용자는 언제든지 브라우저 저장소를 초기화해 로컬 스크랩 데이터를 삭제하거나 고객센터로 계정 삭제·회원 탈퇴를 요청할 수 있습니다. 전자상거래법상 결제 기록은 관련 법령에 따라 5년간 보관 후 파기합니다.',
          },
        ],
      },
      ip: {
        title: '지적재산권 보호정책',
        subtitle: '시행일: 2026년 12월 12일 · (H)뉴스차트(Hnewschart.com) 저작권·권리 보호 기준',
        sections: [
          {
            heading: '제1조 (기본 원칙 및 적용 범위)',
            body: '(H)뉴스차트(Hnewschart.com, 이하 "서비스")는 「저작권법」, 「부정경쟁방지 및 영업비밀보호에 관한 법률」 등 지식재산권 관련 법령을 엄격히 준수합니다. 본 서비스는 타인의 창작물(언론 기사 본문, 보도사진, 영상, 그래픽, 상표 등)을 권리자의 허락 없이 무단 복제·전송·게시·배포하지 않습니다.',
          },
          {
            heading: '제2조 (외부 언론사 뉴스 단순 링크 및 출처 표기 원칙)',
            body: '서비스는 타 언론사의 보도사진 및 기사 본문·발췌문을 화면에 게시하거나 데이터베이스에 저장·배포하지 않으며, 자체 제작 SVG 에디토리얼 일러스트와 공개 RSS의 기사 제목·언론사 출처·원문 직접 링크(단순 링크)만 제공합니다. 모든 개별 기사의 저작권과 관련 권리는 해당 원문 언론사 및 작성 기자에게 귀속됩니다.',
          },
          {
            heading: '제3조 (스크랩·공유·내보내기 및 AI 안내 기능의 저작권 준수)',
            body: '회원 스크랩, 카카오톡 공유, Pro 멤버십의 .txt 목록 내보내기 및 AI 헤드라인 주제 안내 기능은 타 언론사의 사진이나 기사 본문을 포함·복제·재배포하지 않고 오직 기사 제목, 언론사 출처, 원문 URL 링크 정보만 취급합니다.',
          },
          {
            heading: '제4조 (자체 저작물 보호 및 광고 게시물 권리 준수)',
            body: '본 서비스가 자체 제작한 화면 디자인, SVG 일러스트, TOP 21 차트 구성, 소프트웨어 코드 및 서비스 명칭에 대한 지식재산권은 뉴스차트에 귀속되며 무단 복제 및 상업적 도용을 금합니다. 또한 서비스 내 게재되는 모든 광고 배너·영상은 저작권·상표권·초상권 등 적법한 이용 권리가 확보된 자료만 게시합니다.',
          },
          {
            heading: '제5조 (권리침해 신고 및 즉시 게시중단 절차 — 저작권법 제103조)',
            body: '언론사, 저작권자 또는 정당한 권리자가 본 서비스에 노출된 특정 링크, 피드 또는 광고 게시물과 관련해 지식재산권 침해 또는 노출 중단을 요청하는 경우, 아래 신고 창구로 권리 소명 내용과 대상 URL을 보내주시기 바랍니다. 접수 확인 즉시(최대 24시간 이내) 해당 항목을 블라인드·삭제 또는 수집 피드에서 영구 제외하고 처리 결과를 회신합니다.',
          },
          {
            heading: '제6조 (지적재산권 보호 책임자 및 신고 창구)',
            body: '지적재산권 보호 책임자: 박차호 (뉴스차트 대표) / 이메일: a01063521475@gmail.com / 전화번호: 010-3298-5125 (평일 10:00~18:00, 공휴일 제외).',
          },
        ],
      },
      partner: {
        title: '광고 · 제휴 문의 안내',
        subtitle: '디스플레이 광고 및 브랜드 스폰서십',
        sections: [
          {
            heading: '1. Google AdSense 및 디스플레이 광고',
            body: '승인받은 Google AdSense 퍼블리셔 ID를 연결하면 무료 방문자 화면에 반응형 디스플레이 광고가 자동 게재됩니다.',
          },
          {
            heading: '2. 자체 브랜드 배너 · 동영상 스폰서십',
            body: '경제·IT/과학 분야 독자층을 대상으로 한 B2B SaaS, 금융 상품, 도서·콘퍼런스 등 이미지·동영상 스폰서 배너 운영이 가능합니다.',
          },
          {
            heading: '3. 고객센터 및 제휴 문의',
            body: '언론사 피드 추가·제외 요청, Pro 멤버십 환불 또는 광고 제휴 문의는 하단 고객센터 이메일(a01063521475@gmail.com) 및 전화번호(010-3298-5125)로 연락해 주시면 영업일 기준 1~2일 내 회신합니다.',
          },
        ],
      },
    },
  },
  en: EN_POLICY,
  ja: {
    closeAria: '閉じる',
    tabs: {
      about: 'サービス紹介',
      terms: '利用規約',
      refund: '返金規定',
      privacy: 'プライバシー',
      ip: '知的財産権保護',
      partner: '広告・提携',
    },
    docs: {
      ...EN_POLICY.docs,
      about: {
        title: 'サービス紹介',
        subtitle: 'Hニュースチャート キュレーション基準 · TOP 21',
        sections: [
          {
            heading: '1. リアルタイムニュース・キュレーション',
            body: '政治・経済・IT/科学・社会の韓国主要メディア速報をTOP 21チャートで比較・閲覧できるポータルです。',
          },
          {
            heading: '2. 著作権遵守と原文リンク',
            body: '記事の著作権は各配信メディアに帰属します。要約と出典を示し、本文は元記事へ直接リンクします。',
          },
          {
            heading: '3. AI要約と株価指標',
            body: '最新の見出しから注目キーワード・AI要約・株価指標を提供し、全体像の把握を支援します。',
          },
        ],
      },
      terms: {
        title: '利用規約',
        subtitle: '施行日: 2026年12月11日',
        sections: [
          {
            heading: '第1条（目的）',
            body: '本規約はHニュースチャートが提供するTOP 21ニュースキュレーション、検索、保存およびProメンバーシップの利用条件を定めます。',
          },
          {
            heading: '第2条（サービスの提供）',
            body: '外部メディアの公開RSSフィードに基づいて記事一覧を提供しており、配信元の状況により表示時刻が異なる場合があります。',
          },
          {
            heading: '第3条（有料メンバーシップおよび返金）',
            body: '基本閲覧は無料です。広告非表示やウォッチリスト機能を含むProプラン（$10/30日・単発決済）は未使用時7日以内に全額返金可能です。',
          },
        ],
      },
      refund: {
        title: '返金・キャンセル規定',
        subtitle: 'Hニュースチャート Pro メンバーシップ ($10 / 30日)',
        sections: EN_POLICY.docs.refund.sections,
      },
      privacy: {
        title: 'プライバシーポリシー',
        subtitle: 'データ保護とCookieについて',
        sections: [
          {
            heading: '1. 収集情報と利用目的',
            body: '未ログイン時の保存記事はお使いのブラウザ内にのみ保存されます。ログイン時はウォッチリストおよびPro契約確認のため安全に保管されます。',
          },
          {
            heading: '2. 第三者広告およびCookie',
            body: 'Google AdSenseなどの広告ネットワークがCookieを使用する場合があります。ブラウザ設定から拒否が可能です。',
          },
          {
            heading: '3. 情報の削除',
            body: 'いつでもブラウザデータの削除やアカウント退会をカスタマーサポートへ申請できます。',
          },
        ],
      },
      partner: {
        title: '広告・提携のご案内',
        subtitle: 'ディスプレイ広告・スポンサーシップ',
        sections: [
          {
            heading: '1. Google AdSense 連携',
            body: '承認済みのパブリッシャーIDとスロットIDを設定することで広告配信が有効になります。',
          },
          {
            heading: '2. バナー・動画スポンサー広告',
            body: '経済・テック読者層向けのB2B・金融・書籍等のスポンサー掲載に対応しています。',
          },
          {
            heading: '3. お問い合わせ',
            body: '媒体追加や返金・広告掲載に関するお問い合わせはフッター記載の窓口までご連絡ください。',
          },
        ],
      },
    },
  },
  zh: {
    closeAria: '关闭窗口',
    tabs: {
      about: '服务介绍',
      terms: '使用条款',
      refund: '退款政策',
      privacy: '隐私政策',
      ip: '知识产权保护',
      partner: '广告合作',
    },
    docs: {
      ...EN_POLICY.docs,
      about: {
        title: '服务介绍',
        subtitle: 'H新闻榜 资讯聚合标准 · TOP 21',
        sections: [
          {
            heading: '1. 实时新闻聚合',
            body: 'H新闻榜以 TOP 21 榜单汇聚韩国主流媒体在政治、经济、科技与社会领域的实时报道，方便读者对比浏览。',
          },
          {
            heading: '2. 版权声明与原文跳转',
            body: '文章版权均归原媒体与作者所有，本服务展示公开摘要与来源并直接跳转原网页。',
          },
          {
            heading: '3. AI 摘要与热点词',
            body: '基于实时标题提供 AI 三行摘要与股市行情，助您快速把握新闻脉络。',
          },
        ],
      },
      terms: {
        title: '使用条款',
        subtitle: '生效日期：2026年12月11日',
        sections: [
          {
            heading: '第一条（目的）',
            body: '本条款规定使用 H新闻榜 提供的 TOP 21 新闻聚合、搜索、收藏及 Pro 会员服务的条件与规则。',
          },
          {
            heading: '第二条（服务提供）',
            body: '实时资讯基于合作媒体的公开 RSS 源获取，展示时间可能随原媒体更新策略而变化。',
          },
          {
            heading: '第三条（Pro 会员与退款）',
            body: '基础阅读免费。包含免广告和关键词监控的 Pro 会员以 30 天单次计费（$10 含税），未使用功能可在付款后 7 日内全额退款。',
          },
        ],
      },
      refund: {
        title: '退款与取消政策',
        subtitle: 'H新闻榜 Pro 会员 ($10 / 30天)',
        sections: EN_POLICY.docs.refund.sections,
      },
      privacy: {
        title: '隐私政策',
        subtitle: '数据安全与 Cookie 说明',
        sections: [
          {
            heading: '1. 信息收集与用途',
            body: '未登录时的收藏保存在浏览器本地存储；登录后仅用于同步关键词关注列表与 Pro 会员验证。',
          },
          {
            heading: '2. 第三方广告与 Cookie',
            body: '本服务可能接入 Google AdSense 等广告网络并依浏览器设置使用 Cookie。',
          },
          {
            heading: '3. 信息管理与注销',
            body: '您可随时清除本地存储或联系客服注销账号。',
          },
        ],
      },
      partner: {
        title: '广告与合作说明',
        subtitle: '展示广告与品牌赞助',
        sections: [
          {
            heading: '1. Google AdSense 接入',
            body: '配置已获批的出版商 ID 与广告位 ID 即可自动启用响应式展示广告。',
          },
          {
            heading: '2. 品牌横幅与视频赞助',
            body: '面向财经与科技读者群体提供专属频道图文及视频赞助服务。',
          },
          {
            heading: '3. 商务与客服联系',
            body: '如需新增媒体源、申请退款或洽谈广告合作，请通过页脚邮箱与电话联系我们。',
          },
        ],
      },
    },
  },
  es: {
    ...EN_POLICY,
    closeAria: 'Cerrar',
    tabs: {
      about: 'Acerca de',
      terms: 'Términos',
      refund: 'Reembolsos',
      privacy: 'Privacidad',
      ip: 'Propiedad Intelectual',
      partner: 'Publicidad',
    },
    docs: {
      ...EN_POLICY.docs,
      about: {
        title: 'Acerca de HNewsChart',
        subtitle: 'Criterios editoriales',
        sections: [
          {
            heading: '1. Curación en tiempo real',
            body: 'Reunimos titulares de política, economía, tecnología y sociedad de los principales medios de Corea.',
          },
          {
            heading: '2. Derechos de autor',
            body: 'Todos los derechos pertenecen a cada medio original; ofrecemos resúmenes y enlace directo.',
          },
          {
            heading: '3. Resúmenes diarios',
            body: 'Extraemos palabras clave y resúmenes para contextualizar las noticias del día.',
          },
        ],
      },
      terms: {
        title: 'Términos de uso',
        subtitle: 'Vigente desde el 6 dic 2026',
        sections: [
          {
            heading: '1. Objeto',
            body: 'Regula el uso del portal, búsqueda, guardados y boletín diario de HNewsChart.',
          },
          {
            heading: '2. Disponibilidad',
            body: 'Las noticias provienen de canales RSS públicos y pueden variar según la fuente.',
          },
          {
            heading: '3. Membresía Pro',
            body: 'El acceso básico es gratuito. Pro ofrece lectura sin anuncios y lista de palabras clave por ciclos de 30 días.',
          },
        ],
      },
      privacy: {
        title: 'Política de privacidad',
        subtitle: 'Protección de datos y cookies',
        sections: [
          {
            heading: '1. Datos tratados',
            body: 'Los guardados locales permanecen en tu navegador. Con cuenta Google o boletín se almacena tu correo para gestionarlos.',
          },
          {
            heading: '2. Publicidad y cookies',
            body: 'Google AdSense puede emplear cookies; puedes desactivarlas en tu navegador.',
          },
          {
            heading: '3. Baja y borrado',
            body: 'Puedes pausar envíos o limpiar tus datos en cualquier momento.',
          },
        ],
      },
      partner: {
        title: 'Publicidad y alianzas',
        subtitle: 'Anuncios y patrocinios',
        sections: [
          {
            heading: '1. Google AdSense',
            body: 'Configura tu ID de editor y bloque de anuncios para mostrar anuncios reales.',
          },
          {
            heading: '2. Patrocinios',
            body: 'Opciones de patrocinio para marcas B2B, finanzas y tecnología.',
          },
          {
            heading: '3. Contacto',
            body: 'Escríbenos al correo o teléfono de soporte indicado en el pie de página.',
          },
        ],
      },
    },
  },
  fr: {
    ...EN_POLICY,
    closeAria: 'Fermer',
    tabs: {
      about: 'À propos',
      terms: 'Conditions',
      refund: 'Remboursement',
      privacy: 'Confidentialité',
      ip: 'Propriété intellectuelle',
      partner: 'Partenariats',
    },
    docs: {
      ...EN_POLICY.docs,
      about: {
        title: 'À propos de HNewsChart',
        subtitle: 'Charte éditoriale',
        sections: [
          {
            heading: '1. Curation en direct',
            body: 'HNewsChart agrège en temps réel les actualités politiques, économiques, tech et société des grands médias coréens.',
          },
          {
            heading: '2. Droits d’auteur',
            body: 'Les droits appartiennent aux éditeurs d’origine ; le portail fournit des résumés et des liens directs.',
          },
          {
            heading: '3. Briefings quotidiens',
            body: 'Les titres alimentent automatiquement les mots-clés et synthèses du jour.',
          },
        ],
      },
      terms: {
        title: 'Conditions d’utilisation',
        subtitle: 'En vigueur : 6 déc. 2026',
        sections: [
          {
            heading: '1. Objet',
            body: 'Définit les règles d’accès aux actualités, sauvegardes et lettres d’information de HNewsChart.',
          },
          {
            heading: '2. Disponibilité des flux',
            body: 'Les listes proviennent de flux RSS publics et dépendent de la disponibilité des sources.',
          },
          {
            heading: '3. Offre Pro',
            body: 'L’accès standard est gratuit. L’offre Pro (30 jours) supprime les publicités et active la veille par mots-clés.',
          },
        ],
      },
      privacy: {
        title: 'Confidentialité',
        subtitle: 'Données et cookies',
        sections: [
          {
            heading: '1. Données collectées',
            body: 'Les favoris anonymes restent dans le navigateur. La connexion Google ou la newsletter enregistre votre e-mail.',
          },
          {
            heading: '2. Publicité et cookies',
            body: 'Google AdSense peut utiliser des cookies selon les paramètres de votre navigateur.',
          },
          {
            heading: '3. Suppression',
            body: 'Vous pouvez effacer vos données locales ou suspendre votre abonnement à tout moment.',
          },
        ],
      },
      partner: {
        title: 'Publicité & Partenariats',
        subtitle: 'Annonces et sponsoring',
        sections: [
          {
            heading: '1. Intégration Google AdSense',
            body: 'Renseignez vos identifiants AdSense pour activer les bannières publicitaires.',
          },
          {
            heading: '2. Sponsoring',
            body: 'Formats dédiés aux acteurs B2B, finance et technologie.',
          },
          {
            heading: '3. Contact',
            body: 'Contactez le support via les coordonnées indiquées en pied de page.',
          },
        ],
      },
    },
  },
  de: {
    ...EN_POLICY,
    closeAria: 'Schließen',
    tabs: {
      about: 'Über uns',
      terms: 'AGB',
      refund: 'Widerruf',
      privacy: 'Datenschutz',
      ip: 'Urheberrecht',
      partner: 'Werbung',
    },
    docs: {
      ...EN_POLICY.docs,
      about: {
        title: 'Über HNewsChart',
        subtitle: 'Redaktionelle Kuration',
        sections: [
          {
            heading: '1. Echtzeit-Nachrichten',
            body: 'HNewsChart bündelt aktuelle Meldungen aus Politik, Wirtschaft, IT und Gesellschaft führender koreanischer Medien.',
          },
          {
            heading: '2. Urheberrecht & Quellen',
            body: 'Alle Rechte verbleiben bei den Originalverlagen. Wir zeigen Zusammenfassungen mit direktem Quellenlink.',
          },
          {
            heading: '3. Tägliche Briefings',
            body: 'Trend-Stichwörter und Ressort-Überblicke helfen bei der schnellen Einordnung.',
          },
        ],
      },
      terms: {
        title: 'Nutzungsbedingungen',
        subtitle: 'Stand: 6. Dez. 2026',
        sections: [
          {
            heading: '1. Geltungsbereich',
            body: 'Regelt die Nutzung von Kuration, Suche, Merkliste und Newsletter auf HNewsChart.',
          },
          {
            heading: '2. Verfügbarkeit',
            body: 'Meldungen basieren auf öffentlichen RSS-Feeds externer Verlage.',
          },
          {
            heading: '3. Pro-Mitgliedschaft',
            body: 'Die Basisnutzung ist kostenlos. Pro (30 Tage) bietet werbefreies Lesen und Stichwort-Watchlist.',
          },
        ],
      },
      privacy: {
        title: 'Datenschutz',
        subtitle: 'Daten & Cookies',
        sections: [
          {
            heading: '1. Datenspeicherung',
            body: 'Lokale Lesezeichen bleiben im Browser. Bei Anmeldung oder Newsletter wird Ihre E-Mail-Adresse sicher gespeichert.',
          },
          {
            heading: '2. Werbung & Cookies',
            body: 'Google AdSense kann Cookies verwenden; Sie können dies im Browser steuern.',
          },
          {
            heading: '3. Widerruf',
            body: 'Sie können Zustellungen jederzeit pausieren oder lokale Daten löschen.',
          },
        ],
      },
      partner: {
        title: 'Werbung & Kooperation',
        subtitle: 'Display-Ads & Sponsoring',
        sections: [
          {
            heading: '1. Google AdSense',
            body: 'Hinterlegen Sie Publisher- und Slot-ID für produktive Display-Werbung.',
          },
          {
            heading: '2. Sponsoring',
            body: 'Buchungen für B2B-SaaS, Finanzen und Technologie verfügbar.',
          },
          {
            heading: '3. Kontakt',
            body: 'Erreichen Sie unseren Support über die Kontaktdaten im Footer.',
          },
        ],
      },
    },
  },
  vi: {
    ...EN_POLICY,
    closeAria: 'Đóng',
    tabs: {
      about: 'Giới thiệu',
      terms: 'Điều khoản',
      refund: 'Hoàn tiền',
      privacy: 'Bảo mật',
      ip: 'Sở hữu trí tuệ',
      partner: 'Quảng cáo',
    },
    docs: {
      ...EN_POLICY.docs,
      about: {
        title: 'Giới thiệu HNewsChart',
        subtitle: 'Tiêu chuẩn biên tập',
        sections: [
          {
            heading: '1. Tổng hợp tin tức trực tiếp',
            body: 'HNewsChart tổng hợp tin tức thời gian thực về Chính trị, Kinh tế, Công nghệ và Xã hội từ các báo lớn Hàn Quốc.',
          },
          {
            heading: '2. Bản quyền & Liên kết gốc',
            body: 'Bản quyền thuộc về cơ quan báo chí gốc. Chúng tôi chỉ hiển thị tóm tắt và dẫn liên kết trực tiếp.',
          },
          {
            heading: '3. Điểm tin hàng ngày',
            body: 'Tự động tổng hợp từ khóa nổi bật và xu hướng để bạn nắm bắt nhanh bối cảnh tin tức.',
          },
        ],
      },
      terms: {
        title: 'Điều khoản sử dụng',
        subtitle: 'Hiệu lực: 06/12/2026',
        sections: [
          {
            heading: '1. Mục đích',
            body: 'Quy định việc sử dụng tính năng đọc tin, tìm kiếm, lưu bài và nhận bản tin của HNewsChart.',
          },
          {
            heading: '2. Cung cấp dịch vụ',
            body: 'Dữ liệu lấy từ nguồn RSS công khai của các tòa soạn và phụ thuộc vào nguồn gốc.',
          },
          {
            heading: '3. Gói Pro & Hoàn tiền',
            body: 'Đọc tin cơ bản miễn phí. Gói Pro (30 ngày) mở khóa đọc không quảng cáo và theo dõi từ khóa.',
          },
        ],
      },
      privacy: {
        title: 'Chính sách bảo mật',
        subtitle: 'Dữ liệu & Cookie',
        sections: [
          {
            heading: '1. Dữ liệu thu thập',
            body: 'Tin đã lưu khi chưa đăng nhập chỉ nằm trên trình duyệt. Khi đăng nhập Google hoặc nhận bản tin, email sẽ được lưu an toàn.',
          },
          {
            heading: '2. Quảng cáo bên thứ ba',
            body: 'Google AdSense có thể dùng cookie; bạn có thể tắt trong cài đặt trình duyệt.',
          },
          {
            heading: '3. Xóa dữ liệu',
            body: 'Bạn có thể tạm dừng nhận bản tin hoặc xóa bộ nhớ trình duyệt bất cứ lúc nào.',
          },
        ],
      },
      partner: {
        title: 'Quảng cáo & Hợp tác',
        subtitle: 'Hiển thị quảng cáo & Tài trợ',
        sections: [
          {
            heading: '1. Tích hợp Google AdSense',
            body: 'Cấu hình mã AdSense hợp lệ để bật quảng cáo hiển thị tự động.',
          },
          {
            heading: '2. Tài trợ bản tin',
            body: 'Nhận tài trợ cho thương hiệu B2B, tài chính và công nghệ.',
          },
          {
            heading: '3. Liên hệ hỗ trợ',
            body: 'Vui lòng liên hệ qua email hoặc số điện thoại ở chân trang.',
          },
        ],
      },
    },
  },
};

const EN_MEMBERSHIP: MembershipModalMessages = {
  title: 'HNewsChart Membership',
  subtitle: 'Ad-free focused reading and custom keyword watchlist.',
  closeAria: 'Close membership dialog',
  activeBannerTitle: 'Pro Membership Active',
  activeAdminNote: 'Admin-granted Pro membership is active.',
  activeDefaultNote: 'Ad-free reading and all Pro features are enabled.',
  expiryLabelToss: 'Valid until',
  expiryLabelStripe: 'Next billing date',
  manageBilling: 'Manage Billing',
  openingPortal: 'Opening...',
  refreshStatus: 'Refresh Status',
  basicTag: 'BASIC · FREE',
  basicPrice: '₩0',
  basicUnit: '/ mo',
  basicDesc: 'Browse live Korean politics, economy, tech, and society news freely.',
  basicFeatures: [
    'Live magazine & TOP 21 chart access',
    'Keyword & outlet search plus bookmarks',
    'Live market indices & real-time AI briefing',
    'Standard display ads included',
  ],
  basicFooterCurrent: 'Current active plan',
  basicFooterDefault: 'Included free tier',
  proTag: 'PRO · MEMBERSHIP',
  proPrice: '$10',
  proUnit: '/ 30 days (VAT incl.)',
  proDesc: 'Read distraction-free without ads, track keywords, and export briefings.',
  proFeatures: [
    '100% ad-free reading experience',
    'Custom keyword watchlist (up to 10 in cloud)',
    'Export saved articles as .txt briefing',
    'Korean cards & easy pay (Toss Payments)',
  ],
  signInToStart: 'Sign in with Google to start Pro',
  connectingGoogle: 'Connecting Google...',
  proAlreadyActive: 'Pro Active',
  payTossIdle: 'Pay with Korean Card / Easy Pay · $10',
  payTossBusy: 'Preparing Toss Payments...',
  payStripeIdle: 'International Card Subscription (Stripe · $10/mo)',
  payStripeBusy: 'Creating Stripe session...',
  checkoutReadyTitle: 'Secure checkout page is ready.',
  portalReadyTitle: 'Billing portal is ready.',
  externalReadyDesc: 'Complete the step in the new tab and return here to refresh.',
  moveToCheckout: 'Go to Checkout',
  openPortal: 'Open Portal',
  openInNewTab: 'Open in a new tab to run checkout',
  adminGrantHint: 'Grant or test Pro status in Admin Panel →',
  feeClarificationNote:
    'The Pro membership fee ($10/30d) is a service charge for AI summaries, keyword filtering, ad-free reading, and market tools—not the sale of third-party news articles.',
  invoicesSectionTitle: 'My Invoices & Receipts',
  viewInvoiceButton: 'View Invoice',
  viewTossReceiptButton: 'Sales Receipt',
};

export const MEMBERSHIP_MODAL_MESSAGES: Record<
  SupportedLanguage,
  MembershipModalMessages
> = {
  ko: {
    title: 'H뉴스차트 멤버십 안내',
    subtitle: '광고 없는 집중 리딩과 맞춤 키워드 워치리스트를 제공하는 유료 멤버십입니다.',
    closeAria: '멤버십 안내 닫기',
    activeBannerTitle: '현재 Pro 멤버십 이용 중입니다',
    activeAdminNote: '관리자 승인 멤버십이 적용되어 있습니다.',
    activeDefaultNote: '광고 제거 및 Pro 기능이 모두 활성화되어 있습니다.',
    expiryLabelToss: '이용 만료일',
    expiryLabelStripe: '다음 결제 예정일',
    manageBilling: '결제·구독 관리',
    openingPortal: '열기 중...',
    refreshStatus: '상태 새로고침',
    basicTag: 'BASIC · 무료',
    basicPrice: '0원',
    basicUnit: '/ 월',
    basicDesc:
      '주요 언론사의 실시간 정치·경제·IT·사회 뉴스를 부담 없이 탐색할 수 있는 기본 플랜입니다.',
    basicFeatures: [
      '실시간 뉴스 매거진 · TOP 21 차트 열람',
      '키워드 · 언론사 검색 및 스크랩 보관',
      '실시간 증시 지수 연동 및 분야별 실시간 AI 브리핑',
      '화면 내 디스플레이 광고 노출',
    ],
    basicFooterCurrent: '현재 기본 이용 플랜',
    basicFooterDefault: '기본 제공 플랜',
    proTag: 'PRO · 유료 멤버십',
    proPrice: '$10',
    proUnit: '/ 30일 (VAT 포함)',
    proDesc:
      '광고 없이 기사를 읽고, 맞춤 관심 키워드 모니터링과 스크랩 브리핑 내보내기를 활용하세요.',
    proFeatures: [
      '화면 내 디스플레이 광고 완전 제거',
      '맞춤 키워드 워치리스트 (최대 10개 클라우드 저장)',
      '스크랩 기사 텍스트 브리핑(.txt) 일괄 내보내기',
      '국내 카드 · 간편결제 (토스페이먼츠 환율 연동 원화 결제)',
    ],
    signInToStart: '이메일 · Google 로그인 후 Pro 시작하기',
    connectingGoogle: '로그인 중...',
    proAlreadyActive: 'Pro 멤버십 적용됨',
    payTossIdle: '국내 카드 · 간편결제 · $10',
    payTossBusy: '토스페이먼츠 결제창 준비 중...',
    payStripeIdle: '해외 카드 정기구독 (Stripe · $10/월)',
    payStripeBusy: '해외 결제 세션 생성 중...',
    checkoutReadyTitle: '안전 결제 페이지가 준비되었습니다.',
    portalReadyTitle: '구독 관리 포털이 준비되었습니다.',
    externalReadyDesc:
      '아래 버튼을 눌러 새 탭에서 진행한 뒤 이 창으로 돌아오면 자동으로 반영됩니다.',
    moveToCheckout: '결제 페이지로 이동',
    openPortal: '구독 관리 열기',
    openInNewTab: '새 탭에서 열어 결제 창 실행하기',
    adminGrantHint: '관리자 패널(유료 멤버십 탭)에서 Pro 권한 직접 테스트·부여하기 →',
    feeClarificationNote:
      '유료 멤버십(30일 $10 · 원화 결제 시 환율 기준 정산)의 대가는 타 언론사 기사 자체를 판매하는 것이 아니라 AI 요약 · 키워드 필터링 · 광고 제거 · 증시 연동 편의 기능에 대한 서비스 이용료입니다.',
    invoicesSectionTitle: '내 인보이스 · 결제 영수증',
    viewInvoiceButton: '인보이스 보기',
    viewTossReceiptButton: '매출전표',
  },
  en: EN_MEMBERSHIP,
  ja: {
    ...EN_MEMBERSHIP,
    title: 'Hニュースチャート メンバーシップ案内',
    subtitle: '広告非表示の集中リーディングとカスタムキーワード監視を提供します。',
    closeAria: '閉じる',
    activeBannerTitle: '現在 Pro メンバーシップをご利用中です',
    activeAdminNote: '管理者承認メンバーシップが適用されています。',
    activeDefaultNote: '広告非表示とすべてのPro機能が有効です。',
    expiryLabelToss: '利用期限',
    expiryLabelStripe: '次回請求日',
    manageBilling: 'お支払い管理',
    openingPortal: '読み込み中...',
    refreshStatus: '状態を更新',
    basicTag: 'BASIC · 無料',
    basicPrice: '0ウォン',
    basicUnit: '/ 月',
    basicDesc: '主要メディアのリアルタイムニュースを気軽に閲覧できる基本プランです。',
    basicFeatures: [
      'リアルタイムマガジン・TOP 21 チャート閲覧',
      'キーワード・メディア検索および記事保存',
      'リアルタイム株価指標とAI3行要約',
      '画面内ディスプレイ広告を表示',
    ],
    basicFooterCurrent: '現在の基本プラン',
    basicFooterDefault: '基本プラン',
    proTag: 'PRO · 有料メンバーシップ',
    proPrice: '$10',
    proUnit: '/ 30日 (税込)',
    proDesc: '広告なしで快適に読み、関心キーワードの監視や保存記事の出力を利用できます。',
    proFeatures: [
      '画面内ディスプレイ広告を完全非表示',
      'カスタムキーワード監視（最大10件クラウド保存）',
      '保存記事テキストブリーフィング(.txt)一括出力',
      '韓国カード・簡単決済 (Toss Payments 対応)',
    ],
    signInToStart: 'GoogleログインしてProを開始',
    connectingGoogle: 'Google接続中...',
    proAlreadyActive: 'Pro適用済み',
    payTossIdle: 'カード・簡単決済 · $10',
    payTossBusy: '決済画面を準備中...',
    payStripeIdle: '海外カード定期購読 (Stripe · $10/月)',
    payStripeBusy: '決済セッション作成中...',
    checkoutReadyTitle: '決済ページの準備が完了しました。',
    portalReadyTitle: '購読管理ポータルの準備が完了しました。',
    externalReadyDesc: '新しいタブで手続きを完了後、この画面に戻ると自動反映されます。',
    moveToCheckout: '決済ページへ進む',
    openPortal: '管理画面を開く',
    openInNewTab: '新しいタブで決済を実行する',
    adminGrantHint: '管理者パネルからPro権限を直接テスト・付与する →',
    feeClarificationNote:
      '有料メンバーシップ（30日 $10）の対価は他社ニュース記事自体の販売ではなく、AI要約・キーワード絞り込み・広告非表示・株価連携機能のサービス利用料です。',
  },
  zh: {
    ...EN_MEMBERSHIP,
    title: 'H新闻榜 会员介绍',
    subtitle: '提供无广告沉浸阅读与自定义关键词关注列表功能。',
    closeAria: '关闭会员介绍',
    activeBannerTitle: '当前已开通 Pro 会员',
    activeAdminNote: '管理员授权会员生效中。',
    activeDefaultNote: '已启用免广告阅读及全部 Pro 功能。',
    expiryLabelToss: '有效期至',
    expiryLabelStripe: '下次扣费日期',
    manageBilling: '管理支付订阅',
    openingPortal: '正在打开...',
    refreshStatus: '刷新状态',
    basicTag: 'BASIC · 免费版',
    basicPrice: '0韩元',
    basicUnit: '/ 月',
    basicDesc: '畅览韩国主流媒体实时政治、经济、科技与社会资讯的基础方案。',
    basicFeatures: [
      '实时新闻杂志 · TOP 21 榜单浏览',
      '关键词与媒体搜索及文章收藏',
      '实时股市行情与 AI 三行核心摘要',
      '页面包含展示广告',
    ],
    basicFooterCurrent: '当前使用方案',
    basicFooterDefault: '基础免费方案',
    proTag: 'PRO · 付费会员',
    proPrice: '$10',
    proUnit: '/ 30天（含税）',
    proDesc: '畅享无广告阅读，使用实时关键词监控与收藏简报批量导出。',
    proFeatures: [
      '彻底移除页面内所有展示广告',
      '自定义关键词列表（云端保存最多10个）',
      '收藏新闻文本简报(.txt)一键导出',
      '支持韩国银行卡与快捷支付 (Toss Payments)',
    ],
    signInToStart: '登录 Google 后开通 Pro',
    connectingGoogle: '正在连接 Google...',
    proAlreadyActive: 'Pro 会员已生效',
    payTossIdle: '韩国银行卡 · 快捷支付 · $10',
    payTossBusy: '正在准备支付页面...',
    payStripeIdle: '国际信用卡订阅 (Stripe · $10/月)',
    payStripeBusy: '正在创建支付会话...',
    checkoutReadyTitle: '安全支付页面已就绪。',
    portalReadyTitle: '订阅管理页面已就绪。',
    externalReadyDesc: '请点击下方按钮在新标签页完成操作，返回即可自动同步。',
    moveToCheckout: '前往支付页面',
    openPortal: '打开订阅管理',
    openInNewTab: '在新标签页中打开支付',
    adminGrantHint: '前往管理面板测试或授予 Pro 权限 →',
    feeClarificationNote:
      '付费会员（30天 $10）的费用并非出售第三方新闻文章本身，而是用于 AI 摘要、关键词过滤、免广告及行情联动等便捷功能的服务使用费。',
  },
  es: {
    ...EN_MEMBERSHIP,
    title: 'Membresía HNewsChart',
    subtitle: 'Lectura sin anuncios y seguimiento de palabras clave.',
    closeAria: 'Cerrar',
    activeBannerTitle: 'Membresía Pro activa',
    activeAdminNote: 'Membresía Pro asignada por administrador.',
    activeDefaultNote: 'Lectura sin anuncios y funciones Pro activadas.',
    expiryLabelToss: 'Válido hasta',
    expiryLabelStripe: 'Próximo cobro',
    manageBilling: 'Gestionar pagos',
    openingPortal: 'Abriendo...',
    refreshStatus: 'Actualizar',
    basicTag: 'BASIC · GRATIS',
    basicPrice: '₩0',
    basicUnit: '/ mes',
    basicDesc: 'Explora noticias en vivo de política, economía, tecnología y sociedad.',
    basicFeatures: [
      'Acceso al ranking TOP 21 y revista en vivo',
      'Búsqueda por medio y marcadores',
      'Índices bursátiles en vivo y resumen IA de 3 líneas',
      'Incluye anuncios en pantalla',
    ],
    basicFooterCurrent: 'Plan actual',
    basicFooterDefault: 'Plan básico',
    proTag: 'PRO · MEMBRESÍA',
    proPrice: '$10',
    proUnit: '/ 30 días',
    proDesc: 'Lee sin distracciones, sigue temas y exporta tus artículos guardados.',
    proFeatures: [
      'Lectura 100% libre de anuncios',
      'Lista de palabras clave (hasta 10 en la nube)',
      'Exportación de resúmenes en .txt',
      'Pago seguro con Toss Payments',
    ],
    signInToStart: 'Inicia sesión con Google para empezar',
    connectingGoogle: 'Conectando...',
    proAlreadyActive: 'Pro Activo',
    payTossIdle: 'Pagar con tarjeta / pago rápido · $10',
    payTossBusy: 'Preparando pago...',
    payStripeIdle: 'Suscripción internacional (Stripe · $10/mes)',
    payStripeBusy: 'Creando sesión...',
    checkoutReadyTitle: 'La página de pago seguro está lista.',
    portalReadyTitle: 'El portal de facturación está listo.',
    externalReadyDesc: 'Completa el paso en la nueva pestaña y vuelve aquí para actualizar.',
    moveToCheckout: 'Ir al pago',
    openPortal: 'Abrir portal',
    openInNewTab: 'Abrir en una nueva pestaña para pagar',
    adminGrantHint: 'Activa o prueba Pro en el Panel de administración →',
    feeClarificationNote:
      'La tarifa de membresía Pro ($10/30d) corresponde al servicio de resúmenes IA, filtrado de palabras clave, lectura sin anuncios y herramientas bursátiles, no a la venta de artículos externos.',
  },
  fr: {
    ...EN_MEMBERSHIP,
    title: 'Abonnement HNewsChart',
    subtitle: 'Lecture sans publicité et veille par mots-clés.',
    closeAria: 'Fermer',
    activeBannerTitle: 'Abonnement Pro actif',
    activeAdminNote: 'Offre Pro accordée par un administrateur.',
    activeDefaultNote: 'Navigation sans publicité et fonctions Pro activées.',
    expiryLabelToss: 'Valable jusqu’au',
    expiryLabelStripe: 'Prochaine échéance',
    manageBilling: 'Gérer la facturation',
    openingPortal: 'Ouverture...',
    refreshStatus: 'Actualiser',
    basicTag: 'BASIC · GRATUIT',
    basicPrice: '0 ₩',
    basicUnit: '/ mois',
    basicDesc: 'Suivez les actualités coréennes en direct gratuitement.',
    basicFeatures: [
      'Vue magazine et classement TOP 21',
      'Recherche et sauvegarde d’articles',
      'Indices boursiers en direct et résumé IA en 3 lignes',
      'Affichage de bannières publicitaires',
    ],
    basicFooterCurrent: 'Offre actuelle',
    basicFooterDefault: 'Offre de base',
    proTag: 'PRO · ABONNEMENT',
    proPrice: '10 $',
    proUnit: '/ 30 jours',
    proDesc: 'Lisez sans publicité et suivez jusqu’à 10 mots-clés en direct.',
    proFeatures: [
      'Suppression complète des publicités',
      'Veille de mots-clés (10 dans le cloud)',
      'Exportation des favoris en fichier .txt',
      'Paiement sécurisé Toss Payments',
    ],
    signInToStart: 'Connexion Google pour activer Pro',
    connectingGoogle: 'Connexion...',
    proAlreadyActive: 'Pro Actif',
    payTossIdle: 'Payer par carte / paiement rapide · 10 $',
    payTossBusy: 'Préparation du paiement...',
    payStripeIdle: 'Abonnement carte internationale (Stripe · 10 $/mois)',
    payStripeBusy: 'Création de session...',
    checkoutReadyTitle: 'La page de paiement sécurisé est prête.',
    portalReadyTitle: 'Le portail de facturation est prêt.',
    externalReadyDesc: 'Terminez l’opération dans le nouvel onglet puis revenez ici.',
    moveToCheckout: 'Aller au paiement',
    openPortal: 'Ouvrir le portail',
    openInNewTab: 'Ouvrir dans un nouvel onglet pour payer',
    adminGrantHint: 'Accorder ou tester Pro dans le panneau Admin →',
    feeClarificationNote:
      'Le tarif Pro (10 $/30j) rémunère les fonctions de synthèse IA, filtrage par mots-clés, lecture sans pub et suivi boursier, et non la vente d’articles de presse tiers.',
  },
  de: {
    ...EN_MEMBERSHIP,
    title: 'HNewsChart Mitgliedschaft',
    subtitle: 'Werbefreies Lesen und persönliche Stichwort-Watchlist.',
    closeAria: 'Schließen',
    activeBannerTitle: 'Pro-Mitgliedschaft aktiv',
    activeAdminNote: 'Vom Administrator freigeschaltet.',
    activeDefaultNote: 'Werbefreies Lesen und alle Pro-Funktionen sind aktiv.',
    expiryLabelToss: 'Gültig bis',
    expiryLabelStripe: 'Nächste Abrechnung',
    manageBilling: 'Zahlung verwalten',
    openingPortal: 'Wird geöffnet...',
    refreshStatus: 'Aktualisieren',
    basicTag: 'BASIC · KOSTENLOS',
    basicPrice: '0 ₩',
    basicUnit: '/ Monat',
    basicDesc: 'Verfolgen Sie Live-Nachrichten aus Politik, Wirtschaft und Tech.',
    basicFeatures: [
      'Live-Magazin & TOP 21 Charts',
      'Suche nach Medien & Lesezeichen',
      'Live-Börsenindizes & KI-3-Zeilen-Zusammenfassung',
      'Display-Werbung enthalten',
    ],
    basicFooterCurrent: 'Aktueller Tarif',
    basicFooterDefault: 'Basistarif',
    proTag: 'PRO · MITGLIEDSCHAFT',
    proPrice: '10 $',
    proUnit: '/ 30 Tage',
    proDesc: 'Lesen ohne Werbung mit Stichwort-Überwachung und Export.',
    proFeatures: [
      'Vollständig werbefreie Ansicht',
      'Stichwort-Watchlist (bis zu 10 in der Cloud)',
      'Export gespeicherter Artikel als .txt',
      'Sichere Zahlung über Toss Payments',
    ],
    signInToStart: 'Mit Google anmelden für Pro',
    connectingGoogle: 'Verbinden...',
    proAlreadyActive: 'Pro Aktiv',
    payTossIdle: 'Mit Karte / Express-Zahlung zahlen · 10 $',
    payTossBusy: 'Zahlung wird vorbereitet...',
    payStripeIdle: 'Internationale Karte (Stripe · 10 $/Monat)',
    payStripeBusy: 'Sitzung wird erstellt...',
    checkoutReadyTitle: 'Die sichere Zahlungsseite ist bereit.',
    portalReadyTitle: 'Das Abrechnungsportal ist bereit.',
    externalReadyDesc: 'Schließen Sie den Vorgang im neuen Tab ab und kehren Sie zurück.',
    moveToCheckout: 'Zur Kasse',
    openPortal: 'Portal öffnen',
    openInNewTab: 'Zum Bezahlen in neuem Tab öffnen',
    adminGrantHint: 'Pro-Status im Admin-Bereich testen oder vergeben →',
    feeClarificationNote:
      'Der Pro-Beitrag (10 $/30T) gilt für KI-Zusammenfassungen, Stichwortfilter, werbefreies Lesen und Börsentools — nicht für den Verkauf externer Nachrichtenartikel.',
  },
  vi: {
    ...EN_MEMBERSHIP,
    title: 'Thành viên HNewsChart',
    subtitle: 'Đọc tin không quảng cáo và theo dõi từ khóa riêng.',
    closeAria: 'Đóng',
    activeBannerTitle: 'Gói Pro đang hoạt động',
    activeAdminNote: 'Gói Pro do quản trị viên cấp đang hoạt động.',
    activeDefaultNote: 'Đã bật chế độ không quảng cáo và toàn bộ tính năng Pro.',
    expiryLabelToss: 'Hết hạn vào',
    expiryLabelStripe: 'Kỳ thanh toán tiếp theo',
    manageBilling: 'Quản lý thanh toán',
    openingPortal: 'Đang mở...',
    refreshStatus: 'Làm mới',
    basicTag: 'BASIC · MIỄN PHÍ',
    basicPrice: '0 ₩',
    basicUnit: '/ tháng',
    basicDesc: 'Khám phá tin tức Hàn Quốc miễn phí mỗi ngày.',
    basicFeatures: [
      'Xem tạp chí & bảng xếp hạng TOP 21',
      'Tìm kiếm tòa soạn & lưu bài viết',
      'Chỉ số chứng khoán trực tiếp & tóm tắt AI 3 dòng',
      'Có hiển thị quảng cáo',
    ],
    basicFooterCurrent: 'Gói hiện tại',
    basicFooterDefault: 'Gói cơ bản',
    proTag: 'PRO · THÀNH VIÊN',
    proPrice: '$10',
    proUnit: '/ 30 ngày',
    proDesc: 'Đọc tin tập trung không quảng cáo và theo dõi từ khóa.',
    proFeatures: [
      'Loại bỏ 100% quảng cáo hiển thị',
      'Danh sách từ khóa đám mây (tối đa 10)',
      'Xuất bộ sưu tập bài viết dạng .txt',
      'Thanh toán an toàn qua Toss Payments',
    ],
    signInToStart: 'Đăng nhập Google để dùng Pro',
    connectingGoogle: 'Đang kết nối...',
    proAlreadyActive: 'Đang dùng Pro',
    payTossIdle: 'Thanh toán thẻ / ví Hàn Quốc · $10',
    payTossBusy: 'Đang mở cổng thanh toán...',
    payStripeIdle: 'Thẻ quốc tế định kỳ (Stripe · $10/tháng)',
    payStripeBusy: 'Đang tạo phiên...',
    checkoutReadyTitle: 'Trang thanh toán an toàn đã sẵn sàng.',
    portalReadyTitle: 'Cổng quản lý thanh toán đã sẵn sàng.',
    externalReadyDesc: 'Hoàn tất bước này ở tab mới rồi quay lại để làm mới.',
    moveToCheckout: 'Đến trang thanh toán',
    openPortal: 'Mở cổng quản lý',
    openInNewTab: 'Mở ở tab mới để thanh toán',
    adminGrantHint: 'Cấp hoặc thử nghiệm gói Pro trong Bảng quản trị →',
    feeClarificationNote:
      'Phí thành viên Pro ($10/30 ngày) là phí dịch vụ cho tính năng tóm tắt AI, lọc từ khóa, đọc không quảng cáo và công cụ chứng khoán, không phải phí bán bài báo gốc.',
  },
};

const KO_ECOM_DOCS = [
  {
    id: 'biz-cert',
    title: '사업자등록증 사본',
    detail:
      '관할 세무서 또는 홈택스에서 발급받은 사업자등록증입니다. 업종에 전자상거래·인터넷 정보매개 관련 종목이 포함되어 있는지 확인해 주세요.',
    badge: '필수',
  },
  {
    id: 'escrow-cert',
    title: '구매안전서비스 이용확인증 (또는 간이과세·결제 확인 서류)',
    detail:
      '토스페이먼츠 등 전자결제대행사(PG) 가입 완료 후 가맹점 관리자에서 발급받는 에스크로/결제대금예치 이용확인증입니다.',
    badge: '필수 확인',
  },
  {
    id: 'domain-host',
    title: '인터넷 도메인 주소 및 호스트 서버 소재지',
    detail:
      '서비스가 실제로 연결된 도메인 URL과 웹 호스팅 또는 클라우드 서버 소재지 정보를 입력해야 합니다.',
    badge: '신청서 기재',
  },
  {
    id: 'identity-auth',
    title: '대표자 본인 인증 수단 또는 신분증',
    detail:
      '정부24 온라인 신청 시 공동·금융인증서 또는 간편인증이 필요하며, 방문 접수 시 신분증을 지참합니다.',
    badge: '본인 확인',
  },
  {
    id: 'address-proof',
    title: '사업장 소재지 확인 정보 (자가 소유 오피스텔 등)',
    detail:
      '본인 소유의 주거용 오피스텔을 사업장으로 등록한 경우 사업자등록증상 주소와 동일하게 기재합니다.',
    badge: '필요 시',
  },
];

const KO_ECOM_STEPS = [
  {
    step: '01',
    title: '정부24 접속 및 본인 인증 로그인',
    detail:
      '정부24(gov.kr)에 접속한 뒤 공동·금융인증서 또는 민간 간편인증으로 로그인을 진행합니다.',
  },
  {
    step: '02',
    title: '‘통신판매업 신고’ 민원 검색 및 신고서 선택',
    detail:
      '상단 검색창에 ‘통신판매업신고’를 입력하고 시·군·구청 민원 서비스의 [신고하기] 버튼을 누릅니다.',
  },
  {
    step: '03',
    title: '사업자 정보 및 인터넷 도메인·호스트 정보 입력',
    detail:
      '상호, 사업자등록번호, 대표자 성명, 주소, 고객센터 연락처, 도메인 이름과 서버 소재지를 입력합니다.',
  },
  {
    step: '04',
    title: '판매 방식·취급 품목 선택 및 구비서류 첨부',
    detail:
      '판매방식(인터넷)과 취급 품목(콘텐츠·정보서비스 등)을 선택하고 준비한 서류 파일을 첨부합니다.',
  },
  {
    step: '05',
    title: '처리 완료 알림 확인 및 등록면허세 납부·신고증 발급',
    detail:
      '관할 지자체 승인(영업일 1~3일) 후 위택스 등에서 등록면허세를 납부하면 신고증을 즉시 출력할 수 있습니다.',
  },
];

const EN_ECOM: EcommerceModalMessages = {
  title: 'E-Commerce Registration & Gov24 Guide',
  subtitle: 'Checklist of required documents and online filing steps in Korea',
  closeAria: 'Close guide',
  sec1Title: '01. Current Registered Business Information',
  sec1Desc:
    'Ensure the business details and customer support contact below match your filing application.',
  bizNameCeoLabel: 'Company / Rep.',
  bizRegLabel: 'Business Reg. No.',
  bizEcomLabel: 'E-Commerce Reg.',
  bizContactLabel: 'Support / Email',
  sec2Title: '02. Required Documents Checklist',
  readyCountLabel: 'Ready',
  sec3Title: '03. Gov24 Online Application Steps (~10 min)',
  sec4Title: '04. Updating Footer After Approval',
  sec4Desc:
    'Once issued your registration number, set VITE_BIZ_ECOM_NO in environment settings to update the site footer automatically.',
  footerNotice: 'Confirm local district office rules before filing.',
  closeBtn: 'Close',
  goGov24Btn: 'Go to Gov24',
  docs: [
    {
      id: 'biz-cert',
      title: 'Business Registration Certificate',
      detail:
        'Issued via National Tax Service (Hometax). Verify online information / e-commerce business categories are included.',
      badge: 'Required',
    },
    {
      id: 'escrow-cert',
      title: 'Purchase Safety (Escrow) Service Certificate',
      detail:
        'Issued from your PG dashboard (e.g. Toss Payments) after merchant approval.',
      badge: 'Required',
    },
    {
      id: 'domain-host',
      title: 'Internet Domain URL & Host Server Location',
      detail:
        'Enter your connected website domain and hosting/cloud server location.',
      badge: 'Form Field',
    },
    {
      id: 'identity-auth',
      title: 'Representative Digital Auth / ID',
      detail:
        'Korean digital certificate or simple auth for Gov24 online filing.',
      badge: 'Identity',
    },
    {
      id: 'address-proof',
      title: 'Business Address Verification (Owner-occupied officetel)',
      detail:
        'Match the exact address on your business registration certificate.',
      badge: 'If needed',
    },
  ],
  steps: [
    {
      step: '01',
      title: 'Visit Gov24 (gov.kr) & Sign In',
      detail: 'Authenticate using a Korean financial certificate or simple pass.',
    },
    {
      step: '02',
      title: 'Search for E-Commerce Business Filing (통신판매업신고)',
      detail: 'Open the municipal filing service and click Apply.',
    },
    {
      step: '03',
      title: 'Enter Business, Contact & Domain/Host Info',
      detail:
        'Fill in company name, registration number, support phone/email, domain URL, and host server location.',
    },
    {
      step: '04',
      title: 'Select Sales Method & Upload Documents',
      detail:
        'Choose Internet sales and attach the escrow confirmation PDF/image.',
    },
    {
      step: '05',
      title: 'Pay Registration License Tax & Print Certificate',
      detail:
        'After approval (1–3 business days), pay the local license tax via Wetax to print your certificate.',
    },
  ],
};

export const ECOMMERCE_MODAL_MESSAGES: Record<
  SupportedLanguage,
  EcommerceModalMessages
> = {
  ko: {
    title: '통신판매업 신고 구비 서류 및 정부24 신청 안내',
    subtitle: '전자상거래 등에서의 소비자보호에 관한 법률 기준 온라인 신고 가이드',
    closeAria: '통신판매업 신고 안내 닫기',
    sec1Title: '01. 현재 사이트에 등록된 사업자 정보',
    sec1Desc:
      '신고서 작성 시 아래의 사업자 정보와 고객센터 연락처가 신청 내용과 일치해야 합니다.',
    bizNameCeoLabel: '상호 / 대표자',
    bizRegLabel: '사업자등록번호',
    bizEcomLabel: '통신판매업신고',
    bizContactLabel: '고객센터 / 이메일',
    sec2Title: '02. 신고 전 준비할 구비 서류',
    readyCountLabel: '준비 완료',
    sec3Title: '03. 정부24 온라인 신청 절차 (약 10분 소요)',
    sec4Title: '04. 신고증 발급 후 사이트 반영 방법',
    sec4Desc:
      '관할 지자체로부터 ‘제 2026-서울○○-0000 호’ 형식의 통신판매업 신고번호를 발급받으면 서비스 환경 설정(VITE_BIZ_ECOM_NO 등 사업자 정보 항목)에 입력해 하단 푸터 표기를 즉시 업데이트할 수 있습니다.',
    footerNotice: '신청 전 관할 시·군·구청 지역경제과 기준을 함께 확인해 주세요.',
    closeBtn: '닫기',
    goGov24Btn: '정부24 바로가기',
    docs: KO_ECOM_DOCS,
    steps: KO_ECOM_STEPS,
  },
  en: EN_ECOM,
  ja: {
    title: '通信販売業届出・必要書類と政府24申請ガイド',
    subtitle: '韓国の電子商取引法に基づくオンライン届出手順',
    closeAria: '閉じる',
    sec1Title: '01. サイトに登録された事業者情報',
    sec1Desc: '申請時は下記の事業者情報および窓口連絡先と一致させてください。',
    bizNameCeoLabel: '屋号 / 代表者',
    bizRegLabel: '事業者登録番号',
    bizEcomLabel: '通信販売業届出',
    bizContactLabel: '電話 / メール',
    sec2Title: '02. 事前準備書類チェックリスト',
    readyCountLabel: '準備完了',
    sec3Title: '03. 政府24 オンライン申請手順（約10分）',
    sec4Title: '04. 届出番号のサイト反映方法',
    sec4Desc:
      '自治体から通信販売業の届出番号が発行されたら、環境変数 VITE_BIZ_ECOM_NO に設定することでフッター表示を自動更新できます。',
    footerNotice: '申請前に管轄自治体の案内もあわせてご確認ください。',
    closeBtn: '閉じる',
    goGov24Btn: '政府24へ移動',
    docs: [
      {
        id: 'biz-cert',
        title: '事業者登録証の写し',
        detail: '国税庁（Hometax）発行。業種に電子商取引・オンライン情報サービスが含まれているか確認してください。',
        badge: '必須',
      },
      {
        id: 'escrow-cert',
        title: '購入安全サービス（エスクロー）利用確認証',
        detail: 'Toss Payments などの決済代行（PG）加盟後に加盟店管理画面から発行できます。',
        badge: '必須確認',
      },
      {
        id: 'domain-host',
        title: 'インターネットドメインおよびサーバー所在地',
        detail: '実際に接続されるドメインURLとホスティング／クラウドサーバーの所在地を入力します。',
        badge: '申請書記載',
      },
      {
        id: 'identity-auth',
        title: '代表者本人確認手段または身分証',
        detail: '政府24オンライン申請では韓国の金融・簡易認証が必要です。',
        badge: '本人確認',
      },
      {
        id: 'address-proof',
        title: '事業所所在地確認情報（自己所有オフィステル等）',
        detail: '事業者登録証に記載された住所と同一の住所を入力してください。',
        badge: '必要時',
      },
    ],
    steps: [
      { step: '01', title: '政府24（gov.kr）へアクセスしてログイン', detail: '金融認証書または簡易認証で本人確認ログインを行います。' },
      { step: '02', title: '「通信販売業届出（통신판매업신고）」を検索', detail: '市区町村の申請メニューから［申請する］を選択します。' },
      { step: '03', title: '事業者情報・連絡先・ドメイン情報を入力', detail: '屋号、登録番号、連絡先、ドメインURL、サーバー所在地を入力します。' },
      { step: '04', title: '販売方式の選択および必要書類の添付', detail: 'インターネット販売を選択し、購入安全サービス利用確認証を添付します。' },
      { step: '05', title: '登録免許税の納付および届出証の発行', detail: '承認通知（1〜3営業日）後、Wetaxで登録免許税を納付すると届出証を印刷できます。' },
    ],
  },
  zh: {
    title: '通信销售业申报材料与政府24办理指南',
    subtitle: '依据韩国电子商务消费者保护法的在线申报指引',
    closeAria: '关闭指南',
    sec1Title: '01. 当前网站登记的企业信息',
    sec1Desc: '填写申报表时请确保下方信息与申请内容保持一致。',
    bizNameCeoLabel: '企业名称 / 代表人',
    bizRegLabel: '营业执照号',
    bizEcomLabel: '网购备案申报',
    bizContactLabel: '客服 / 邮箱',
    sec2Title: '02. 申报前需准备的材料清单',
    readyCountLabel: '已准备',
    sec3Title: '03. 政府24 在线申报流程（约10分钟）',
    sec4Title: '04. 获批后更新页脚显示',
    sec4Desc:
      '收到管辖地方政府签发的通信销售业备案号后，将其填入环境变量 VITE_BIZ_ECOM_NO 即可自动更新网站页脚显示。',
    footerNotice: '提交前请同时核对所在区厅的受理标准。',
    closeBtn: '关闭',
    goGov24Btn: '前往政府24',
    docs: [
      {
        id: 'biz-cert',
        title: '营业执照（事业者登录证）副本',
        detail: '由韩国国税厅（Hometax）签发，请确认经营范围包含电子商务或互联网信息服务。',
        badge: '必备',
      },
      {
        id: 'escrow-cert',
        title: '购买安全服务（托管担保）使用确认书',
        detail: '接入 Toss Payments 等支付机构后，可在商户后台下载该确认文件。',
        badge: '必查',
      },
      {
        id: 'domain-host',
        title: '网站域名与主机服务器所在地',
        detail: '需填写网站实际绑定的域名 URL 及托管或云服务器所在地区。',
        badge: '申请必填',
      },
      {
        id: 'identity-auth',
        title: '代表人身份认证或证件',
        detail: '在政府24在线申报需使用韩国金融或简便身份认证。',
        badge: '实名核验',
      },
      {
        id: 'address-proof',
        title: '经营地址核验信息（自有公寓办公室等）',
        detail: '请确保填写地址与营业执照上的登记地址完全一致。',
        badge: '视情况',
      },
    ],
    steps: [
      { step: '01', title: '访问政府24（gov.kr）并实名登录', detail: '使用韩国共同/金融证书或简便认证完成登录。' },
      { step: '02', title: '搜索“通信销售业申报（통신판매업신고）”', detail: '选择所在市·郡·区厅受理服务并点击［申请］。' },
      { step: '03', title: '填写企业信息、联系方式与域名主机信息', detail: '依次录入公司名称、注册号、客服电话、邮箱及域名服务器地址。' },
      { step: '04', title: '选择销售方式并上传附件材料', detail: '勾选互联网销售并上传购买安全服务确认书等文件。' },
      { step: '05', title: '缴纳登记许可税并打印备案证书', detail: '审核通过（1~3个工作日）后在 Wetax 缴费即可打印证书。' },
    ],
  },
  es: {
    title: 'Guía de Registro de Comercio Electrónico (Gov24)',
    subtitle: 'Documentos necesarios y pasos de solicitud en línea en Corea',
    closeAria: 'Cerrar guía',
    sec1Title: '01. Información empresarial registrada',
    sec1Desc: 'Asegúrate de que los datos y el contacto coincidan con tu solicitud.',
    bizNameCeoLabel: 'Empresa / Rep.',
    bizRegLabel: 'N.º Registro Fiscal',
    bizEcomLabel: 'Registro E-Commerce',
    bizContactLabel: 'Soporte / Correo',
    sec2Title: '02. Lista de documentos requeridos',
    readyCountLabel: 'Listos',
    sec3Title: '03. Pasos en Gov24 (aprox. 10 min)',
    sec4Title: '04. Actualizar el pie de página tras la aprobación',
    sec4Desc: 'Una vez emitido el número oficial, configúralo en VITE_BIZ_ECOM_NO para actualizar el pie de página automáticamente.',
    footerNotice: 'Verifica las normas de la oficina municipal correspondiente.',
    closeBtn: 'Cerrar',
    goGov24Btn: 'Ir a Gov24',
    docs: [
      { id: 'biz-cert', title: 'Certificado de Registro Empresarial', detail: 'Emitido en Hometax; verifica que incluya actividades de comercio electrónico.', badge: 'Obligatorio' },
      { id: 'escrow-cert', title: 'Certificado de Servicio Escrow', detail: 'Descárgalo desde el panel de tu pasarela de pago (p. ej. Toss Payments).', badge: 'Obligatorio' },
      { id: 'domain-host', title: 'Dominio URL y ubicación del servidor', detail: 'Indica el dominio web activo y la ubicación del alojamiento o servidor cloud.', badge: 'Formulario' },
      { id: 'identity-auth', title: 'Autenticación digital del representante', detail: 'Certificado digital coreano o autenticación simple para Gov24.', badge: 'Identidad' },
      { id: 'address-proof', title: 'Comprobante de dirección comercial', detail: 'Debe coincidir exactamente con la dirección del registro fiscal.', badge: 'Si aplica' },
    ],
    steps: [
      { step: '01', title: 'Entra en Gov24 (gov.kr) e inicia sesión', detail: 'Accede mediante certificado financiero o autenticación simple.' },
      { step: '02', title: 'Busca el trámite de comercio electrónico (통신판매업신고)', detail: 'Abre el servicio municipal y pulsa Solicitar.' },
      { step: '03', title: 'Introduce datos fiscales, contacto y dominio', detail: 'Completa nombre comercial, número fiscal, soporte, dominio y servidor.' },
      { step: '04', title: 'Selecciona venta por Internet y adjunta archivos', detail: 'Adjunta el certificado de depósito/escrow en PDF o imagen.' },
      { step: '05', title: 'Paga la tasa e imprime tu certificado', detail: 'Tras la aprobación (1–3 días hábiles), abona el impuesto en Wetax.' },
    ],
  },
  fr: {
    title: 'Guide d’enregistrement E-Commerce (Gov24)',
    subtitle: 'Pièces justificatives et procédure de déclaration en ligne en Corée',
    closeAria: 'Fermer le guide',
    sec1Title: '01. Informations d’entreprise enregistrées',
    sec1Desc: 'Vérifiez que les coordonnées ci-dessous correspondent à votre dossier.',
    bizNameCeoLabel: 'Société / Rep.',
    bizRegLabel: 'N° d’immatriculation',
    bizEcomLabel: 'Déclaration E-Commerce',
    bizContactLabel: 'Support / E-mail',
    sec2Title: '02. Liste des pièces à préparer',
    readyCountLabel: 'Prêts',
    sec3Title: '03. Procédure en ligne sur Gov24 (~10 min)',
    sec4Title: '04. Mise à jour du pied de page après validation',
    sec4Desc: 'Une fois le numéro délivré, renseignez VITE_BIZ_ECOM_NO pour actualiser automatiquement le pied de page.',
    footerNotice: 'Consultez les critères de votre mairie avant le dépôt.',
    closeBtn: 'Fermer',
    goGov24Btn: 'Aller sur Gov24',
    docs: [
      { id: 'biz-cert', title: 'Certificat d’immatriculation commerciale', detail: 'Délivré sur Hometax ; vérifiez l’inclusion du commerce électronique.', badge: 'Requis' },
      { id: 'escrow-cert', title: 'Attestation de service séquestre (Escrow)', detail: 'Téléchargeable depuis l’espace marchand de votre prestataire (ex. Toss Payments).', badge: 'Requis' },
      { id: 'domain-host', title: 'Nom de domaine et localisation du serveur', detail: 'Indiquez l’URL du site et le lieu d’hébergement serveur.', badge: 'Formulaire' },
      { id: 'identity-auth', title: 'Authentification du représentant légal', detail: 'Certificat numérique coréen ou authentification simplifiée pour Gov24.', badge: 'Identité' },
      { id: 'address-proof', title: 'Justificatif d’adresse commerciale', detail: 'Doit correspondre à l’adresse figurant sur le certificat fiscal.', badge: 'Si requis' },
    ],
    steps: [
      { step: '01', title: 'Accédez à Gov24 (gov.kr) et connectez-vous', detail: 'Connectez-vous via certificat financier ou authentification simplifiée.' },
      { step: '02', title: 'Recherchez la déclaration e-commerce (통신판매업신고)', detail: 'Sélectionnez votre municipalité puis cliquez sur Déclarer.' },
      { step: '03', title: 'Saisissez les informations société et domaine', detail: 'Indiquez raison sociale, numéro fiscal, contact support, domaine et serveur.' },
      { step: '04', title: 'Choisissez la vente en ligne et joignez les pièces', detail: 'Ajoutez l’attestation séquestre au format PDF ou image.' },
      { step: '05', title: 'Réglez la taxe et imprimez le récépissé', detail: 'Après validation (1–3 jours ouvrés), réglez la taxe sur Wetax.' },
    ],
  },
  de: {
    title: 'Leitfaden zur E-Commerce-Meldung (Gov24)',
    subtitle: 'Checkliste erforderlicher Dokumente und Online-Antrag in Korea',
    closeAria: 'Leitfaden schließen',
    sec1Title: '01. Hinterlegte Unternehmensdaten',
    sec1Desc: 'Stellen Sie sicher, dass die folgenden Angaben mit Ihrem Antrag übereinstimmen.',
    bizNameCeoLabel: 'Firma / Inhaber',
    bizRegLabel: 'Steuernummer / Reg.',
    bizEcomLabel: 'E-Commerce-Nr.',
    bizContactLabel: 'Support / E-Mail',
    sec2Title: '02. Checkliste erforderlicher Dokumente',
    readyCountLabel: 'Bereit',
    sec3Title: '03. Online-Schritte auf Gov24 (ca. 10 Min.)',
    sec4Title: '04. Footer nach Genehmigung aktualisieren',
    sec4Desc: 'Hinterlegen Sie die erteilte Nummer in VITE_BIZ_ECOM_NO, um die Footer-Anzeige automatisch zu aktualisieren.',
    footerNotice: 'Prüfen Sie vorab die Vorgaben des zuständigen Bezirksamts.',
    closeBtn: 'Schließen',
    goGov24Btn: 'Zu Gov24',
    docs: [
      { id: 'biz-cert', title: 'Gewerbeanmeldung / Steuerzertifikat', detail: 'Über Hometax ausgestellt; E-Commerce-Kategorie prüfen.', badge: 'Erforderlich' },
      { id: 'escrow-cert', title: 'Treuhand- / Käuferschutz-Nachweis (Escrow)', detail: 'Im Händlerportal Ihres Zahlungsanbieters (z. B. Toss Payments) abrufbar.', badge: 'Erforderlich' },
      { id: 'domain-host', title: 'Domain-URL und Server-Standort', detail: 'Aktive Website-Domain sowie Standort des Hostings angeben.', badge: 'Pflichtfeld' },
      { id: 'identity-auth', title: 'Digitale Verifizierung / Ausweis', detail: 'Koreanisches Finanzzertifikat oder Simple-Auth für Gov24 erforderlich.', badge: 'Identität' },
      { id: 'address-proof', title: 'Adressnachweis (Eigentums-Officetel etc.)', detail: 'Muss exakt der Adresse auf der Gewerbeanmeldung entsprechen.', badge: 'Bei Bedarf' },
    ],
    steps: [
      { step: '01', title: 'Gov24 (gov.kr) öffnen und anmelden', detail: 'Per Finanzzertifikat oder Simple-Auth einloggen.' },
      { step: '02', title: 'E-Commerce-Meldung (통신판매업신고) suchen', detail: 'Kommunalen Dienst auswählen und auf Antrag klicken.' },
      { step: '03', title: 'Firmen-, Kontakt- und Domain-Daten eingeben', detail: 'Firmenname, Steuernummer, Support-Kontakt, Domain und Server eintragen.' },
      { step: '04', title: 'Vertriebsweg wählen und Dokumente hochladen', detail: 'Online-Vertrieb wählen und Treuhandnachweis anhängen.' },
      { step: '05', title: 'Gebühr zahlen und Bescheinigung drucken', detail: 'Nach Genehmigung (1–3 Werktage) über Wetax bezahlen und ausdrucken.' },
    ],
  },
  vi: {
    title: 'Hướng dẫn đăng ký TMĐT qua Gov24',
    subtitle: 'Danh sách hồ sơ cần chuẩn bị và quy trình nộp trực tuyến tại Hàn Quốc',
    closeAria: 'Đóng hướng dẫn',
    sec1Title: '01. Thông tin doanh nghiệp đã đăng ký',
    sec1Desc: 'Đảm bảo thông tin doanh nghiệp và liên hệ bên dưới khớp với hồ sơ nộp.',
    bizNameCeoLabel: 'Công ty / Đại diện',
    bizRegLabel: 'Mã số kinh doanh',
    bizEcomLabel: 'Số đăng ký TMĐT',
    bizContactLabel: 'Hỗ trợ / Email',
    sec2Title: '02. Danh sách hồ sơ cần chuẩn bị',
    readyCountLabel: 'Đã xong',
    sec3Title: '03. Quy trình nộp trên Gov24 (~10 phút)',
    sec4Title: '04. Cập nhật chân trang sau khi được duyệt',
    sec4Desc: 'Sau khi nhận số đăng ký chính thức, hãy điền vào biến VITE_BIZ_ECOM_NO để tự động cập nhật chân trang.',
    footerNotice: 'Vui lòng kiểm tra quy định của văn phòng quận/huyện trước khi nộp.',
    closeBtn: 'Đóng',
    goGov24Btn: 'Mở Gov24',
    docs: [
      { id: 'biz-cert', title: 'Bản sao Giấy đăng ký kinh doanh', detail: 'Cấp qua Hometax; kiểm tra có ngành nghề thương mại điện tử.', badge: 'Bắt buộc' },
      { id: 'escrow-cert', title: 'Giấy xác nhận dịch vụ bảo vệ thanh toán (Escrow)', detail: 'Tải từ trang quản trị cổng thanh toán (ví dụ: Toss Payments).', badge: 'Bắt buộc' },
      { id: 'domain-host', title: 'Tên miền và vị trí máy chủ lưu trữ', detail: 'Nhập URL tên miền thực tế và địa điểm máy chủ hosting/cloud.', badge: 'Điền đơn' },
      { id: 'identity-auth', title: 'Xác thực danh tính người đại diện', detail: 'Cần chứng thư số hoặc xác thực đơn giản Hàn Quốc khi nộp trên Gov24.', badge: 'Xác minh' },
      { id: 'address-proof', title: 'Thông tin xác minh địa chỉ kinh doanh', detail: 'Địa chỉ phải khớp hoàn toàn với giấy đăng ký kinh doanh.', badge: 'Khi cần' },
    ],
    steps: [
      { step: '01', title: 'Truy cập Gov24 (gov.kr) và đăng nhập', detail: 'Đăng nhập bằng chứng thư tài chính hoặc xác thực đơn giản.' },
      { step: '02', title: 'Tìm thủ tục đăng ký TMĐT (통신판매업신고)', detail: 'Chọn dịch vụ hành chính địa phương và nhấn Đăng ký.' },
      { step: '03', title: 'Nhập thông tin doanh nghiệp, liên hệ và tên miền', detail: 'Điền tên công ty, mã số thuế, SĐT hỗ trợ, tên miền và máy chủ.' },
      { step: '04', title: 'Chọn hình thức bán và đính kèm hồ sơ', detail: 'Chọn bán qua Internet và tải lên giấy xác nhận bảo vệ thanh toán.' },
      { step: '05', title: 'Nộp lệ phí và in giấy chứng nhận', detail: 'Sau khi duyệt (1–3 ngày làm việc), nộp phí qua Wetax để in giấy phép.' },
    ],
  },
};
