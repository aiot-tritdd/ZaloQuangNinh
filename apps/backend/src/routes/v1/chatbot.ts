import crypto from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { authenticate } from '../../auth/middleware';

export const chatbotRouter = Router();
chatbotRouter.use(authenticate);

const DEFAULT_TENANT = 'btqn';
function tenantId(req: Request): string {
  return req.header('X-Tenant-Id') ?? DEFAULT_TENANT;
}

const SUPPORTED_LOCALES = ['vi', 'en', 'zh', 'ko', 'ja'] as const;

// Simple keyword-based FAQ engine — in production replace with LLM/RAG pipeline
const FAQ_VI: Array<{ keywords: string[]; answer: string }> = [
  { keywords: ['giờ', 'mở cửa', 'đóng cửa', 'thời gian'], answer: 'Bảo tàng mở cửa từ 7:30 đến 17:00 các ngày trong tuần, nghỉ thứ Hai và các ngày lễ.' },
  { keywords: ['vé', 'giá', 'phí', 'ticket'], answer: 'Giá vé người lớn: 30.000 VNĐ, trẻ em dưới 15 tuổi: miễn phí. Học sinh, sinh viên: 15.000 VNĐ.' },
  { keywords: ['địa chỉ', 'ở đâu', 'đường', 'tìm'], answer: 'Bảo tàng Quảng Ninh tọa lạc tại đường Yết Kiêu, TP. Hạ Long, Quảng Ninh.' },
  { keywords: ['wifi', 'internet', 'mạng'], answer: 'Bảo tàng có WiFi miễn phí. Mật khẩu hiển thị tại quầy lễ tân.' },
  { keywords: ['chụp ảnh', 'quay phim', 'camera'], answer: 'Cho phép chụp ảnh cá nhân không dùng đèn flash. Quay phim thương mại cần xin phép trước.' },
  { keywords: ['hướng dẫn viên', 'tour', 'tham quan'], answer: 'Hướng dẫn viên phục vụ theo đặt lịch trước. Liên hệ: +84 203 3625 034 hoặc qua ứng dụng.' },
  { keywords: ['trống đồng', 'đông sơn'], answer: 'Trống đồng Đông Sơn là hiện vật tiêu biểu nhất của bảo tàng, có niên đại thế kỷ 3–2 TCN. Hiện vật được trưng bày tại Phòng cổ vật Đông Sơn, tầng 1.' },
  { keywords: ['gốm', 'sứ', 'bình'], answer: 'Bộ sưu tập gốm sứ thời Trần được trưng bày tại Phòng gốm sứ, tầng 2. Nổi bật là bình gốm men ngọc thế kỷ 13–14.' },
  { keywords: ['hạ long', 'thuyền', 'ngư dân'], answer: 'Khu trưng bày về cuộc sống Hạ Long tại Phòng lịch sử Hạ Long, tầng 2, giới thiệu văn hóa ngư dân và di sản thiên nhiên.' },
];

const FAQ_EN: Array<{ keywords: string[]; answer: string }> = [
  { keywords: ['hours', 'open', 'close', 'time'], answer: 'The museum is open 7:30–17:00 on weekdays. Closed Mondays and public holidays.' },
  { keywords: ['ticket', 'price', 'fee', 'admission'], answer: 'Adult tickets: 30,000 VND. Children under 15: free. Students: 15,000 VND.' },
  { keywords: ['address', 'location', 'where', 'find'], answer: 'Quảng Ninh Museum is located on Yết Kiêu Street, Hạ Long City, Quảng Ninh Province.' },
  { keywords: ['wifi', 'internet'], answer: 'Free WiFi is available. Ask for the password at the reception desk.' },
  { keywords: ['photo', 'picture', 'camera', 'filming'], answer: 'Personal photography without flash is permitted. Commercial filming requires prior permission.' },
];

function findAnswer(message: string, locale: string): string | null {
  const faq = locale === 'vi' ? FAQ_VI : FAQ_EN;
  const lower = message.toLowerCase();
  for (const item of faq) {
    if (item.keywords.some((k) => lower.includes(k))) {
      return item.answer;
    }
  }
  return null;
}

// Human handoff trigger keywords
const HANDOFF_TRIGGERS = ['nhân viên', 'người thật', 'gặp trực tiếp', 'human', 'staff', 'real person', 'connect me'];

function needsHandoff(message: string): boolean {
  const lower = message.toLowerCase();
  return HANDOFF_TRIGGERS.some((t) => lower.includes(t));
}

// In-memory conversation history per session (last 10 turns)
const conversations = new Map<string, Array<{ role: 'user' | 'bot'; text: string; ts: string }>>();

const messageSchema = z.object({
  message: z.string().min(1).max(1000),
  sessionId: z.string().min(4).max(256),
  locale: z.enum(SUPPORTED_LOCALES).default('vi'),
});

// POST /api/v1/chatbot/message
chatbotRouter.post('/chatbot/message', (req: Request, res: Response) => {
  const parsed = messageSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Validation failed', issues: parsed.error.issues });
  }

  const { message, sessionId, locale } = parsed.data;
  const tid = tenantId(req);

  // Anonymize session key
  const anonKey = crypto.createHash('sha256').update(`${tid}:${sessionId}`).digest('hex').slice(0, 20);

  const history = conversations.get(anonKey) ?? [];

  // Check if human handoff is needed
  if (needsHandoff(message)) {
    const handoffMsg = locale === 'vi'
      ? 'Tôi sẽ kết nối bạn với nhân viên bảo tàng. Vui lòng chờ trong giây lát hoặc gọi: +84 203 3625 034.'
      : 'I am connecting you with museum staff. Please hold or call: +84 203 3625 034.';

    history.push({ role: 'user', text: message, ts: new Date().toISOString() });
    history.push({ role: 'bot', text: handoffMsg, ts: new Date().toISOString() });
    conversations.set(anonKey, history.slice(-20));

    return res.json({
      response: handoffMsg,
      handoff: true,
      locale,
      sessionId: anonKey,
    });
  }

  // FAQ lookup
  const answer = findAnswer(message, locale) ?? (
    locale === 'vi'
      ? 'Xin lỗi, tôi chưa có thông tin về câu hỏi này. Bạn có thể hỏi về giờ mở cửa, giá vé, hoặc các phòng trưng bày.'
      : 'I don\'t have information on that yet. You can ask about opening hours, ticket prices, or exhibit halls.'
  );

  history.push({ role: 'user', text: message, ts: new Date().toISOString() });
  history.push({ role: 'bot', text: answer, ts: new Date().toISOString() });
  conversations.set(anonKey, history.slice(-20));

  return res.json({
    response: answer,
    handoff: false,
    locale,
    sessionId: anonKey,
  });
});

// GET /api/v1/chatbot/history — retrieve conversation history (anonymized)
chatbotRouter.get('/chatbot/history', (req: Request, res: Response) => {
  const sessionId = req.query.sessionId as string | undefined;
  if (!sessionId) {
    return res.status(400).json({ error: 'sessionId query param required' });
  }

  const tid = tenantId(req);
  const anonKey = crypto.createHash('sha256').update(`${tid}:${sessionId}`).digest('hex').slice(0, 20);
  const history = conversations.get(anonKey) ?? [];

  return res.json({ data: history, sessionId: anonKey });
});
