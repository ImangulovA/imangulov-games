/** Words of the feedback form. */
export interface FeedbackWords {
  lang: string;
  button: string;
  title: string;
  note: string;
  bug: string;
  idea: string;
  text: string;
  bugHint: string;
  ideaHint: string;
  email: string;
  emailHint: string;
  emailWarning: string;
  send: string;
  sending: string;
  thanks: (issue: number | null) => string;
  close: string;
  captchaWait: string;
  failed: Readonly<Record<"captcha" | "rate_limited" | "bad_email" | "error", string>>;
}

/** Russian words of the form. */
export const RU_FEEDBACK: FeedbackWords = {
  bug: "Что-то сломалось",
  bugHint: "Что случилось и в какой игре? Что вы делали перед этим?",
  button: "Сообщить об ошибке или предложить идею",
  captchaWait: "Проверяем, что вы не робот…",
  close: "Закрыть",
  email: "Email (необязательно)",
  emailHint: "Если хотите, чтобы я ответил.",
  emailWarning:
    "Обращения публикуются в открытом репозитории на GitHub: адрес увидит любой. Оставьте поле пустым, если не хотите этого.",
  failed: {
    bad_email: "Проверьте адрес почты или оставьте поле пустым.",
    captcha: "Проверка на робота не прошла. Попробуйте ещё раз.",
    error: "Не получилось отправить. Попробуйте позже.",
    rate_limited: "Слишком много сообщений за час. Попробуйте позже.",
  },
  idea: "Предложить улучшение",
  ideaHint: "Что бы вы добавили или поменяли?",
  lang: "ru",
  note: "Сообщение станет задачей в репозитории игр на GitHub.",
  send: "Отправить",
  sending: "Отправляем…",
  text: "Сообщение",
  thanks: (issue) =>
    issue === null
      ? "Спасибо! Сообщение отправлено."
      : `Спасибо! Сообщение отправлено, задача №${String(issue)}.`,
  title: "Обратная связь",
};

/** English words of the form. */
export const EN_FEEDBACK: FeedbackWords = {
  bug: "Something is broken",
  bugHint: "What happened, and in which game? What did you do just before?",
  button: "Report a bug or suggest an idea",
  captchaWait: "Checking you are not a robot…",
  close: "Close",
  email: "Email (optional)",
  emailHint: "If you would like a reply.",
  emailWarning:
    "Messages are published in a public GitHub repository: anyone will see the address. Leave it empty if you do not want that.",
  failed: {
    bad_email: "Check the email address or leave it empty.",
    captcha: "The robot check failed. Please try again.",
    error: "Could not send. Please try later.",
    rate_limited: "Too many messages this hour. Please try later.",
  },
  idea: "Suggest an idea",
  ideaHint: "What would you add or change?",
  lang: "en",
  note: "Your message becomes an issue in the games repository on GitHub.",
  send: "Send",
  sending: "Sending…",
  text: "Message",
  thanks: (issue) =>
    issue === null
      ? "Thank you! Your message is sent."
      : `Thank you! Your message is sent, issue #${String(issue)}.`,
  title: "Feedback",
};
