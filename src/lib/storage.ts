import {
  WorkspaceSession,
  PromptTemplate,
  VirtualFile,
  ExtractedMetadata,
} from "@/types/workspace";
import { createVirtualFile } from "./file-processor";

const DB_NAME = "scriptorium_ai_db";
const DB_VERSION = 1;
const SESSIONS_STORE = "sessions";
const TEMPLATES_STORAGE_KEY = "scriptorium_prompt_templates_v1";
const ACTIVE_SESSION_KEY = "scriptorium_active_session_id";
const CUSTOM_API_KEY_STORAGE = "scriptorium_gemini_api_key";

export const DEFAULT_PROMPT_TEMPLATES: PromptTemplate[] = [
  {
    id: "tpl_proofread_docs",
    title: "Корректура и улучшение стиля",
    category: "tech_docs",
    description: "Исправление орфографии, пунктуации, опечаток и улучшение читаемости с сохранением Markdown-структуры",
    prompt:
      "Исправь все орфографические, пунктуационные и стилистические ошибки во всех загруженных файлах. Улучши читаемость и структуру заголовков, сохранив техническую точность и Markdown-разметку.",
  },
  {
    id: "tpl_create_plan",
    title: "Составить план и извлечь тезисы",
    category: "tech_docs",
    description: "Генерация подробного плана по содержанию (PLAN.md), списка ключевых тезисов, терминов и сущностей",
    prompt:
      "Проанализируй все файлы, составь подробный структурированный план по содержанию в новом файле PLAN.md, а также извлеки ключевые тезисы, сущности и ключевые слова.",
  },
  {
    id: "tpl_smart_split",
    title: "Разделить текст на отдельные файлы",
    category: "literature",
    description: "Умная нарезка крупного документа или главы на логические файлы с понятными именами",
    prompt:
      "Раздели выбранный большой текст на логические отдельные файлы по главам или разделам, дай каждому файлу осмысленное имя и исправь в них ошибки.",
  },
  {
    id: "tpl_lecture_cleanup",
    title: "Очистка лекции + конспект",
    category: "lectures",
    description: "Очистка сырой расшифровки лекции от слов-паразитов, оформление разделов и создание саммари",
    prompt:
      "Очисти текст лекции от слов-паразитов и опечаток, оформи его с подзаголовками и создай отдельный файл SUMMARY.md с кратким конспектом и основными выводами.",
  },
];

export function getDemoProjectFiles(): VirtualFile[] {
  const techDoc = `# Архитектура распределённого шлюза данных (Черновик v0.9)

В этом документе описсана архитиктура высоконагруженного API-шлюза для синхронизации микросервисов и оброботки событий в реальном времени. Система преднозначена для маршрутизации входящих потоков и кеширования ответов.

## Раздел 1. Входящий контур и балансировка нагрузки

Входящий трафик поступает на балансировщик уровня L7 который проверяет JWT-токены и распределяет запросы по воркерам. Если токен просрочен или невалиден шлюз мгновенно возвращает ошибку 401 без обращения к бэкенду.Для защиты от всплесков трафика используется алгоритм Token Bucket с лимитом 1500 запросов в секунду на одного клиента.

## Раздел 2. Конвейер трансформации и агрегации данных

После авторизации запрос проходит через цепочку фильтров трансформации. На этом этапе заголовки нормализуются, а полезная нагрузка валидируется по JSON Schema. В случае когда клиент запрашивает сводный отчёт шлюз параллельно опрашивает сервис аналитики, сервис биллинга и каталог профилей, склеивая ответы в единый JSON-объект за 35 миллисекунд.

## Раздел 3. Отказоустойчивость, Circuit Breaker и телеметрия

Для предотвращения каскадных сбоев каждый внешний коннектор обёрнут в паттерн Circuit Breaker. При превышении порога в 5% ошибок за 10 секунд цепочка размыкается и клиенту отдаётся деградированный ответ из локального Redis-кеша. Все метрики задержек экспортируются в Prometheus и визуализируются в Grafana.`;

  const lectureTranscript = `# Расшифровка лекции: Принципы редактуры сложных текстов и документации

Эээ, ну значит, всем привет, коллеги. Сегодня мы, так сказать, поговорим о том, как приводить в порядок большие технические тексты, книги и вот эти бесконечные транскрибации встреч.

Часть первая. Почему сырой текст сложно читать.
Когда автор пишет черновик или, допустим, говорит на лекции, мысль часто скачет. Появляются повторы, опечатки, пропущенные запятые и огромные абзацы на полторы страницы. Читатель просто теряет нить повествования уже на третьей минуте.

Часть вторая. Метод трёх проходов редактуры.
На первом проходе мы всегда строим структуру и план по содержанию: выделяем разделы, тезисы и ключевые понятия. На втором проходе мы делим монолитный текст на отдельные логические файлы или главы, чтобы с каждым модулем было удобно работать. И только на третьем проходе мы вычищаем орфографию, пунктуацию и полируем стиль изложения.`;

  const literatureChapter = `# Хроники бумажного маяка

Глава 1. Туман над старой пристанью

Утренний туман медлено опускался на каменную набережную скрывая очертания старых деревянных лодок. Смотритель маяка Артур поправил воротник шерстяного пальто и открыл тяжёлую дубовую дверь архива, где на полках хранились сотни рукописных журналов за последние восемьдесят лет.

Глава 2. Механизм света и записная книжка

На верхнем ярусе башни тихо гудел часовой механизм вращающий линзу Френеля. Артур раскрыл кожаную тетрадь на странице с расчётами приливов и заметил что последние три записи были сделаны незнакомым почерком зелёными чернилами. Каждая строчка указывала точные координаты островов которых не было ни на одной морской карте.`;

  return [
    createVirtualFile("docs/architecture-gateway.md", techDoc, "original"),
    createVirtualFile("lectures/editorial-principles-raw.txt", lectureTranscript, "original"),
    createVirtualFile("literature/paper-lighthouse.md", literatureChapter, "original"),
  ];
}

export function createEmptyMetadata(): ExtractedMetadata {
  return {
    outline: [],
    theses: [],
    entities: [],
    keywords: [],
  };
}

export function createNewSession(
  title = "Новая редакторская сессия",
  initialFiles: VirtualFile[] = []
): WorkspaceSession {
  const now = Date.now();
  return {
    id: `session_${now}_${Math.random().toString(36).slice(2, 7)}`,
    title,
    createdAt: now,
    updatedAt: now,
    files: initialFiles,
    messages: [
      {
        id: `msg_welcome_${now}`,
        role: "assistant",
        content:
          "Добро пожаловать в **Scriptorium AI** (на базе **Gemini 3.1 Flash Lite**). Загрузите файлы, папку или ZIP-архив и напишите в чат, что нужно сделать: исправить ошибки, составить план по содержанию, извлечь тезисы или разделить большой документ на отдельные файлы.",
        timestamp: now,
      },
    ],
    metadata: createEmptyMetadata(),
  };
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      reject(new Error("IndexedDB недоступен"));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(SESSIONS_STORE)) {
        db.createObjectStore(SESSIONS_STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveSessionToDB(session: WorkspaceSession): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(SESSIONS_STORE, "readwrite");
      const store = tx.objectStore(SESSIONS_STORE);
      store.put({ ...session, updatedAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    localStorage.setItem(ACTIVE_SESSION_KEY, session.id);
  } catch (err) {
    console.warn("Не удалось сохранить сессию в IndexedDB:", err);
  }
}

export async function loadAllSessionsFromDB(): Promise<WorkspaceSession[]> {
  if (typeof window === "undefined") return [];
  try {
    const db = await openDatabase();
    const sessions = await new Promise<WorkspaceSession[]>((resolve, reject) => {
      const tx = db.transaction(SESSIONS_STORE, "readonly");
      const store = tx.objectStore(SESSIONS_STORE);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as WorkspaceSession[]) || []);
      req.onerror = () => reject(req.error);
    });
    return sessions.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch (err) {
    console.warn("Ошибка загрузки сессий из IndexedDB:", err);
    return [];
  }
}

export async function deleteSessionFromDB(sessionId: string): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(SESSIONS_STORE, "readwrite");
      const store = tx.objectStore(SESSIONS_STORE);
      store.delete(sessionId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn("Ошибка удаления сессии:", err);
  }
}

export function getActiveSessionId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ACTIVE_SESSION_KEY);
}

export function loadPromptTemplates(): PromptTemplate[] {
  if (typeof window === "undefined") return DEFAULT_PROMPT_TEMPLATES;
  try {
    const raw = localStorage.getItem(TEMPLATES_STORAGE_KEY);
    if (!raw) return DEFAULT_PROMPT_TEMPLATES;
    const parsed = JSON.parse(raw) as PromptTemplate[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_PROMPT_TEMPLATES;
  } catch {
    return DEFAULT_PROMPT_TEMPLATES;
  }
}

export function savePromptTemplates(templates: PromptTemplate[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(templates));
}

export function getStoredApiKey(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(CUSTOM_API_KEY_STORAGE) || "";
}

export function setStoredApiKey(key: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(CUSTOM_API_KEY_STORAGE, key.trim());
}
