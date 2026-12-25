import type {
  AgentId,
  AgentProfile,
  DepartmentId,
  DesignTrackId,
  StageId,
  TrackTemplate,
} from '../types/studio';
import {
  ESPORTS_AGENTS,
  ESPORTS_STAGE_TITLES,
  ESPORTS_TRACK_TEMPLATES,
} from './esportsData';

export const STAGE_ORDER: StageId[] = ['brief', 'moodboard', 'layout', 'visual', 'qa', 'export'];

export const DEPARTMENTS: Record<
  DepartmentId,
  {
    id: DepartmentId;
    name: string;
    shortName: string;
    subtitle: string;
    defaultTrack: DesignTrackId;
    badge: string;
  }
> = {
  design: {
    id: 'design',
    name: 'Phòng Thiết Kế Đồ Họa',
    shortName: 'Phòng Thiết Kế',
    subtitle: '6 Agents Sáng tạo · 5 Mảng Đồ họa',
    defaultTrack: 'brand',
    badge: 'Studio 01',
  },
  esports: {
    id: 'esports',
    name: 'Phòng Esports · Veloce',
    shortName: 'Phòng Esports',
    subtitle: '6 Agents từ veloce-studio-agents (AOV · TFT · Event)',
    defaultTrack: 'esports_aov',
    badge: 'Studio 02',
  },
};

export const STAGE_TITLES: Record<StageId, string> = {
  brief: 'Brief',
  moodboard: 'Moodboard',
  layout: 'Bố cục',
  visual: 'Tạo hình AI',
  qa: 'QA Nghệ thuật',
  export: 'Xuất file',
};

export function getStageTitle(dept: DepartmentId, stageId: StageId): string {
  return dept === 'esports' ? ESPORTS_STAGE_TITLES[stageId] : STAGE_TITLES[stageId];
}

export const DESIGN_AGENTS: Record<'mina' | 'lumi' | 'bo' | 'piko' | 'taro' | 'kiri', AgentProfile> = {
  mina: {
    id: 'mina',
    departmentId: 'design',
    name: 'Mina',
    role: 'Tiếp nhận & Phân tích Brief',
    shortRole: 'Brief',
    stageId: 'brief',
    color: '#d97757',
    accentColor: '#faeae3',
    deskPos: [-3.4, 0, -2.5],
    deskLookAt: [-3.4, 0, -4.0],
    reviewPos: [-1.15, 0, 1.35],
    greeting: 'Em đã tổng hợp Brief xong, sếp duyệt giúp em nhé!',
    accessory: 'glasses',
    propKind: 'clipboard',
    initialQuestion:
      'Sếp cho em hỏi kỹ thêm một chút: sản phẩm này ưu tiên cảm giác sang trọng tối giản hay ấm áp gần gũi? Có màu sắc hay logo nào bắt buộc phải giữ không ạ?',
    quickAnswers: [
      'Ấm áp, thủ công, tối giản — ưu tiên sự tinh tế',
      'Trẻ trung, nổi bật để thu hút trên mạng xã hội',
      'Giữ đúng logo & bộ màu sẵn có trong thư mục máy',
    ],
  },
  lumi: {
    id: 'lumi',
    departmentId: 'design',
    name: 'Lumi',
    role: 'Nghiên cứu & Moodboard',
    shortRole: 'Moodboard',
    stageId: 'moodboard',
    color: '#5d8c68',
    accentColor: '#e6f0e8',
    deskPos: [0.0, 0, -2.9],
    deskLookAt: [0.0, 0, -4.2],
    reviewPos: [0.0, 0, 1.55],
    greeting: 'Mình tìm được 2 hướng màu và font rất hợp gu studio!',
    accessory: 'beret',
    propKind: 'palette',
    initialQuestion:
      'Sếp ưng hướng bảng màu & cặp font nào hơn? Nếu sếp muốn đổi sắc độ (đậm/nhạt hơn) hoặc trộn giữa 2 hướng thì nhắn mình chỉnh ngay nhé!',
    quickAnswers: [
      'Chốt hướng 1 — giữ nguyên hệ màu ấm',
      'Giảm độ bão hòa nhẹ để nhìn sang và dịu mắt hơn',
      'Đổi font tiêu đề sang nét Serif thanh lịch hơn',
    ],
  },
  bo: {
    id: 'bo',
    departmentId: 'design',
    name: 'Bo',
    role: 'Nội dung & Bố cục khung',
    shortRole: 'Bố cục',
    stageId: 'layout',
    color: '#d89b48',
    accentColor: '#f9efd9',
    deskPos: [3.3, 0, -2.4],
    deskLookAt: [3.3, 0, -3.9],
    reviewPos: [1.15, 0, 1.35],
    greeting: 'Em đã dựng wireframe và tiêu đề chính rồi ạ!',
    accessory: 'beanie',
    propKind: 'pencil',
    initialQuestion:
      'Sếp xem giúp em độ dài tiêu đề chính và thứ tự thị giác đã ổn chưa? Em có cần rút gọn chữ để chừa thêm khoảng thở cho hình ảnh không ạ?',
    quickAnswers: [
      'Rút gọn tiêu đề ngắn hơn, tăng khoảng thở',
      'Nhấn mạnh CTA nổi bật hơn ở phần dưới',
      'Bố cục cân đối rồi — chuyển sang Piko tạo hình',
    ],
  },
  piko: {
    id: 'piko',
    departmentId: 'design',
    name: 'Piko',
    role: 'Tạo hình Visual AI',
    shortRole: 'Visual AI',
    stageId: 'visual',
    color: '#458e98',
    accentColor: '#e3f1f3',
    deskPos: [3.5, 0, 1.4],
    deskLookAt: [4.6, 0, 1.4],
    reviewPos: [1.35, 0, 0.2],
    greeting: '3 phương án ảnh vừa render nóng hổi, mời sếp chọn!',
    accessory: 'goggles',
    propKind: 'brush',
    initialQuestion:
      'Sếp thích phương án nào nhất? Sếp có thể bật "Ghim ghi chú lên ảnh" chấm thẳng vào chỗ cần sửa rồi nhắn em ở đây để em ghi nhận sửa chính xác từng vùng!',
    quickAnswers: [
      'Chọn Phương án A — ánh sáng dịu và đúng chất liệu',
      'Tăng độ sáng nền và làm sạch chi tiết thừa ở góc',
      'Giữ bố cục này nhưng đổi sang ánh sáng tự nhiên hơn',
    ],
  },
  taro: {
    id: 'taro',
    departmentId: 'design',
    name: 'Taro',
    role: 'Phản biện & QA Nghệ thuật',
    shortRole: 'QA Art',
    stageId: 'qa',
    color: '#5c6b7a',
    accentColor: '#e8edf1',
    deskPos: [-3.5, 0, 1.5],
    deskLookAt: [-4.6, 0, 1.5],
    reviewPos: [-1.35, 0, 0.2],
    greeting: 'Tớ đã soi kỹ độ tương phản, lề an toàn và cảm xúc!',
    accessory: 'monocle',
    propKind: 'loupe',
    initialQuestion:
      'Tớ có đánh dấu 1 điểm lưu ý nhỏ về kích thước chữ/logo ở kích cỡ nhỏ. Sếp muốn quay lại tinh chỉnh ngay hay giữ nguyên để sang bước đóng gói?',
    quickAnswers: [
      'Đã nắm — ghi chú vào file bàn giao để hậu kỳ sau',
      'Quay lại tinh chỉnh cho đạt chuẩn 100% trước khi xuất',
      'Ổn rồi Taro, cho chuyển sang Kiri đóng gói!',
    ],
  },
  kiri: {
    id: 'kiri',
    departmentId: 'design',
    name: 'Kiri',
    role: 'Hoàn thiện & Xuất file',
    shortRole: 'Xuất file',
    stageId: 'export',
    color: '#bf6476',
    accentColor: '#f7e6ea',
    deskPos: [-1.9, 0, 3.0],
    deskLookAt: [-1.9, 0, 4.3],
    reviewPos: [0.0, 0, -1.05],
    greeting: 'Gói file cho Figma, Adobe và Canva sẵn sàng bàn giao!',
    accessory: 'headphones',
    propKind: 'tube',
    initialQuestion:
      'Sếp muốn em lưu toàn bộ hồ sơ trực tiếp vào Thư mục máy, tải file Brief (.md) hay chép Prompt đồng bộ sang Antigravity để chạy tiếp ạ?',
    quickAnswers: [
      'Lưu trực tiếp về Thư mục máy (studio-state + brief + task)',
      'Tải Brief (.md) & Spec (.json) để gửi khách hàng',
      'Chép Prompt tổng hợp sang Antigravity để render bản cuối',
    ],
  },
};

export const AGENTS: Record<AgentId, AgentProfile> = {
  ...DESIGN_AGENTS,
  ...ESPORTS_AGENTS,
};

export const AGENT_LIST: AgentProfile[] = Object.values(AGENTS);

export function getDepartmentAgents(dept: DepartmentId): AgentProfile[] {
  return AGENT_LIST.filter((a) => a.departmentId === dept);
}

const DESIGN_TRACK_TEMPLATES: Record<'brand' | 'social' | 'packaging' | 'illustration' | 'uiux', TrackTemplate> = {
  brand: {
    id: 'brand',
    departmentId: 'design',
    label: 'Nhận diện thương hiệu & Logo',
    shortLabel: 'Brand & Logo',
    description: 'Logo mark, bảng màu, font chữ và bộ văn phòng phẩm đồng bộ.',
    brief: {
      projectName: 'Botanica Roasters — Bộ Nhận Diện Thương Hiệu',
      clientGoal: 'Xây dựng hình ảnh thương hiệu cà phê rang xay thủ công ấm áp, tinh tế và dễ nhận diện trên cả bao bì lẫn mạng xã hội.',
      targetAudience: 'Khách hàng 22–38 tuổi yêu phong cách sống chậm, thẩm mỹ tối giản và cà phê đặc sản.',
      toneMood: 'Ấm cúng, thủ công, tự nhiên, hiện đại',
      deliverables: 'Logo chính/phụ, bảng màu, font pairing, namecard, sổ tay, phong bì',
    },
    moodboard: {
      selectedOptionId: 'warm-earth',
      palette: ['#F4EDE2', '#D97757', '#5D8C68', '#2B241D'],
      fontPairing: 'Fraunces Display + Be Vietnam Pro',
      directionNote: 'Ưu tiên chất liệu giấy mỹ thuật sần nhẹ, mảng màu đất nung phối xanh xô thơm.',
      options: [
        {
          id: 'warm-earth',
          title: 'Đất Nung & Giấy Sần',
          desc: 'Ấm áp, gần gũi, mang tinh thần thủ công cao cấp.',
          colors: ['#F4EDE2', '#D97757', '#5D8C68', '#2B241D'],
        },
        {
          id: 'nordic-roast',
          title: 'Minimal Bắc Âu',
          desc: 'Gọn gàng, tương phản cao, sang trọng hiện đại.',
          colors: ['#F7F5F0', '#C49A6C', '#465A54', '#1E1B18'],
        },
      ],
    },
    layout: {
      headline: 'Botanica Roasters',
      subheadline: 'Hương vị rang mộc từ cao nguyên — tinh gọn trong từng đường nét hình học.',
      cta: 'Xem Brand Guidelines',
      compositionStyle: 'Biểu tượng trung tâm + Lưới tỷ lệ vàng 8pt',
      aspectRatio: '1:1 & A4 Print',
    },
    visual: {
      prompt: 'Flat lay graphic design brand identity showcase on warm cream paper, minimal geometric logo mark in terracotta and sage green, kraft stationery, soft studio daylight',
      selectedVariantId: 'brand-a',
      engine: 'Recraft Vector',
      variants: [
        {
          id: 'brand-a',
          label: 'Phương án A · Stationery',
          engine: 'Recraft Vector',
          imageUrl: `${import.meta.env.BASE_URL}assets/brand.jpg`,
          styleNote: 'Logo hình học đối xứng dập chìm trên giấy kem, phối kraft ấm.',
        },
        {
          id: 'brand-b',
          label: 'Phương án B · Ứng dụng túi',
          engine: 'Flux / ComfyUI',
          imageUrl: `${import.meta.env.BASE_URL}assets/packaging.jpg`,
          styleNote: 'Xem thử logo khi lên bao bì thực tế dưới ánh sáng sáng sớm.',
        },
        {
          id: 'brand-c',
          label: 'Phương án C · Social kit',
          engine: 'Ideogram 4.6 (Chữ đẹp)',
          imageUrl: `${import.meta.env.BASE_URL}assets/social.jpg`,
          styleNote: 'Mở rộng nhận diện thành hệ thống khung bài đăng mạng xã hội.',
        },
      ],
    },
    qa: {
      overallScore: 94,
      summary: 'Hệ nhận diện có độ nhất quán rất cao, màu sắc giữ tốt cảm xúc thủ công ấm áp. Đề xuất tăng nhẹ độ đậm nét logo ở kích thước nhỏ (<16px).',
      checks: [
        { id: 'c1', label: 'Độ tương phản màu (WCAG & in ấn)', score: '96/100', status: 'pass', note: 'Đạt chuẩn khi in trên giấy kem và giấy kraft.' },
        { id: 'c2', label: 'Tính dễ đọc ở kích thước nhỏ', score: '88/100', status: 'warn', note: 'Nên tạo thêm bản logo đơn nét cho favicon/avatar.' },
        { id: 'c3', label: 'Độ đồng nhất phong cách thương hiệu', score: '98/100', status: 'pass', note: 'Xuyên suốt tốt giữa bộ văn phòng phẩm và ấn phẩm.' },
      ],
    },
    exportData: {
      handoffNote: 'Sẵn sàng xuất gói Brand Kit kèm bảng màu HEX/CMYK/Pantone và file vector gốc.',
      profiles: [
        { id: 'e-figma', name: 'Figma Brand Library', tool: 'Figma', formats: 'Design Tokens + SVG Components', note: 'Kèm style màu, text style và grid 8pt.', selected: true },
        { id: 'e-adobe', name: 'Adobe Print Master', tool: 'Adobe', formats: 'AI / EPS / PDF CMYK 300dpi', note: 'Đã convert font thành outline và chừa tràn lề 3mm.', selected: true },
        { id: 'e-canva', name: 'Canva Brand Kit', tool: 'Canva', formats: 'SVG Logo + PNG nền trong', note: 'Để team marketing tự thay nội dung nhanh.', selected: true },
      ],
    },
  },
  social: {
    id: 'social',
    departmentId: 'design',
    label: 'Ấn phẩm mạng xã hội & Marketing',
    shortLabel: 'Social & Poster',
    description: 'Bộ carousel, poster, banner chiến dịch đồng bộ nhận diện.',
    brief: {
      projectName: 'Chiến dịch Instagram — Organic Harmony',
      clientGoal: 'Tạo bộ carousel 5 slide giàu cảm xúc, giữ chân người đọc và tăng tỷ lệ lưu bài trên Instagram/Facebook.',
      targetAudience: 'Cộng đồng yêu thiết kế, decor và lối sống bền vững.',
      toneMood: 'Nhẹ nhàng, biên tập tạp chí, tinh tế',
      deliverables: 'Carousel 5 slide (1080x1350), Story recap, Banner cover',
    },
    moodboard: {
      selectedOptionId: 'editorial-linen',
      palette: ['#EFE7DA', '#C88966', '#8E9B84', '#3D352E'],
      fontPairing: 'Editorial Serif + Be Vietnam Pro',
      directionNote: 'Dùng nhiều khoảng trắng thở, khung ảnh vòm mềm và số thứ tự lớn.',
      options: [
        {
          id: 'editorial-linen',
          title: 'Tạp chí Linen',
          desc: 'Bố cục như tạp chí in, nhẹ nhàng và có chiều sâu.',
          colors: ['#EFE7DA', '#C88966', '#8E9B84', '#3D352E'],
        },
        {
          id: 'warm-studio',
          title: 'Studio Nắng Sớm',
          desc: 'Nhấn mảng màu đất nung nổi bật cho slide mở đầu.',
          colors: ['#FAF4EA', '#D97757', '#5D8C68', '#2B241D'],
        },
      ],
    },
    layout: {
      headline: 'Organic Harmony — Sống Chậm Tinh Tế',
      subheadline: '01/ Khởi nguồn từ chất liệu tự nhiên và bảng màu dịu mắt.',
      cta: 'Lưu & Chia sẻ bài viết',
      compositionStyle: 'Lưới bất đối xứng + Khung vòm cắt ảnh',
      aspectRatio: '4:5 (1080 × 1350)',
    },
    visual: {
      prompt: 'Editorial minimalist social media carousel poster set on warm linen background, terracotta sage and cream palette, botanical photography collage',
      selectedVariantId: 'social-a',
      engine: 'Ideogram 4.6 (Chữ đẹp)',
      variants: [
        {
          id: 'social-a',
          label: 'Phương án A · Carousel 5 slide',
          engine: 'Ideogram 4.6 (Chữ đẹp)',
          imageUrl: `${import.meta.env.BASE_URL}assets/social.jpg`,
          styleNote: 'Nhịp thị giác liên mạch giữa các slide khi lướt ngang.',
        },
        {
          id: 'social-b',
          label: 'Phương án B · Điểm nhấn Brand',
          engine: 'Recraft Vector',
          imageUrl: `${import.meta.env.BASE_URL}assets/brand.jpg`,
          styleNote: 'Tăng cường yếu tố nhận diện logo trên slide bìa và kết.',
        },
        {
          id: 'social-c',
          label: 'Phương án C · Showcase UI',
          engine: 'Flux / ComfyUI',
          imageUrl: `${import.meta.env.BASE_URL}assets/uiux.jpg`,
          styleNote: 'Phù hợp nếu bài đăng giới thiệu tính năng hoặc app mới.',
        },
      ],
    },
    qa: {
      overallScore: 92,
      summary: 'Tổng thể rất bắt mắt và đúng chất tạp chí. Cần kiểm tra lại cỡ chữ phụ trên màn hình điện thoại nhỏ ở slide 3.',
      checks: [
        { id: 's1', label: 'Thứ tự thị giác (Visual Hierarchy)', score: '95/100', status: 'pass', note: 'Tiêu đề số thứ tự dẫn mắt rõ ràng.' },
        { id: 's2', label: 'Cỡ chữ trên mobile', score: '86/100', status: 'warn', note: 'Đoạn mô tả slide 3 nên tăng tối thiểu lên 26px.' },
        { id: 's3', label: 'Sự liên kết giữa các slide', score: '96/100', status: 'pass', note: 'Mảng màu nối tiếp rất mượt.' },
      ],
    },
    exportData: {
      handoffNote: 'Đóng gói sẵn template chỉnh sửa chữ nhanh cho đội nội dung.',
      profiles: [
        { id: 'e-canva', name: 'Canva Carousel Template', tool: 'Canva', formats: 'Link Template chỉnh text/ảnh', note: 'Khóa sẵn lưới và font thương hiệu.', selected: true },
        { id: 'e-figma', name: 'Figma Social Frames', tool: 'Figma', formats: 'Auto-layout 4:5 + 9:16', note: 'Kèm component slide bìa/nội dung/CTA.', selected: true },
        { id: 'e-adobe', name: 'Photoshop Layered Pack', tool: 'Adobe', formats: 'PSD Smart Object + PNG export', note: 'Tách riêng layer chữ, màu và ảnh.', selected: false },
      ],
    },
  },
  packaging: {
    id: 'packaging',
    departmentId: 'design',
    label: 'Bao bì sản phẩm & In ấn',
    shortLabel: 'Bao bì & In',
    description: 'Thiết kế nhãn mác, túi hộp, khuôn bế và file chuẩn in CMYK.',
    brief: {
      projectName: 'Túi Cà Phê Ethiopia Guji — 250g',
      clientGoal: 'Nổi bật trên kệ quán và cửa hàng đặc sản nhưng vẫn giữ cảm giác tinh khiết, nguồn gốc tự nhiên.',
      targetAudience: 'Người yêu cà phê pha máy / pour-over tại nhà.',
      toneMood: 'Thủ công, minh bạch nguồn gốc, tinh tế',
      deliverables: 'Mặt trước/sau túi 250g, tem niêm phong, file in CMYK có tràn lề',
    },
    moodboard: {
      selectedOptionId: 'botanical-block',
      palette: ['#F1EADF', '#C9754D', '#4F6B57', '#2B241D'],
      fontPairing: 'Editorial Serif + Clean Grotesque',
      directionNote: 'Phân tầng màu (color blocking) rõ thông tin vị, kết hợp nét vẽ thực vật mảnh.',
      options: [
        {
          id: 'botanical-block',
          title: 'Khối Màu Thực Vật',
          desc: 'Cân bằng giữa thông tin rõ ràng và nét vẽ lá cà phê.',
          colors: ['#F1EADF', '#C9754D', '#4F6B57', '#2B241D'],
        },
        {
          id: 'matte-kraft',
          title: 'Giấy Kraft Mộc',
          desc: 'Đơn giản 2 màu mực in, tối ưu chi phí in ấn.',
          colors: ['#D9C5A7', '#7A4B2A', '#3D4F41', '#1F1B18'],
        },
      ],
    },
    layout: {
      headline: 'ETHIOPIA · GUJI',
      subheadline: 'Single Origin · Notes of Jasmine, Peach & Wild Berries',
      cta: '250g / Whole Bean Specialty Coffee',
      compositionStyle: 'Cân đối trung tâm theo đường hàn túi zip & van 1 chiều',
      aspectRatio: 'Dieline 130 × 210 × 80 mm',
    },
    visual: {
      prompt: 'Artisan specialty coffee pouch packaging mockup in matte cream, terracotta and sage green color blocks, minimalist botanical line illustration',
      selectedVariantId: 'pack-a',
      engine: 'Flux / ComfyUI',
      variants: [
        {
          id: 'pack-a',
          label: 'Phương án A · Túi đứng matte',
          engine: 'Flux / ComfyUI',
          imageUrl: `${import.meta.env.BASE_URL}assets/packaging.jpg`,
          styleNote: 'Van thoát khí đặt gọn giữa phần trắng, nét lá ôm khung đẹp.',
        },
        {
          id: 'pack-b',
          label: 'Phương án B · Đồng bộ Brand',
          engine: 'Recraft Vector',
          imageUrl: `${import.meta.env.BASE_URL}assets/brand.jpg`,
          styleNote: 'Phối kèm thiệp hướng dẫn pha và hộp quà tặng.',
        },
        {
          id: 'pack-c',
          label: 'Phương án C · Phiên bản Mascot',
          engine: 'Ideogram 4.6 (Chữ đẹp)',
          imageUrl: `${import.meta.env.BASE_URL}assets/mascot.jpg`,
          styleNote: 'Hướng bao bì quà tặng vui tươi có nhân vật đại diện.',
        },
      ],
    },
    qa: {
      overallScore: 95,
      summary: 'Vùng an toàn tránh đường hàn và vị trí van 1 chiều đạt chuẩn. Kiểm tra lại độ sắc nét của chữ trắng trên nền đất nung khi in offset.',
      checks: [
        { id: 'p1', label: 'Vị trí van & đường cắt bế (Dieline)', score: '97/100', status: 'pass', note: 'Không bị đè lên logo hay thông tin bắt buộc.' },
        { id: 'p2', label: 'Mực in & độ sắc nét chữ mảnh', score: '90/100', status: 'warn', note: 'Chữ trắng trên nền cam nên in 2 lớp mực hoặc tăng weight.' },
        { id: 'p3', label: 'Tác động thị giác trên kệ', score: '98/100', status: 'pass', note: 'Dễ nhận diện từ khoảng cách 2m.' },
      ],
    },
    exportData: {
      handoffNote: 'File in chuẩn nhà in kèm lớp Dieline riêng (Spot color).',
      profiles: [
        { id: 'e-adobe', name: 'Adobe Illustrator Dieline', tool: 'Adobe', formats: 'AI / PDF-X4 CMYK 300dpi', note: 'Tách riêng layer Dieline, Bleed 3mm và Spot UV.', selected: true },
        { id: 'e-figma', name: 'Figma Packaging Spec', tool: 'Figma', formats: 'Mockup presentation + specs', note: 'Gửi khách hàng xem và duyệt trực tuyến.', selected: true },
        { id: 'e-canva', name: 'Canva Sales Deck', tool: 'Canva', formats: 'PNG mockup độ nét cao', note: 'Đưa vào brochure giới thiệu đại lý.', selected: false },
      ],
    },
  },
  illustration: {
    id: 'illustration',
    departmentId: 'design',
    label: 'Minh họa & Mascot 2D/3D',
    shortLabel: 'Mascot & 3D',
    description: 'Nhân vật thương hiệu, sticker, minh họa biên tập & vinyl 3D.',
    brief: {
      projectName: 'Mascot Gấu Đỏ Họa Sĩ — Studio Buddy',
      clientGoal: 'Tạo nhân vật đại diện dễ thương làm gương mặt thương hiệu trên web, sticker và bộ mô hình blind-box.',
      targetAudience: 'Khách hàng trẻ yêu đồ chơi nghệ thuật (art toy) và sáng tạo.',
      toneMood: 'Đáng yêu, ấm áp, tinh nghịch, truyền cảm hứng',
      deliverables: 'Turnaround 3 góc, biểu cảm chính, bản render 3D clay/vinyl',
    },
    moodboard: {
      selectedOptionId: 'clay-toy',
      palette: ['#F3E5CE', '#CE6B49', '#6E4B3A', '#88B4A0'],
      fontPairing: 'Quicksand Bold + Be Vietnam Pro',
      directionNote: 'Tỷ lệ chibi 1:1.3, chất liệu vinyl nhám mềm như đồ chơi blind-box.',
      options: [
        {
          id: 'clay-toy',
          title: 'Blind-box Mịn Ấm',
          desc: 'Ánh sáng studio dịu, dễ tạo thiện cảm ngay lập tức.',
          colors: ['#F3E5CE', '#CE6B49', '#6E4B3A', '#88B4A0'],
        },
        {
          id: 'pastel-pop',
          title: 'Pastel Sinh Động',
          desc: 'Phối thêm điểm nhấn xanh bạc hà và vàng mật ong.',
          colors: ['#FAF4EA', '#E09165', '#6AA59A', '#E8B85C'],
        },
      ],
    },
    layout: {
      headline: 'Gấu Đỏ Họa Sĩ — Bảng Nhân Vật',
      subheadline: 'Mũ beret kem + Cọ gỗ màu pastel + Đuôi vằn đặc trưng.',
      cta: 'Chốt tạo hình & Biểu cảm',
      compositionStyle: 'Góc 3/4 chính diện trên nền kem sạch',
      aspectRatio: '1:1 Avatar & Sticker Pack',
    },
    visual: {
      prompt: 'Cute stylized 3D clay toy mascot red panda wearing miniature cream painter beret holding wooden paintbrush, soft pastel lighting, blind box vinyl texture',
      selectedVariantId: 'mascot-a',
      engine: 'Flux / ComfyUI',
      variants: [
        {
          id: 'mascot-a',
          label: 'Phương án A · 3D Clay',
          engine: 'Flux / ComfyUI',
          imageUrl: `${import.meta.env.BASE_URL}assets/mascot.jpg`,
          styleNote: 'Đôi mắt tròn bóng, cầm cọ dễ thương, chi tiết lông gọn gàng.',
        },
        {
          id: 'mascot-b',
          label: 'Phương án B · Hướng Icon',
          engine: 'Recraft Vector',
          imageUrl: `${import.meta.env.BASE_URL}assets/brand.jpg`,
          styleNote: 'Giản lược hình học để dùng làm badge/sticker nhỏ.',
        },
        {
          id: 'mascot-c',
          label: 'Phương án C · Trên ấn phẩm',
          engine: 'Ideogram 4.6 (Chữ đẹp)',
          imageUrl: `${import.meta.env.BASE_URL}assets/social.jpg`,
          styleNote: 'Ứng dụng nhân vật trong chiến dịch mạng xã hội.',
        },
      ],
    },
    qa: {
      overallScore: 96,
      summary: 'Tỷ lệ đầu–thân rất đáng yêu, đọc bóng (silhouette) rõ ràng kể cả khi thu nhỏ làm sticker chat.',
      checks: [
        { id: 'm1', label: 'Khả năng nhận diện bóng (Silhouette)', score: '97/100', status: 'pass', note: 'Mũ beret và đuôi sọc tạo dấu ấn rất riêng.' },
        { id: 'm2', label: 'Cân bằng màu sắc & chất liệu', score: '96/100', status: 'pass', note: 'Chất liệu nhám mềm tương phản đẹp với mắt bóng.' },
        { id: 'm3', label: 'Khả năng chuyển sang 2D/3D', score: '94/100', status: 'pass', note: 'Các mảng hình đơn giản, dễ dựng mesh & rig xương.' },
      ],
    },
    exportData: {
      handoffNote: 'Sẵn sàng chuyển giao sang bộ phận dựng 3D/in Sticker và marketing.',
      profiles: [
        { id: 'e-adobe', name: 'Adobe Vector & Sticker', tool: 'Adobe', formats: 'PSD Layer + AI Cutline', note: 'Kèm viền trắng cắt bế cho sticker.', selected: true },
        { id: 'e-figma', name: 'Figma Mascot Library', tool: 'Figma', formats: 'PNG tách nền 4K + Biểu cảm', note: 'Gắn trực tiếp vào empty state & onboarding.', selected: true },
        { id: 'e-canva', name: 'Canva Sticker Pack', tool: 'Canva', formats: 'PNG trong suốt + Social frames', note: 'Dễ kéo thả vào story và bài đăng.', selected: true },
      ],
    },
  },
  uiux: {
    id: 'uiux',
    departmentId: 'design',
    label: 'UI/UX & Giao diện Web/App',
    shortLabel: 'UI/UX App',
    description: 'Wireframe, design system, màn hình mobile/web và component.',
    brief: {
      projectName: 'Roast & Bloom — Mobile Ordering App',
      clientGoal: 'Thiết kế trải nghiệm đặt cà phê nhanh gọn, ấm áp, hiển thị rõ hương vị hạt và tiến độ pha chế.',
      targetAudience: 'Khách hàng đặt cà phê mang đi mỗi sáng qua điện thoại.',
      toneMood: 'Sạch sẽ, ấm áp, thân thiện, dễ bấm một tay',
      deliverables: 'Design System, Home/Product/Cart screens, interactive prototype',
    },
    moodboard: {
      selectedOptionId: 'warm-ui',
      palette: ['#F7F3EC', '#C86442', '#64836B', '#2F2620'],
      fontPairing: 'Editorial Serif + Be Vietnam Pro',
      directionNote: 'Thẻ bo góc mềm 16px, bóng đổ dịu nhẹ và nút CTA đất nung nổi bật.',
      options: [
        {
          id: 'warm-ui',
          title: 'Warm Editorial UI',
          desc: 'Cảm giác như lật menu quán cà phê boutique.',
          colors: ['#F7F3EC', '#C86442', '#64836B', '#2F2620'],
        },
        {
          id: 'clean-sage',
          title: 'Minimal Sage',
          desc: 'Mát mắt, nhấn xanh lá cây thiên nhiên.',
          colors: ['#F5F7F4', '#5D8C68', '#D97757', '#1F2421'],
        },
      ],
    },
    layout: {
      headline: 'Single Origin Espresso',
      subheadline: 'Chọn kích cỡ, loại sữa và đặt ngay chỉ trong 2 lần chạm.',
      cta: 'Order Now — $5.90',
      compositionStyle: 'Card stack + Bottom action bar cho thao tác một tay',
      aspectRatio: '390 × 844 (Mobile App)',
    },
    visual: {
      prompt: 'Clean modern UI/UX mobile app design system showcase on warm cream desk, soft organic cards, terracotta accent buttons, sage green badges',
      selectedVariantId: 'ui-a',
      engine: 'Ideogram 4.6 (Chữ đẹp)',
      variants: [
        {
          id: 'ui-a',
          label: 'Phương án A · Full System',
          engine: 'Ideogram 4.6 (Chữ đẹp)',
          imageUrl: `${import.meta.env.BASE_URL}assets/uiux.jpg`,
          styleNote: 'Đầy đủ 3 màn hình chính, nút bấm, badge và bảng màu.',
        },
        {
          id: 'ui-b',
          label: 'Phương án B · Visual Brand',
          engine: 'Recraft Vector',
          imageUrl: `${import.meta.env.BASE_URL}assets/brand.jpg`,
          styleNote: 'Liên kết icon & logo đồng nhất với bản web/in ấn.',
        },
        {
          id: 'ui-c',
          label: 'Phương án C · Onboarding Mascot',
          engine: 'Flux / ComfyUI',
          imageUrl: `${import.meta.env.BASE_URL}assets/mascot.jpg`,
          styleNote: 'Tăng tính thân thiện ở màn hình chào mừng và chờ đơn.',
        },
      ],
    },
    qa: {
      overallScore: 93,
      summary: 'Luồng đặt hàng rõ ràng và thẩm mỹ nhất quán. Đề xuất tăng nhẹ vùng chạm của nút (+/-) số lượng lên tối thiểu 44×44pt.',
      checks: [
        { id: 'u1', label: 'Độ tương phản chữ & nút CTA', score: '95/100', status: 'pass', note: 'Nút đất nung chữ trắng đọc rất rõ.' },
        { id: 'u2', label: 'Kích thước vùng chạm (Touch target)', score: '88/100', status: 'warn', note: 'Cần mở rộng padding nút số lượng trong giỏ hàng.' },
        { id: 'u3', label: 'Tính tái sử dụng Design Tokens', score: '96/100', status: 'pass', note: 'Chuẩn hóa màu, bo góc và typography scale.' },
      ],
    },
    exportData: {
      handoffNote: 'Sẵn sàng chuyển sang dev frontend hoặc trình diễn prototype với khách.',
      profiles: [
        { id: 'e-figma', name: 'Figma Auto-Layout System', tool: 'Figma', formats: 'Variables + Components + Prototype', note: 'Kèm trạng thái default/hover/disabled.', selected: true },
        { id: 'e-adobe', name: 'Adobe Icon & Asset Kit', tool: 'Adobe', formats: 'SVG Icons + 2x/3x WebP', note: 'Tối ưu dung lượng tải cho mobile app.', selected: true },
        { id: 'e-canva', name: 'Canva Pitch Deck', tool: 'Canva', formats: 'Mockup màn hình trình chiếu', note: 'Dùng thuyết trình khách hàng/nhà đầu tư.', selected: false },
      ],
    },
  },
};

export const TRACK_TEMPLATES: Record<DesignTrackId, TrackTemplate> = {
  ...DESIGN_TRACK_TEMPLATES,
  ...ESPORTS_TRACK_TEMPLATES,
};

export function getDepartmentTracks(dept: DepartmentId): TrackTemplate[] {
  return Object.values(TRACK_TEMPLATES).filter((t) => t.departmentId === dept);
}

export const INITIAL_PROVIDER_LIST = [
  {
    role: 'Nền tảng chính: Điều phối, Brief, Copy & QA',
    provider: 'Antigravity (Gói Google Pro có sẵn)',
    status: '0 đồng phát sinh',
    desc: 'Sử dụng trực tiếp AI trong Antigravity làm bộ não trung tâm cho Mina, Lumi, Bo, Taro và Kiri — không tốn phí API lẻ.',
  },
  {
    role: 'Tạo ảnh Concept, Mockup & Mascot 3D',
    provider: 'Antigravity Image Gen (tích hợp sẵn)',
    status: '0 đồng phát sinh',
    desc: 'Sinh trực tiếp hình minh họa, bao bì, brand mockup như các mẫu đang hiển thị trong studio.',
  },
  {
    role: 'Lưu trữ & Bàn giao tài nguyên (Phụ trợ)',
    provider: 'Google Drive (gói sẵn có) + Export Local',
    status: '0 đồng phát sinh',
    desc: 'Sao lưu Brief, Moodboard, asset và gói xuất JSON/SVG trực tiếp trên máy hoặc Google Drive cá nhân.',
  },
  {
    role: 'Hậu kỳ & Chỉnh sửa cuối (Phụ trợ)',
    provider: 'Figma Free / Canva Free / Photopea',
    status: '0 đồng (Bản Free)',
    desc: 'Photopea thay Photoshop mở file PSD miễn phí; Figma Free & Canva Free chỉnh layout nhanh.',
  },
  {
    role: 'Nâng cao tùy chọn (Khi cần Vector/Local)',
    provider: 'ComfyUI / Ideogram Dev / Inkscape (Open Source)',
    status: '0 đồng (Mã nguồn mở)',
    desc: 'Chỉ dùng bổ trợ khi bạn có GPU hoặc cần tự động hóa chuyển đổi vector SVG chuyên sâu.',
  },
];
