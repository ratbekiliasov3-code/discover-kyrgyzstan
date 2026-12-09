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
});
