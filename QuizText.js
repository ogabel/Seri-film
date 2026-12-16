// Viktorina matnlari (o'zbekcha va ruscha). Savollarning o'zi serverda.
export const PLANS = [
  { id: "week", days: 7, price: 400 },
  { id: "month", days: 30, price: 1500, best: true },
];

export function quizText(isRu) {
  return {
    title: isRu ? "Ежедневная викторина" : "Kunlik viktorina",
    rules: isRu
      ? ["15 вопросов каждый день", "Правильный ответ: +10 🪙", "Все 15 завершены: +20 🪙", "Все 15 верно: ещё +50 🪙"]
      : ["Har kuni 15 ta savol", "To'g'ri javob: +10 🪙", "Hammasi tugasa: +20 🪙", "15 tasi ham to'g'ri bo'lsa: yana +50 🪙"],
    start: isRu ? "Начать" : "Boshlash",
    cont: isRu ? "Продолжить" : "Davom etish",
    shop: isRu ? "Магазин Premium" : "Premium do'koni",
    doneToday: isRu ? "Сегодня вы уже сыграли!" : "Bugun o'ynab bo'ldingiz!",
    nextIn: isRu ? "Новые вопросы через" : "Yangi savollargacha",
    question: isRu ? "Вопрос" : "Savol",
    next: isRu ? "Дальше" : "Keyingisi",
    right: isRu ? "Верно!" : "To'g'ri!",
    wrong: isRu ? "Неверно" : "Noto'g'ri",
    timeUp: isRu ? "Время вышло" : "Vaqt tugadi",
    result: isRu ? "Итоги дня" : "Kun natijasi",
    earned: isRu ? "Заработано сегодня" : "Bugun topildi",
    back: isRu ? "Назад" : "Orqaga",
    retry: isRu ? "Повторить" : "Qayta urinish",
    shopTitle: isRu ? "Купить Premium за монеты" : "Tangaga Premium olish",
    balance: isRu ? "Ваш баланс" : "Balansingiz",
    days: isRu ? "дней" : "kun",
    buy: isRu ? "Купить" : "Sotib olish",
    need: isRu ? "Ещё нужно" : "Yana kerak",
    best: isRu ? "Выгодно" : "Foydali",
    premiumOn: isRu ? "Premium активен до" : "Premium faol, muddati:",
    premiumForever: isRu ? "У вас постоянный Premium" : "Sizda doimiy Premium bor",
    confirm: isRu ? "Купить Premium?" : "Premium sotib olamizmi?",
    cancel: isRu ? "Отмена" : "Bekor qilish",
    noQ: isRu ? "Вопросов пока нет. Загляните позже." : "Hozircha savollar yo'q. Keyinroq qayting.",
    setupErr: isRu
      ? "Игра ещё не настроена на сервере. Выполните SQL-файлы в Supabase."
      : "O'yin serverda hali sozlanmagan. Supabase'da SQL fayllarni ishga tushiring.",
  };
}
