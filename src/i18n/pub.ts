import { fb } from "@/lib/fallback";
/** Publication statuses of a partner offer and the moderation texts. */
export const PUB = fb({
  en: {
    status: { draft: "Draft", review: "On review", live: "Published", paused: "Paused", rejected: "Rejected", archive: "Archive" },
    pause: "Pause", resume: "Resume", archive: "Archive", reasonLabel: "Reason for the partner", reasonPh: "What to fix before publishing", reasonIs: "Reason", reject: "Reject with a reason",
    rejectedList: "Rejected and archived", restore: "Restore",
  },
  ru: {
    status: { draft: "Черновик", review: "На проверке", live: "Опубликовано", paused: "На паузе", rejected: "Отклонено", archive: "Архив" },
    pause: "Приостановить", resume: "Возобновить", archive: "В архив", reasonLabel: "Причина для партнёра", reasonPh: "Что исправить перед публикацией", reasonIs: "Причина", reject: "Отклонить с причиной",
    rejectedList: "Отклонённые и архив", restore: "Вернуть",
  },
  ky: {
    status: { draft: "Черновик", review: "Текшерүүдө", live: "Жарыяланды", paused: "Тындырылды", rejected: "Четке кагылды", archive: "Архив" },
    pause: "Тындыруу", resume: "Улантуу", archive: "Архивге", reasonLabel: "Өнөктөш үчүн себеп", reasonPh: "Жарыялоодон мурун эмнени оңдоо керек", reasonIs: "Себеби", reject: "Себеби менен четке кагуу",
    rejectedList: "Четке кагылган жана архив", restore: "Кайтаруу",
  },
  ar: {
    status: { draft: "مسودة", review: "قيد المراجعة", live: "منشور", paused: "متوقف مؤقتًا", rejected: "مرفوض", archive: "الأرشيف" },
    pause: "إيقاف مؤقت", resume: "استئناف", archive: "أرشفة", reasonLabel: "السبب للشريك", reasonPh: "ما يجب إصلاحه قبل النشر", reasonIs: "السبب", reject: "رفض مع ذكر السبب",
    rejectedList: "المرفوضة والمؤرشفة", restore: "استعادة",
  },
  zh: {
    status: { draft: "草稿", review: "审核中", live: "已发布", paused: "已暂停", rejected: "已拒绝", archive: "已归档" },
    pause: "暂停", resume: "恢复", archive: "归档", reasonLabel: "给合作伙伴的原因", reasonPh: "发布前需要修改什么", reasonIs: "原因", reject: "说明原因并拒绝",
    rejectedList: "已拒绝和已归档", restore: "恢复",
  },
});
